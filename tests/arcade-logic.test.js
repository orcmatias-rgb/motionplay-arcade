const test = require('node:test');
const assert = require('node:assert/strict');
const { secondsRemaining, frenzyPhase, segmentDistance, swipeSegments, launch, launchInterval, motionScale } = require('../arcade-logic.js');
const config = require('../arcade-config.js');

test('la partida dura 90 segundos y los frenesíes respetan sus ventanas', () => {
    assert.equal(secondsRemaining(1000, 1000), 90);
    assert.equal(secondsRemaining(1000, 90999), 1);
    assert.equal(secondsRemaining(1000, 91000), 0);
    assert.equal(frenzyPhase(1000, 43499, config), '');
    assert.equal(frenzyPhase(1000, 43500, config), 'warning-mid');
    assert.equal(frenzyPhase(1000, 46000, config), 'mid');
    assert.equal(frenzyPhase(1000, 55999, config), 'mid');
    assert.equal(frenzyPhase(1000, 78500, config), 'warning-final');
    assert.equal(frenzyPhase(1000, 81000, config), 'final');
    assert.equal(frenzyPhase(1000, 91000, config), '');
});

test('el corte detecta objetos atravesados entre dos muestras', () => {
    assert.equal(segmentDistance({x:50,y:50}, {x:0,y:50}, {x:100,y:50}), 0);
    assert.equal(segmentDistance({x:50,y:100}, {x:0,y:50}, {x:100,y:50}), 50);
    assert.equal(segmentDistance({x:120,y:50}, {x:0,y:50}, {x:100,y:50}), 20);
});

test('conserva giros rápidos entre fotogramas sin inventar un corte diagonal', () => {
    const samples = [
        { x: .1, y: .1, at: 100 },
        { x: .5, y: .1, at: 120 },
        { x: .5, y: .5, at: 140 }
    ];
    const { segments, anchor } = swipeSegments(samples, null, 100, 100, 6);
    assert.equal(segments.length, 2);
    assert.equal(anchor, samples[2]);
    assert.equal(Math.min(...segments.map(({ start, end }) => segmentDistance({ x: 30, y: 30 }, start, end))), 20);
    assert.equal(Math.min(...segments.map(({ start, end }) => segmentDistance({ x: 50, y: 30 }, start, end))), 0);
});

test('ignora saltos después de perder la mano y acumula movimientos pequeños', () => {
    const first = { x: .1, y: .1, at: 100 };
    const next = { x: .9, y: .9, at: 400 };
    const result = swipeSegments([next], first, 100, 100, 6);
    assert.equal(result.segments.length, 0);
    const small = swipeSegments([{ x: .92, y: .9, at: 420 }, { x: .98, y: .9, at: 440 }], result.anchor, 100, 100, 6);
    assert.equal(small.segments.length, 1);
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
    const sequence = values => { let i = 0; return () => values[i++]; };
    assert.equal(chooseObjectIndex(config, sequence([.1, .2])), 7);
    assert.equal(chooseObjectIndex(config, sequence([.1, .8])), 6);
    assert.equal(chooseObjectIndex(config, sequence([.2, .99])), 13);
    assert.equal(chooseObjectIndex(config, sequence([.2, 0])), 8);
    assert.equal(chooseObjectIndex(config, sequence([.25, .5])), 3);
    assert.equal(chooseObjectIndex(config, sequence([.8, .5])), 3);
    assert.equal(chooseObjectIndex(config, sequence([.1]), true), 7);
    assert.equal(chooseObjectIndex(config, sequence([.9]), true), 6);
});

test('cámara lenta dura tres segundos y recupera la velocidad sin salto', () => {
    const end = 3000;
    assert.equal(config.slowSeconds, 3);
    assert.equal(motionScale(end - 1, end), .3);
    assert.equal(motionScale(end, end), .3);
    assert.ok(Math.abs(motionScale(end + config.slowRecoveryMs / 2, end, config.slowRecoveryMs) - .65) < 1e-9);
    assert.equal(motionScale(end + config.slowRecoveryMs, end, config.slowRecoveryMs), 1);
    assert.equal(motionScale(2000, 0), 1);
});

test('el mini frenesí dura tres segundos y usa la densidad del frenesí normal', () => {
    assert.equal(config.speedSeconds, 3);
    assert.equal(config.frenzySpawnMultiplier, 3);
    assert.equal(launchInterval(900, false, 1, config.frenzySpawnMultiplier), 900);
    assert.equal(launchInterval(900, true, 1, config.frenzySpawnMultiplier), 300);
    // Si coincide con otro frenesí, la misma bandera activa impide multiplicar dos veces.
    const scheduledFrenzy = true, miniFrenzy = true;
    assert.equal(launchInterval(900, scheduledFrenzy || miniFrenzy, 1, config.frenzySpawnMultiplier), 300);
});

test('la racha sube cada cinco premios y se limita a x4', () => {
    const { streakMultiplier } = require('../arcade-logic.js');
    for (const [hits, expected] of [[0,1],[4,1],[5,2],[9,2],[10,3],[14,3],[15,4],[30,4]]) {
        assert.equal(streakMultiplier(hits, config), expected);
    }
});
