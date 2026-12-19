// Game state
const gameState = {
    score: 0,
    missed: 0,
    isGameActive: false,
    fruits: [],
    particles: [],
    lastFrameTime: 0,
    spawnInterval: MotionPlayConfig.spawnIntervalMs,
    lastSpawnTime: 0,
    handLandmarks: null,
    fingerTip: { x: 0, y: 0, z: 0 },
    prevFingerTip: null,
    pendingHandSamples: [],
    swipeAnchor: null,
    startTime: 0,
    captureTime: 0,
    photoCaptured: false,
    spontaneousPhoto: null,
    posedPhoto: null,
    isPhotoPhase: false,
    photoCountdownTimer: null,
    gallerySavePromise: null,
    gallerySyncPromise: null,
    galleryTimer: null,
    galleryRotation: null,
    galleryPhotoRotation: null,
    galleryRefreshTimer: null,
    galleryGeneration: 0,
    galleryShotPhase: 0,
    visitorTimer: null,
    visitorHideTimer: null,
    slowUntil: 0,
    speedUntil: 0,
    rudolphUntil: 0,
    curseUntil: 0,
    combo: 0,
    lastHitTime: 0,
    powerMessageUntil: 0,
    hadTimedPower: false,
    bladeTrails: [],
    cameraWidth: 0,
    cameraHeight: 0,
    // Add default values for difficulty parameters
    defaultSpawnInterval: MotionPlayConfig.spawnIntervalMs,
    // Add spawn range parameters
    // Add frame counter for hand landmark drawing
    frameCount: 0,
    isCountingDown: false,
    frenzyPhase: '',
};

// DOM elements
const videoElement = document.getElementById('video');
const gameCanvas = document.getElementById('game-canvas');
const handCanvas = document.getElementById('hand-canvas');
const handCtx = handCanvas.getContext('2d');
const scoreElement = document.getElementById('score');
const streakStatus = document.getElementById('streak-status');
const comboBanner = document.getElementById('combo-banner');
let comboBannerTimer;
const timerElement = document.getElementById('timer');
const handStatusElement = document.getElementById('hand-status');
const handPointerElement = document.getElementById('hand-pointer');
const finalPhotoElement = document.getElementById('final-photo');
const finalPhotoFrame = document.getElementById('final-photo-frame');
const posedPhotoElement = document.getElementById('posed-photo');
const posedPhotoFrame = document.getElementById('posed-photo-frame');
const photoStage = document.getElementById('photo-stage');
const photoStageCount = document.getElementById('photo-stage-count');
const photoStageHint = document.getElementById('photo-stage-hint');
const photoSnapshot = document.getElementById('photo-snapshot');
const startScreen = document.getElementById('start-screen');
const startButton = document.getElementById('start-button');
const gameOverScreen = document.getElementById('game-over');
const restartButton = document.getElementById('restart-button');
const finalScoreElement = document.getElementById('final-score');
const loadingScreen = document.getElementById('loading');
const countdownScreen = document.getElementById('countdown');
const powerBanner = document.getElementById('power-banner');
const powerTimers = document.getElementById('power-timers');
const frenzyBanner = document.getElementById('frenzy-banner');
const fullscreenButton = document.getElementById('fullscreen-button');
const gameContainer = document.getElementById('game-container');
const soundButton = document.getElementById('sound-button');
const resultAward = document.getElementById('result-award');
let audioPreference = null;
const galleryScreen = document.getElementById('gallery-screen');
const galleryPhotos = document.getElementById('gallery-photos');
const galleryAllPanel = document.getElementById('gallery-all-panel');
const galleryAllGrid = document.getElementById('gallery-all-grid');
let galleryAllPhotos = [];
let galleryPage = 0;
let galleryPageRender = 0;
const galleryPageSize = 6;
const visitorElf = document.querySelector('.visitor-elf');
const visitorSanta = document.querySelector('.visitor-santa');
const visitorMessage = document.getElementById('visitor-message');
let nextVisitorKind = Math.random() < .5 ? 'elf' : 'santa';
const lastVisitorLine = { santa: -1, elf: -1 };
const backdropScenes = [
    'workshop-scene.jpg',
    'scene-reindeer-stable.jpg',
    'scene-fireplace.jpg',
    'scene-toy-shop.jpg',
    'scene-sleigh-hangar.jpg',
    'scene-christmas-greenhouse.jpg'
];
const backdropLayers = [...document.querySelectorAll('#background .backdrop-layer')];
const backdropLoads = new Map();
let backdropIndex = 0;
let backdropVisibleLayer = 0;
let backdropTimer = null;
let backdropGeneration = 0;

function preloadBackdrop(index) {
    if (index >= backdropScenes.length) return Promise.resolve(false);
    if (!backdropLoads.has(index)) {
        backdropLoads.set(index, new Promise(resolve => {
            const image = new Image();
            image.onload = () => resolve(true);
            image.onerror = () => resolve(false);
            image.src = backdropScenes[index];
        }));
    }
    return backdropLoads.get(index);
}

function stopBackdropRotation() {
    clearTimeout(backdropTimer);
    backdropTimer = null;
    backdropGeneration++;
}

function startBackdropRotation() {
    stopBackdropRotation();
    backdropIndex = 0;
    backdropVisibleLayer = 0;
    backdropLayers.forEach((layer, index) => {
        layer.style.backgroundImage = `url('${backdropScenes[0]}')`;
        layer.classList.toggle('is-visible', index === 0);
    });
    void preloadBackdrop(1);
    scheduleBackdropChange(backdropGeneration);
}

function scheduleBackdropChange(generation) {
    if (backdropIndex + 1 >= backdropScenes.length || !gameState.isGameActive) return;
    backdropTimer = setTimeout(() => { void changeBackdrop(generation); }, MotionPlayConfig.backdropIntervalSeconds * 1000);
}

async function changeBackdrop(generation) {
    const nextIndex = backdropIndex + 1;
    const loaded = await preloadBackdrop(nextIndex);
    if (generation !== backdropGeneration || !gameState.isGameActive) return;
    backdropIndex = nextIndex;
    if (loaded) {
        const nextLayer = 1 - backdropVisibleLayer;
        backdropLayers[nextLayer].style.backgroundImage = `url('${backdropScenes[nextIndex]}')`;
        backdropLayers[nextLayer].classList.add('is-visible');
        backdropLayers[backdropVisibleLayer].classList.remove('is-visible');
        backdropVisibleLayer = nextLayer;
    } else {
        console.warn('No se pudo cargar el escenario', backdropScenes[nextIndex]);
    }
    void preloadBackdrop(nextIndex + 1);
    scheduleBackdropChange(generation);
}

function clearVisitors() {
    clearTimeout(gameState.visitorTimer);
    clearTimeout(gameState.visitorHideTimer);
    visitorElf.classList.remove('active');
    visitorSanta.classList.remove('active');
    visitorMessage.className = '';
    visitorMessage.textContent = '';
}

function queueVisitor(delay = 6000 + Math.random() * 4000) {
    gameState.visitorTimer = setTimeout(() => {
        if (!gameState.isGameActive) return;
        const kind = nextVisitorKind;
        nextVisitorKind = kind === 'elf' ? 'santa' : 'elf';
        const line = VisitorDialogue.pick(kind, lastVisitorLine[kind]);
        lastVisitorLine[kind] = line.index;
        visitorElf.classList.toggle('active', kind === 'elf');
        visitorSanta.classList.toggle('active', kind === 'santa');
        visitorMessage.textContent = line.display;
        visitorMessage.className = `visible ${kind}`;
        ArcadeAudio.visitor(kind, line.spoken);
        gameState.visitorHideTimer = setTimeout(() => {
            visitorElf.classList.remove('active');
            visitorSanta.classList.remove('active');
            visitorMessage.className = '';
            queueVisitor(11000 + Math.random() * 7000);
        }, 4500);
    }, delay);
}

