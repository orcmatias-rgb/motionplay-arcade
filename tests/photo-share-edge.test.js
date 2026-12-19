const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { stripTypeScriptTypes } = require('node:module');

const source = fs.readFileSync(path.join(__dirname, '../supabase/functions/photo-share/index.ts'), 'utf8');

function handler(adminClient) {
    let serve;
    const context = {
        Deno: {
            env: { get: key => ({
                SUPABASE_URL: 'https://project.supabase.co',
                SUPABASE_SECRET_KEYS: '{"default":"server-only-test-secret"}',
                PUBLIC_SITE_URL: 'https://example.github.io/game',
                ALLOWED_ORIGIN: 'https://example.github.io',
                SHARE_TOKEN_SECRET: 'a'.repeat(64),
                CLEANUP_SECRET: 'b'.repeat(64)
            })[key] },
            serve: callback => { serve = callback; }
        },
        createClient: () => adminClient || ({ auth: { getUser: async () => ({ data: { user: null }, error: null }) } }),
        crypto: globalThis.crypto, Request, Response, TextEncoder, Uint8Array, URL, Date,
        console, JSON, Number, String, Math, Array, btoa, File
    };
    const stripped = stripTypeScriptTypes(source.replace(/^import .*;\n/, ''));
    vm.runInNewContext(stripped, context);
    return serve;
}

test('la función de fotos rechaza orígenes ajenos y protege rutas privadas', async () => {
    const run = handler();
    const url = 'https://project.supabase.co/functions/v1/photo-share/';
    const foreign = await run(new Request(`${url}resolve`, {
        method: 'POST', headers: { origin: 'https://otro-sitio.example' }, body: '{}'
    }));
    assert.equal(foreign.status, 403);

    const upload = await run(new Request(`${url}upload`, {
        method: 'POST', body: '{}'
    }));
    assert.equal(upload.status, 403);

    const stats = await run(new Request(`${url}stats`, {
        headers: { origin: 'https://example.github.io' }
    }));
    assert.equal(stats.status, 401);

    const cleanup = await run(new Request(`${url}cleanup`, { method: 'POST' }));
    assert.equal(cleanup.status, 401);
});

test('el QR público acepta una foto válida sin iniciar sesión y mantiene privado el panel', async () => {
    let inserted = null;
    let rateAllowed = true;
    const adminClient = {
        auth: { getUser: async () => ({ data: { user: null }, error: null }) },
        from(table) {
            const query = {
                select() { return this; },
                eq() { return this; },
                async single() { return { data: { qr_enabled: true, retention_hours: 24, jpeg_quality: .82 }, error: null }; },
                async maybeSingle() { return { data: null, error: null }; },
                async insert(row) { inserted = row; return { error: null }; }
            };
            assert.ok(['photo_settings', 'photo_shares'].includes(table));
            return query;
        },
        async rpc(name) { return { data: name === 'photo_usage' ? { bytes: 0, count: 0 } : rateAllowed, error: null }; },
        storage: { from: () => ({ upload: async () => ({ error: null }) }) }
    };
    const run = handler(adminClient);
    const url = 'https://project.supabase.co/functions/v1/photo-share/';
    const form = new FormData();
    form.append('photo', new File([new Uint8Array([255, 216, 255, 217])], 'recuerdo.jpg', { type: 'image/jpeg' }));
    form.append('requestId', 'a'.repeat(64));
    form.append('score', '150');
    form.append('award', '');
    const upload = await run(new Request(`${url}upload`, {
        method: 'POST', headers: { origin: 'https://example.github.io' }, body: form
    }));
    assert.equal(upload.status, 201);
    assert.equal(inserted.operator_id, null);
    assert.equal(inserted.score, 150);
    assert.ok((await upload.json()).url.includes('#token='));
    const publicConfig = await run(new Request(`${url}public-config`, { headers: { origin: 'https://example.github.io' } }));
    assert.equal(publicConfig.status, 200);
    assert.equal((await publicConfig.json()).qrEnabled, true);
    rateAllowed = false;
    const limited = await run(new Request(`${url}upload`, {
        method: 'POST', headers: { origin: 'https://example.github.io' }, body: form
    }));
    assert.equal(limited.status, 429);
    const stats = await run(new Request(`${url}stats`, { headers: { origin: 'https://example.github.io' } }));
    assert.equal(stats.status, 401);
});

test('la función rechaza tokens inválidos y permite preflight del sitio autorizado', async () => {
    const run = handler();
    const url = 'https://project.supabase.co/functions/v1/photo-share/';
    const invalid = await run(new Request(`${url}resolve`, {
        method: 'POST', headers: { origin: 'https://example.github.io' }, body: '{"token":"corto"}'
    }));
    assert.equal(invalid.status, 404);

    const preflight = await run(new Request(`${url}upload`, {
        method: 'OPTIONS', headers: { origin: 'https://example.github.io' }
    }));
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), 'https://example.github.io');
});

test('el registro del ranking exige dos enlaces de foto válidos', async () => {
    const adminClient = {
        rpc: async () => ({ data: true, error: null }),
        auth: { getUser: async () => ({ data: { user: null }, error: null }) }
    };
    const run = handler(adminClient);
    const base = 'https://project.supabase.co/functions/v1/photo-share/';
    const invalid = await run(new Request(`${base}register-round`, {
        method: 'POST', headers: { origin: 'https://example.github.io' },
        body: JSON.stringify({ spontaneousToken: 'corto', posedToken: 'corto', score: 100 })
    }));
    assert.equal(invalid.status, 400);
    const foreign = await run(new Request(`${base}leaders`, {
        headers: { origin: 'https://otro-sitio.example' }
    }));
    assert.equal(foreign.status, 403);
});
