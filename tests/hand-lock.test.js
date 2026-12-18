const test = require('node:test');
const assert = require('node:assert/strict');
const HandLock = require('../hand-lock.js');

const hand = (x, side = 'Right') => ({
    multiHandLandmarks: [[{ x, y: .5 }, ...Array.from({ length: 20 }, () => ({ x, y: .5 }))]],
    multiHandedness: [{ label: side, score: .95 }]
});

test('retiene la mano activa ante una interrupción y evita cambiar de lado', () => {
    HandLock.reset();
    assert.equal(HandLock.select(hand(.2), 100).state, 'active');
    assert.equal(HandLock.select({}, 200).state, 'waiting');
    assert.equal(HandLock.select(hand(.7, 'Left'), 300).state, 'waiting');
    assert.equal(HandLock.select(hand(.25), 400).state, 'active');
    assert.equal(HandLock.select(hand(.8), 500).state, 'waiting');
    assert.equal(HandLock.select(hand(.8, 'Left'), 1800).state, 'active');
});