function visibleGameSize() {
    if (!cachedGameView) {
        const height = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        cachedGameView = { width: height * camera.aspect, height };
    }
    return cachedGameView;
}
let cachedGameView = null;

// Three.js setup
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ canvas: gameCanvas, alpha: true, antialias: false });

// Set pixel ratio based on device
if (isMobileDevice()) {
    // Use a lower pixel ratio for mobile devices (0.5 or 0.75 of the device pixel ratio)
    const lowerRatio = Math.min(0.5, window.devicePixelRatio * 0.5);
    renderer.setPixelRatio(lowerRatio);
    console.log("Mobile device detected, using pixel ratio:", lowerRatio);
} else {
    // On desktop, we can use the full pixel ratio or cap it for consistency
    const desktopRatio = Math.min(window.devicePixelRatio, 1.25);
    renderer.setPixelRatio(desktopRatio);
    console.log("Desktop device detected, using pixel ratio:", desktopRatio);
}

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 0.2);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(0, 10, 10);
scene.add(directionalLight);
const warmFill = new THREE.DirectionalLight(0xffc978, .35);
warmFill.position.set(-7, 4, 6);
scene.add(warmFill);
const coolRim = new THREE.DirectionalLight(0xa7dcff, .22);
coolRim.position.set(6, -2, -4);
scene.add(coolRim);
const particleGeometry = new THREE.OctahedronGeometry(1, 0);
const particleCapacity = 160;
const particleMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
const particleMesh = new THREE.InstancedMesh(particleGeometry, particleMaterial, particleCapacity);
particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
particleMesh.frustumCulled = false;
particleMesh.count = 0;
scene.add(particleMesh);
const particleTransform = new THREE.Object3D();
const particleColorSlots = [];
// Add ?perf=1 locally to report the cost of each part of a real camera session.
const profileEnabled = new URLSearchParams(location.search).has('perf');
const profile = { frames: 0, started: performance.now(), frameTimes: [], handMs: 0, handCalls: 0,
    spawnMs: 0, updateMs: 0, collisionMs: 0, renderMs: 0, uiMs: 0, maxObjects: 0, maxParticles: 0 };
function reportProfile(now) {
    if (!profileEnabled || now - profile.started < 5000) return;
    const elapsed = (now - profile.started) / 1000;
    const sorted = profile.frameTimes.sort((a, b) => a - b);
    const p95 = sorted[Math.floor(sorted.length * .95)] || 0;
    console.table({ fps: +(profile.frames / elapsed).toFixed(1), frameP95ms: +p95.toFixed(1),
        handAvgMs: +(profile.handMs / Math.max(1, profile.handCalls)).toFixed(1),
        spawnAvgMs: +(profile.spawnMs / Math.max(1, profile.frames)).toFixed(2),
        updateAvgMs: +(profile.updateMs / Math.max(1, profile.frames)).toFixed(2),
        collisionAvgMs: +(profile.collisionMs / Math.max(1, profile.frames)).toFixed(2),
        renderAvgMs: +(profile.renderMs / Math.max(1, profile.frames)).toFixed(2),
        uiAvgMs: +(profile.uiMs / Math.max(1, profile.frames)).toFixed(2),
        audioScheduleAvgMs: +ArcadeAudio.performance().averageMs.toFixed(2),
        maxObjects: profile.maxObjects, maxParticles: profile.maxParticles, drawCalls: renderer.info.render.calls });
    Object.assign(profile, { frames: 0, started: now, frameTimes: [], handMs: 0, handCalls: 0,
        spawnMs: 0, updateMs: 0, collisionMs: 0, renderMs: 0, uiMs: 0, maxObjects: 0, maxParticles: 0 });
}

// Camera position
camera.position.z = 20;

function isMobileDevice() {
    const userAgent = navigator.userAgent || navigator.vendor || window.opera;
    
    // Regular expressions to check for iOS and Android
    const isIOS = /iPad|iPhone|iPod/.test(userAgent) && !window.MSStream;
    const isAndroid = /android/i.test(userAgent);
    
    return isIOS || isAndroid;
}

// Object meshes are built locally in christmas-objects.js.

// MediaPipe Hands setup
let hands;
let lastIdleHandFrame = 0;

async function setupHandTracking() {
    hands = new Hands({
        locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }
    });
    
    hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
    });
    
    hands.onResults(onHandResults);

    // Set default dimensions
    let width = 640;
    let height = 360;
    
    // Check if on mobile and reduce dimensions by 50% if true
    if (isMobileDevice()) {
        width = width * 0.5; // 320
        height = height * 0.5; // 180
    }
    
    const camera = new Camera(videoElement, {
        onFrame: async () => {
            if (document.hidden) return;
            if (!gameState.isGameActive && !gameState.isCountingDown) {
                const now = performance.now();
                if (now - lastIdleHandFrame < 80) return;
                lastIdleHandFrame = now;
            }
            const handStart = profileEnabled ? performance.now() : 0;
            await hands.send({image: videoElement});
            if (profileEnabled) { profile.handMs += performance.now() - handStart; profile.handCalls++; }
        },
        width: width,
        height: height,
    });
    
    camera.start();
}

// Handle hand tracking results
function onHandResults(results) {
    handCtx.clearRect(0, 0, handCanvas.width, handCanvas.height);
    const tracked = gameState.isGameActive || gameState.isCountingDown
        ? HandLock.select(results, performance.now(), { graceMs: MotionPlayConfig.handLockGraceMs, maxJump: MotionPlayConfig.maxHandJump })
        : { state: results.multiHandLandmarks?.length ? 'active' : 'searching', landmarks: results.multiHandLandmarks?.[0] };

    if (tracked.state === 'active') {
        const hadHand = Boolean(gameState.handLandmarks);
        gameState.handLandmarks = tracked.landmarks;
        
        drawHandLandmarks(tracked.landmarks);
        
        // Always track index finger tip for gameplay (landmark 8)
        const indexTip = gameState.handLandmarks[8];
        gameState.prevFingerTip = hadHand ? { ...gameState.fingerTip } : null;
        gameState.fingerTip = {
            x: Math.max(0, Math.min(1, 1 - indexTip.x)),  // Mirror the x coordinate
            y: Math.max(0, Math.min(1, indexTip.y)),
            z: indexTip.z
        };
        if (gameState.isGameActive) {
            // A bounded queue avoids losing fast turns when rendering briefly slows down.
            if (gameState.pendingHandSamples.length >= 12) {
                gameState.pendingHandSamples.length = 0;
                gameState.swipeAnchor = null;
            }
            gameState.pendingHandSamples.push({ ...gameState.fingerTip, at: performance.now() });
        }
        handStatusElement.textContent = 'MANO DETECTADA';
        handStatusElement.classList.add('detected');
        handPointerElement.style.display = 'block';
        handPointerElement.style.left = `${gameState.fingerTip.x * 100}%`;
        handPointerElement.style.top = `${gameState.fingerTip.y * 100}%`;
        
        // Create blade trail effect when significant movement is detected
        // This should run every frame for smooth gameplay
        const moveThreshold = 0.008;
        const distance = gameState.prevFingerTip && Math.sqrt(
            Math.pow(gameState.fingerTip.x - gameState.prevFingerTip.x, 2) +
            Math.pow(gameState.fingerTip.y - gameState.prevFingerTip.y, 2)
        );
        
        if (distance > moveThreshold && gameState.isGameActive) {
            createBladeTrail(
                gameState.fingerTip.x * gameContainer.clientWidth,
                gameState.fingerTip.y * gameContainer.clientHeight,
                gameState.prevFingerTip.x * gameContainer.clientWidth,
                gameState.prevFingerTip.y * gameContainer.clientHeight
            );
        }
    } else {
        gameState.handLandmarks = null;
        gameState.prevFingerTip = null;
        gameState.pendingHandSamples.length = 0;
        gameState.swipeAnchor = null;
        handStatusElement.textContent = tracked.state === 'waiting' ? 'ESPERANDO TU MANO' : 'BUSCANDO MANO';
        handStatusElement.classList.remove('detected');
        handPointerElement.style.display = 'none';
    }
    
    // Increment frame counter
    gameState.frameCount++;
}

