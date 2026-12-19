// The rules use the same object definitions and art as the game, so their values stay current.
const RulesGuide = (() => {
    const fallbacks = ['🎁', '🔵', '🍬', '⭐', '🔔', '🎁', '⚫', '🌿', '❄', '🎅', '🦌', '⚡', '🌟', '🌘'];
    const enemyImages = { 6: 'coal-premium.png', 7: 'don-musgo.png' };
    const powerDetails = {
        slow: () => `Objetos lentos · ${MotionPlayConfig.slowSeconds} s`,
        santa: () => 'Rescata los regalos visibles',
        rudolph: () => `Puntos x2 · ${MotionPlayConfig.rudolphSeconds} s`,
        speed: () => `Lanzamientos x${MotionPlayConfig.frenzySpawnMultiplier} · ${MotionPlayConfig.speedSeconds} s`,
        guardian: () => 'Elimina enemigos visibles · no suma puntos',
        curse: () => `Trampa: solo enemigos · ${MotionPlayConfig.curseSeconds} s`
    };

    function createCard(type, index) {
        const card = document.createElement('article');
        card.className = `rules-card ${type.negative ? 'rules-card-danger' : type.power ? 'rules-card-power' : 'rules-card-positive'}`;
        if (type.power === 'curse') {
            card.classList.add('rules-card-curse');
            const dangerMark = document.createElement('span');
            dangerMark.className = 'rules-danger-mark';
            dangerMark.textContent = '⚠ EVITA';
            dangerMark.setAttribute('aria-hidden', 'true');
            card.append(dangerMark);
        }
        const preview = document.createElement('div');
        preview.className = 'rules-preview';
        const fallback = document.createElement('span');
        fallback.className = 'rules-fallback';
        fallback.textContent = fallbacks[index];
        preview.append(fallback);
        const image = document.createElement('img');
        image.alt = `Ficha ${type.name}`;
        image.addEventListener('load', () => fallback.remove(), { once: true });
        image.addEventListener('error', () => image.remove(), { once: true });
        preview.append(image);
        if (enemyImages[index]) image.src = enemyImages[index];
        const info = document.createElement('div');
        info.className = 'rules-card-info';
        const name = document.createElement('strong');
        name.textContent = type.name;
        const value = document.createElement('span');
        value.className = 'rules-card-value';
        value.textContent = type.power ? powerDetails[type.power]() : `${type.points > 0 ? '+' : '−'}${Math.abs(type.points)} PTS`;
        info.append(name, value);
        card.append(preview, info);
        return { card, image };
    }

    function renderPreviews(cards) {
        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
            renderer.setPixelRatio(1);
            renderer.setSize(144, 144);
            renderer.setClearColor(0x000000, 0);
            renderer.outputEncoding = THREE.sRGBEncoding;
            const scene = new THREE.Scene();
            scene.add(new THREE.AmbientLight(0xffffff, .8));
            const warm = new THREE.DirectionalLight(0xffd79e, 1.3);
            warm.position.set(-4, 6, 8);
            scene.add(warm);
            const cool = new THREE.DirectionalLight(0xb3e3ff, .55);
            cool.position.set(5, -3, 4);
            scene.add(cool);
            const camera = new THREE.PerspectiveCamera(38, 1, .1, 100);
            camera.position.set(0, 0, 6.5);
            for (const { type, image } of cards) {
                const model = type.make();
                const bounds = new THREE.Box3().setFromObject(model);
                const size = bounds.getSize(new THREE.Vector3());
                model.scale.setScalar(3.6 / Math.max(size.x, size.y, size.z, 1));
                model.rotation.y = -.3;
                model.rotation.x = -.12;
                scene.add(model);
                renderer.render(scene, camera);
                image.src = renderer.domElement.toDataURL('image/png');
                scene.remove(model);
            }
        } catch (error) {
            console.warn('Vista previa 3D no disponible; se muestran los iconos de respaldo', error);
        } finally {
            renderer?.dispose();
            renderer?.forceContextLoss();
        }
    }

    function init() {
        const seconds = MotionPlayConfig.durationSeconds;
        document.getElementById('rules-duration').textContent = seconds === 90
            ? '1 MINUTO Y MEDIO' : seconds % 60 === 0 ? `${seconds / 60} MINUTOS` : `${seconds} SEGUNDOS`;
        const containers = {
            positive: document.getElementById('rules-positive'),
            negative: document.getElementById('rules-negative'),
            power: document.getElementById('rules-powers')
        };
        const models = [];
        ChristmasObjects.types.forEach((type, index) => {
            const { card, image } = createCard(type, index);
            containers[type.negative ? 'negative' : type.power ? 'power' : 'positive'].append(card);
            if (!enemyImages[index]) models.push({ type, image });
        });
        renderPreviews(models);
    }

    return { init };
})();

RulesGuide.init();
