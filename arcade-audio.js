// Original, synthesized Christmas score and effects. No external audio files.
const ArcadeAudio = (() => {
    let context, master, musicGain, mode = 'menu', power = '', remaining = 90, frenzy = false;
    let beat = 0, nextBeat = 0, timer, tempo = 94, enabled = false;
    const audioProfile = { totalMs: 0, calls: 0 };
    const profileEnabled = new URLSearchParams(window.location.search).has('perf');
    // Four original short themes in C major. Each plays for two phrases before rotating.
    const tracks = [
        { name: 'Taller brillante', melody: [76,79,81,79,76,72,74,0, 76,79,84,81,79,76,74,0, 77,81,84,81,77,74,76,0, 79,81,79,76,74,72,76,0], bass: [48,48,53,48,50,50,55,48], chords: [[60,64,67],[60,64,67],[65,69,72],[60,64,67],[62,65,69],[62,65,69],[67,71,74],[60,64,67]], wave:'sine' },
        { name: 'Trineo eléctrico', melody: [79,0,79,76,84,0,81,79, 77,0,77,74,81,0,79,77, 76,79,84,0,83,79,76,0, 74,77,81,0,79,76,72,0], bass: [48,55,53,50,48,55,50,48], chords: [[60,64,67],[67,71,74],[65,69,72],[62,65,69],[60,64,67],[67,71,74],[62,65,69],[60,64,67]], wave:'triangle' },
        { name: 'Nieve luminosa', melody: [72,76,79,0,81,79,76,0, 74,77,81,0,79,77,74,0, 76,79,83,0,84,83,79,0, 77,76,74,72,76,79,72,0], bass: [53,53,48,48,57,57,55,48], chords: [[65,69,72],[65,69,72],[60,64,67],[60,64,67],[69,72,76],[69,72,76],[67,71,74],[60,64,67]], wave:'sine' },
        { name: 'Fiesta de regalos', melody: [84,81,79,76,79,81,84,0, 83,79,76,74,76,79,83,0, 81,77,74,77,81,84,81,0, 79,76,72,74,76,79,84,0], bass: [48,53,50,55,48,53,55,48], chords: [[60,64,67],[65,69,72],[62,65,69],[67,71,74],[60,64,67],[65,69,72],[67,71,74],[60,64,67]], wave:'triangle' }
    ];
    const hz = midi => 440 * 2 ** ((midi - 69) / 12);
    function unlock() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        context ||= new AudioContextClass();
        if (!master) {
            master = context.createGain(); master.gain.value = .68;
            musicGain = context.createGain(); musicGain.gain.value = .25;
            const limiter = context.createDynamicsCompressor();
            limiter.threshold.value = -18;
            limiter.ratio.value = 4;
            musicGain.connect(master); master.connect(limiter).connect(context.destination);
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
        const started = profileEnabled ? performance.now() : 0;
        tempo += (targetTempo() - tempo) * .13;
        const now = context.currentTime;
        if (nextBeat < now - .2) nextBeat = now + .03;
        while (nextBeat < now + .16) {
            const seconds = 60 / tempo / 2;
            const track = tracks[Math.floor(beat / 64) % tracks.length];
            const phraseBeat = beat % 64;
            const note = track.melody[phraseBeat % track.melody.length];
            if (note) voice(hz(note), seconds * .78, track.wave, mode === 'menu' ? .105 : .13, 0, hz(note), musicGain, nextBeat);
            if (phraseBeat % 4 === 0) {
                const section = Math.floor(phraseBeat / 4) % track.bass.length;
                voice(hz(track.bass[section]), seconds * 2.3, 'triangle', .115, 0, hz(track.bass[section]), musicGain, nextBeat);
                track.chords[section].forEach(chordNote => voice(hz(chordNote), seconds * 3.3, 'sine', mode === 'menu' ? .025 : .035, 0, hz(chordNote), musicGain, nextBeat));
            }
            if (beat % 2 === 1) voice(1300, .035, 'sine', .023, 0, 900, musicGain, nextBeat);
            if (mode === 'game' && beat % 4 === 2) voice(hz(track.chords[Math.floor(phraseBeat / 4) % track.chords.length][1] + 12), .15, 'triangle', .045, 0, hz(track.chords[Math.floor(phraseBeat / 4) % track.chords.length][1] + 12), musicGain, nextBeat);
            if (mode === 'game' && remaining <= 15 && beat % 2 === 0) voice(1600, .08, 'triangle', .05, 0, 1800, musicGain, nextBeat);
            beat++; nextBeat += seconds;
        }
        if (profileEnabled) { audioProfile.totalMs += performance.now() - started; audioProfile.calls++; }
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
        const cues = {
            slow: { notes:[1100, 760, 440], wave:'sine', duration:.38, glide:.55 },
            santa: { notes:[660, 880, 990, 1320], wave:'triangle', duration:.24, glide:1.12 },
            rudolph: { notes:[523, 784, 1047, 1568], wave:'sine', duration:.19, glide:1.24 },
            speed: { notes:[500, 760, 1140, 1700], wave:'triangle', duration:.18, glide:1.35 },
            guardian: { notes:[698, 1047, 1397, 2093], wave:'sine', duration:.32, glide:1.08 },
            curse: { notes:[740, 523, 370, 185], wave:'sawtooth', duration:.31, glide:.68 }
        };
        const cue = cues[kind];
        if (!cue) return;
        cue.notes.forEach((note, i) => voice(note, cue.duration, cue.wave, kind === 'curse' ? .09 : .115, i * .08, note * cue.glide));
        if (kind === 'guardian') voice(2093, .48, 'sine', .07, .3, 2637);
        if (kind === 'curse') voice(95, .5, 'triangle', .11, .08, 45);
    }
    function combo(count) {
        [0, 4, 7, 12].forEach((step, i) => voice(hz(72 + step + Math.min(5, Math.floor(count / 5))), .2, 'sine', .08, i * .055));
    }
    function comboBreak() {
        voice(660, .16, 'triangle', .10, 0, 420);
        voice(440, .22, 'sawtooth', .075, .12, 220);
        voice(220, .28, 'triangle', .075, .26, 110);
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
        const spanish = window.speechSynthesis.getVoices().filter(item => item.lang.toLowerCase().startsWith('es') && !/eddy|flo|grandpa|grandma|reed|rocko|sandy|shelley/i.test(item.name));
        const selected = spanish.find(item => /google|siri|enhanced|premium/i.test(item.name))
            || spanish.find(item => item.lang.toLowerCase() === 'es-cl')
            || spanish.find(item => /paulina|mónica/i.test(item.name))
            || spanish[0];
        // A short character cue is preferable to a novelty voice when no clear Spanish voice exists.
        if (!selected) return;
        spoken.voice = selected;
        spoken.lang = selected.lang;
        spoken.rate = 1;
        spoken.pitch = 1;
        spoken.volume = .82;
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
    function performanceStats() {
        const averageMs = audioProfile.totalMs / Math.max(1, audioProfile.calls);
        audioProfile.totalMs = 0; audioProfile.calls = 0;
        return { averageMs };
    }
    return { unlock, setEnabled, setState, rescue, danger, countdown, photoShutter, go, frenzy: frenzyCue, power: activate, combo, comboBreak, finish, visitor, trackNames: tracks.map(track => track.name), performance: performanceStats };
})();