// Draw hand landmarks
const handConnections = [
    [0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],
    [0,9],[9,10],[10,11],[11,12],[0,13],[13,14],[14,15],[15,16],
    [0,17],[17,18],[18,19],[19,20],[5,9],[9,13],[13,17]
];
function drawHandLandmarks(landmarks) {
    const canvasWidth = handCanvas.width;
    const canvasHeight = handCanvas.height;
    handCtx.lineWidth = 3;
    handCtx.strokeStyle = 'rgba(255, 221, 139, 0.9)';
    handCtx.beginPath();
    for (const [i, j] of handConnections) {
        handCtx.moveTo((1 - landmarks[i].x) * canvasWidth, landmarks[i].y * canvasHeight);
        handCtx.lineTo((1 - landmarks[j].x) * canvasWidth, landmarks[j].y * canvasHeight);
    }
    handCtx.stroke();
    const indexTip = landmarks[8];
    handCtx.fillStyle = 'rgba(255, 236, 173, 0.95)';
    handCtx.beginPath();
    handCtx.arc((1 - indexTip.x) * canvasWidth, indexTip.y * canvasHeight, 6, 0, 2 * Math.PI);
    handCtx.fill();
}

function createBladeTrail(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx);
    
    const trail = document.createElement('div');
    trail.className = 'blade-trail';
    trail.style.width = `${length}px`;
    trail.style.left = `${x1}px`;
    trail.style.top = `${y1}px`;
    trail.style.transform = `rotate(${angle}rad)`;
    
    gameContainer.appendChild(trail);
    const entry = { element: trail };
    gameState.bladeTrails.push(entry);
    const removeTrail = () => {
        trail.remove();
        const index = gameState.bladeTrails.indexOf(entry);
        if (index !== -1) gameState.bladeTrails.splice(index, 1);
    };
    trail.addEventListener('animationend', removeTrail, { once: true });
    setTimeout(removeTrail, 450); // Also retire trails if animations are paused.
    if (gameState.bladeTrails.length > 18) gameState.bladeTrails.shift().element.remove();
}

// Spawn a new fruit
function spawnObject() {
    spawnFruit();
}

function spawnFruit() {
    const choices = ChristmasObjects.types;
    const objectType = choices[ArcadeLogic.chooseObjectIndex(MotionPlayConfig, Math.random, performance.now() < gameState.curseUntil)];
    const fruit = objectType.make();
    const launch = ArcadeLogic.launch(visibleGameSize());
    fruit.position.x = launch.x;
    fruit.position.y = launch.y;
    fruit.position.z = 0;
    
    // Give the fruit a random velocity
    const velocity = {
        x: launch.vx,
        y: launch.vy,
        z: 0,
        rotationX: (Math.random() - .5) * (objectType.power ? .35 : .85),
        rotationY: (Math.random() - .5) * (objectType.power ? .45 : 1.1),
        rotationZ: (Math.random() - .5) * .9
    };
    
    const fruitObject = {
        mesh: fruit,
        velocity: velocity,
        sliced: false,
        type: objectType
    };
    
    gameState.fruits.push(fruitObject);
    scene.add(fruit);
}

// Update game objects
function updateObjects(deltaTime) {
    const bottom = -visibleGameSize().height / 2 - 3;
    let visible = 0;
    for (const fruit of gameState.fruits) {
        if (fruit.sliced) continue;
        // Apply gravity
        fruit.velocity.y -= 8.0 * deltaTime; // Reduced from 9.8 to 8.0 (less gravity)
        
        // Update position
        fruit.mesh.position.x += fruit.velocity.x * deltaTime;
        fruit.mesh.position.y += fruit.velocity.y * deltaTime;
        fruit.mesh.position.z += fruit.velocity.z * deltaTime;
        
        // Update rotation
        fruit.mesh.rotation.x += fruit.velocity.rotationX * deltaTime;
        fruit.mesh.rotation.y += fruit.velocity.rotationY * deltaTime;
        fruit.mesh.rotation.z += fruit.velocity.rotationZ * deltaTime;
        
        // Check if fruit is out of screen
        if (fruit.mesh.position.y < bottom) {
            if (!fruit.sliced && !fruit.type.negative) {
                gameState.missed++;
            }
            
            removeGameObject(fruit.mesh);
            continue;
        }
        gameState.fruits[visible++] = fruit;
    }
    gameState.fruits.length = visible;
}

// Update explosion particles
function updateParticles(deltaTime) {
    const now = performance.now();
    let visible = 0;
    let colorsChanged = false;
    for (const particle of gameState.particles) {
        const age = now - particle.createTime;
        if (age > particle.lifetime) continue;
        // Apply gravity
        particle.velocity.y -= 9.8 * deltaTime;
        particle.position.x += particle.velocity.x * deltaTime;
        particle.position.y += particle.velocity.y * deltaTime;
        particle.position.z += particle.velocity.z * deltaTime;
        particle.rotation += particle.velocity.rotationZ * deltaTime * 60;
        particleTransform.position.set(particle.position.x, particle.position.y, particle.position.z);
        particleTransform.rotation.set(0, 0, particle.rotation);
        particleTransform.scale.setScalar(particle.size * Math.max(.05, 1 - age / particle.lifetime));
        particleTransform.updateMatrix();
        particleMesh.setMatrixAt(visible, particleTransform.matrix);
        if (particleColorSlots[visible] !== particle.color) {
            particleMesh.setColorAt(visible, particle.color);
            particleColorSlots[visible] = particle.color;
            colorsChanged = true;
        }
        gameState.particles[visible++] = particle;
    }
    gameState.particles.length = visible;
    particleMesh.count = visible;
    if (visible) {
        particleMesh.instanceMatrix.needsUpdate = true;
        if (colorsChanged) particleMesh.instanceColor.needsUpdate = true;
    }
}

// Check collisions between hand and objects
function checkCollisions() {
    if (!gameState.handLandmarks || !gameState.pendingHandSamples.length) return;
    const now = performance.now();
    const width = gameContainer.clientWidth, height = gameContainer.clientHeight;
    const speed = now < gameState.speedUntil;
    const { segments, anchor } = ArcadeLogic.swipeSegments(
        gameState.pendingHandSamples, gameState.swipeAnchor, width, height,
        MotionPlayConfig.minimumSwipeDistancePixels * (speed ? .5 : 1)
    );
    gameState.pendingHandSamples.length = 0;
    gameState.swipeAnchor = anchor;
    if (!segments.length) return;
    const view = visibleGameSize();
    gameState.fruits.forEach(fruit => {
        if (fruit.sliced) return;
        const point = {
            x: (fruit.mesh.position.x / view.width + .5) * width,
            y: (.5 - fruit.mesh.position.y / view.height) * height
        };
        if (segments.some(({ start, end }) => ArcadeLogic.segmentDistance(point, start, end) <= MotionPlayConfig.hitRadiusPixels * (speed ? 1.8 : 1))) sliceFruit(fruit);
    });
}

