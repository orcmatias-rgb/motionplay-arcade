import { createClient } from 'npm:@supabase/supabase-js@2.95.0';

const bucket = 'christmas-recollections';
const maxBytes = 3 * 1024 * 1024;
const projectUrl = Deno.env.get('SUPABASE_URL') || '';
const namedSecrets = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
const serviceKey = namedSecrets.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const siteUrl = Deno.env.get('PUBLIC_SITE_URL') || '';
const allowedOrigin = Deno.env.get('ALLOWED_ORIGIN') || '';
const hmacSecret = Deno.env.get('SHARE_TOKEN_SECRET') || '';
const cleanupSecret = Deno.env.get('CLEANUP_SECRET') || '';
const admin = createClient(projectUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
});

function headers(req: Request) {
  const origin = req.headers.get('origin');
  return {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'vary': 'Origin',
    ...(origin && origin === allowedOrigin ? {
      'access-control-allow-origin': origin,
      'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'access-control-allow-headers': 'authorization, apikey, content-type',
      'access-control-max-age': '3600'
    } : {})
  };
}

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: headers(req) });
}

function fail(req: Request, message: string, status: number) {
  return json(req, { error: message }, status);
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

async function sha256(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
}

async function tokenFor(requestId: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(hmacSecret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key,
    new TextEncoder().encode(`public:${requestId}`)));
  return btoa(String.fromCharCode(...signature)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function shareUrl(token: string) {
  const url = new URL('photo.html', siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`);
  url.hash = `token=${token}`;
  return url.toString();
}

function constantTimeEqual(received: string, expected: string) {
  if (received.length !== expected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i++) mismatch |= received.charCodeAt(i) ^ expected.charCodeAt(i);
  return mismatch === 0;
}

async function operator(req: Request) {
  const jwt = /^Bearer (.+)$/.exec(req.headers.get('authorization') || '')?.[1];
  if (!jwt) return null;
  const { data: { user }, error } = await admin.auth.getUser(jwt);
  if (error || !user) return null;
  const { data: row, error: rowError } = await admin.from('photo_operators')
    .select('user_id').eq('user_id', user.id).maybeSingle();
  return rowError || !row ? null : user;
}

async function settings() {
  const { data, error } = await admin.from('photo_settings').select('*').eq('singleton', true).single();
  if (error) throw error;
  return data;
}

async function takeRate(key: string, max: number, seconds: number) {
  const { data, error } = await admin.rpc('photo_take_rate_limit', {
    p_key: key, p_max: max, p_window_seconds: seconds
  });
  if (error) throw error;
  return data === true;
}

function clientAddress(req: Request) {
  return req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

function validPhoto(bytes: Uint8Array, type: string) {
  if (type === 'image/jpeg') return bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (type === 'image/png') return bytes.length >= 8 &&
    [137, 80, 78, 71, 13, 10, 26, 10].every((part, index) => bytes[index] === part);
  return false;
}

async function limitedFormData(req: Request) {
  if (!req.body) return undefined;
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > maxBytes + 16384) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const body = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.length; }
  return new Response(body, { headers: { 'content-type': req.headers.get('content-type') || '' } }).formData();
}

async function upload(req: Request) {
  if (req.headers.get('origin') !== allowedOrigin) return fail(req, 'Origen no permitido.', 403);
  const prefs = await settings();
  if (!prefs.qr_enabled) return fail(req, 'La transferencia por QR está desactivada.', 403);
  const ipHash = await sha256(clientAddress(req));
  if (!await takeRate(`upload-minute:${ipHash}`, 12, 60)) return fail(req, 'Demasiadas solicitudes de QR. Intenta en un minuto.', 429);
  const contentLength = Number(req.headers.get('content-length') || 0);
  if (contentLength > maxBytes + 16384) return fail(req, 'La foto supera el tamaño permitido.', 413);
  if (!req.headers.get('content-type')?.startsWith('multipart/form-data;')) return fail(req, 'Formulario de fotografía inválido.', 400);
  const form = await limitedFormData(req).catch(() => undefined);
  if (form === null) return fail(req, 'La foto supera el tamaño permitido.', 413);
  if (!form) return fail(req, 'Formulario de fotografía inválido.', 400);
  const file = form.get('photo');
  const requestId = String(form.get('requestId') || '');
  const score = Number(form.get('score'));
  const award = String(form.get('award') || '').slice(0, 80);
  if (!(file instanceof File) || file.size < 1 || file.size > maxBytes ||
      !/^image\/(jpeg|png)$/.test(file.type) ||
      !/^[0-9a-f]{64}$/.test(requestId) ||
      !Number.isSafeInteger(score) || score < 0 || score > 10000000) {
    return fail(req, 'Datos de fotografía inválidos.', 400);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!validPhoto(bytes, file.type)) return fail(req, 'Formato de fotografía inválido.', 400);
  const token = await tokenFor(requestId);
  const { data: existing, error: existingError } = await admin.from('photo_shares')
    .select('qr_expires_at,token_hash').eq('request_id', requestId).maybeSingle();
  if (existingError) throw existingError;
  if (existing) {
    if (existing.token_hash !== await sha256(token)) return fail(req, 'Identificador de foto ya utilizado.', 409);
    if (Date.parse(existing.qr_expires_at) <= Date.now()) return fail(req, 'El enlace anterior ya venció. Genera uno nuevo.', 410);
    return json(req, { url: shareUrl(token), expiresAt: existing.qr_expires_at, reused: true });
  }
  if (!await takeRate(`upload-hour:${ipHash}`, 180, 3600) ||
      !await takeRate('upload-global-hour', 500, 3600) ||
      !await takeRate('upload-global-day', 1800, 86400)) {
    return fail(req, 'Se alcanzó el límite temporal de fotografías. Intenta más tarde.', 429);
  }
  const { data: usage, error: usageError } = await admin.rpc('photo_usage');
  if (usageError) throw usageError;
  if (Number(usage.bytes) + bytes.length > 500 * 1024 * 1024) {
    return fail(req, 'El almacenamiento de fotografías está lleno. Avisa al encargado.', 507);
  }
  const path = `${crypto.randomUUID()}.${file.type === 'image/png' ? 'png' : 'jpg'}`;
  const expiresAt = new Date(Date.now() + prefs.retention_hours * 3600000).toISOString();
  const { error: storageError } = await admin.storage.from(bucket).upload(path, bytes, {
    contentType: file.type, upsert: false, cacheControl: '60'
  });
  if (storageError) throw storageError;
  const { error: insertError } = await admin.from('photo_shares').insert({
    operator_id: null, request_id: requestId, token_hash: await sha256(token),
    object_path: path, score, award, byte_size: bytes.length, expires_at: expiresAt, qr_expires_at: expiresAt
  });
  if (insertError) {
    await admin.storage.from(bucket).remove([path]);
    // A retry may race the first request. The caller reuses the same requestId.
    throw insertError;
  }
  return json(req, { url: shareUrl(token), expiresAt, reused: false }, 201);
}

async function resolvePhoto(req: Request) {
  const body = await req.json().catch(() => ({}));
  const token = typeof body.token === 'string' ? body.token : '';
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return fail(req, 'Este recuerdo no está disponible o ya venció.', 404);
  const ip = clientAddress(req);
  if (!await takeRate(`resolve-ip:${await sha256(ip)}`, 120, 60) ||
      !await takeRate(`resolve-token:${await sha256(token)}`, 60, 60)) {
    return fail(req, 'Demasiadas solicitudes. Intenta más tarde.', 429);
  }
  const { data: row, error } = await admin.from('photo_shares')
    .select('object_path,score,award,qr_expires_at').eq('token_hash', await sha256(token)).maybeSingle();
  if (error) throw error;
  const secondsLeft = row ? Math.floor((Date.parse(row.qr_expires_at) - Date.now()) / 1000) : 0;
  if (!row || secondsLeft < 1) return fail(req, 'Este recuerdo no está disponible o ya venció.', 404);
  const { data, error: signedError } = await admin.storage.from(bucket)
    .createSignedUrl(row.object_path, Math.min(120, secondsLeft));
  if (signedError || !data?.signedUrl) throw signedError || new Error('No signed URL');
  return json(req, { imageUrl: data.signedUrl, score: row.score, award: row.award,
    expiresAt: row.qr_expires_at });
}

async function registerRound(req: Request) {
  if (req.headers.get('origin') !== allowedOrigin) return fail(req, 'Origen no permitido.', 403);
  const ipHash = await sha256(clientAddress(req));
  if (!await takeRate(`round-minute:${ipHash}`, 6, 60) ||
      !await takeRate(`round-hour:${ipHash}`, 45, 3600)) return fail(req, 'Demasiadas partidas registradas.', 429);
  const body = await req.json().catch(() => ({}));
  const token = (value: unknown) => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
  const spontaneous = token(body.spontaneousToken);
  const posed = token(body.posedToken);
  const score = Number(body.score);
  if (!spontaneous || !posed || spontaneous === posed || !Number.isSafeInteger(score) || score < 0 || score > 10000000) {
    return fail(req, 'Datos de partida inválidos.', 400);
  }
  const { data, error } = await admin.rpc('register_game_round', {
    p_spontaneous_hash: await sha256(spontaneous), p_posed_hash: await sha256(posed), p_score: score
  });
  if (error) return fail(req, 'No se pudo registrar la partida.', 400);
  return json(req, { roundId: data }, 201);
}

async function leaders(req: Request) {
  const ipHash = await sha256(clientAddress(req));
  if (!await takeRate(`leaders-minute:${ipHash}`, 60, 60)) return fail(req, 'Intenta nuevamente en un minuto.', 429);
  const { data: rounds, error } = await admin.from('game_rounds')
    .select('id,score,created_at,spontaneous_share,posed_share')
    .order('score', { ascending: false }).order('created_at', { ascending: true }).limit(3);
  if (error) throw error;
  const ids = (rounds || []).flatMap(round => [round.spontaneous_share, round.posed_share]);
  if (!ids.length) return json(req, { leaders: [] });
  const { data: shares, error: sharesError } = await admin.from('photo_shares')
    .select('id,object_path').in('id', ids);
  if (sharesError) throw sharesError;
  const paths = new Map((shares || []).map(share => [share.id, share.object_path]));
  const result = await Promise.all((rounds || []).map(async round => {
    const images: Record<string, string> = {};
    for (const [kind, id] of [['spontaneous', round.spontaneous_share], ['posed', round.posed_share]] as const) {
      const path = paths.get(id);
      if (!path) continue;
      const { data, error: signedError } = await admin.storage.from(bucket).createSignedUrl(path, 3600);
      if (signedError) throw signedError;
      images[kind] = data.signedUrl;
    }
    return { id: round.id, score: round.score, created: round.created_at, images };
  }));
  return json(req, { leaders: result });
}

async function adminRoute(req: Request, action: string) {
  const user = await operator(req);
  if (!user) return fail(req, 'Acceso de operador requerido.', 401);
  if (!await takeRate(`admin:${user.id}`, 120, 60)) return fail(req, 'Demasiadas solicitudes.', 429);
  if (action === 'health' && req.method === 'GET') {
    const { data: storage, error } = await admin.storage.getBucket(bucket);
    return json(req, { ok: !error && storage?.public === false, bucketPrivate: storage?.public === false });
  }
  if (action === 'stats' && req.method === 'GET') {
    const [{ data: usage, error: usageError }, { data: photos, error: photosError }] = await Promise.all([
      admin.rpc('photo_usage'),
      admin.from('photo_shares').select('id,score,award,byte_size,created_at,expires_at')
        .order('created_at', { ascending: false }).limit(100)
    ]);
    if (usageError || photosError) throw usageError || photosError;
    return json(req, { usage, photos, settings: await settings() });
  }
  if (action === 'settings' && req.method === 'PATCH') {
    const body = await req.json();
    const enabled = body.qrEnabled;
    const hours = Number(body.retentionHours);
    const quality = Number(body.jpegQuality);
    if (typeof enabled !== 'boolean' || !Number.isInteger(hours) || hours < 1 || hours > 72 ||
        !Number.isFinite(quality) || quality < 0.5 || quality > 0.95) {
      return fail(req, 'Configuración inválida.', 400);
    }
    const { error } = await admin.from('photo_settings').update({
      qr_enabled: enabled, retention_hours: hours, jpeg_quality: quality
    }).eq('singleton', true);
    if (error) throw error;
    return json(req, { settings: await settings() });
  }
  if (action === 'delete' && req.method === 'POST') {
    const body = await req.json();
    if (typeof body.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.id)) return fail(req, 'ID inválido.', 400);
    const { data: row, error } = await admin.from('photo_shares').select('object_path').eq('id', body.id).maybeSingle();
    if (error) throw error;
    if (!row) return fail(req, 'Fotografía no encontrada.', 404);
    const { error: removeError } = await admin.storage.from(bucket).remove([row.object_path]);
    if (removeError) throw removeError;
    const { error: deleteError } = await admin.from('photo_shares').delete().eq('id', body.id);
    if (deleteError) throw deleteError;
    return json(req, { deleted: true });
  }
  return fail(req, 'Ruta no encontrada.', 404);
}

async function cleanup(req: Request) {
  const timestamp = req.headers.get('x-cleanup-ts') || '';
  const signature = req.headers.get('x-cleanup-signature') || '';
  if (!/^\d{10}$/.test(timestamp) || Math.abs(Date.now() - Number(timestamp) * 1000) > 300000) {
    return fail(req, 'No autorizado.', 401);
  }
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(cleanupSecret),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const expected = hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(timestamp))));
  if (!constantTimeEqual(signature, expected)) return fail(req, 'No autorizado.', 401);
  let deleted = 0;
  for (let batch = 0; batch < 5; batch++) {
    const { data: rows, error } = await admin.from('photo_shares').select('id,object_path')
      .lte('expires_at', new Date().toISOString()).limit(100);
    if (error) throw error;
    if (!rows?.length) break;
    const { error: storageError } = await admin.storage.from(bucket).remove(rows.map(row => row.object_path));
    if (storageError) throw storageError;
    const { error: deleteError } = await admin.from('photo_shares').delete().in('id', rows.map(row => row.id));
    if (deleteError) throw deleteError;
    deleted += rows.length;
  }
  await admin.from('photo_rate_limits').delete().lt('window_start', new Date(Date.now() - 86400000).toISOString());
  return json(req, { deleted });
}

Deno.serve(async req => {
  const action = new URL(req.url).pathname.split('/').pop() || '';
  if (!projectUrl || !serviceKey || !siteUrl || !allowedOrigin || hmacSecret.length < 32 || cleanupSecret.length < 32) {
    return fail(req, 'Servicio no configurado.', 503);
  }
  const origin = req.headers.get('origin');
  if (origin && origin !== allowedOrigin) return fail(req, 'Origen no permitido.', 403);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: headers(req) });
  try {
    if (action === 'upload' && req.method === 'POST') return await upload(req);
    if (action === 'resolve' && req.method === 'POST') return await resolvePhoto(req);
    if (action === 'register-round' && req.method === 'POST') return await registerRound(req);
    if (action === 'leaders' && req.method === 'GET') return await leaders(req);
    if (action === 'public-config' && req.method === 'GET') {
      const prefs = await settings();
      return json(req, { qrEnabled: prefs.qr_enabled, jpegQuality: prefs.jpeg_quality });
    }
    if (action === 'cleanup' && req.method === 'POST') return await cleanup(req);
    return await adminRoute(req, action);
  } catch (error) {
    console.error('photo-share error', error);
    return fail(req, 'No se pudo completar la operación. Intenta nuevamente.', 500);
  }
});
