const test = require('node:test');
const assert = require('node:assert/strict');
const { secondsRemaining, segmentDistance, launch } = require('../arcade-logic.js');

test('la partida dura dos minutos completos', () => {
    assert.equal(secondsRemaining(1000, 1000), 120);
    assert.equal(secondsRemaining(1000, 120999), 1);
    assert.equal(secondsRemaining(1000, 121000), 0);
    assert.equal(secondsRemaining(1000, 130000), 0);
});

test('el corte detecta objetos atravesados entre dos muestras', () => {
    assert.equal(segmentDistance({x:50,y:50}, {x:0,y:50}, {x:100,y:50}), 0);
    assert.equal(segmentDistance({x:50,y:100}, {x:0,y:50}, {x:100,y:50}), 50);
    assert.equal(segmentDistance({x:120,y:50}, {x:0,y:50}, {x:100,y:50}), 20);
});

test('trayectorias llegan a alturas variadas y permanecen en el área visible', () => {
    const view = {width:54,height:30};
    const low = launch(view, () => 0);
    const high = launch(view, () => .999);
    assert.ok(low.apexY < high.apexY);
    for (const shot of [low, high]) {
        const timeToApex = shot.vy / 8;
        const actualApex = shot.y + shot.vy * timeToApex - 4 * timeToApex ** 2;
        assert.ok(Math.abs(actualApex - shot.apexY) < 1e-10);
        assert.ok(Math.abs(shot.apexX) <= view.width / 2 - 3);
    }
});

test('selección de enemigos y poderes respeta los rangos configurados', () => {
    const { chooseObjectIndex } = require('../arcade-logic.js');
    const config = require('../arcade-config.js');
    const sequence = values => { let i = 0; return () => values[i++]; };
    assert.equal(chooseObjectIndex(config, sequence([.1, .2])), 7);
    assert.equal(chooseObjectIndex(config, sequence([.1, .8])), 6);
    assert.equal(chooseObjectIndex(config, sequence([.2, .99])), 11);
    assert.equal(chooseObjectIndex(config, sequence([.2, 0])), 8);
    assert.equal(chooseObjectIndex(config, sequence([.25, .5])), 3);
    assert.equal(chooseObjectIndex(config, sequence([.8, .5])), 3);
});
