/* ==========================================================================
   Fogli — carta che vola dietro i pannelli di "Chi sono" (three.js).
   Ogni foglio si piega e sbatte nel vertex shader; il vento nasce dalla
   velocità dello scorrimento orizzontale di .pagina--chi: più si scorre
   veloce, più i fogli si scompigliano nella direzione del movimento.
   Con animazioni ferme o prefers-reduced-motion i fogli restano sospesi.
   ========================================================================== */
import * as THREE from 'three';

const track = document.querySelector('.pagina--chi');
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const calm = () => reduce.matches || root.classList.contains('paused');

if (track) avvia();

function avvia() {
    const canvas = document.createElement('canvas');
    canvas.className = 'fogli';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch { canvas.remove(); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
    camera.position.set(0, 0, 12);

    /* ---------- atlante: 4 tipi di foglio disegnati su canvas ---------- */
    const atlas = disegnaAtlante();
    const tex = new THREE.CanvasTexture(atlas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    const mobile = matchMedia('(max-width: 820px)').matches;
    const N = mobile ? 20 : 44;
    const geo = new THREE.PlaneGeometry(1, 1.414, 14, 18);
    const aVar = new Float32Array(N), aFase = new Float32Array(N), aSbatti = new Float32Array(N), aCurva = new Float32Array(N);
    geo.setAttribute('aVar', new THREE.InstancedBufferAttribute(aVar, 1));
    geo.setAttribute('aFase', new THREE.InstancedBufferAttribute(aFase, 1));
    const attSbatti = new THREE.InstancedBufferAttribute(aSbatti, 1);
    attSbatti.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aSbatti', attSbatti);
    geo.setAttribute('aCurva', new THREE.InstancedBufferAttribute(aCurva, 1));

    const mat = new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: true,
        uniforms: {
            uTempo: { value: 0 },
            uTex: { value: tex },
            uNebbia: { value: new THREE.Color(0x050505) },
        },
        vertexShader: /* glsl */`
            attribute float aVar; attribute float aFase; attribute float aSbatti; attribute float aCurva;
            uniform float uTempo;
            varying vec2 vUv; varying vec3 vPos; varying float vVar; varying float vProf;
            void main() {
                vec3 p = position;
                float t = uTempo * (1.6 + aSbatti * 2.2) + aFase;
                // onda che corre lungo il foglio + arricciatura del bordo
                float onda = sin(p.y * 3.1 + t) * 0.5 + sin(p.x * 4.3 - t * 1.3) * 0.35;
                p.z += onda * (0.035 + aSbatti * 0.16);
                p.z += (p.x * p.x) * aCurva + (p.y + 0.7) * (p.y + 0.7) * aSbatti * 0.12;
                vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
                vPos = mv.xyz; vProf = -mv.z; vUv = uv; vVar = aVar;
                gl_Position = projectionMatrix * mv;
            }`,
        fragmentShader: /* glsl */`
            uniform sampler2D uTex; uniform vec3 uNebbia;
            varying vec2 vUv; varying vec3 vPos; varying float vVar; varying float vProf;
            void main() {
                vec2 uv = vec2((vUv.x + vVar) * 0.25, vUv.y);
                vec4 c = texture2D(uTex, uv);
                vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
                vec3 L = normalize(vec3(-0.4, 0.8, 0.6));
                float luce = 0.35 + 0.65 * abs(dot(n, L));
                // il retro del foglio è più scuro e senza inchiostro
                if (!gl_FrontFacing) c.rgb = mix(c.rgb, vec3(0.78, 0.76, 0.72), 0.75) * 0.8;
                vec3 col = c.rgb * luce;
                float nebbia = smoothstep(7.0, 25.0, vProf);
                col = mix(col * 0.82, uNebbia, nebbia * 0.9);
                gl_FragColor = vec4(col, 0.92);
                #include <colorspace_fragment>
            }`,
    });

    const mesh = new THREE.InstancedMesh(geo, mat, N);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    scene.add(mesh);

    /* ---------- stato fisico di ogni foglio ---------- */
    const r = (a, b) => a + Math.random() * (b - a);
    const fogli = [];
    for (let i = 0; i < N; i++) {
        const z = r(-16, 1.5);
        fogli.push({
            p: new THREE.Vector3(0, 0, z), v: new THREE.Vector3(r(-.2, .2), r(-.1, .05), 0),
            q: new THREE.Euler(r(0, 6.28), r(0, 6.28), r(0, 6.28)), w: new THREE.Vector3(r(-.3, .3), r(-.3, .3), r(-.3, .3)),
            s: r(.55, 1.05) * (z > 0 ? .8 : 1), peso: r(.6, 1.4), seme: r(0, 100),
        });
        aVar[i] = Math.random() < .14 ? 3 : Math.floor(r(0, 3));
        aFase[i] = r(0, 6.28);
        aCurva[i] = r(-.12, .18);
    }

    let W = 1, H = 1;
    const meta = z => { // mezza larghezza / altezza del campo visivo a quella profondità
        const h = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - z);
        return [h * camera.aspect, h];
    };
    function ridimensiona() {
        W = innerWidth; H = innerHeight;
        renderer.setSize(W, H, false);
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
    }
    ridimensiona();
    addEventListener('resize', ridimensiona);

    // posizioni iniziali sparse su tutto lo schermo
    fogli.forEach(f => { const [mx, my] = meta(f.p.z); f.p.x = r(-mx, mx) * 1.1; f.p.y = r(-my, my) * 1.1; });

    /* ---------- vento dallo scorrimento ---------- */
    const posizione = () => (window.__chiX ?? scrollY);
    let ultimoX = posizione(), vento = 0, raffica = 0, mouseX = 0, mouseY = 0;
    addEventListener('pointermove', e => { mouseX = e.clientX / W * 2 - 1; mouseY = e.clientY / H * 2 - 1; }, { passive: true });

    const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = new THREE.Vector3();
    let prima = performance.now(), tempo = 0;
    let visibile = true;
    document.addEventListener('visibilitychange', () => { visibile = !document.hidden; if (visibile) prima = performance.now(); });

    function frame() {
        requestAnimationFrame(frame);
        if (!visibile) return;
        const ora = performance.now();
        const dt = Math.min((ora - prima) / 1000, 1 / 20); prima = ora; tempo += dt;
        const fermo = calm();
        const t = tempo;

        const x = posizione();
        const vel = (x - ultimoX) / Math.max(dt, 1e-3) / Math.max(W, 1); // larghezze schermo al secondo
        ultimoX = x;
        // il vento insegue la velocità, la raffica decade più lenta: i fogli continuano a volare dopo lo stop
        vento += (-vel * 9 - vento) * (1 - Math.exp(-dt * 6));
        raffica = Math.max(raffica * Math.exp(-dt * 1.4), Math.min(Math.abs(vel), 3));

        mat.uniforms.uTempo.value = fermo ? 0 : t;
        camera.position.x += ((fermo ? 0 : mouseX * .35) - camera.position.x) * .04;
        camera.position.y += ((fermo ? 0 : -mouseY * .25) - camera.position.y) * .04;
        camera.lookAt(0, 0, -4);

        for (let i = 0; i < N; i++) {
            const f = fogli[i];
            if (!fermo) {
                const prof = THREE.MathUtils.clamp((f.p.z + 16) / 17.5, .15, 1); // i fogli vicini sentono più vento
                const turbo = Math.sin(t * .7 + f.seme) * .5 + Math.sin(t * 1.9 + f.seme * 2.3) * .25;
                const ax = vento * prof / f.peso + turbo * .25 + Math.sin(t * .23) * .08;
                const ay = -0.18 / f.peso + Math.cos(t * 1.1 + f.seme) * .22 + raffica * Math.sin(f.seme + t * 3) * 1.1 / f.peso;
                const az = raffica * Math.cos(f.seme * 1.7 + t * 2) * .6;
                const att = 1 - Math.exp(-dt * 1.6);
                f.v.x += (ax - f.v.x) * att;
                f.v.y += (ay - f.v.y) * att;
                f.v.z += (az - f.v.z) * att;
                f.p.addScaledVector(f.v, dt);
                f.p.z = THREE.MathUtils.clamp(f.p.z, -17, 2);

                const giro = .25 + raffica * 2.2 + Math.abs(vento) * .12;
                f.q.x += (f.w.x * giro + f.v.y * .4) * dt;
                f.q.y += (f.w.y * giro + f.v.x * .25) * dt;
                f.q.z += (f.w.z * giro - f.v.x * .3) * dt;

                // fuori schermo: rientra dal lato opposto
                const [mx, my] = meta(f.p.z);
                const bx = mx * 1.25 + 1, by = my * 1.25 + 1;
                if (f.p.x > bx) { f.p.x = -bx; f.p.y = r(-my, my); }
                else if (f.p.x < -bx) { f.p.x = bx; f.p.y = r(-my, my); }
                if (f.p.y < -by) { f.p.y = by; f.p.x = r(-mx, mx); }
                else if (f.p.y > by) { f.p.y = -by; f.p.x = r(-mx, mx); }

                aSbatti[i] += (Math.min(1, .15 + raffica * .6 + Math.abs(f.v.x) * .12) - aSbatti[i]) * att;
            }
            qq.setFromEuler(f.q);
            sc.setScalar(f.s);
            m4.compose(f.p, qq, sc);
            mesh.setMatrixAt(i, m4);
        }
        mesh.instanceMatrix.needsUpdate = true;
        attSbatti.needsUpdate = true;
        renderer.render(scene, camera);
    }
    frame();
}

