const test = require('node:test');
const assert = require('node:assert/strict');
const VisitorDialogue = require('../visitor-dialogue');

test('cada visitante tiene varias frases navideñas y evita repetir la anterior', () => {
    for (const kind of ['santa', 'elf']) {
        const options = new Set();
        let previous = -1;
        for (let i = 0; i < 30; i++) {
            const line = VisitorDialogue.pick(kind, previous, () => (i % 7) / 7);
            assert.notEqual(line.index, previous);
            assert.ok(line.display && line.spoken);
            options.add(line.display);
            previous = line.index;
        }
        assert.ok(options.size >= 5);
    }
});