// Handle fruit slicing
function updateStreakStatus() {
    const hits = gameState.combo;
    const multiplier = ArcadeLogic.streakMultiplier(hits, MotionPlayConfig);
    const remaining = MotionPlayConfig.streakStep - hits % MotionPlayConfig.streakStep;
    streakStatus.innerHTML = `RACHA <strong>${hits}</strong> · ${multiplier > 1 ? `X${multiplier}` : `SIGUIENTE X2 EN ${remaining}`}${multiplier < MotionPlayConfig.streakMaxMultiplier && multiplier > 1 ? ` · SIGUIENTE EN ${remaining}` : ''}`;
    streakStatus.classList.toggle('active', multiplier > 1);
    if (multiplier > 1) {
        clearTimeout(comboBannerTimer);
        comboBanner.textContent = `COMBO X${multiplier}`;
        comboBanner.className = 'active';
    } else if (!comboBanner.classList.contains('broken')) {
        comboBanner.textContent = '';
        comboBanner.className = '';
    }
}

function breakCombo() {
    const wasActive = ArcadeLogic.streakMultiplier(gameState.combo, MotionPlayConfig) > 1;
    gameState.combo = 0;
    if (wasActive) {
        ArcadeAudio.comboBreak();
        clearTimeout(comboBannerTimer);
        comboBanner.textContent = '¡COMBO ROTO!';
        comboBanner.className = 'broken';
        comboBannerTimer = setTimeout(() => {
            comboBanner.textContent = '';
            comboBanner.className = '';
        }, 850);
    }
    updateStreakStatus();
}

function sliceFruit(fruit) {
    // Mark as sliced
    fruit.sliced = true;
    
    // Create explosion particles
    createFruitExplosion(fruit);
    if (fruit.type.power) {
        triggerPower(fruit.type.power);
        if (fruit.type.negative && fruit.type.power !== 'curse') breakCombo();
        showImpact(fruit, !!fruit.type.negative);
        removeGameObject(fruit.mesh);
        return;
    }
    
    // Rescue points and visible penalty for a hostile object.
    const positive = fruit.type.points > 0;
    if (positive) gameState.combo++;
    else breakCombo();
    const streak = ArcadeLogic.streakMultiplier(gameState.combo, MotionPlayConfig);
    const doubled = positive && performance.now() < gameState.rudolphUntil;
    const points = positive ? fruit.type.points * streak * (doubled ? 2 : 1) : fruit.type.points;
    gameState.score = Math.max(0, gameState.score + points);
    scoreElement.textContent = gameState.score;
    const notice = document.getElementById('hit-notice');
    notice.textContent = `${points > 0 ? '+' : ''}${points}${streak > 1 && positive ? ` · RACHA X${streak}` : ''}${doubled ? ' · RUDOLPH X2' : ''} · ${fruit.type.name}`;
    notice.classList.toggle('danger', !!fruit.type.negative);
    notice.classList.toggle('golden', doubled || (positive && streak > 1));
    notice.classList.remove('show');
    void notice.offsetWidth;
    notice.classList.add('show');
    if (fruit.type.negative) {
        updateStreakStatus();
        ArcadeAudio.danger(fruit.type.kind);
        showImpact(fruit, true, fruit.type.kind);
    } else {
        updateStreakStatus();
        ArcadeAudio.rescue(fruit.type.name, fruit.type.special, doubled);
        if (gameState.combo % MotionPlayConfig.streakStep === 0 && streak > 1 && gameState.combo <= MotionPlayConfig.streakStep * (MotionPlayConfig.streakMaxMultiplier - 1)) {
            ArcadeAudio.combo(gameState.combo);
        }
        showImpact(fruit, false);
    }
    
    // Remove the original fruit mesh from the scene
    removeGameObject(fruit.mesh);
}

function triggerPower(kind) {
    const now = performance.now();
    if (kind === 'slow') {
        gameState.slowUntil = now + MotionPlayConfig.slowSeconds * 1000;
        gameState.powerMessage = '❄ TIEMPO LENTO';
    } else if (kind === 'santa') {
        let rescued = 0;
        gameState.fruits.forEach(object => {
            if (object.sliced || object.type.negative || object.type.power) return;
            object.sliced = true;
            const points = object.type.points * ArcadeLogic.streakMultiplier(gameState.combo, MotionPlayConfig) * (now < gameState.rudolphUntil ? 2 : 1);
            gameState.score += points;
            createFruitExplosion(object);
            removeGameObject(object.mesh);
            rescued++;
        });
        scoreElement.textContent = gameState.score;
        gameState.powerMessage = `SANTA AL RESCATE · ${rescued} REGALOS`;
    } else if (kind === 'rudolph') {
        gameState.rudolphUntil = now + MotionPlayConfig.rudolphSeconds * 1000;
        gameState.powerMessage = 'RUDOLPH · PUNTOS x2';
    } else if (kind === 'speed') {
        gameState.speedUntil = now + MotionPlayConfig.speedSeconds * 1000;
        gameState.powerMessage = '⚡ VELOCIDAD X2';
    } else if (kind === 'guardian') {
        let removed = 0;
        gameState.fruits.forEach(object => {
            if (object.sliced || !['coal', 'musgo'].includes(object.type.kind)) return;
            object.sliced = true;
            createFruitExplosion(object);
            removeGameObject(object.mesh);
            removed++;
        });
        gameState.powerMessage = `✦ ESTRELLA GUARDIANA · ${removed} ENEMIGOS FUERA`;
    } else if (kind === 'curse') {
        gameState.curseUntil = now + MotionPlayConfig.curseSeconds * 1000;
        breakCombo();
        gameState.powerMessage = '⚠ ECLIPSE DE MUSGO · ¡SOLO ENEMIGOS!';
    }
    gameState.powerMessageUntil = now + 2200;
    ArcadeAudio.power(kind);
    const container = document.getElementById('game-container');
    container.classList.remove('power-burst');
    void container.offsetWidth;
    container.classList.add('power-burst');
    updatePowerBanner(now);
}

function updatePowerBanner(now) {
    const slow = now < gameState.slowUntil;
    const bonus = now < gameState.rudolphUntil;
    const speed = now < gameState.speedUntil;
    const curse = now < gameState.curseUntil;
    const container = document.getElementById('game-container');
    container.classList.toggle('slow-active', slow);
    container.classList.toggle('speed-active', speed);
    container.classList.toggle('double-active', bonus);
    container.classList.toggle('curse-active', curse);
    const powers = [];
    if (slow) powers.push(`❄ TIEMPO LENTO ${Math.ceil((gameState.slowUntil - now) / 1000)}s`);
    if (speed) powers.push(`⚡ VELOCIDAD X2 ${Math.ceil((gameState.speedUntil - now) / 1000)}s`);
    if (bonus) powers.push(`✦ PUNTOS X2 ${Math.ceil((gameState.rudolphUntil - now) / 1000)}s`);
    if (curse) powers.push(`⚠ SOLO ENEMIGOS ${Math.ceil((gameState.curseUntil - now) / 1000)}s`);
    if (!powers.length && gameState.hadTimedPower) {
        gameState.powerMessage = 'PODER FINALIZADO';
        gameState.powerMessageUntil = now + 1000;
    }
    gameState.hadTimedPower = powers.length > 0;
    const timerText = powers.join('   ·   ');
    if (powerTimers.textContent !== timerText) powerTimers.textContent = timerText;
    powerTimers.classList.toggle('visible', powers.length > 0);
    const bannerText = now < gameState.powerMessageUntil ? gameState.powerMessage : '';
    if (powerBanner.textContent !== bannerText) powerBanner.textContent = bannerText;
    powerBanner.classList.toggle('visible', !!powerBanner.textContent);
    ArcadeAudio.setState('game', slow ? 'slow' : speed ? 'speed' : '', ArcadeLogic.secondsRemaining(gameState.startTime, now, MotionPlayConfig.durationSeconds * 1000), gameState.frenzyPhase === 'mid' || gameState.frenzyPhase === 'final');
}

