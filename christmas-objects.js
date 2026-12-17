// Original procedural meshes; no third-party model or texture assets.
const ChristmasObjects = (() => {
    const mat = color => new THREE.MeshLambertMaterial({ color });
    const red = mat(0xcf3344), green = mat(0x168565), gold = mat(0xf6c65a);
    const white = mat(0xfff4de), dark = mat(0x372b48), blue = mat(0x4c98d1);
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
        const coat = mat(0x183f66), brass = mat(0xc89343), glow = new THREE.MeshLambertMaterial({ color:0xffd970, emissive:0x9b610e });
        // Angular leaf head and long blue coat give him a distinct silhouette.
        add(g,new THREE.ConeGeometry(.83,1.75,5),green,0,.84);
        ball(g,.7,green,0,.68,.05);
        add(g,new THREE.ConeGeometry(.64,1.85,6),coat,0,-.58);
        cylinder(g,.22,.22,1.25,green,-.76,-.45).rotation.z=-.35;
        cylinder(g,.22,.22,1.05,green,.72,-.36).rotation.z=.35;
        ball(g,.18,glow,-.27,.78,.65); ball(g,.18,glow,.27,.78,.65);
        box(g,.48,.09,.12,dark,0,.37,.7);
        box(g,.65,.16,.3,brass,0,-.72,.63);
        box(g,.43,.2,.7,dark,-.38,-1.52,.05);
        box(g,.43,.2,.7,dark,.38,-1.52,.05);
        // Lantern that steals the workshop's light.
        cylinder(g,.08,.08,.7,brass,1.03,-.91);
        box(g,.56,.7,.4,brass,1.03,-1.43,.12);
        box(g,.37,.47,.43,glow,1.03,-1.43,.18);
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
        { name:'Don Musgo', points:-MotionPlayConfig.donMusgoPenalty, color:0x43b890, make:donMusgo, negative:true, kind:'musgo' }
    ];
    return { types };
})();
