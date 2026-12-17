// Original procedural meshes; no third-party model or texture assets.
const ChristmasObjects = (() => {
    const mat = color => new THREE.MeshLambertMaterial({ color });
    const red = mat(0xcf3344), green = mat(0x168565), gold = mat(0xf6c65a);
    const white = mat(0xfff4de), dark = mat(0x372b48), blue = mat(0x4c98d1);
    const icy = mat(0x5aaed2), santaRed = mat(0xb43850), reindeerBrown = mat(0x9e6842), reindeerBase = mat(0x7c543e), skin = mat(0xf3c49c);
    const musgoTexture = new THREE.TextureLoader().load('don-musgo.png');
    musgoTexture.encoding = THREE.sRGBEncoding;
    const musgoMaterial = new THREE.SpriteMaterial({ map: musgoTexture, transparent: true, depthWrite: false });
    const auraMaterial = new THREE.MeshBasicMaterial({ color:0x89eb67, transparent:true, opacity:.8 });
    const add = (group, geometry, material, x = 0, y = 0, z = 0) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        group.add(mesh);
        return mesh;
    };
    const box = (g, w, h, d, m, x=0, y=0, z=0) => add(g, new THREE.BoxGeometry(w,h,d), m,x,y,z);
    const ball = (g, r, m, x=0, y=0, z=0) => add(g, new THREE.SphereGeometry(r, 20, 16), m,x,y,z);
    const cylinder = (g, rt, rb, h, m, x=0, y=0, z=0) => add(g, new THREE.CylinderGeometry(rt, rb, h, 16), m,x,y,z);
    function gift(special=false) {
        const g = new THREE.Group(), wrap = special ? gold : red, ribbon = special ? white : gold;
        box(g, 2.5, 2.25, 2.2, wrap);
        box(g, .38, 2.33, 2.25, ribbon);
        box(g, 2.55, .38, 2.25, ribbon);
        box(g, 2.65, .32, 2.32, wrap, 0, 1.18);
        add(g, new THREE.TorusGeometry(.5, .15, 8, 20), ribbon, -.35, 1.53, 0).rotation.y = .6;
        add(g, new THREE.TorusGeometry(.5, .15, 8, 20), ribbon, .35, 1.53, 0).rotation.y = -.6;
        return g;
    }
    function ornament() {
        const g = new THREE.Group();
        ball(g, 1.35, blue);
        cylinder(g, .33, .33, .3, gold, 0, 1.38);
        add(g, new THREE.TorusGeometry(.25, .08, 8, 16), gold, 0, 1.7);
        return g;
    }
    function candy() {
        const g = new THREE.Group();
        cylinder(g, .32, .32, 2.5, white, -.25, -.4);
        const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-.25,.85,0),new THREE.Vector3(0,1.25,0),new THREE.Vector3(.55,1.2,0),new THREE.Vector3(.85,.75,0)]);
        add(g, new THREE.TubeGeometry(curve, 20, .32, 8, false), white);
        for (let i=0;i<5;i++) box(g,.68,.22,.7,red,-.25,-1.35+i*.52);
        ball(g,.34,red,.84,.75);
        return g;
    }
    function star() {
        const g = new THREE.Group(), shape = new THREE.Shape();
        for (let i=0;i<10;i++) {
            const a = i*Math.PI/5-Math.PI/2, r = i%2 ? .62 : 1.5;
            const x=Math.cos(a)*r,y=Math.sin(a)*r;
            if(i===0) shape.moveTo(x,y); else shape.lineTo(x,y);
        }
        shape.closePath();
        const mesh = add(g,new THREE.ExtrudeGeometry(shape,{depth:.42,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:2}),gold);
        mesh.position.z=-.2;
        return g;
    }
    function bell() {
        const g = new THREE.Group();
        add(g,new THREE.CylinderGeometry(.5,1.25,1.7,24,1,false),gold,0,-.1);
        cylinder(g,1.3,1.3,.25,gold,0,-1);
        ball(g,.32,dark,0,-1.33);
        add(g,new THREE.TorusGeometry(.34,.12,8,16),red,0,1);
        return g;
    }
    function coal() {
        const g = new THREE.Group();
        add(g,new THREE.DodecahedronGeometry(1.45,0),dark);
        ball(g,.18,red,-.45,.25,1.27); ball(g,.18,red,.45,.25,1.27);
        box(g,.65,.1,.1,red,0,-.45,1.27);
        return g;
    }
    function donMusgo() {
        const g = new THREE.Group();
        const sprite = new THREE.Sprite(musgoMaterial);
        sprite.scale.set(5.4, 5.4, 1);
        g.add(sprite);
        const aura = add(g, new THREE.TorusGeometry(2.15, .12, 8, 28), auraMaterial, 0, 0, -.15);
        aura.rotation.z = .15;
        return g;
    }
    function medallion(material) {
        const g = new THREE.Group();
        ball(g, 1.27, material);
        add(g, new THREE.TorusGeometry(1.26, .17, 8, 28), gold, 0, 0, .35);
        return g;
    }
    function slowPower() {
        const g = medallion(icy);
        for (let i = 0; i < 6; i++) {
            const bar = box(g, .13, 1.62, .14, white, 0, 0, 1.2);
            bar.rotation.z = i * Math.PI / 6;
        }
        return g;
    }
    function santaPower() {
        const g = medallion(santaRed);
        ball(g, .67, white, 0, -.22, 1.11);
        ball(g, .51, skin, 0, .07, 1.42);
        add(g, new THREE.ConeGeometry(.55, .85, 12), red, 0, .76, 1.37);
        ball(g, .17, white, 0, 1.13, 1.38);
        ball(g, .08, dark, -.2, .17, 1.84); ball(g, .08, dark, .2, .17, 1.84);
        return g;
    }
    function rudolphPower() {
        const g = medallion(reindeerBase), brown = reindeerBrown;
        ball(g, .62, brown, 0, -.04, 1.12);
        ball(g, .2, red, 0, -.26, 1.69);
        ball(g, .08, dark, -.23, .12, 1.64); ball(g, .08, dark, .23, .12, 1.64);
        for (const side of [-1, 1]) {
            const horn = cylinder(g, .09, .09, .95, brown, side * .48, .72, 1.12);
            horn.rotation.z = side * .45;
        }
        return g;
    }
    const types = [
        { name:'Regalo', points:20, color:0xcf3344, make:()=>gift() },
        { name:'Esfera', points:10, color:0x4c98d1, make:ornament },
        { name:'Bastón', points:15, color:0xfff4de, make:candy },
        { name:'Estrella', points:50, color:0xf6c65a, make:star },
        { name:'Campana', points:20, color:0xf6c65a, make:bell },
        { name:'Regalo dorado', points:100, color:0xf6c65a, make:()=>gift(true) },
        { name:'Carbón travieso', points:-MotionPlayConfig.coalPenalty, color:0x772b45, make:coal, negative:true, kind:'coal' },
        { name:'Don Musgo', points:-MotionPlayConfig.donMusgoPenalty, color:0x43b890, make:donMusgo, negative:true, kind:'musgo' },
        { name:'Tiempo lento', points:0, color:0x9ceaff, make:slowPower, power:'slow' },
        { name:'Santa al rescate', points:0, color:0xffd780, make:santaPower, power:'santa' },
        { name:'Rudolph', points:0, color:0xff626e, make:rudolphPower, power:'rudolph' }
    ];
    return { types };
})();