const frenzyLines = [
    '¡Prepárate! ¡Vienen muchos regalos!',
    '¡Atento! ¡Se desata la magia navideña!',
    '¡A cortar! ¡Llega la avalancha de regalos!'
];
let lastFrenzyLine = -1;

function updateFrenzy(now) {
    const phase = ArcadeLogic.frenzyPhase(gameState.startTime, now, MotionPlayConfig);
    if (phase === gameState.frenzyPhase) return;
    const previous = gameState.frenzyPhase;
    gameState.frenzyPhase = phase;
    const warning = phase.startsWith('warning');
    const active = phase === 'mid' || phase === 'final';
    gameContainer.classList.toggle('frenzy-warning', warning);
    gameContainer.classList.toggle('frenzy-active', active);
    frenzyBanner.classList.toggle('visible', warning || active);
    frenzyBanner.classList.toggle('warning', warning);
    if (phase === 'warning-mid') {
        lastFrenzyLine = (lastFrenzyLine + 1 + Math.floor(Math.random() * (frenzyLines.length - 1))) % frenzyLines.length;
        frenzyBanner.textContent = frenzyLines[lastFrenzyLine];
        ArcadeAudio.frenzy('warning');
    } else if (phase === 'warning-final') {
        frenzyBanner.textContent = '¡PREPÁRATE PARA EL FINAL!';
        ArcadeAudio.frenzy('warning');
    } else if (active) {
        frenzyBanner.textContent = phase === 'final' ? '¡FRENESÍ FINAL!' : '¡FRENESÍ NAVIDEÑO!';
        ArcadeAudio.frenzy('start');
    } else {
        frenzyBanner.textContent = '';
        if (previous === 'mid') ArcadeAudio.frenzy('end');
    }
}

function removeGameObject(object) {
    scene.remove(object);
    // Models now share cached geometry and materials with their prototypes.
}

// Create explosion effect for sliced fruit
function createFruitExplosion(fruit) {
    const fruitColor = fruit.type.color;
    fruit.type.particleColor ||= new THREE.Color(fruitColor);
    const requestedParticles = fruit.type.kind === 'musgo' ? 42 : (fruit.type.negative ? 26 : (fruit.type.special ? 22 : 14)) * (performance.now() < gameState.speedUntil ? 1.6 : 1);
    const numParticles = Math.min(requestedParticles, Math.max(0, particleCapacity - gameState.particles.length));
    
    for (let i = 0; i < numParticles; i++) {
        const size = 0.3 + Math.random() * 0.4;
        
        // Give the particle a random velocity
        const speed = 8 + Math.random() * 8;
        const angle = Math.random() * Math.PI * 2;
        const height = -3 + Math.random() * 6;
        
        const particleObj = {
            position: { x: fruit.mesh.position.x, y: fruit.mesh.position.y, z: fruit.mesh.position.z },
            rotation: 0,
            size,
            color: fruit.type.particleColor,
            velocity: {
                x: Math.cos(angle) * speed,
                y: height,
                z: Math.sin(angle) * speed,
                rotationX: Math.random() * 0.2,
                rotationY: Math.random() * 0.2,
                rotationZ: Math.random() * 0.2
            },
            createTime: performance.now(),
            lifetime: 800 + Math.random() * 400 // Particle lifetime in ms
        };
        
        gameState.particles.push(particleObj);
    }
}

function showImpact(object, danger, kind) {
    const impact = document.createElement('div');
    impact.className = `impact${danger ? ' impact-danger' : ''}${kind === 'musgo' ? ' impact-musgo' : ''}`;
    const view = visibleGameSize();
    impact.style.left = `${50 + object.mesh.position.x / view.width * 100}%`;
    impact.style.top = `${50 - object.mesh.position.y / view.height * 100}%`;
    document.getElementById('game-container').appendChild(impact);
    impact.addEventListener('animationend', () => impact.remove(), { once: true });
    if (danger) {
        const flash = document.getElementById('danger-flash');
        flash.classList.remove('active');
        void flash.offsetWidth;
        flash.classList.add('active');
        const container = document.getElementById('game-container');
        container.classList.remove('impact-shake');
        void container.offsetWidth;
        container.classList.add('impact-shake');
    }
}

function capturePhoto() {
    if (videoElement.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !videoElement.videoWidth) return null;
    try {
        const canvas = document.createElement('canvas');
        canvas.width = 800;
        canvas.height = 450;
        const context = canvas.getContext('2d');
        context.translate(canvas.width, 0);
        context.scale(-1, 1);
        context.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', .82);
    } catch (error) {
        console.warn('No se pudo capturar la foto de recuerdo', error);
        return null;
    }
}

function captureSpontaneousPhoto() {
    const image = capturePhoto();
    if (image) {
        gameState.spontaneousPhoto = image;
        gameState.photoCaptured = true;
        ArcadeAudio.photoShutter();
        photoSnapshot.classList.remove('visible');
        void photoSnapshot.offsetWidth;
        photoSnapshot.classList.add('visible');
    }
}

// Game loop
function gameLoop(timestamp) {
    if (!gameState.lastFrameTime) {
        gameState.lastFrameTime = timestamp;
    }
    
    const frameMs = timestamp - gameState.lastFrameTime;
    const deltaTime = Math.min(frameMs / 1000, .05); // Avoid large jumps after a hidden tab resumes.
    gameState.lastFrameTime = timestamp;
    if (profileEnabled) { profile.frames++; profile.frameTimes.push(frameMs); }
    
    if (gameState.isGameActive) {
        const remaining = ArcadeLogic.secondsRemaining(gameState.startTime, timestamp, MotionPlayConfig.durationSeconds * 1000);
        const clockText = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
        if (timerElement.textContent !== clockText) timerElement.textContent = clockText;
        if (remaining === 0) {
            endGame();
            return;
        }
        updateFrenzy(timestamp);
        if (!gameState.photoCaptured && timestamp >= gameState.captureTime) captureSpontaneousPhoto();
        // Spawn new objects periodically
        const frenzyActive = gameState.frenzyPhase === 'mid' || gameState.frenzyPhase === 'final';
        const motionScale = ArcadeLogic.motionScale(timestamp, gameState.slowUntil, MotionPlayConfig.slowRecoveryMs);
        const interval = gameState.spawnInterval * (timestamp < gameState.speedUntil ? .55 : 1) / (frenzyActive ? MotionPlayConfig.frenzySpawnMultiplier : 1) / motionScale;
        let sectionStart = profileEnabled ? performance.now() : 0;
        if (timestamp - gameState.lastSpawnTime > interval) {
            if (gameState.fruits.length < MotionPlayConfig.frenzyMaxObjects) spawnObject();
            gameState.lastSpawnTime = timestamp;
            
            // Gradually decrease spawn interval for increased difficulty
            if (!frenzyActive) gameState.spawnInterval = Math.max(MotionPlayConfig.minimumSpawnIntervalMs, gameState.spawnInterval - 12);
        }
        if (profileEnabled) { profile.spawnMs += performance.now() - sectionStart; sectionStart = performance.now(); }
        
        updateObjects(deltaTime * motionScale);
        updateParticles(deltaTime);
        if (profileEnabled) { profile.updateMs += performance.now() - sectionStart; sectionStart = performance.now(); }
        checkCollisions();
        if (profileEnabled) { profile.collisionMs += performance.now() - sectionStart; sectionStart = performance.now(); }
        updatePowerBanner(timestamp);
        if (profileEnabled) { profile.uiMs += performance.now() - sectionStart; sectionStart = performance.now(); }
        
        // Render the scene
        if (profileEnabled) sectionStart = performance.now();
        renderer.render(scene, camera);
        if (profileEnabled) {
            profile.renderMs += performance.now() - sectionStart;
            profile.maxObjects = Math.max(profile.maxObjects, gameState.fruits.length);
            profile.maxParticles = Math.max(profile.maxParticles, gameState.particles.length);
            reportProfile(timestamp);
        }
        
        // Increment frame counter for the game loop as well
        // This ensures we have a consistent frame count even if hand tracking is slower
        gameState.frameCount++;
        
        requestAnimationFrame(gameLoop);
    }
}

