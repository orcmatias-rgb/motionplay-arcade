const PhotoShareClient = (() => {
    const config = window.MotionPlayPhotoConfig || {};
    const base = String(config.supabaseUrl || '').replace(/\/+$/, '');
    const key = String(config.publishableKey || '');
    const functionName = String(config.functionName || 'photo-share');
    const storageKey = 'motionplay-photo-operator-session';
    let session = null;
    const uploadCache = new Map();
    const uploadsInProgress = new Map();
    const requestIds = new Map();
    let publicConfig = null;
    try { session = JSON.parse(sessionStorage.getItem(storageKey) || 'null'); } catch (_) { /* private mode */ }

    function configured() {
        try { return new URL(base).protocol === 'https:' && !!key; } catch (_) { return false; }
    }

    function remember(value) {
        session = value;
        try {
            if (value) sessionStorage.setItem(storageKey, JSON.stringify(value));
            else sessionStorage.removeItem(storageKey);
        } catch (_) { /* private mode */ }
    }

    async function authRequest(path, body) {
        const response = await fetch(`${base}/auth/v1/${path}`, {
            method: 'POST', headers: { apikey: key, 'content-type': 'application/json' },
            body: JSON.stringify(body), cache: 'no-store'
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.msg || data.error_description || data.error || 'No se pudo iniciar sesión.');
        remember(data);
        return data;
    }

    async function login(email, password) {
        if (!configured()) throw new Error('La transferencia por QR aún no está configurada.');
        await authRequest('token?grant_type=password', { email, password });
        try { await call('health', { auth: true }); }
        catch (error) {
            remember(null);
            if (error.status === 401 || error.status === 403) throw new Error('La cuenta no tiene acceso de operador.');
            throw error;
        }
    }

    function logout() { remember(null); uploadCache.clear(); uploadsInProgress.clear(); requestIds.clear(); }
    function signedIn() { return !!session?.access_token; }

    async function accessToken() {
        if (!session?.access_token) throw new Error('Inicia sesión como encargado para compartir fotos.');
        if (Number(session.expires_at) * 1000 <= Date.now() + 30000) {
            if (!session.refresh_token) { logout(); throw new Error('La sesión venció. Vuelve a iniciar sesión.'); }
            try { await authRequest('token?grant_type=refresh_token', { refresh_token: session.refresh_token }); }
            catch (error) { logout(); throw new Error('La sesión venció. Vuelve a iniciar sesión.'); }
        }
        return session.access_token;
    }

    async function call(action, options = {}) {
        if (!configured()) throw new Error('La transferencia por QR aún no está configurada.');
        const headers = { apikey: key };
        if (options.auth) headers.authorization = `Bearer ${await accessToken()}`;
        if (options.body && !(options.body instanceof FormData)) headers['content-type'] = 'application/json';
        const response = await fetch(`${base}/functions/v1/${functionName}/${action}`, {
            method: options.method || 'GET', headers,
            body: options.body instanceof FormData ? options.body : options.body ? JSON.stringify(options.body) : undefined,
            cache: 'no-store'
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            if (response.status === 401 && options.auth) logout();
            const error = new Error(data.error || 'No se pudo conectar con el servicio de fotografías.');
            error.status = response.status;
            throw error;
        }
        return data;
    }

    async function compress(dataUrl, quality = .82) {
        if (!dataUrl?.startsWith('data:image/')) throw new Error('No hay una fotografía disponible.');
        const image = new Image();
        image.src = dataUrl;
        await image.decode();
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 1280 / image.width);
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (!blob || blob.size > 3 * 1024 * 1024) throw new Error('La foto supera el tamaño permitido.');
        return blob;
    }

    async function fingerprint(dataUrl, score, award) {
        const bytes = new TextEncoder().encode(`${dataUrl}|${score}|${award}`);
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
    }

    async function shareOnce({ image, score, award = '' }, hash) {
        const cached = uploadCache.get(hash);
        if (cached && Date.parse(cached.expiresAt) > Date.now() + 60000) return cached;
        if (cached) { uploadCache.delete(hash); requestIds.delete(hash); }
        if (!requestIds.has(hash)) {
            const random = crypto.getRandomValues(new Uint8Array(32));
            requestIds.set(hash, Array.from(random, byte => byte.toString(16).padStart(2, '0')).join(''));
        }
        publicConfig ||= await call('public-config');
        if (!publicConfig.qrEnabled) throw new Error('La transferencia por QR está desactivada.');
        const photo = await compress(image, Number(publicConfig.jpegQuality) || .82);
        const form = new FormData();
        form.append('photo', photo, 'recuerdo.jpg');
        form.append('score', String(score));
        form.append('award', award);
        form.append('requestId', requestIds.get(hash));
        let result;
        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                result = await call('upload', { method: 'POST', body: form });
                break;
            } catch (error) {
                if (attempt || error.status && error.status < 500) throw error;
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }
        if (!result?.url) throw new Error('No se recibió un enlace válido para la foto.');
        uploadCache.set(hash, result);
        return result;
    }

    async function share(photo) {
        const hash = await fingerprint(photo.image, photo.score, photo.award || '');
        if (!uploadsInProgress.has(hash)) {
            const pending = shareOnce(photo, hash).finally(() => uploadsInProgress.delete(hash));
            uploadsInProgress.set(hash, pending);
        }
        return uploadsInProgress.get(hash);
    }

    function tokenFromShare(result) {
        const token = new URL(result.url).hash.replace(/^#token=/, '');
        if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Error('Enlace de foto inválido.');
        return token;
    }

    async function registerRound(spontaneous, posed, score) {
        return call('register-round', { method: 'POST', body: {
            spontaneousToken: tokenFromShare(spontaneous), posedToken: tokenFromShare(posed), score
        } });
    }

    return {
        configured, signedIn, login, logout, share, registerRound,
        leaders: () => call('leaders'),
        resolve: token => call('resolve', { method: 'POST', body: { token } }),
        stats: () => call('stats', { auth: true }),
        health: () => call('health', { auth: true }),
        saveSettings: body => call('settings', { method: 'PATCH', auth: true, body }),
        remove: id => call('delete', { method: 'POST', auth: true, body: { id } })
    };
})();