/* Quattro fogli affiancati: righe, quadretti, appunti, cremisi. */
function disegnaAtlante() {
    const w = 256, h = 362, c = document.createElement('canvas');
    c.width = w * 4; c.height = h;
    const g = c.getContext('2d');
    const carta = ['#E8E6E1', '#DEDBD3', '#E3E0D8', '#C81035'];
    for (let k = 0; k < 4; k++) {
        const x0 = k * w;
        g.save();
        g.beginPath(); g.rect(x0, 0, w, h); g.clip();
        g.fillStyle = carta[k]; g.fillRect(x0, 0, w, h);
        const ink = k === 3 ? 'rgba(5,5,5,.45)' : 'rgba(5,5,5,.22)';
        g.strokeStyle = ink; g.lineWidth = 1.5;
        if (k === 0 || k === 3) {
            for (let y = 48; y < h - 20; y += 18) { g.beginPath(); g.moveTo(x0 + 18, y); g.lineTo(x0 + w - 18, y); g.stroke(); }
            g.strokeStyle = k === 3 ? 'rgba(232,230,225,.6)' : 'rgba(200,16,53,.55)';
            g.beginPath(); g.moveTo(x0 + 40, 0); g.lineTo(x0 + 40, h); g.stroke();
        } else if (k === 1) {
            for (let y = 14; y < h; y += 16) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); }
            for (let x = 14; x < w; x += 16) { g.beginPath(); g.moveTo(x0 + x, 0); g.lineTo(x0 + x, h); g.stroke(); }
        }
        // scarabocchi: righe di "testo" a mano
        g.strokeStyle = k === 3 ? 'rgba(232,230,225,.75)' : 'rgba(5,5,5,.6)';
        g.lineWidth = 2.2; g.lineCap = 'round';
        let y = 64;
        for (let l = 0; l < 9; l++, y += (k === 0 || k === 3) ? 36 : 30) {
            let x = x0 + 52, fine = x0 + w - 24 - Math.random() * 70;
            g.beginPath(); g.moveTo(x, y);
            while (x < fine) { x += 6; g.lineTo(x, y - 3 + Math.sin(x * .55) * 4 + Math.random() * 2); }
            g.stroke();
        }
        g.font = '40px "Nero Mano", "Reenie Beanie", cursive';
        g.fillStyle = k === 3 ? '#E8E6E1' : '#C81035';
        g.fillText('oakvx', x0 + 52, 40);
        g.restore();
    }
    return c;
}
