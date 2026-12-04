/* Wrapped, la scena three.js dietro l'apertura e dietro ogni scheda. Tre ambienti nello stesso motore:
   - onde: un piano suddiviso, deformato e colorato dallo shader (archi concentrici viola/pervinca/lime);
   - tunnel: anelli al neon che vengono incontro alla camera;
   - vinile: un disco che gira, inclinato, sopra le onde.
   Il motore disegna su un canvas WebGL; wrapped-ui.js lo copia nelle schede (e nei PNG). */
import * as THREE from 'three';

export const VIOLA = '#6E4BFF', PERVINCA = '#8FB0FF', LIME = '#C8F03C', BIANCO = '#F4F4F4';
const TAVOLOZZE = [
    [VIOLA, PERVINCA, LIME],
    [LIME, PERVINCA, BIANCO],
    [VIOLA, '#C04BFF', PERVINCA],
];

const CAMPO = /* glsl */`
uniform float uTime, uFreq, uSeed, uAsp, uCentro;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed * 17.0) * 43758.5453); }
float rumore(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float distanza(vec2 p){
    vec2 q = p - vec2(0.0, uCentro);
    float d = length(vec2(q.x * 0.8 / sqrt(max(uAsp, 1.0)), q.y));
    return d + (rumore(p * 1.4 + vec2(uTime * 0.1, -uTime * 0.07)) - 0.5) * 0.16;
}
float onda(vec2 p){ return sin(distanza(p) * uFreq - uTime * 1.1); }
vec2 punto(vec2 xy){ return xy * vec2(uAsp, 1.0) * 2.4; }
`;

const VERTICE = /* glsl */`
${CAMPO}
uniform float uAmp;
varying vec2 vXY;
void main(){
    vXY = position.xy;
    vec3 pos = position;
    vec2 p = punto(position.xy);
    pos.z += onda(p) * uAmp * smoothstep(0.1, 0.8, abs(p.y - uCentro));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}`;

const FRAMMENTO = /* glsl */`
${CAMPO}
uniform vec3 uA, uB, uC;
uniform float uBuio, uLuce;
varying vec2 vXY;
void main(){
    vec2 p = punto(vXY);
    float w = onda(p);
    float cresta = smoothstep(0.45, 1.0, w);
    float alone = smoothstep(0.0, 1.0, w) * 0.18;
    vec3 col = mix(uA, uB, smoothstep(0.15, 0.6, cresta));
    col = mix(col, uC, smoothstep(0.82, 1.0, cresta));
    float d = length(p - vec2(0.0, uCentro));
    float buio = smoothstep(uBuio, uBuio + 0.22, abs(p.y - uCentro)) * smoothstep(uBuio * 0.8, uBuio * 1.6, d);
    float lati = exp(-pow(p.x / max(uAsp * 1.6, 0.9), 2.0) * 1.2);
    float lontano = 1.0 - smoothstep(1.0, 1.6, d) * 0.6;
    col *= (cresta * 1.3 + alone) * buio * lati * lontano * uLuce;
    col += (h(gl_FragCoord.xy * 0.37 + fract(uTime)) - 0.5) * 0.035;
    gl_FragColor = vec4(max(col, 0.0), 1.0);
}`;

/** La faccia del vinile: solchi, riflesso, etichetta viola e lime, o la copertina se c'è. */
function texturaVinile(copertina = null) {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d'), W = 1024, M = W / 2;
    g.fillStyle = '#07070b'; g.beginPath(); g.arc(M, M, M, 0, 7); g.fill();
    for (let r = M * 0.36; r < M * 0.98; r += 3.2) {
        g.strokeStyle = `rgba(143,176,255,${0.05 + 0.06 * Math.abs(Math.sin(r * 0.21))})`;
        g.lineWidth = 1.2; g.beginPath(); g.arc(M, M, r, 0, 7); g.stroke();
    }
    // due spicchi di luce, come sotto una lampada
    for (const a of [0.6, 0.6 + Math.PI]) {
        const l = g.createRadialGradient(M, M, M * 0.35, M, M, M);
        l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.7, 'rgba(200,240,60,.10)'); l.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = l; g.beginPath(); g.moveTo(M, M); g.arc(M, M, M, a - 0.22, a + 0.22); g.fill();
    }
    if (copertina) {
        g.save(); g.beginPath(); g.arc(M, M, M * 0.34, 0, 7); g.clip();
        g.drawImage(copertina, M - M * 0.34, M - M * 0.34, M * 0.68, M * 0.68);
        g.restore();
        g.strokeStyle = LIME; g.lineWidth = 6; g.beginPath(); g.arc(M, M, M * 0.34, 0, 7); g.stroke();
    } else {
        g.fillStyle = VIOLA; g.beginPath(); g.arc(M, M, M * 0.33, 0, 7); g.fill();
        g.fillStyle = LIME; g.beginPath(); g.moveTo(M, M); g.arc(M, M, M * 0.33, -0.7, 1.3); g.fill();
        g.fillStyle = '#07070b'; g.font = '800 64px "Nero Sans", sans-serif'; g.textAlign = 'center';
        g.fillText('WRAPPED', M, M - 70);
    }
    g.fillStyle = '#07070b';
    g.beginPath(); g.arc(M, M, M * 0.025, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}

