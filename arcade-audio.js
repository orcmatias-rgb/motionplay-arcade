// Original synthesized effects. AudioContext is unlocked by the start button.
const ArcadeAudio = (() => {
    let context;
    function unlock() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        context ||= new AudioContextClass();
        if (context.state === 'suspended') context.resume();
    }
    function tone(frequency, duration, type = 'sine', volume = .12, delay = 0, endFrequency = frequency) {
        if (!context) return;
        const start = context.currentTime + delay;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, start);
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
        gain.gain.setValueAtTime(.001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + .015);
        gain.gain.exponentialRampToValueAtTime(.001, start + duration);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + duration + .02);
    }
    function rescue(special = false) {
        tone(660, .16, 'sine', .12, 0, 1100);
        tone(880, .24, 'triangle', .08, .07, special ? 1760 : 1320);
        if (special) tone(1320, .35, 'sine', .1, .15, 1980);
    }
    function danger(kind = 'coal') {
        if (context) {
            const duration = kind === 'musgo' ? .48 : .3;
            const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate);
            const samples = buffer.getChannelData(0);
            for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length);
            const source = context.createBufferSource();
            const filter = context.createBiquadFilter();
            const gain = context.createGain();
            source.buffer = buffer;
            filter.type = 'lowpass';
            filter.frequency.value = kind === 'musgo' ? 650 : 420;
            gain.gain.value = kind === 'musgo' ? .32 : .23;
            source.connect(filter).connect(gain).connect(context.destination);
            source.start();
        }
        tone(180, .5, 'sawtooth', .17, 0, 55);
        tone(75, .55, 'triangle', .18, .06, 35);
        tone(kind === 'musgo' ? 720 : 520, kind === 'musgo' ? .3 : .13, 'square', .06, 0, kind === 'musgo' ? 90 : 210);
        if (kind === 'musgo') tone(140, .7, 'sawtooth', .1, .12, 45);
    }
    function countdown() { tone(580, .12, 'sine', .08); }
    function go() { tone(780, .18, 'sine', .12); tone(1170, .27, 'sine', .1, .12); }
    function power(kind) {
        if (kind === 'slow') {
            tone(1100, .4, 'sine', .13, 0, 400);
            tone(650, .55, 'triangle', .1, .12, 270);
        } else if (kind === 'santa') {
            [660, 880, 990, 1320].forEach((note, i) => tone(note, .3, 'sine', .12, i * .1));
        } else {
            tone(520, .2, 'triangle', .12);
            tone(780, .25, 'triangle', .12, .1);
            tone(1040, .35, 'sine', .14, .2);
        }
    }
    return { unlock, rescue, danger, countdown, go, power };
})();