// Start the game
function startGame() {
    if (gameState.isCountingDown || gameState.isGameActive) return;
    HandLock.reset();
    gameState.galleryGeneration++;
    clearVisitors();
    ArcadeAudio.unlock();
    if (audioPreference !== false) {
        ArcadeAudio.setEnabled(true);
        soundButton.setAttribute('aria-pressed', 'true');
        soundButton.textContent = '♫ MÚSICA ACTIVADA';
    }
    galleryScreen.hidden = true;
    galleryAllPanel.hidden = true;
    clearTimeout(gameState.galleryTimer);
    clearInterval(gameState.galleryRotation);
    clearInterval(gameState.galleryPhotoRotation);
    clearTimeout(gameState.galleryRefreshTimer);
    clearInterval(gameState.photoCountdownTimer);
    photoStage.hidden = true;
    photoSnapshot.classList.remove('visible');
    document.getElementById('game-container').classList.remove('photo-phase');
    finalPhotoElement.removeAttribute('src');
    finalPhotoFrame.hidden = true;
    posedPhotoElement.removeAttribute('src');
    posedPhotoFrame.hidden = true;
    gameState.photoCaptured = false;
    gameState.spontaneousPhoto = null;
    gameState.posedPhoto = null;
    gameState.isPhotoPhase = false;
    gameState.gallerySavePromise = null;
    gameState.gallerySyncPromise = null;
    gameState.isCountingDown = true;
    startScreen.style.display = 'none';
    gameOverScreen.style.display = 'none';
    countdownScreen.hidden = false;
    let count = 3;
    const showCount = () => {
        countdownScreen.textContent = count;
        countdownScreen.classList.remove('tick');
        void countdownScreen.offsetWidth;
        countdownScreen.classList.add('tick');
        ArcadeAudio.countdown();
    };
    showCount();
    const timer = setInterval(() => {
        count--;
        if (count > 0) return showCount();
        clearInterval(timer);
        countdownScreen.hidden = true;
        gameState.isCountingDown = false;
        ArcadeAudio.go();
        beginGame();
    }, 1000);
}

function beginGame() {
    // Reset game state
    gameState.score = 0;
    gameState.missed = 0;
    gameState.startTime = performance.now();
    gameState.captureTime = gameState.startTime + MotionPlayConfig.durationSeconds * 1000 * (.25 + Math.random() * .5);
    gameState.lastSpawnTime = gameState.startTime;
    gameState.spawnInterval = gameState.defaultSpawnInterval;  // Use default value
    gameState.lastFrameTime = 0;
    gameState.swipeAnchor = null;
    gameState.pendingHandSamples.length = 0;
    gameState.frameCount = 0;  // Reset frame counter
    gameState.slowUntil = 0;
    gameState.speedUntil = 0;
    gameState.rudolphUntil = 0;
    gameState.curseUntil = 0;
    gameState.combo = 0;
    clearTimeout(comboBannerTimer);
    comboBanner.className = '';
    comboBanner.textContent = '';
    updateStreakStatus();
    gameState.lastHitTime = 0;
    gameState.powerMessageUntil = 0;
    gameState.hadTimedPower = false;
    gameState.frenzyPhase = '';
    frenzyBanner.textContent = '';
    frenzyBanner.className = '';
    gameContainer.classList.remove('frenzy-active', 'frenzy-warning');
    updatePowerBanner(gameState.startTime);
    
    // Clear any existing objects
    gameState.fruits.forEach(fruit => removeGameObject(fruit.mesh));
    gameState.fruits = [];
    gameState.particles = [];
    particleMesh.count = 0;
    
    // Clear blade trails
    gameState.bladeTrails.forEach(trail => trail.element.remove());
    gameState.bladeTrails = [];
    
    // Update UI
    scoreElement.textContent = gameState.score;
    timerElement.textContent = `${Math.floor(MotionPlayConfig.durationSeconds / 60)}:${String(MotionPlayConfig.durationSeconds % 60).padStart(2, '0')}`;
    
    // Hide start screen
    startScreen.style.display = 'none';
    gameOverScreen.style.display = 'none';
    
    // Start the game
    gameState.isGameActive = true;
    startBackdropRotation();
    queueVisitor();
    ArcadeAudio.setState('game');
    requestAnimationFrame(gameLoop);
}

// End the game
function endGame() {
    gameState.isGameActive = false;
    gameState.frenzyPhase = '';
    frenzyBanner.textContent = '';
    frenzyBanner.className = '';
    gameContainer.classList.remove('frenzy-active', 'frenzy-warning');
    stopBackdropRotation();
    clearVisitors();
    if (!gameState.photoCaptured) captureSpontaneousPhoto();
    document.getElementById('game-container').classList.remove('slow-active', 'speed-active', 'double-active', 'curse-active');
    powerTimers.textContent = '';
    powerTimers.classList.remove('visible');
    gameState.isPhotoPhase = true;
    photoStage.hidden = false;
    photoStageHint.textContent = videoElement.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && videoElement.videoWidth
        ? 'Mira a la cámara y sonríe'
        : 'Cámara no disponible; mostraremos tu puntaje igualmente';
    document.getElementById('game-container').classList.add('photo-phase');
    let count = MotionPlayConfig.photoCountdownSeconds;
    photoStageCount.textContent = String(count);
    photoStageCount.classList.remove('tick');
    void photoStageCount.offsetWidth;
    photoStageCount.classList.add('tick');
    ArcadeAudio.countdown();
    gameState.photoCountdownTimer = setInterval(() => {
        count--;
        if (count > 0) {
            photoStageCount.textContent = String(count);
            photoStageCount.classList.remove('tick');
            void photoStageCount.offsetWidth;
            photoStageCount.classList.add('tick');
            ArcadeAudio.countdown();
            return;
        }
        clearInterval(gameState.photoCountdownTimer);
        gameState.photoCountdownTimer = null;
        gameState.posedPhoto = capturePhoto();
        ArcadeAudio.photoShutter();
        photoStage.hidden = true;
        document.getElementById('game-container').classList.remove('photo-phase');
        gameState.isPhotoPhase = false;
        showResult();
    }, 1000);
}

function setResultPhoto(image, element, frame, download) {
    frame.hidden = !image;
    if (image) {
        element.src = image;
        download.href = image;
    } else {
        element.removeAttribute('src');
        download.removeAttribute('href');
    }
}