/** Il motore: un renderer, una camera, i tre ambienti. `disegna` restituisce il canvas WebGL. */
export function motore(canvas, { ratio = 1 } = {}) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(ratio);
    renderer.setClearColor(0x000000, 1);
    const scena = new THREE.Scene();
    scena.fog = new THREE.Fog(0x000000, 4, 24);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    camera.position.set(0, 0, 4);

    // onde
    const uniforms = {
        uTime: { value: 0 }, uFreq: { value: 30 }, uSeed: { value: 0 }, uAsp: { value: 1 }, uCentro: { value: 0 },
        uAmp: { value: 0.12 }, uBuio: { value: 0.32 }, uLuce: { value: 1 },
        uA: { value: new THREE.Color(VIOLA) }, uB: { value: new THREE.Color(PERVINCA) }, uC: { value: new THREE.Color(LIME) },
    };
    const piano = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 220, 220),
        new THREE.ShaderMaterial({ uniforms, vertexShader: VERTICE, fragmentShader: FRAMMENTO, fog: false }));
    scena.add(piano);

    // tunnel: ogni anello è un filo sottile e un alone largo, sommati
    const tunnel = new THREE.Group();
    const ANELLI = 30, PASSO = 0.85, LUNGO = ANELLI * PASSO;
    const filo = new THREE.TorusGeometry(1, 0.012, 8, 160), alone = new THREE.TorusGeometry(1, 0.06, 8, 160);
    const anelli = [];
    for (let i = 0; i < ANELLI; i++) {
        const colore = new THREE.Color([VIOLA, PERVINCA, LIME][i % 3]);
        const a = new THREE.Group();
        a.add(new THREE.Mesh(filo, new THREE.MeshBasicMaterial({ color: colore, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
        a.add(new THREE.Mesh(alone, new THREE.MeshBasicMaterial({ color: colore, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })));
        tunnel.add(a); anelli.push(a);
    }
    scena.add(tunnel);

    // vinile, con le sue luci
    const vinile = new THREE.Group();
    const faccia = new THREE.MeshStandardMaterial({ map: texturaVinile(), roughness: 0.32, metalness: 0.45 });
    const bordo = new THREE.MeshStandardMaterial({ color: 0x07070b, roughness: 0.4, metalness: 0.5 });
    const disco = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.025, 128), [bordo, faccia, faccia]);
    vinile.add(disco);
    const luci = new THREE.Group();
    luci.add(new THREE.AmbientLight(0xffffff, 0.9));
    const l1 = new THREE.PointLight(VIOLA, 40, 0, 2); l1.position.set(-2, 2, 3);
    const l2 = new THREE.PointLight(LIME, 30, 0, 2); l2.position.set(2.5, -1, 2.5);
    const l3 = new THREE.DirectionalLight(0xffffff, 2); l3.position.set(0, 3, 2);
    luci.add(l1, l2, l3);
    vinile.add(luci);
    scena.add(vinile);
    let etichetta = null;

    // galleria: le copertine che arrivano dal fondo del tunnel
    const galleria = new THREE.Group();
    const quadro = new THREE.PlaneGeometry(1, 1);
    let quadri = [];
    scena.add(galleria);
    function copertine(immagini) {
        for (const q of quadri) { q.material.map.dispose(); q.material.dispose(); galleria.remove(q); }
        quadri = [];
        const lista = immagini.filter(Boolean);
        if (!lista.length) return;
        // almeno 14 quadri: le copertine si ripetono se sono poche
        for (let i = 0; i < Math.max(14, lista.length); i++) {
            const tex = new THREE.Texture(lista[i % lista.length]);
            tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
            const q = new THREE.Mesh(quadro, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
            galleria.add(q); quadri.push(q);
        }
    }

    let lw = 0, lh = 0;
    return {
        canvas: renderer.domElement,
        copertine,
        /** v: { scena: 'onde'|'tunnel'|'vinile'|'galleria', freq, seme, centro, buio, amp, tavolozza, vinileY, etichetta } */
        disegna(w, h, t, v = {}, inclina = [0, 0]) {
            if (w !== lw || h !== lh) { renderer.setSize(w, h, false); lw = w; lh = h; }
            const asp = w / h;
            camera.aspect = asp; camera.updateProjectionMatrix();
            const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), visW = visH * asp;
            const tipo = v.scena || 'onde';
            const [a, b, c] = TAVOLOZZE[v.tavolozza || 0];
            uniforms.uA.value.set(a); uniforms.uB.value.set(b); uniforms.uC.value.set(c);

            const conGalleria = tipo === 'galleria' && quadri.length > 0;
            piano.visible = tipo !== 'tunnel' && tipo !== 'galleria';
            tunnel.visible = tipo === 'tunnel' || tipo === 'galleria';
            vinile.visible = tipo === 'vinile';
            galleria.visible = conGalleria;

            if (piano.visible) {
                piano.scale.set(visH * 1.35 * asp, visH * 1.35, 1);
                piano.position.set(0, 0, 0);
                piano.rotation.set(-0.18 + inclina[1] * 0.12, inclina[0] * 0.16, 0);
                uniforms.uTime.value = t;
                uniforms.uAsp.value = asp;
                uniforms.uFreq.value = v.freq ?? 30;
                uniforms.uSeed.value = v.seme ?? 0;
                uniforms.uCentro.value = v.centro ?? 0;
                uniforms.uBuio.value = v.buio ?? 0.32;
                uniforms.uAmp.value = v.amp ?? 0.12;
                uniforms.uLuce.value = tipo === 'vinile' ? 0.55 : 1;
            }
            if (tunnel.visible) {
                const raggio = Math.max(visW, visH) * 0.42;
                anelli.forEach((anello, i) => {
                    const z = ((i * PASSO + t * 1.6) % LUNGO) - LUNGO + 3.2;
                    anello.position.set(Math.sin(t * 0.6 + i * 0.35) * 0.18, Math.cos(t * 0.5 + i * 0.3) * 0.12, z);
                    anello.rotation.set(0, 0, Math.sin(t * 0.4 + i) * 0.3);
                    anello.scale.set(raggio * 0.75, raggio, 1);
                    const vicino = THREE.MathUtils.smoothstep(z, -LUNGO + 3.2, -LUNGO + 7) * (1 - THREE.MathUtils.smoothstep(z, 2.2, 3.2));
                    anello.children[0].material.opacity = vicino;
                    anello.children[1].material.opacity = vicino * 0.16;
                });
                tunnel.rotation.set(inclina[1] * 0.15, inclina[0] * 0.2, 0);
            }
            if (conGalleria) {
                const raggio = Math.max(visW, visH) * 0.3, n = quadri.length, passo = 26 / n;
                quadri.forEach((q, i) => {
                    const z = ((i * passo + t * 1.3) % 26) - 26 + 3;
                    const a = i * 2.399 + t * 0.15;
                    q.position.set(Math.cos(a) * raggio * 0.85, Math.sin(a) * raggio, z);
                    q.rotation.set(Math.sin(t * 0.7 + i) * 0.25, Math.cos(t * 0.6 + i) * 0.35, Math.sin(i) * 0.15);
                    q.scale.setScalar(visW * 0.32);
                    q.material.opacity = THREE.MathUtils.smoothstep(z, -23, -17) * (1 - THREE.MathUtils.smoothstep(z, 2, 3));
                });
                galleria.rotation.set(inclina[1] * 0.15, inclina[0] * 0.2, 0);
            }
            if (vinile.visible) {
                const voluta = v.etichetta || null;
                if (voluta !== etichetta) {
                    faccia.map.dispose(); faccia.map = texturaVinile(voluta); faccia.needsUpdate = true;
                    etichetta = voluta;
                }
                const r = visW * 0.46;
                vinile.scale.setScalar(r);
                vinile.position.set(0, (v.vinileY ?? -0.3) * visH, 0.4);
                vinile.rotation.set(1.05 + inclina[1] * 0.15, inclina[0] * 0.25, -0.12);
                disco.rotation.y = -t * 0.9;
                luci.scale.setScalar(1 / r);
            }
            renderer.render(scena, camera);
            return renderer.domElement;
        },
    };
}

/** Senza WebGL: ellissi ferme, stessi colori. */
export function sfondoPiano(ctx, w, h, v = {}) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    const cy = h / 2 - (v.centro ?? 0) * h / 2.4;
    ctx.lineWidth = w * 0.012;
    for (let i = 1; i < 9; i++) {
        const r = i * h * 0.075;
        ctx.strokeStyle = [VIOLA, PERVINCA, LIME][i % 3];
        ctx.globalAlpha = 0.55;
        ctx.beginPath(); ctx.ellipse(w / 2, cy, r * 1.4, r, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const g = ctx.createLinearGradient(0, cy - h * 0.25, 0, cy + h * 0.25);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, '#000'); g.addColorStop(0.7, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, cy - h * 0.25, w, h * 0.5);
}
