// Pure gameplay calculations shared by the browser and lightweight checks.
const ArcadeLogic = (() => {
    const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
    const durationMs = 90000;

    function secondsRemaining(startTime, now, lengthMs = durationMs) {
        return Math.max(0, Math.ceil((lengthMs - (now - startTime)) / 1000));
    }

    function frenzyPhase(startTime, now, config) {
        const elapsed = now - startTime;
        const duration = config.durationSeconds * 1000;
        const frenzy = config.frenzySeconds * 1000;
        const warning = config.frenzyWarningSeconds * 1000;
        const midpoint = duration / 2;
        if (elapsed >= duration - frenzy && elapsed < duration) return 'final';
        if (elapsed >= duration - frenzy - warning && elapsed < duration - frenzy) return 'warning-final';
        if (elapsed >= midpoint && elapsed < midpoint + frenzy) return 'mid';
        if (elapsed >= midpoint - warning && elapsed < midpoint) return 'warning-mid';
        return '';
    }

    function segmentDistance(point, start, end) {
        const dx = end.x - start.x, dy = end.y - start.y;
        const lengthSquared = dx * dx + dy * dy;
        const t = lengthSquared ? clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared, 0, 1) : 0;
        return Math.hypot(point.x - (start.x + dx * t), point.y - (start.y + dy * t));
    }

    // Preserve each camera movement even when several samples arrive before a render frame.
    function swipeSegments(samples, anchor, width, height, minimumDistance, maxGapMs = 250) {
        const segments = [];
        for (const sample of samples) {
            if (!anchor || sample.at - anchor.at > maxGapMs) {
                anchor = sample;
                continue;
            }
            const start = { x: anchor.x * width, y: anchor.y * height };
            const end = { x: sample.x * width, y: sample.y * height };
            if (Math.hypot(end.x - start.x, end.y - start.y) < minimumDistance) continue;
            segments.push({ start, end });
            anchor = sample;
        }
        return { segments, anchor };
    }

    function launch(view, random = Math.random) {
        const gravity = 8;
        const spawnY = -view.height / 2 - 1.5;
        const edge = Math.max(3, view.width * .08);
        const startX = (random() - .5) * (view.width - edge * 2);
        const apexY = -view.height / 2 + view.height * (.46 + random() * .34);
        const apexX = clamp(startX + (random() - .5) * Math.min(14, view.width * .32), -view.width / 2 + edge, view.width / 2 - edge);
        const vy = Math.sqrt(2 * gravity * (apexY - spawnY));
        return { x: startX, y: spawnY, vx: (apexX - startX) / (vy / gravity), vy, apexY, apexX };
    }

    function motionScale(now, slowUntil, recoveryMs = 600) {
        if (now < slowUntil) return .3;
        if (slowUntil > 0 && now < slowUntil + recoveryMs) return .3 + .7 * (now - slowUntil) / recoveryMs;
        return 1;
    }

    function launchInterval(baseMs, frenzyActive, motionScale, frenzyMultiplier) {
        return baseMs / (frenzyActive ? frenzyMultiplier : 1) / motionScale;
    }

    function streakMultiplier(hits, config) {
        return Math.min(config.streakMaxMultiplier, 1 + Math.floor(hits / config.streakStep));
    }

    function chooseObjectIndex(config, random = Math.random, negativeOnly = false) {
        if (negativeOnly) return random() < config.donMusgoShare ? 7 : 6;
        const roll = random();
        if (roll < config.negativeChance) return random() < config.donMusgoShare ? 7 : 6;
        if (roll < config.negativeChance + config.powerChance) return 8 + Math.floor(random() * 6);
        return Math.floor(random() * 6);
    }

    return { durationMs, secondsRemaining, frenzyPhase, segmentDistance, swipeSegments, launch, launchInterval, chooseObjectIndex, motionScale, streakMultiplier };
})();

if (typeof module !== 'undefined') module.exports = ArcadeLogic;
