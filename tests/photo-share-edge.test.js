const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { stripTypeScriptTypes } = require('node:module');

const source = fs.readFileSync(path.join(__dirname, '../supabase/functions/photo-share/index.ts'), 'utf8');

function handler() {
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
        createClient: () => ({ auth: { getUser: async () => ({ data: { user: null }, error: null }) } }),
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
        method: 'POST', headers: { origin: 'https://example.github.io' }, body: '{}'
    }));
    assert.equal(upload.status, 401);

    const stats = await run(new Request(`${url}stats`, {
        headers: { origin: 'https://example.github.io' }
    }));
    assert.equal(stats.status, 401);

    const cleanup = await run(new Request(`${url}cleanup`, { method: 'POST' }));
    assert.equal(cleanup.status, 401);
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