async function showResult() {
    let previousRecord = 0;
    try { previousRecord = Number(localStorage.getItem('motionplay-record') || 0); }
    catch (error) { console.warn('Récord local no disponible', error); }
    const isRecord = gameState.score > previousRecord;
    if (isRecord) {
        try { localStorage.setItem('motionplay-record', String(gameState.score)); }
        catch (error) { console.warn('No se pudo guardar el récord', error); }
    }
    const prizes = MotionPlayConfig.prizeThresholds;
    const level = ['grand', 'gold', 'silver', 'bronze'].find(name => Number.isFinite(prizes[name]) && prizes[name] > 0 && gameState.score >= prizes[name]);
    const awardNames = { grand: 'GRAN PREMIO', gold: 'PREMIO ORO', silver: 'PREMIO PLATA', bronze: 'PREMIO BRONCE' };
    resultAward.textContent = [level && awardNames[level], isRecord && '¡NUEVO RÉCORD!'].filter(Boolean).join(' · ');
    gameOverScreen.classList.toggle('grand-prize', level === 'grand');
    ArcadeAudio.finish({ record: isRecord, grand: level === 'grand', prize: !!level });
    
    // Update final score
    finalScoreElement.textContent = gameState.score;
    const [spontaneous, posed] = await Promise.all([
        PhotoSouvenir.decorate(gameState.spontaneousPhoto),
        PhotoSouvenir.decorate(gameState.posedPhoto)
    ]);
    gameState.spontaneousPhoto = spontaneous;
    gameState.posedPhoto = posed;
    setResultPhoto(gameState.spontaneousPhoto, finalPhotoElement, finalPhotoFrame, document.getElementById('download-final-photo'));
    setResultPhoto(gameState.posedPhoto, posedPhotoElement, posedPhotoFrame, document.getElementById('download-posed-photo'));
    gameState.gallerySavePromise = GalleryStore.add({ spontaneous, posed }, gameState.score, level ? awardNames[level] : '', true)
        .catch(error => console.warn('Galería local no disponible', error));
    const syncStatus = document.getElementById('photo-sync-status');
    const syncRetry = document.getElementById('photo-sync-retry');
    const finalScore = gameState.score;
    const shots = [spontaneous, posed].filter(Boolean);
    syncStatus.textContent = shots.length ? 'Preparando las fotos para el celular…' : '';
    syncRetry.hidden = true;
    if (shots.length && PhotoShareClient.configured()) {
        const syncRound = async () => {
            syncRetry.hidden = true;
            syncStatus.textContent = 'Sincronizando las dos fotos y el puntaje…';
            try {
                const results = await Promise.all(shots.map(image => PhotoShareClient.share({ image, score: finalScore, award: level ? awardNames[level] : '' })));
                if (results.length === 2) await PhotoShareClient.registerRound(results[0], results[1], finalScore);
                syncStatus.textContent = results.length === 2 ? 'Fotos y puntaje sincronizados · QR listo' : 'Una foto quedó disponible para QR';
            } catch (error) {
                console.warn('Ranking compartido no disponible', error);
                syncStatus.textContent = 'Sin conexión o servicio no disponible. La descarga local sigue disponible.';
                syncRetry.hidden = false;
            }
        };
        syncRetry.onclick = () => { gameState.gallerySyncPromise = syncRound(); };
        gameState.gallerySyncPromise = syncRound();
    } else if (shots.length) syncStatus.textContent = 'Descarga local disponible';
    
    // Show game over screen
    gameOverScreen.style.display = 'flex';
    gameState.galleryTimer = setTimeout(showGallery, MotionPlayConfig.galleryIdleSeconds * 1000);
}

function showWelcome() {
    gameState.galleryGeneration++;
    clearVisitors();
    clearInterval(gameState.photoCountdownTimer);
    gameState.isPhotoPhase = false;
    gameState.frenzyPhase = '';
    frenzyBanner.textContent = '';
    frenzyBanner.className = '';
    gameContainer.classList.remove('frenzy-active', 'frenzy-warning');
    photoStage.hidden = true;
    document.getElementById('game-container').classList.remove('photo-phase');
    ArcadeAudio.setState('menu');
    clearTimeout(gameState.galleryTimer);
    clearInterval(gameState.galleryRotation);
    clearInterval(gameState.galleryPhotoRotation);
    clearTimeout(gameState.galleryRefreshTimer);
    galleryScreen.hidden = true;
    galleryAllPanel.hidden = true;
    gameOverScreen.style.display = 'none';
    finalPhotoElement.removeAttribute('src');
    finalPhotoFrame.hidden = true;
    posedPhotoElement.removeAttribute('src');
    posedPhotoFrame.hidden = true;
    startScreen.style.display = 'flex';
    gameState.galleryTimer = setTimeout(showGallery, MotionPlayConfig.galleryIdleSeconds * 1000);
}

async function showGallery() {
    const generation = ++gameState.galleryGeneration;
    ArcadeAudio.setState('menu');
    clearInterval(gameState.galleryRotation);
    clearInterval(gameState.galleryPhotoRotation);
    clearTimeout(gameState.galleryRefreshTimer);
    await gameState.gallerySavePromise;
    let photos = [];
    try { photos = await GalleryStore.list(); }
    catch (error) { console.warn('Galería local no disponible', error); }
    let globalLeaders = [];
    if (PhotoShareClient.configured()) {
        try { globalLeaders = (await PhotoShareClient.leaders()).leaders.map(entry => ({ ...entry, framed: true, remote: true })); }
        catch (error) { console.warn('Podio compartido no disponible', error); }
    }
    if (generation !== gameState.galleryGeneration || (!photos.length && !globalLeaders.length) || gameState.isGameActive || gameState.isCountingDown || gameState.isPhotoPhase) return;
    gameOverScreen.style.display = 'none';
    startScreen.style.display = 'none';
    galleryScreen.hidden = false;
    galleryAllPhotos = [...photos].sort((a, b) => b.id - a.id);
    gameState.galleryShotPhase = 0;
    const localPodium = GalleryStore.arrange(photos).leaders;
    const leaders = globalLeaders.length ? globalLeaders : localPodium;
    const others = globalLeaders.length ? photos.filter(photo => !globalLeaders.some(leader =>
        leader.score === photo.score && Math.abs(Date.parse(leader.created) - photo.created) < 120000)) : GalleryStore.arrange(photos).others;
    const leadersSection = document.createElement('section');
    leadersSection.className = 'gallery-leaders';
    const leadersTitle = document.createElement('h2');
    leadersTitle.textContent = 'PODIO NAVIDEÑO';
    const leaderCards = document.createElement('div');
    leaderCards.className = 'gallery-card-row';
    const pinnedCards = await Promise.all(leaders.map((photo, index) => createGalleryCard(photo, index + 1)));
    if (generation !== gameState.galleryGeneration) return;
    leaderCards.append(...pinnedCards);
    leadersSection.append(leadersTitle, leaderCards);
    galleryPhotos.replaceChildren(leadersSection);
    if (globalLeaders.length) {
        // Signed podium links expire after one hour. Refresh while the attract screen stays open.
        gameState.galleryRefreshTimer = setTimeout(() => {
            if (!galleryScreen.hidden && !gameState.isGameActive) void showGallery();
        }, 30 * 60 * 1000);
    }
    gameState.galleryPhotoRotation = setInterval(() => {
        gameState.galleryShotPhase++;
        galleryPhotos.querySelectorAll('.gallery-card-row figure').forEach(card => switchGalleryShot(card));
    }, 10000);
    if (!others.length) return;
    const rotationSection = document.createElement('section');
    rotationSection.className = 'gallery-others';
    const rotationTitle = document.createElement('h2');
    rotationTitle.textContent = 'MÁS HÉROES DE LA FERIA';
    const rotationCards = document.createElement('div');
    rotationCards.className = 'gallery-card-row';
    rotationSection.append(rotationTitle, rotationCards);
    galleryPhotos.append(rotationSection);
    let offset = 0;
    let renderVersion = 0;
    const render = async () => {
        const version = ++renderVersion;
        const rotating = Array.from({ length: Math.min(3, others.length) }, (_, index) => others[(offset + index) % others.length]);
        const cards = await Promise.all(rotating.map(photo => createGalleryCard(photo)));
        if (version !== renderVersion || generation !== gameState.galleryGeneration || galleryScreen.hidden) return;
        rotationCards.replaceChildren(...cards);
        if (others.length > 3) offset = (offset + 1) % others.length;
    };
    await render();
    if (generation === gameState.galleryGeneration && others.length > 3) gameState.galleryRotation = setInterval(() => { void render(); }, 5000);
}

