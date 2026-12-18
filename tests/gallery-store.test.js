const test = require('node:test');
const assert = require('node:assert/strict');
const { arrange, retained, photosFor, retentionMs } = require('../gallery-store.js');

const photos = [
    { id: 1, score: 80 }, { id: 2, score: 400 }, { id: 3, score: 250 },
    { id: 4, score: 400 }, { id: 5, score: 90 }, { id: 6, score: 60 },
    { id: 7, score: 110 }, { id: 8, score: 70 }
];

test('el podio conserva los tres puntajes más altos y desempata por foto reciente', () => {
    assert.deepEqual(arrange(photos).leaders.map(photo => photo.id), [4, 2, 3]);
    assert.deepEqual(arrange(photos, 1).leaders.map(photo => photo.id), [4, 2, 3]);
});

test('la rotación usa solo fotos fuera del podio', () => {
    assert.deepEqual(arrange(photos).rotating.map(photo => photo.id), [8, 7, 6]);
    assert.deepEqual(arrange(photos, 1).rotating.map(photo => photo.id), [7, 6, 5]);
    assert.equal(arrange(photos, 4).rotating.length, 3);
});

test('el límite de memoria conserva un récord antiguo entre cuarenta fotos', () => {
    const crowded = [{ id: 1, score: 1000 }, ...Array.from({ length: 44 }, (_, i) => ({ id: i + 2, score: i }))];
    const kept = retained(crowded, 40);
    assert.equal(kept.length, 40);
    assert.ok(kept.some(photo => photo.id === 1));
    assert.ok(!kept.some(photo => photo.id === 2));
});

test('el podio permanece y quien sale del podio vence a las cuatro horas', () => {
    const now = 1_000_000_000;
    const old = now - retentionMs - 1;
    const entries = [
        { id: 1, score: 300, created: old },
        { id: 2, score: 200, created: old },
        { id: 3, score: 100, created: old },
        { id: 4, score: 50, created: now - retentionMs + 1 }
    ];
    assert.deepEqual(retained(entries, 40, now).map(photo => photo.id), [1, 2, 3, 4]);
    assert.deepEqual(retained([...entries, { id: 5, score: 400, created: now }], 40, now).map(photo => photo.id), [5, 1, 2, 4]);
});

test('una partida conserva las dos fotos sin duplicar su lugar en el podio', () => {
    const image = 'data:image/jpeg;base64,AA==';
    const entry = { id: 9, score: 500, images: { spontaneous: image, posed: image } };
    assert.deepEqual(photosFor(entry).map(photo => photo.kind), ['spontaneous', 'posed']);
    assert.deepEqual(photosFor(entry).map(photo => photo.framed), [false, false]);
    assert.deepEqual(photosFor({ ...entry, framed: true }).map(photo => photo.framed), [true, true]);
    assert.equal(arrange([...photos, entry]).leaders.filter(photo => photo.id === 9).length, 1);
    assert.deepEqual(photosFor({ id: 10, image, score: 100 }).map(photo => photo.kind), ['spontaneous']);
});
