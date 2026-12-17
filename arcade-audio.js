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
        tone(180, .5, 'sawtooth', .17, 0, 55);
        tone(75, .55, 'triangle', .18, .06, 35);
        tone(kind === 'musgo' ? 720 : 520, kind === 'musgo' ? .3 : .13, 'square', .06, 0, kind === 'musgo' ? 90 : 210);
        if (kind === 'musgo') tone(140, .7, 'sawtooth', .1, .12, 45);
    }
    function countdown() { tone(580, .12, 'sine', .08); }
    function go() { tone(780, .18, 'sine', .12); tone(1170, .27, 'sine', .1, .12); }
    return { unlock, rescue, danger, countdown, go };
})();
