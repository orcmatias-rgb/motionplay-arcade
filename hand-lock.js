// Keep one player's hand while MediaPipe briefly loses sight of it.
const HandLock = (() => {
    let active = null;
    let lastSeen = 0;

    function reset() { active = null; lastSeen = 0; }

    function select(results, now, options = {}) {
        const grace = options.graceMs ?? 1200;
        const jump = options.maxJump ?? .45;
        const landmarks = results.multiHandLandmarks?.[0];
        if (!landmarks) {
            if (active && now - lastSeen < grace) return { state: 'waiting' };
            reset();
            return { state: 'searching' };
        }
        const handedness = results.multiHandedness?.[0];
        const label = handedness?.score >= .75 ? handedness.label : null;
        const wrist = landmarks[0];
        if (active && now - lastSeen < grace) {
            const changedSide = active.label && label && active.label !== label;
            const movedAway = Math.hypot(wrist.x - active.x, wrist.y - active.y) > jump;
            if (changedSide || movedAway) return { state: 'waiting' };
        }
        active = { x: wrist.x, y: wrist.y, label: label || active?.label || null };
        lastSeen = now;
        return { state: 'active', landmarks };
    }

    return { reset, select };
})();

if (typeof module !== 'undefined') module.exports = HandLock;
