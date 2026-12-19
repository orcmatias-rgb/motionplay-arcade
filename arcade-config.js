// Change these values for the event; no build step is required.
const MotionPlayConfig = Object.freeze({
    durationSeconds: 90,
    frenzySeconds: 10,
    frenzyWarningSeconds: 2.5,
    frenzySpawnMultiplier: 3,
    frenzyMaxObjects: 18,
    backdropIntervalSeconds: 15,
    coalPenalty: 20,
    donMusgoPenalty: 100,
    spawnIntervalMs: 1250,
    minimumSpawnIntervalMs: 650,
    negativeChance: 0.16,
    donMusgoShare: 0.4,
    powerChance: 0.08,
    streakStep: 5,
    streakMaxMultiplier: 4,
    slowSeconds: 3,
    slowRecoveryMs: 600,
    curseSeconds: 2,
    photoCountdownSeconds: 5,
    speedSeconds: 6,
    rudolphSeconds: 8,
    // Set prize thresholds for the event; null disables that prize announcement.
    prizeThresholds: { bronze: null, silver: null, gold: null, grand: null },
    galleryIdleSeconds: 60,
    hitRadiusPixels: 49,
    minimumSwipeDistancePixels: 6,
    handLockGraceMs: 1200,
    maxHandJump: 0.45
});
if (typeof module !== 'undefined') module.exports = MotionPlayConfig;
