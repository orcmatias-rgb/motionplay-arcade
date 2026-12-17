const test = require('node:test');
const assert = require('node:assert/strict');
const { arrange, retained } = require('../gallery-store.js');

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
