// Lightweight Three.js models. All gameplay objects except the two enemies are genuine 3D meshes.
const ChristmasObjects = (() => {
    const material = (color, metalness = .12, roughness = .42, emissive = 0x000000, emissiveIntensity = 0) =>
        new THREE.MeshStandardMaterial({ color, metalness, roughness, emissive, emissiveIntensity });
    const red = material(0xd92e48, .18, .33), pine = material(0x087d65, .16, .36);
    const gold = material(0xffce63, .48, .23, 0x704000, .12), paleGold = material(0xffe5a3, .32, .28);
    const silver = material(0xe2f4f7, .55, .22), ivory = material(0xfff1d9, .04, .4);
    const sky = material(0x2ba7d5, .34, .2), ice = material(0x8ee6f6, .24, .14, 0x267c9e, .15);
    const dark = material(0x263e49, .15, .4), brown = material(0x9c6540, .08, .58), blush = material(0xf3c296, .03, .55);
    const ruby = material(0xf7375b, .4, .2, 0x7c0619, .12), bright = material(0xfff6cc, .1, .17, 0xffdd68, .25);
    function giftPattern() {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 128;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 128, 128);
        ctx.strokeStyle = '#eed7aa'; ctx.globalAlpha = .22; ctx.lineWidth = 2;
        for (let i = -128; i < 256; i += 21) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 128, 128); ctx.stroke(); }
        ctx.globalAlpha = .22; ctx.fillStyle = '#c88949';
        for (let y = 18; y < 128; y += 42) for (let x = 18; x < 128; x += 42) {
            ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-3, -3, 6, 6); ctx.restore();
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.encoding = THREE.sRGBEncoding;
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(2, 2);
        texture.anisotropy = 2;
        return texture;
    }
    const pattern = giftPattern();
    red.map = pattern; pine.map = pattern;
    const loader = new THREE.TextureLoader();
    const portrait = name => {
        const texture = loader.load(name);
        texture.encoding = THREE.sRGBEncoding;
        return new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
    };
    const musgoMaterial = portrait('don-musgo.png');
    const coalMaterial = portrait('coal-premium.png');
    // Hard-edged hazard plates make enemies legible at game speed without adding a full aura.
    function hazardTexture(badge = false) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 128;
        const ctx = canvas.getContext('2d');
        ctx.translate(64, 64);
        if (badge) {
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = '#211c2b';
            ctx.fillRect(-44, -44, 88, 88);
            ctx.fillStyle = '#e94258';
            ctx.fillRect(-34, -34, 68, 68);
            ctx.strokeStyle = '#ffbd86';
            ctx.lineWidth = 5;
            ctx.strokeRect(-34, -34, 68, 68);
            ctx.rotate(-Math.PI / 4);
            ctx.fillStyle = '#fff3d9';
            ctx.fillRect(-6, -34, 12, 46);
            ctx.beginPath(); ctx.arc(0, 27, 7, 0, Math.PI * 2); ctx.fill();
        } else {
            ctx.beginPath();
            [[-46,-56],[25,-56],[52,-29],[52,40],[24,56],[-39,56],[-54,32],[-54,-32]].forEach(([x,y], index) => index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
            ctx.closePath();
            const panel = ctx.createRadialGradient(0, -10, 6, 0, 0, 76);
            panel.addColorStop(0, '#713943');
            panel.addColorStop(1, '#261c2b');
            ctx.fillStyle = panel; ctx.fill();
            ctx.lineWidth = 8; ctx.strokeStyle = '#ed5160'; ctx.stroke();
            ctx.lineWidth = 3; ctx.strokeStyle = '#ffb06b'; ctx.stroke();
            ctx.fillStyle = '#6b2335';
            for (const side of [-1, 1]) {
                for (let i = -2; i <= 2; i++) {
                    ctx.save(); ctx.translate(side * 47, i * 16); ctx.rotate(-.7);
                    ctx.fillRect(-3, -7, 6, 14); ctx.restore();
                }
            }
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.encoding = THREE.sRGBEncoding;
        return texture;
    }
    const hazardPlateMaterial = new THREE.SpriteMaterial({ map: hazardTexture(), transparent: true, depthWrite: false });
    const hazardBadgeMaterial = new THREE.SpriteMaterial({ map: hazardTexture(true), transparent: true, depthWrite: false });
    function hazardBadge(group, x, y, size) {
        const badge = new THREE.Sprite(hazardBadgeMaterial);
        badge.position.set(x, y, .65);
        badge.scale.set(size, size, 1);
        group.add(badge);
    }
    function negativePortrait(material, size) {
        const group = new THREE.Group();
        const plate = new THREE.Sprite(hazardPlateMaterial);
        plate.position.z = -.15;
        plate.scale.set(size * 1.13, size * 1.13, 1);
        group.add(plate);
        const character = new THREE.Sprite(material);
        character.position.z = .12;
        character.scale.set(size, size, 1);
        group.add(character);
        hazardBadge(group, size * .34, -size * .34, size * .32);
        return group;
    }
    const add = (group, geometry, mat, x = 0, y = 0, z = 0) => {
        const mesh = new THREE.Mesh(geometry, mat);
        mesh.position.set(x, y, z); group.add(mesh); return mesh;
    };
    // Rounded extrusions keep actual volume and softened edges without a subdivision modifier.
    function roundedBox(group, w, h, d, radius, mat, x = 0, y = 0, z = 0) {
        const r = Math.min(radius, w / 4, h / 4, d / 4);
        const a = -w / 2 + r, b = w / 2 - r, c = -h / 2 + r, e = h / 2 - r;
        const shape = new THREE.Shape();
        shape.moveTo(a + r * .55, c); shape.lineTo(b - r * .55, c);
        shape.quadraticCurveTo(b, c, b, c + r * .55); shape.lineTo(b, e - r * .55);
        shape.quadraticCurveTo(b, e, b - r * .55, e); shape.lineTo(a + r * .55, e);
        shape.quadraticCurveTo(a, e, a, e - r * .55); shape.lineTo(a, c + r * .55);
        shape.quadraticCurveTo(a, c, a + r * .55, c);
        const geometry = new THREE.ExtrudeGeometry(shape, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 2, curveSegments: 3, steps: 1 });
        geometry.translate(0, 0, -d / 2 + r);
        return add(group, geometry, mat, x, y, z);
    }
    const sphere = (g, r, m, x = 0, y = 0, z = 0, width = 16, height = 12) => add(g, new THREE.SphereGeometry(r, width, height), m, x, y, z);
    const cylinder = (g, rt, rb, h, m, x = 0, y = 0, z = 0, segments = 16) => add(g, new THREE.CylinderGeometry(rt, rb, h, segments), m, x, y, z);
    const torus = (g, r, t, m, x = 0, y = 0, z = 0) => add(g, new THREE.TorusGeometry(r, t, 6, 20), m, x, y, z);
    function gem(g, x, y, z, m = bright, size = .11) {
        const star = add(g, new THREE.OctahedronGeometry(size, 0), m, x, y, z);
        star.rotation.z = Math.PI / 4;
        return star;
    }
    function raisedStar(g, x, y, z, size, m) {
        const shape = new THREE.Shape();
        for (let i = 0; i < 10; i++) {
            const a = i * Math.PI / 5 - Math.PI / 2;
            const r = i % 2 ? size * .45 : size;
            if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        shape.closePath();
        return add(g, new THREE.ExtrudeGeometry(shape, { depth: .1, bevelEnabled: true, bevelThickness: .035, bevelSize: .035, bevelSegments: 1 }), m, x, y, z);
    }
    function gift(special = false) {
        const g = new THREE.Group(), wrap = special ? gold : red, ribbon = special ? ruby : gold;
        roundedBox(g, 2.45, 2.12, 2.15, .18, wrap);
        roundedBox(g, 2.57, .35, 2.26, .09, special ? gold : pine, 0, 1.17);
        roundedBox(g, .38, 2.38, 2.28, .07, ribbon, 0, .08);
        roundedBox(g, 2.59, .36, 2.29, .07, ribbon, 0, .08);
        roundedBox(g, .34, 2.4, .07, .025, paleGold, 0, .08, 1.17);
        torus(g, .48, .14, ribbon, -.38, 1.53, 0).rotation.y = .55;
        torus(g, .48, .14, ribbon, .38, 1.53, 0).rotation.y = -.55;
        sphere(g, .2, paleGold, 0, 1.52, .1);
        for (const side of [-1, 1]) { gem(g, side * .8, .65, 1.18, special ? ruby : paleGold); gem(g, side * .8, -.58, 1.18, special ? ruby : paleGold, .08); }
        return g;
    }
    function ornament() {
        const g = new THREE.Group();
        sphere(g, 1.32, sky, 0, 0, 0, 20, 16);
        torus(g, 1.27, .055, silver, 0, 0, 0).rotation.x = Math.PI / 2;
        torus(g, 1.27, .045, gold, 0, 0, 0).rotation.y = Math.PI / 2;
        torus(g, .83, .07, paleGold, 0, -.08, 1.04).rotation.x = .3;
        cylinder(g, .36, .36, .3, gold, 0, 1.37);
        torus(g, .24, .075, gold, 0, 1.7);
        for (const [x, y, z] of [[-.42,.55,1.12],[.54,-.45,1.07],[-.62,-.34,1.03]]) gem(g, x, y, z, bright, .13);
        return g;
    }
    function candy() {
        const g = new THREE.Group();
        cylinder(g, .33, .33, 2.5, ivory, -.25, -.42, 0, 14);
        const hook = new THREE.CatmullRomCurve3([new THREE.Vector3(-.25,.78,0),new THREE.Vector3(-.03,1.22,0),new THREE.Vector3(.45,1.24,0),new THREE.Vector3(.85,.82,0)]);
        add(g, new THREE.TubeGeometry(hook, 16, .33, 8, false), ivory);
        for (let i = 0; i < 6; i++) {
            const stripe = cylinder(g, .342, .342, .19, ruby, -.25, -1.48 + i * .4, 0, 14);
            stripe.rotation.z = -.28;
        }
        for (let i = 0; i < 4; i++) sphere(g, .34, ruby, .04 + i * .23, 1.05 + Math.sin(i * .6) * .12, .02, 12, 8);
        sphere(g, .34, ruby, .85, .8, 0, 12, 8);
        return g;
    }
    function star() {
        const g = new THREE.Group(), shape = new THREE.Shape();
        for (let i = 0; i < 10; i++) {
            const angle = i * Math.PI / 5 - Math.PI / 2, radius = i % 2 ? .65 : 1.45;
            const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
            if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
        }
        shape.closePath();
        const body = add(g, new THREE.ExtrudeGeometry(shape, { depth: .42, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2, steps: 1 }), gold);
        body.position.z = -.21;
        sphere(g, .27, paleGold, 0, 0, .38);
        for (let i = 0; i < 5; i++) {
            const a = i * Math.PI * 2 / 5 - Math.PI / 2;
            gem(g, Math.cos(a) * .96, Math.sin(a) * .96, .32, bright, .12);
        }
        return g;
    }
    function bell() {
        const g = new THREE.Group();
        const profile = [[0,.9],[.35,.87],[.54,.53],[.67,.1],[.85,-.5],[1.18,-.88],[1.25,-.98]].map(([x,y]) => new THREE.Vector2(x,y));
        add(g, new THREE.LatheGeometry(profile, 18), gold);
        torus(g, 1.2, .095, paleGold, 0, -.96).rotation.x = Math.PI / 2;
        sphere(g, .29, dark, 0, -1.13, 0);
        torus(g, .3, .1, ruby, 0, 1.06);
        for (const side of [-1, 1]) gem(g, side * .49, -.27, 1.02, bright, .11);
        return g;
    }
    function coal() {
        return negativePortrait(coalMaterial, 4.2);
    }
    function donMusgo() {
        return negativePortrait(musgoMaterial, 5.4);
    }
    function medallion(core, rim, radius = 1.22) {
        const g = new THREE.Group();
        cylinder(g, radius, radius, .54, core, 0, 0, 0, 20).rotation.x = Math.PI / 2;
        torus(g, radius, .16, rim, 0, 0, .34);
        torus(g, radius * .79, .04, paleGold, 0, 0, .34);
        gem(g, 0, radius * .94, .48, bright, .1);
        gem(g, 0, -radius * .94, .48, silver, .08);
        return g;
    }
    function slowPower() {
        const g = medallion(ice, silver);
        for (let i = 0; i < 6; i++) {
            const spoke = roundedBox(g, .15, 1.55, .14, .04, silver, 0, 0, .5);
            spoke.rotation.z = i * Math.PI / 6;
        }
        sphere(g, .26, bright, 0, 0, .65);
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; gem(g, Math.cos(a) * 1.03, Math.sin(a) * 1.03, .5, ice, .12); }
        return g;
    }
    function santaPower() {
        const g = medallion(ruby, gold);
        sphere(g, .57, ivory, 0, -.27, .62);
        sphere(g, .42, blush, 0, .02, .78);
        const hat = add(g, new THREE.ConeGeometry(.49, .82, 16), red, -.04, .69, .76);
        hat.rotation.z = .22;
        roundedBox(g, 1.03, .16, .43, .04, ivory, -.05, .39, .85);
        sphere(g, .14, ivory, -.22, 1.1, .8);
        sphere(g, .075, dark, -.17, .08, 1.15); sphere(g, .075, dark, .17, .08, 1.15);
        sphere(g, .13, ruby, 0, -.16, 1.19);
        return g;
    }
    function rudolphPower() {
        const g = medallion(gold, ruby);
        sphere(g, .64, brown, 0, -.04, .68);
        sphere(g, .22, ruby, 0, -.26, 1.22);
        raisedStar(g, -.83, -.68, .43, .19, bright);
        raisedStar(g, .83, -.68, .43, .19, bright);
        for (const side of [-1, 1]) {
            sphere(g, .065, dark, side * .22, .1, 1.22);
            const horn = cylinder(g, .07, .11, .75, paleGold, side * .45, .67, .71, 8);
            horn.rotation.z = side * .48;
            const branch = cylinder(g, .05, .07, .39, paleGold, side * .68, .78, .71, 8);
            branch.rotation.z = -side * .57;
        }
        return g;
    }
    function speedPower() {
        const g = medallion(sky, gold);
        const bolt = new THREE.Shape();
        bolt.moveTo(.1,1.05); bolt.lineTo(-.68,.05); bolt.lineTo(-.08,.05);
        bolt.lineTo(-.36,-1.06); bolt.lineTo(.74,.15); bolt.lineTo(.15,.15); bolt.closePath();
        add(g, new THREE.ExtrudeGeometry(bolt, { depth:.18, bevelEnabled:true, bevelThickness:.06, bevelSize:.06, bevelSegments:2 }), gold, 0, 0, .43);
        for (const side of [-1, 1]) { gem(g, side * .93, side * .53, .51, bright, .13); gem(g, side * .88, -side * .49, .51, paleGold, .08); }
        return g;
    }
    function guardianPower() {
        const g = medallion(pine, gold);
        raisedStar(g, 0, 0, .47, .83, bright);
        for (const side of [-1, 1]) {
            gem(g, side * .94, .63, .48, paleGold, .12);
            gem(g, side * .94, -.63, .48, silver, .1);
        }
        return g;
    }
    function musgoCurse() {
        const g = new THREE.Group();
        cylinder(g, 1.23, 1.23, .54, dark, 0, 0, 0, 18).rotation.x = Math.PI / 2;
        torus(g, 1.23, .17, ruby, 0, 0, .34);
        torus(g, .88, .065, red, 0, 0, .38);
        for (const angle of [-Math.PI / 4, Math.PI / 4]) {
            roundedBox(g, .24, 1.65, .15, .04, ruby, 0, 0, .47).rotation.z = angle;
        }
        for (const side of [-1, 1]) {
            const thorn = add(g, new THREE.ConeGeometry(.19, .7, 5), dark, side * .98, .72, .38);
            thorn.rotation.z = side * .5;
        }
        hazardBadge(g, .91, -.94, .68);
        return g;
    }
    const types = [
        { name:'Regalo', points:15, color:0xcf3344, make:()=>gift() },
        { name:'Esfera', points:8, color:0x4c98d1, make:ornament },
        { name:'Bastón', points:10, color:0xfff4de, make:candy },
        { name:'Estrella', points:35, color:0xf6c65a, make:star, special:true },
        { name:'Campana', points:15, color:0xf6c65a, make:bell },
        { name:'Regalo dorado', points:70, color:0xf6c65a, make:()=>gift(true), special:true },
        { name:'Carbón travieso', points:-MotionPlayConfig.coalPenalty, color:0xc3455a, make:coal, negative:true, kind:'coal' },
        { name:'Don Musgo', points:-MotionPlayConfig.donMusgoPenalty, color:0xe34b61, make:donMusgo, negative:true, kind:'musgo' },
        { name:'Tiempo lento', points:0, color:0x9ceaff, make:slowPower, power:'slow' },
        { name:'Santa al rescate', points:0, color:0xffd780, make:santaPower, power:'santa' },
        { name:'Rudolph', points:0, color:0xff626e, make:rudolphPower, power:'rudolph' },
        { name:'Velocidad x2', points:0, color:0x89dbff, make:speedPower, power:'speed' },
        { name:'Estrella guardiana', points:0, color:0xffe391, make:guardianPower, power:'guardian' },
        { name:'Eclipse de Musgo', points:0, color:0xe34b61, make:musgoCurse, power:'curse', negative:true }
    ];
    // Clones keep the same geometry and materials. Extrusions are built once per type,
    // including the models used by the rules screen, instead of on every launch.
    for (const type of types) {
        const build = type.make;
        let prototype;
        type.make = () => {
            prototype ||= build();
            return prototype.clone(true);
        };
    }
    return { types };
})();
