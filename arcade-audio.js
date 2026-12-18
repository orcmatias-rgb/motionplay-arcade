// Original, synthesized Christmas score and effects. No external audio files.
const ArcadeAudio = (() => {
    let context, master, musicGain, mode = 'menu', power = '', remaining = 90, frenzy = false;
    let beat = 0, nextBeat = 0, timer, tempo = 94, enabled = false;
    const melody = [76, 76, 76, 0, 76, 76, 76, 0, 76, 79, 72, 74, 76, 0, 0, 0,
        77, 77, 77, 77, 77, 76, 76, 76, 76, 74, 74, 76, 74, 0, 79, 0];
    const bass = [48, 48, 53, 48, 46, 46, 55, 50];
    const chords = [[60, 64, 67], [60, 64, 67], [65, 69, 72], [60, 64, 67],
        [58, 62, 65], [58, 62, 65], [67, 71, 74], [62, 66, 69]];
    const hz = midi => 440 * 2 ** ((midi - 69) / 12);
    function unlock() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        context ||= new AudioContextClass();
        if (!master) {
            master = context.createGain(); master.gain.value = .68;
            musicGain = context.createGain(); musicGain.gain.value = .25;
            musicGain.connect(master); master.connect(context.destination);
        }
        context.resume();
        return context;
    }
    function voice(frequency, duration, type = 'sine', volume = .12, delay = 0, endFrequency = frequency, destination = master, at) {
        if (!context || !destination) return;
        const start = at ?? context.currentTime + delay;
        const oscillator = context.createOscillator(), gain = context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(Math.max(1, frequency), start);
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
        gain.gain.setValueAtTime(.001, start);
        gain.gain.exponentialRampToValueAtTime(Math.max(.001, volume), start + Math.min(.025, duration / 4));
        gain.gain.exponentialRampToValueAtTime(.001, start + duration);
        oscillator.connect(gain).connect(destination);
        oscillator.start(start); oscillator.stop(start + duration + .02);
    }
    function targetTempo() {
        if (mode !== 'game') return 94;
        if (power === 'slow') return 68;
        if (power === 'speed') return 166;
        if (frenzy) return remaining <= 10 ? 174 : 150;
        return remaining <= 15 ? 150 + (15 - remaining) * 1.2 : 124;
    }
    function schedule() {
        if (!enabled || !context || context.state !== 'running') return;
        tempo += (targetTempo() - tempo) * .13;
        const now = context.currentTime;
        if (nextBeat < now - .2) nextBeat = now + .03;
        while (nextBeat < now + .16) {
            const seconds = 60 / tempo / 2;
            const note = melody[beat % melody.length];
            if (note) voice(hz(note), seconds * .78, 'sine', mode === 'menu' ? .105 : .13, 0, hz(note), musicGain, nextBeat);
            if (beat % 4 === 0) {
                const section = Math.floor(beat / 4) % bass.length;
                voice(hz(bass[section]), seconds * 2.3, 'triangle', .115, 0, hz(bass[section]), musicGain, nextBeat);
                chords[section].forEach(note => voice(hz(note), seconds * 3.3, 'sine', mode === 'menu' ? .025 : .035, 0, hz(note), musicGain, nextBeat));
            }
            if (beat % 2 === 1) voice(1300, .035, 'sine', .023, 0, 900, musicGain, nextBeat);
            if (mode === 'game' && beat % 4 === 2) voice(hz(chords[Math.floor(beat / 4) % chords.length][1] + 12), .15, 'triangle', .045, 0, hz(chords[Math.floor(beat / 4) % chords.length][1] + 12), musicGain, nextBeat);
            if (mode === 'game' && remaining <= 15 && beat % 2 === 0) voice(1600, .08, 'triangle', .05, 0, 1800, musicGain, nextBeat);
            beat++; nextBeat += seconds;
        }
    }
    function setEnabled(value) {
        if (value) unlock();
        enabled = !!value && !!context;
        if (musicGain) musicGain.gain.setTargetAtTime(enabled ? .25 : .001, context.currentTime, .22);
        if (enabled && !timer) { nextBeat = context.currentTime + .07; timer = setInterval(schedule, 70); }
        return enabled;
    }
    function setState(nextMode, nextPower = '', seconds = 90, isFrenzy = false) {
        const changed = mode !== nextMode;
        mode = nextMode; power = nextPower; remaining = seconds; frenzy = isFrenzy;
        if (changed && musicGain && context) musicGain.gain.setTargetAtTime(nextMode === 'result' ? .001 : .25, context.currentTime, .3);
    }
    function rescue(name, special = false, doubled = false) {
        const ornament = name === 'Esfera' || name === 'Campana';
        voice(ornament ? 880 : 660, ornament ? .25 : .13, 'sine', .12, 0, ornament ? 1320 : 1120);
        voice(ornament ? 1320 : 880, .21, ornament ? 'sine' : 'triangle', .09, .06, special ? 1760 : 1320);
        if (special || doubled) voice(doubled ? 1568 : 1320, .28, 'sine', .11, .13, 1960);
    }
    function danger(kind = 'coal') {
        const heavy = kind === 'musgo';
        voice(heavy ? 190 : 260, heavy ? .65 : .38, 'sawtooth', heavy ? .21 : .13, 0, heavy ? 45 : 90);
        voice(heavy ? 82 : 120, .46, 'triangle', .15, .05, 42);
        voice(heavy ? 740 : 480, .22, 'square', .045, 0, 120);
        if (heavy) voice(90, .7, 'sawtooth', .08, .14, 30);
    }
    function countdown() { voice(580, .12, 'sine', .08); }
    function photoShutter() {
        voice(1200, .045, 'square', .09, 0, 650);
        voice(750, .075, 'triangle', .06, .065, 360);
    }
    function go() { voice(780, .18, 'sine', .12); voice(1170, .27, 'sine', .1, .12); }
    function frenzyCue(kind) {
        const notes = kind === 'warning' ? [659, 880, 1047] : kind === 'start' ? [523, 784, 1047, 1568] : [1047, 784];
        notes.forEach((note, index) => voice(note, kind === 'start' ? .28 : .18, 'triangle', .09, index * .085, note * 1.05));
    }
    function activate(kind) {
        const sequence = kind === 'slow' ? [1100, 760, 440] : kind === 'speed' ? [500, 760, 1140, 1700] : kind === 'santa' ? [660, 880, 990, 1320] : [520, 780, 1040, 1560];
        sequence.forEach((note, i) => voice(note, kind === 'slow' ? .45 : .22, kind === 'speed' ? 'triangle' : 'sine', .115, i * .08, kind === 'slow' ? note * .55 : note * 1.12));
    }
    function combo(count) {
        [0, 4, 7, 12].forEach((step, i) => voice(hz(72 + step + Math.min(5, Math.floor(count / 5))), .2, 'sine', .08, i * .055));
    }
    function finish({record = false, grand = false, prize = false} = {}) {
        setState('result');
        const notes = grand ? [72, 76, 79, 84, 88, 91, 96] : record ? [72, 76, 79, 84, 88] : prize ? [72, 76, 79, 84] : [67, 72, 76, 79];
        notes.forEach((note, i) => voice(hz(note), .42, 'triangle', grand ? .17 : .12, i * .14));
        if (grand) [0, .45, .9].forEach(delay => voice(hz(96), .6, 'sine', .11, delay));
    }
    function visitor(kind, message) {
        if (!context || context.state !== 'running') return;
        // A quiet bell introduces the visitor; the character's voice carries the line.
        voice(kind === 'santa' ? 988 : 1175, .17, 'sine', .035);
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance || window.speechSynthesis.speaking) return;
        const spoken = new SpeechSynthesisUtterance(message);
        const spanish = window.speechSynthesis.getVoices().filter(voice => voice.lang.toLowerCase().startsWith('es'));
        const preferred = kind === 'santa'
            ? [/^Eddy.*México/i, /^Grandpa.*México/i, /^Eddy/i, /Paulina/i]
            : [/^Flo.*México/i, /^Reed.*México/i, /^Flo/i, /Paulina/i];
        const selected = preferred.map(pattern => spanish.find(voice => pattern.test(voice.name))).find(Boolean)
            || spanish.find(voice => voice.lang.toLowerCase() === 'es-mx') || spanish[0];
        if (selected) spoken.voice = selected;
        spoken.lang = selected?.lang || 'es-MX';
        spoken.rate = kind === 'santa' ? .98 : 1.04;
        spoken.pitch = kind === 'santa' ? .94 : 1.07;
        spoken.volume = .96;
        const restoreMusic = () => {
            if (musicGain) musicGain.gain.setTargetAtTime(enabled ? .25 : .001, context.currentTime, .25);
        };
        spoken.onstart = () => {
            if (musicGain) musicGain.gain.setTargetAtTime(.075, context.currentTime, .12);
        };
        spoken.onend = restoreMusic;
        spoken.onerror = restoreMusic;
        window.speechSynthesis.speak(spoken);
    }
    return { unlock, setEnabled, setState, rescue, danger, countdown, photoShutter, go, frenzy: frenzyCue, power: activate, combo, finish, visitor };
})();