function switchGalleryShot(card) {
    const tiles = [...card.querySelectorAll('.gallery-photo-tile')];
    if (tiles.length < 2) return;
    const next = (Number(card.dataset.shotIndex || 0) + 1) % tiles.length;
    card.dataset.shotIndex = String(next);
    tiles.forEach((tile, index) => {
        const active = index === next;
        tile.classList.toggle('is-active', active);
        tile.setAttribute('aria-hidden', String(!active));
        tile.inert = !active;
    });
}

async function createGalleryCard(photo, place = 0) {
    const card = document.createElement('figure');
    card.className = place ? `leader place-${place}` : 'roaming';
    card.dataset.photoId = String(photo.id);
    card.dataset.score = String(photo.score);
    card.dataset.award = photo.award || '';
    const pair = document.createElement('div');
    pair.className = 'gallery-photo-pair';
    const shots = await Promise.all(GalleryStore.photosFor(photo).map(async shot => ({
        ...shot, image: shot.framed ? shot.image : await PhotoSouvenir.decorate(shot.image)
    })));
    const initialShot = shots.length > 1 ? gameState.galleryShotPhase % shots.length : 0;
    for (const [index, shot] of shots.entries()) {
        const tile = document.createElement('div');
        tile.className = `gallery-photo-tile${index === initialShot ? ' is-active' : ''}`;
        tile.setAttribute('aria-hidden', String(index !== initialShot));
        tile.inert = index !== initialShot;
        const image = document.createElement('img');
        image.loading = 'lazy';
        image.src = shot.image;
        image.alt = `${shot.label} · ${photo.score} puntos`;
        const label = document.createElement('span');
        label.className = 'gallery-photo-label';
        label.textContent = shot.kind === 'posed' ? 'FINAL' : 'SORPRESA';
        const download = document.createElement('a');
        download.className = 'photo-download';
        download.href = shot.image;
        download.download = `motionplay-${photo.id}-${shot.kind === 'posed' ? 'final' : 'sorpresa'}.jpg`;
        download.textContent = '↓';
        download.title = `Descargar ${shot.label.toLowerCase()}`;
        download.setAttribute('aria-label', download.title);
        const share = document.createElement('button');
        share.className = 'photo-share-button';
        share.type = 'button';
        share.innerHTML = '▦ <span>AL CELULAR</span>';
        share.setAttribute('aria-label', `Lleva ${shot.label.toLowerCase()} al celular`);
        if (photo.remote) { download.target = '_blank'; download.rel = 'noopener'; tile.append(image, label, download); }
        else tile.append(image, label, download, share);
        pair.append(tile);
    }
    card.dataset.shotIndex = String(initialShot);
    if (shots.length > 1) {
        const next = document.createElement('button');
        next.className = 'gallery-next-shot';
        next.type = 'button';
        next.textContent = '↻ CAMBIAR FOTO';
        next.setAttribute('aria-label', 'Mostrar la otra foto de esta partida');
        next.addEventListener('click', () => switchGalleryShot(card));
        card.append(pair, next);
    } else card.append(pair);
    const caption = document.createElement('figcaption');
    caption.textContent = `${photo.score} PUNTOS`;
    if (place) {
        const badge = document.createElement('strong');
        badge.className = 'place-badge';
        badge.textContent = ['','★ PRIMER LUGAR ★','SEGUNDO LUGAR','TERCER LUGAR'][place];
        card.append(badge);
    }
    card.append(caption);
    return card;
}

async function renderAllGalleryPage() {
    const generation = gameState.galleryGeneration;
    const render = ++galleryPageRender;
    const pages = Math.max(1, Math.ceil(galleryAllPhotos.length / galleryPageSize));
    galleryPage = Math.max(0, Math.min(galleryPage, pages - 1));
    document.getElementById('gallery-page-label').textContent = `${galleryPage + 1} / ${pages}`;
    document.getElementById('gallery-prev-button').disabled = galleryPage === 0;
    document.getElementById('gallery-next-button').disabled = galleryPage >= pages - 1;
    const entries = galleryAllPhotos.slice(galleryPage * galleryPageSize, (galleryPage + 1) * galleryPageSize);
    const cards = await Promise.all(entries.map(photo => createGalleryCard(photo)));
    if (generation !== gameState.galleryGeneration || render !== galleryPageRender || galleryAllPanel.hidden) return;
    galleryAllGrid.replaceChildren(...cards);
}

// Handle window resize
function onWindowResize() {
    const width = gameContainer.clientWidth, height = gameContainer.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    cachedGameView = null;
    renderer.setSize(width, height);
    
    // Update hand canvas dimensions
    handCanvas.width = handCanvas.clientWidth;
    handCanvas.height = handCanvas.clientHeight;
}

// Initialize the game
async function init() {
    // Setup event listeners
    startButton.addEventListener('click', startGame);
    document.getElementById('view-podium-button').addEventListener('click', () => { void showGallery(); });
    soundButton.addEventListener('click', () => {
        const enabled = ArcadeAudio.setEnabled(soundButton.getAttribute('aria-pressed') !== 'true');
        audioPreference = enabled;
        ArcadeAudio.setState(gameState.isGameActive ? 'game' : 'menu');
        soundButton.setAttribute('aria-pressed', String(enabled));
        soundButton.textContent = enabled ? '♫ MÚSICA ACTIVADA' : '♫ ACTIVAR MÚSICA';
    });
    restartButton.addEventListener('click', showWelcome);
    document.getElementById('gallery-play-button').addEventListener('click', showWelcome);
    document.getElementById('gallery-all-button').addEventListener('click', () => {
        galleryPage = 0;
        galleryAllPanel.hidden = false;
        void renderAllGalleryPage();
    });
    document.getElementById('gallery-close-button').addEventListener('click', () => { galleryAllPanel.hidden = true; galleryAllGrid.replaceChildren(); });
    document.getElementById('gallery-prev-button').addEventListener('click', () => { galleryPage--; void renderAllGalleryPage(); });
    document.getElementById('gallery-next-button').addEventListener('click', () => { galleryPage++; void renderAllGalleryPage(); });
    document.getElementById('clear-gallery-button').addEventListener('click', async () => {
        if (!confirm('¿Borrar todas las fotos guardadas en este computador?')) return;
        try { await GalleryStore.clear(); showWelcome(); }
        catch (error) { console.warn('No se pudo borrar la galería local', error); }
    });
    window.addEventListener('resize', onWindowResize);
    fullscreenButton.addEventListener('click', async () => {
        try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else await gameContainer.requestFullscreen();
        } catch (error) { console.warn('No se pudo activar pantalla completa', error); }
    });
    document.addEventListener('fullscreenchange', () => {
        const active = document.fullscreenElement === gameContainer;
        fullscreenButton.textContent = active ? '⤢' : '⛶';
        fullscreenButton.setAttribute('aria-label', active ? 'Salir de pantalla completa' : 'Activar pantalla completa');
        fullscreenButton.title = active ? 'Salir de pantalla completa' : 'Pantalla completa';
        onWindowResize();
    });
    
    // Set canvas dimensions
    handCanvas.width = handCanvas.clientWidth;
    handCanvas.height = handCanvas.clientHeight;
    
    // Store default game parameters
    gameState.defaultSpawnInterval = MotionPlayConfig.spawnIntervalMs;
    
    // Setup hand tracking
    try { await setupHandTracking(); }
    catch (error) { console.warn('Cámara no disponible; la galería y la interfaz siguen activas', error); }
    
    // Hide loading screen
    loadingScreen.style.display = 'none';
    gameState.galleryTimer = setTimeout(showGallery, MotionPlayConfig.galleryIdleSeconds * 1000);
}

// Start initialization
init();
