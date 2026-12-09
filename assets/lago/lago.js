/* Il laghetto della home: acqua vista dall'alto che si increspa sotto il cursore,
   koi che nuotano sul fondo di sassi, papere di gomma che galleggiano, ninfee,
   petali e cespugli di pervinca sui bordi.

   Come si disegna, a ogni fotogramma:
   1. una simulazione d'onda (altezza e velocità in una texture, due che si alternano)
      riceve le gocce del cursore, delle papere e dei pesci;
   2. il fondo (sassi, koi, ombre) si disegna in una texture a parte;
   3. papere, ninfee e fiori si disegnano capovolti in un'altra texture: il loro riflesso;
   4. per ogni punto dell'acqua lo shader segue due raggi: quello rifratto (Snell) scende
      fino al fondo, che è più basso al centro, e prende colore, caustiche e assorbimento;
      quello riflesso sale verso cielo, stelle, lampada e chiome degli alberi, o incontra
      il riflesso di papere e fiori. Fresnel decide quanto pesa ciascuno.

   Asset Poly Haven (CC0), ridotti per il web: papera.gltf (Rubber Duck Toy),
   pervinca.gltf (Periwinkle Plant), sassi.jpg (River Small Rocks). Tutto il resto è codice. */
import * as THREE from 'three';
import { GLTFLoader } from '../../gioco/vendor/three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from '../../gioco/vendor/three/addons/environments/RoomEnvironment.js';

const FOV = 40;
const INCLINA = THREE.MathUtils.degToRad(15);   // la camera guarda un po' in avanti: i riflessi si vedono
const FONDO = -1.35;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const angolo = a => Math.atan2(Math.sin(a), Math.cos(a));

/* le varietà di koi: base, macchie, terzo colore */
const KOI = [
    ['#f4efe6', '#e2401c', '#e2401c'],   // kohaku
    ['#f4efe6', '#e5481f', '#151515'],   // sanke
    ['#ec8a1c', '#f6b23a', '#f6b23a'],   // ogon arancio
    ['#1a1a1a', '#e24a1e', '#f4efe6'],   // showa
    ['#f6efe0', '#f2c14a', '#f2c14a'],   // yamabuki chiaro
    ['#e86a1a', '#f4efe6', '#e86a1a'],   // arancio e bianco
];

const GLSL_RUMORE = /* glsl */`
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
    float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
    }
    float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
`;

/* ----------------------------------------------------------- simulazione */
const SIM_VERT = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const SIM_FRAG = /* glsl */`
    precision highp float;
    uniform sampler2D stato;
    uniform vec2 px;
    uniform vec2 rett;        // misure del rettangolo simulato, in unità del mondo
    uniform vec4 gocce[8];    // u, v, raggio (mondo), forza
    uniform int quante;
    varying vec2 vUv;
    void main() {
        vec4 c = texture2D(stato, vUv);
        for (int i = 0; i < 8; i++) {
            if (i >= quante) break;
            float d = length((vUv - gocce[i].xy) * rett) / gocce[i].z;
            if (d < 1.0) c.r += (cos(d * 3.14159) * 0.5 + 0.5) * gocce[i].w;
        }
        float media = (texture2D(stato, vUv + vec2(px.x, 0.0)).r + texture2D(stato, vUv - vec2(px.x, 0.0)).r
                     + texture2D(stato, vUv + vec2(0.0, px.y)).r + texture2D(stato, vUv - vec2(0.0, px.y)).r) * 0.25;
        c.g += (media - c.r) * 2.0;
        c.g *= 0.991;
        c.r += c.g;
        c.r *= 0.999;
        // i bordi assorbono: niente onde che rimbalzano contro lo schermo
        vec2 b = smoothstep(0.0, 0.04, vUv) * smoothstep(0.0, 0.04, 1.0 - vUv);
        c.rg *= mix(0.9, 1.0, b.x * b.y);
        gl_FragColor = c;
    }
`;

/* ----------------------------------------------------------- superficie */
const ACQUA_VERT = /* glsl */`
    varying vec3 vW;
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const ACQUA_FRAG = /* glsl */`
    uniform sampler2D sotto, sim, riflessi;
    uniform vec2 ris, simPx;
    uniform vec4 rett;        // x0, z0, larghezza, profondità del rettangolo simulato
    uniform float t, haSim, haRiflessi, fondoY, cella, foglie;
    uniform vec3 lampada;     // verso la lampada calda che si specchia al centro
    uniform vec3 bagliore;
    uniform float raggioBagliore;
    uniform vec2 vasca;       // mezze misure del laghetto: più basso sui bordi
    uniform mat4 vp;
    varying vec3 vW;
    ${GLSL_RUMORE}

    float cellaW(vec2 p, float t) {
        vec2 i = floor(p), f = fract(p);
        float d1 = 8.0, d2 = 8.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 o = 0.5 + 0.42 * sin(t * 0.8 + 6.2831 * hash2(i + g));
            float d = length(g + o - f);
            if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        return d2 - d1;
    }
    float caustiche(vec2 p, float t) {
        p += 0.35 * vec2(vnoise(p * 0.6 + t * 0.07), vnoise(p * 0.6 - t * 0.06 + 5.0));
        float a = 1.0 - smoothstep(0.0, 0.2, cellaW(p * 0.85, t));
        float b = 1.0 - smoothstep(0.0, 0.24, cellaW(p * 1.3 + vec2(3.1, 1.7), t * 1.25));
        float chiazze = smoothstep(0.25, 0.75, vnoise(p * 0.22 + t * 0.02));
        return (a * a * 0.8 + b * b * 0.5) * (0.35 + 0.65 * chiazze);
    }
    vec2 onda(vec2 p, vec2 d, float k, float s, float a) { return d * k * a * cos(dot(p, d) * k + t * s); }
    vec2 suv(vec2 p) { return (p - rett.xy) / rett.zw; }
    float h(vec2 u) { return texture2D(sim, u).r; }

    /* profondità del laghetto: sui bordi è basso e si vedono i sassi, al centro è scuro */
    float profondita(vec2 p) {
        vec2 q = abs(p) / vasca;
        float bordo = max(q.x, q.y);
        return mix(1.6, 0.5, smoothstep(0.55, 1.05, bordo)) + (fbm(p * 0.5) - 0.5) * 0.4;
    }

    /* quello che sta sopra il laghetto, visto riflesso: cielo, stelle, lampada, chiome */
    vec3 cielo(vec3 R) {
        float e = clamp(R.y, 0.0, 1.0);
        vec3 c = mix(vec3(0.22, 0.4, 0.62), vec3(0.04, 0.09, 0.2), pow(e, 0.7));
        vec2 q = R.xz / (R.y + 0.3);
        float nub = smoothstep(0.5, 0.85, fbm(q * 1.4 + vec2(t * 0.012, 0.0)));
        c = mix(c, vec3(0.3, 0.4, 0.52), nub * 0.45);
        vec2 sq = floor(q * 70.0);
        float st = step(0.996, hash(sq)) * (0.55 + 0.45 * sin(t * 1.7 + hash(sq + 3.0) * 40.0));
        c += st * 0.9 * (1.0 - nub);
        float l = max(dot(R, lampada), 0.0);
        c += vec3(1.0, 0.85, 0.62) * (pow(l, 3000.0) * 1.5 + pow(l, 60.0) * 0.1);
        // rami e foglie che si sporgono sull'acqua, scuri contro il cielo
        float lato = smoothstep(0.18, 0.7, length(R.xz));
        float fo = fbm(q * 2.4 + 3.0) + fbm(q * 7.0) * 0.25;
        float chioma = smoothstep(0.5, 0.56, fo + lato * 0.45 - 0.18) * lato * foglie;
        c = mix(c, vec3(0.008, 0.025, 0.018) + vec3(0.02, 0.05, 0.025) * vnoise(q * 30.0), chioma);
        return c;
    }

    void main() {
        vec2 p = vW.xz;
        vec2 g = vec2(0.0);
        g += onda(p, vec2(0.8, 0.6), 2.1, 1.0, 0.008);
        g += onda(p, vec2(-0.5, 0.86), 3.3, 1.5, 0.005);
        g += onda(p, vec2(0.95, -0.3), 6.1, 2.3, 0.0025);
        // increspature piccole in tante direzioni: spezzano il riflesso della luna in luccichii
        for (int i = 0; i < 7; i++) {
            float a = float(i) * 2.399 + 0.4;
            vec2 d = vec2(cos(a), sin(a));
            float k = 7.0 + float(i) * 2.3;
            g += onda(p, d, k, 2.2 + float(i) * 0.37, 0.0022 / (1.0 + float(i) * 0.25));
        }
        if (haSim > 0.5) {
            vec2 u = suv(p);
            g += vec2(h(u + vec2(simPx.x, 0.0)) - h(u - vec2(simPx.x, 0.0)), h(u + vec2(0.0, simPx.y)) - h(u - vec2(0.0, simPx.y))) / (2.0 * cella) * 2.6;
        }
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
        vec3 V = normalize(cameraPosition - vW);

        /* rifrazione: il raggio entra in acqua (Snell), scende fino al fondo */
        vec3 T = refract(-V, n, 0.75);
        float ty = max(-T.y, 0.25);
        vec3 B = vW + T * (profondita(p) / ty);
        B = vW + T * (profondita(B.xz) / ty);
        vec3 Pf = vW + T * (-fondoY / ty);
        vec4 c4 = vp * vec4(Pf, 1.0);
        vec2 uv = clamp(c4.xy / c4.w * 0.5 + 0.5, 0.001, 0.999);
        vec3 fondo = texture2D(sotto, uv).rgb;

        /* caustiche: la luce che le onde concentrano sul fondo */
        float ca = caustiche(B.xz * 0.9, t);
        float cs = 0.0;
        if (haSim > 0.5) {
            vec2 b = suv(B.xz);
            float lap = h(b + vec2(simPx.x, 0.0)) + h(b - vec2(simPx.x, 0.0)) + h(b + vec2(0.0, simPx.y)) + h(b - vec2(0.0, simPx.y)) - 4.0 * h(b);
            cs = clamp(-lap / (cella * cella) * 0.06, -0.45, 2.4);
        }
        vec2 dg = (B.xz - bagliore.xz) / raggioBagliore;
        float bg = exp(-dot(dg, dg));
        fondo *= 0.6 + ca * (0.55 + bg * 0.7) + cs;
        fondo += vec3(1.0, 0.5, 0.16) * bg * (0.05 + ca * 0.12 + max(cs, 0.0) * 0.15);

        /* l'acqua assorbe: il rosso sparisce per primo, il fondo diventa blu e verde */
        float L = length(B - vW);
        vec3 assorbe = exp(-vec3(0.5, 0.21, 0.07) * L);
        vec3 sottoCol = fondo * assorbe + vec3(0.015, 0.085, 0.17) * (1.0 - assorbe);

        /* riflessione: il raggio rimbalza verso il cielo, o verso papere e fiori */
        vec3 R = reflect(-V, n);
        vec3 rif = cielo(R);
        if (haRiflessi > 0.5) {
            vec4 o = texture2D(riflessi, clamp(gl_FragCoord.xy / ris + n.xz * vec2(0.08, -0.08), 0.001, 0.999));
            rif = mix(rif, o.rgb * 0.7, o.a * 0.85);
        }
        float fr = 0.02 + 0.98 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
        fr = clamp(fr * 1.6 + 0.03, 0.0, 1.0);
        vec3 col = mix(sottoCol, rif, fr);

        float sp = max(dot(R, lampada), 0.0);
        col += vec3(1.0, 0.9, 0.72) * pow(sp, 6000.0) * 1.4;

        vec2 vg = gl_FragCoord.xy / ris - 0.5;
        col *= 1.0 - dot(vg, vg) * 0.8;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }
`;

/* ----------------------------------------------------------------- koi */
const KOI_VERT = /* glsl */`
    uniform float fase, ampiezza, curva;
    varying vec3 vP;
    varying vec3 vN;
    void main() {
        vec3 p = position;
        float w = clamp(0.45 - p.x, 0.0, 2.0);
        p.z += sin(p.x * 7.0 + fase) * ampiezza * w * w + curva * w * w * 0.35;
        vP = position;
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
`;
const KOI_FRAG = /* glsl */`
    uniform vec3 cA, cB, cC;
    uniform float seme, pinna;
    varying vec3 vP;
    varying vec3 vN;
    ${GLSL_RUMORE}
    void main() {
        vec3 col = cA;
        float m = fbm(vP.xz * vec2(5.0, 8.0) + seme);
        col = mix(col, cB, smoothstep(0.47, 0.53, m));
        float s = fbm(vP.xz * vec2(9.0, 12.0) + seme * 3.7);
        col = mix(col, cC, smoothstep(0.62, 0.66, s));
        float l = 0.5 + 0.6 * clamp(dot(vN, normalize(vec3(0.3, 0.6, 1.0))), 0.0, 1.0);
        col *= l;
        if (pinna > 0.5) col = mix(cB, cA, 0.45) * 1.08;
        gl_FragColor = vec4(col, pinna > 0.5 ? 0.62 : 1.0);
        #include <colorspace_fragment>
    }
`;

function geometriaKoi() {
    const g = new THREE.SphereGeometry(1, 28, 14);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const t = (x + 1) / 2;                       // 0 coda, 1 testa
        const w = 0.16 * Math.pow(Math.sin(Math.PI * (0.06 + 0.9 * t)), 0.75) * (0.3 + 0.7 * t);
        p.setXYZ(i, x * 0.5, y * w * 0.75, z * w);
    }
    g.computeVertexNormals();
    return g;
}

function geometriaPinne() {
    const coda = new THREE.Shape();
    coda.moveTo(0, 0);
    coda.quadraticCurveTo(-0.14, 0.2, -0.3, 0.19);
    coda.quadraticCurveTo(-0.2, 0.0, -0.3, -0.19);
    coda.quadraticCurveTo(-0.14, -0.2, 0, 0);
    const pinna = (lato) => {
        const s = new THREE.Shape();
        s.moveTo(0, 0);
        s.quadraticCurveTo(-0.02, 0.13 * lato, -0.12, 0.15 * lato);
        s.quadraticCurveTo(-0.1, 0.04 * lato, 0, 0);
        return s;
    };
    const geo = [new THREE.ShapeGeometry(coda, 8), new THREE.ShapeGeometry(pinna(1), 6), new THREE.ShapeGeometry(pinna(-1), 6)];
    geo[0].translate(-0.47, 0, 0);
    geo[1].translate(0.17, 0.06, 0);
    geo[2].translate(0.17, -0.06, 0);
    // le forme stanno su XY: si stendono sul piano orizzontale
    geo.forEach(g => g.rotateX(-Math.PI / 2));
    const tutte = new THREE.BufferGeometry();
    const pos = [], nor = [], idx = [];
    let base = 0;
    for (const g of geo) {
        const pp = g.attributes.position, nn = g.attributes.normal, ii = g.index;
        for (let i = 0; i < pp.count; i++) { pos.push(pp.getX(i), pp.getY(i), pp.getZ(i)); nor.push(nn.getX(i), nn.getY(i), nn.getZ(i)); }
        for (let i = 0; i < ii.count; i++) idx.push(ii.getX(i) + base);
        base += pp.count;
    }
    tutte.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    tutte.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    tutte.setIndex(idx);
    return tutte;
}

/* --------------------------------------------------------- piccole texture */
function texturaOmbra() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.5, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
}

function texturaNinfea() {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
    gr.addColorStop(0, '#4b7d34'); gr.addColorStop(0.7, '#2f5f2a'); gr.addColorStop(0.92, '#244b22'); gr.addColorStop(1, '#5b8740');
    x.fillStyle = gr; x.fillRect(0, 0, S, S);
    x.strokeStyle = 'rgba(170,205,120,.22)'; x.lineWidth = 1.4;
    for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        x.beginPath(); x.moveTo(S / 2, S / 2);
        x.quadraticCurveTo(S / 2 + Math.cos(a + 0.12) * S * 0.25, S / 2 + Math.sin(a + 0.12) * S * 0.25, S / 2 + Math.cos(a) * S * 0.49, S / 2 + Math.sin(a) * S * 0.49);
        x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function geometriaNinfea(r) {
    const tacca = rand(0.35, 0.6);
    const g = new THREE.CircleGeometry(r, 40, tacca / 2, Math.PI * 2 - tacca);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const d = Math.hypot(p.getX(i), p.getZ(i)) / r;
        p.setY(i, Math.pow(d, 6) * 0.025);
    }
    g.computeVertexNormals();
    return g;
}

function fiorDiLoto() {
    const fiore = new THREE.Group();
    const petalo = new THREE.SphereGeometry(1, 14, 8);
    petalo.scale(0.1, 0.025, 0.045);
    petalo.translate(0.09, 0, 0);
    const fuori = new THREE.MeshStandardMaterial({ color: '#f3a6c4', roughness: 0.55 });
    const dentro = new THREE.MeshStandardMaterial({ color: '#fde2ec', roughness: 0.5 });
    const anello = (n, mat, alza, scala, giro) => {
        for (let i = 0; i < n; i++) {
            const m = new THREE.Mesh(petalo, mat);
            const piv = new THREE.Group();
            piv.rotation.y = (i / n) * Math.PI * 2 + giro;
            m.rotation.z = alza;
            m.scale.setScalar(scala);
            piv.add(m); fiore.add(piv);
        }
    };
    anello(9, fuori, 0.35, 1, 0);
    anello(7, dentro, 0.8, 0.78, 0.3);
    const cuore = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshStandardMaterial({ color: '#f2c230', roughness: 0.6 }));
    cuore.position.y = 0.03;
    fiore.add(cuore);
    return fiore;
}

/* =============================================================== montaggio */
export function mount(canvas, opts = {}) {
    const lite = !!opts.lite;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, opts.maxDpr || 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setClearColor('#04121a');

    const galleggia = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    const tipoRT = galleggia ? THREE.HalfFloatType : THREE.UnsignedByteType;

    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    camera.up.set(0, 0, -1);

    const sopra = new THREE.Scene();
    const sotto = new THREE.Scene();
    sotto.background = new THREE.Color('#06212b');

    // tutto quello che galleggia sta in un gruppo: capovolto, diventa il riflesso
    const galleggianti = new THREE.Group();
    sopra.add(galleggianti);

    const pmrem = new THREE.PMREMGenerator(renderer);
    sopra.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    sopra.environmentIntensity = 0.35;
    pmrem.dispose();

    // la luna sta dietro al laghetto: il suo riflesso cade in alto, sopra il nome, e le onde lo spezzano
    const luce = new THREE.Vector3(0.06, Math.cos(INCLINA), -Math.sin(INCLINA) - 0.3).normalize();
    sopra.add(new THREE.HemisphereLight('#a9c8e8', '#0d2a2a', 1.1));
    const sole = new THREE.DirectionalLight('#ffd09a', 2.4);
    sole.position.copy(luce).multiplyScalar(10);
    sopra.add(sole);
    sotto.add(new THREE.HemisphereLight('#bfe6f2', '#123a44', 1.5));
    const soleSotto = new THREE.DirectionalLight('#ffe2b8', 1.4);
    soleSotto.position.copy(luce).multiplyScalar(10);
    sotto.add(soleSotto);

    /* misure: il lato corto del laghetto vale sempre almeno ~6,5 unità */
    let W = 1, Hh = 1, hx = 1, hz = 1, zSu = -1, zGiu = 1, xSu = 1, xGiu = 1;
    const misura = (w, h) => {
        W = Math.max(1, w); Hh = Math.max(1, h);
        const asp = W / Hh;
        const d = Math.max(3.4, 2.5 / asp) / TAN;
        camera.aspect = asp;
        camera.position.set(0, d * Math.cos(INCLINA), d * Math.sin(INCLINA));
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        // dove cadono gli angoli dello schermo sull'acqua: un trapezio, più largo in alto
        const angolo = (x, y) => { ray.setFromCamera(ndc.set(x, y), camera); return ray.ray.intersectPlane(piano, punto) ? punto.clone() : new THREE.Vector3(x * 5, 0, -y * 5); };
        const su = angolo(1, 1), giu = angolo(1, -1);
        zSu = su.z; zGiu = giu.z; xSu = Math.abs(su.x); xGiu = Math.abs(giu.x);
        hx = Math.min(xSu, xGiu); hz = Math.min(-zSu, zGiu);
    };
    const fuori = (x, z, k) => Math.abs(x) > hx * k || z < zSu * k || z > zGiu * k;

    /* ------------------------------------------------- fondo e ombre */
    const ombraTex = texturaOmbra();
    const fondoMat = new THREE.MeshLambertMaterial({ color: '#cfdde0' });
    const fondo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), fondoMat);
    fondo.position.y = FONDO;
    sotto.add(fondo);
    const ombra = (scala, forza) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ map: ombraTex, transparent: true, opacity: forza, depthWrite: false, color: '#000' }));
        m.scale.setScalar(scala);
        m.position.y = FONDO + 0.01;
        m.renderOrder = 1;
        sotto.add(m);
        return m;
    };
    const ombreggia = (m, x, y, z) => {
        const d = y - FONDO;
        m.position.x = x - luce.x / luce.y * d;
        m.position.z = z - luce.z / luce.y * d;
    };

    /* ----------------------------------------------------------- koi */
    const corpoKoi = geometriaKoi(), pinneKoi = geometriaPinne();
    const pesci = [];
    const nPesci = lite ? 6 : 9;
    for (let i = 0; i < nPesci; i++) {
        const [a, b, c] = KOI[i % KOI.length];
        const uni = {
            fase: { value: rand(0, 6) }, ampiezza: { value: 0.06 }, curva: { value: 0 },
            cA: { value: new THREE.Color(a) }, cB: { value: new THREE.Color(b) }, cC: { value: new THREE.Color(c) },
            seme: { value: rand(0, 50) }, pinna: { value: 0 }
        };
        const corpo = new THREE.Mesh(corpoKoi, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: KOI_VERT, fragmentShader: KOI_FRAG }));
        const pinne = new THREE.Mesh(pinneKoi, new THREE.ShaderMaterial({
            uniforms: { ...uni, pinna: { value: 1 } }, vertexShader: KOI_VERT, fragmentShader: KOI_FRAG,
            transparent: true, depthWrite: false, side: THREE.DoubleSide
        }));
        const pesce = new THREE.Group();
        pesce.add(corpo, pinne);
        const scala = rand(0.75, 1.25);
        pesce.scale.setScalar(scala);
        sotto.add(pesce);
        pesci.push({
            g: pesce, uni, ombra: ombra(0.7 * scala, 0.35),
            x: rand(-3, 3), z: rand(-2.5, 2.5), y: rand(-1.0, -0.35), ang: rand(0, 6.28), voglia: 0, timer: 0,
            v: 0, base: rand(0.32, 0.55), paura: 0, px: 0, pz: 0, curva: 0, bacio: rand(4, 12)
        });
        pesci[i].voglia = pesci[i].ang;
    }

    /* ------------------------------------------------ ninfee e loti */
    const ninfeaTex = texturaNinfea();
    const ninfeaMat = new THREE.MeshStandardMaterial({ map: ninfeaTex, roughness: 0.45, side: THREE.DoubleSide, envMapIntensity: 0.6 });
    const ninfee = [];
    const nNinfee = lite ? 5 : 8;
    for (let i = 0; i < nNinfee; i++) {
        const r = rand(0.28, 0.48);
        const m = new THREE.Mesh(geometriaNinfea(r), ninfeaMat);
        const g = new THREE.Group();
        g.add(m);
        if (i % 3 === 0) { const f = fiorDiLoto(); f.scale.setScalar(r * 2.2); f.position.set(rand(-0.1, 0.1) * r, 0.01, rand(-0.1, 0.1) * r); g.add(f); }
        galleggianti.add(g);
        ninfee.push({ g, r, ux: rand(-1, 1), uz: rand(-1, 1), x: 0, z: 0, rot: rand(0, 6.28), vr: rand(-0.04, 0.04), ombra: ombra(r * 2.2, 0.28) });
    }

    /* ------------------------------------------------------ petali */
    const nPetali = lite ? 18 : 36;
    const petali = new THREE.InstancedMesh(new THREE.CircleGeometry(0.05, 7).scale(1, 0.62, 1).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide }), nPetali);
    const datiPetali = [];
    const tinte = ['#f7c3d6', '#fbe4ec', '#e9a5c3', '#c9b3f0', '#f3d0e0'];
    for (let i = 0; i < nPetali; i++) {
        petali.setColorAt(i, new THREE.Color(tinte[i % tinte.length]));
        datiPetali.push({ ux: rand(-1, 1), uz: rand(-1, 1), x: 0, z: 0, rot: rand(0, 6.28), vr: rand(-0.3, 0.3), s: rand(0.7, 1.4) });
    }
    galleggianti.add(petali);

    /* ------------------------------------------- papere e pervinche */
    const papere = [];
    const piante = [];
    const nPapere = lite ? 2 : 3;
    const caricatore = new GLTFLoader();
    const qui = (f) => new URL(f, import.meta.url).href;
    let pronti = 0;
    const totale = 3;
    const fatto = () => { if (++pronti === totale) { disponi(); opts.onReady?.(); disegnaSeFermo(); } };

    new THREE.TextureLoader().load(qui('sassi.jpg'), tex => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = 4;
        fondoMat.map = tex; fondoMat.needsUpdate = true;
        disponi();
        fatto();
    }, undefined, fatto);

    caricatore.load(qui('papera.gltf'), gltf => {
        const modello = gltf.scene;
        modello.traverse(o => { if (o.isMesh) o.material.envMapIntensity = 1; });
        for (let i = 0; i < nPapere; i++) {
            const g = new THREE.Group();
            const corpo = modello.clone(true);
            corpo.scale.setScalar(2.1);
            corpo.position.y = -0.06;
            g.add(corpo);
            galleggianti.add(g);
            const a = rand(0, 6.28);
            papere.push({ g, corpo, x: rand(-2, 2), z: rand(-1.5, 1.5), ang: a, voglia: a, timer: rand(1, 4), v: 0.1, paura: 0,
                salto: 0, schiaccia: 0, sv: 0, scia: 0, ombra: ombra(0.9, 0.3), curiosa: 0 });
        }
        fatto();
    }, undefined, fatto);

    caricatore.load(qui('pervinca.gltf'), gltf => {
        const pezzi = [];
        gltf.scene.traverse(o => { if (o.isMesh) pezzi.push(o); });
        const n = lite ? 9 : 12;
        for (let i = 0; i < n; i++) {
            const base = pezzi[i % pezzi.length];
            const m = new THREE.Mesh(base.geometry, base.material);
            const g = new THREE.Group();
            g.add(m);
            g.rotation.y = rand(0, 6.28);
            const s = rand(5, 8);
            g.scale.set(s, s * 0.8, s);
            galleggianti.add(g);
            piante.push({ g, k: i });
        }
        disponi();
        fatto();
    }, undefined, fatto);

    /* cespugli sui bordi: angoli e lati, mai sopra il nome */
    const POSTI_PIANTE = [[-1, 1, 0.9], [-0.86, 0.96, 0.75], [-1, 0.72, 0.7], [1, -1, 0.95], [0.84, -0.98, 0.7], [1, -0.7, 0.65],
        [-1, -0.95, 0.6], [-0.9, -1, 0.5], [1, 0.95, 0.55], [0.88, 1, 0.5], [-0.2, 1.04, 0.45], [0.35, -1.05, 0.45]];

    /* ------------------------------------------------- superficie */
    let simA = null, simB = null, simN = [1, 1];
    const simScena = new THREE.Scene();
    const simCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const simMat = new THREE.ShaderMaterial({
        uniforms: { stato: { value: null }, px: { value: new THREE.Vector2() }, rett: { value: new THREE.Vector2() },
            gocce: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, quante: { value: 0 } },
        vertexShader: SIM_VERT, fragmentShader: SIM_FRAG, depthTest: false, depthWrite: false
    });
    simScena.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), simMat));

    let rtSotto = null, rtRiflessi = null;
    const acquaMat = new THREE.ShaderMaterial({
        uniforms: {
            sotto: { value: null }, sim: { value: null }, ris: { value: new THREE.Vector2() }, simPx: { value: new THREE.Vector2() },
            rett: { value: new THREE.Vector4() }, t: { value: 0 }, haSim: { value: galleggia ? 1 : 0 },
            lampada: { value: luce }, bagliore: { value: new THREE.Vector3() }, raggioBagliore: { value: 2 },
            riflessi: { value: null }, haRiflessi: { value: lite ? 0 : 1 }, fondoY: { value: FONDO },
            cella: { value: 0.05 }, foglie: { value: 1 }, vasca: { value: new THREE.Vector2(1, 1) }, vp: { value: new THREE.Matrix4() }
        },
        vertexShader: ACQUA_VERT, fragmentShader: ACQUA_FRAG
    });
    const acqua = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), acquaMat);
    acqua.renderOrder = -1;
    sopra.add(acqua);

    let RX = 1, RZ = 1;
    function costruisci() {
        RX = Math.max(xSu, xGiu) * 1.1; RZ = Math.max(-zSu, zGiu) * 1.1;
        acqua.scale.set(RX * 2, 1, RZ * 2);
        fondo.scale.set(RX * 2.6, 1, RZ * 2.6);
        if (fondoMat.map) fondoMat.map.repeat.set(RX * 2.6 / 3.2, RZ * 2.6 / 3.2);

        const dpr = renderer.getPixelRatio();
        rtSotto?.dispose();
        rtSotto = new THREE.WebGLRenderTarget(Math.round(W * dpr * 0.6), Math.round(Hh * dpr * 0.6), { type: tipoRT });
        acquaMat.uniforms.sotto.value = rtSotto.texture;
        rtRiflessi?.dispose(); rtRiflessi = null;
        if (!lite) {
            rtRiflessi = new THREE.WebGLRenderTarget(Math.round(W * dpr * 0.5), Math.round(Hh * dpr * 0.5), { type: tipoRT });
            acquaMat.uniforms.riflessi.value = rtRiflessi.texture;
        }
        acquaMat.uniforms.vp.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        acquaMat.uniforms.vasca.value.set(Math.max(xSu, xGiu), Math.max(-zSu, zGiu));
        acquaMat.uniforms.ris.value.set(W * dpr, Hh * dpr);

        const nx = lite ? 200 : 384, nz = Math.max(32, Math.round(nx * RZ / RX));
        simN = [nx, nz];
        simA?.dispose(); simB?.dispose();
        if (galleggia) {
            const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
            simA = new THREE.WebGLRenderTarget(nx, nz, o);
            simB = new THREE.WebGLRenderTarget(nx, nz, o);
            const tieni = renderer.getRenderTarget(), colore = renderer.getClearColor(new THREE.Color()), alfa = renderer.getClearAlpha();
            renderer.setClearColor(0x000000, 0);
            for (const rt of [simA, simB]) { renderer.setRenderTarget(rt); renderer.clear(); }
            renderer.setClearColor(colore, alfa);
            renderer.setRenderTarget(tieni);
        }
        simMat.uniforms.px.value.set(1 / nx, 1 / nz);
        simMat.uniforms.rett.value.set(RX * 2, RZ * 2);
        acquaMat.uniforms.simPx.value.set(1 / nx, 1 / nz);
        acquaMat.uniforms.cella.value = RX * 2 / nx;
        acquaMat.uniforms.rett.value.set(-RX, -RZ, RX * 2, RZ * 2);
        acquaMat.uniforms.bagliore.value.set(0, 0, -hz * 0.05);
        acquaMat.uniforms.raggioBagliore.value = Math.min(hx, hz) * 0.75;
        disponi();
    }

    /* posizioni che dipendono dalle misure dello schermo */
    function disponi() {
        for (const n of ninfee) {
            n.x = n.ux * hx * 0.85; n.z = n.uz * hz * 0.82;
            // lontane dal centro, dove c'è il nome
            if (Math.abs(n.x) < hx * 0.45 && Math.abs(n.z) < hz * 0.35) n.z = Math.sign(n.uz || 1) * hz * rand(0.45, 0.8);
        }
        // nessuna sopra l'altra
        for (let k = 0; k < 20; k++) for (const a of ninfee) for (const b of ninfee) {
            if (a === b) continue;
            const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 0.01, min = a.r + b.r + 0.15;
            if (d < min) { a.x += dx / d * (min - d) * 0.5; a.z += dz / d * (min - d) * 0.5; }
        }
        for (const p of datiPetali) { p.x = p.ux * hx; p.z = p.uz * hz; }
        for (const pi of piante) {
            const [ux, uz, s] = POSTI_PIANTE[pi.k % POSTI_PIANTE.length];
            const corto = Math.min(hx, hz);
            const z = (uz < 0 ? -uz * zSu : uz * zGiu) * 0.95;
            const mezza = xSu + (xGiu - xSu) * (z - zSu) / (zGiu - zSu || 1);
            pi.g.position.set(ux * mezza * 0.95, 0.02, z);
            const k = (lite ? 0.85 : 1) * s * corto / 3.6;
            pi.g.scale.set(13 * k, 9 * k, 13 * k);
        }
        if (fondoMat.map) fondoMat.map.repeat.set(RX * 2.6 / 3.2, RZ * 2.6 / 3.2);
    }

    /* --------------------------------------------------------- gocce */
    const inCoda = [];            // per la simulazione
    const recenti = [];           // per far ondeggiare chi galleggia
    let ora = 0;
    function goccia(x, z, raggio, forza) {
        if (inCoda.length < 8) inCoda.push([x, z, raggio, forza]);
        else { const u = inCoda[inCoda.length - 1]; u[3] += forza * 0.5; }
        if (forza > 0.004) { recenti.push({ x, z, t: ora, s: forza * 6 }); if (recenti.length > 24) recenti.shift(); }
    }
    function ondaQui(x, z) {
        let h = 0, gx = 0, gz = 0;
        for (const d of recenti) {
            const eta = ora - d.t;
            if (eta > 3.5) continue;
            const dx = x - d.x, dz = z - d.z, dist = Math.hypot(dx, dz);
            if (dist > eta * 2.4 + 0.3) continue;
            const ph = dist * 7 - eta * 15, env = d.s * Math.exp(-eta * 1.3) * Math.exp(-dist * 0.7);
            h += env * Math.sin(ph);
            const sl = env * 7 * Math.cos(ph) / (dist + 1e-3);
            gx += sl * dx; gz += sl * dz;
        }
        return [h, gx, gz];
    }

    /* ------------------------------------------------------ cursore */
    const ray = new THREE.Raycaster(), piano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), punto = new THREE.Vector3(), ndc = new THREE.Vector2();
    const cursore = { x: 0, z: 0, attivo: false, fermo: 0, ultimo: 0 };
    function mondo(cx, cy) {
        const r = canvas.getBoundingClientRect();
        ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        return ray.ray.intersectPlane(piano, punto) ? [punto.x, punto.z] : null;
    }
    const host = opts.host || canvas;
    const muovi = e => {
        if (e.pointerType === 'touch') return;
        const m = mondo(e.clientX, e.clientY);
        if (!m) return;
        const [x, z] = m;
        if (cursore.attivo) {
            const d = Math.hypot(x - cursore.x, z - cursore.z);
            const passi = Math.min(6, Math.ceil(d / 0.12));
            for (let i = 1; i <= passi; i++) {
                const k = i / passi;
                goccia(cursore.x + (x - cursore.x) * k, cursore.z + (z - cursore.z) * k, 0.16, Math.min(0.012, d * 0.02));
            }
            if (d > 0.01) cursore.fermo = 0;
        }
        cursore.x = x; cursore.z = z; cursore.attivo = true; cursore.ultimo = ora;
    };
    const esci = () => { cursore.attivo = false; };
    const tocca = e => {
        if (e.button > 0 || e.target.closest?.('a, button')) return;
        const m = mondo(e.clientX, e.clientY);
        if (!m) return;
        const [x, z] = m;
        goccia(x, z, 0.38, 0.07);
        for (const p of pesci) {
            const d = Math.hypot(p.x - x, p.z - z);
            if (d < 2.4) { p.paura = 1.6 + rand(0, 0.6); p.px = x; p.pz = z; }
        }
        for (const p of papere) {
            const d = Math.hypot(p.x - x, p.z - z);
            if (d < 0.45) { p.schiaccia = 1; p.sv = 0; qua(p); p.salto = 1; }
            else if (d < 1.5) { p.paura = 1.2; p.voglia = Math.atan2(p.z - z, p.x - x); p.salto = Math.max(p.salto, 0.6); }
        }
    };
    host.addEventListener('pointermove', muovi, { passive: true });
    host.addEventListener('pointerleave', esci, { passive: true });
    host.addEventListener('pointerdown', tocca, { passive: true });

    /* "qua!" sopra la papera toccata */
    const lingua = (document.documentElement.lang || 'it').startsWith('en') ? 'quack!' : 'qua!';
    const v3 = new THREE.Vector3();
    function qua(p) {
        if (!opts.host) return;
        v3.set(p.x, 0.5, p.z).project(camera);
        const r = canvas.getBoundingClientRect(), hr = opts.host.getBoundingClientRect();
        const el = document.createElement('span');
        el.className = 'lago__qua';
        el.setAttribute('aria-hidden', 'true');
        el.textContent = lingua;
        el.style.left = `${(v3.x * 0.5 + 0.5) * r.width + r.left - hr.left}px`;
        el.style.top = `${(-v3.y * 0.5 + 0.5) * r.height + r.top - hr.top}px`;
        opts.host.append(el);
        setTimeout(() => el.remove(), 1300);
    }

    /* ----------------------------------------------------- movimento */
    function aggiornaPesci(dt) {
        for (const p of pesci) {
            p.timer -= dt;
            if (p.timer <= 0) { p.voglia = p.ang + rand(-1.3, 1.3); p.timer = rand(2, 5.5); }
            let vuole = p.voglia, veloce = p.base;
            // i bordi riportano verso il centro
            if (fuori(p.x, p.z, 0.86)) { vuole = Math.atan2(-p.z, -p.x); p.voglia = vuole; }
            // curiosi: il cursore fermo sull'acqua li attira
            if (cursore.attivo && p.paura <= 0 && ora - cursore.ultimo < 6) {
                const dx = cursore.x - p.x, dz = cursore.z - p.z, d = Math.hypot(dx, dz);
                if (d < 2.6 && d > 0.35) { vuole = Math.atan2(dz, dx); veloce = p.base * 0.9; }
                else if (d <= 0.35) veloce = 0.08;
            }
            // non si scontrano
            for (const q of pesci) {
                if (q === p) continue;
                const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
                if (d < 0.55 && d > 0) {
                    const via = Math.atan2(dz, dx);
                    vuole += angolo(via - vuole) * 0.35 * (1 - d / 0.55);
                }
            }
            if (p.paura > 0) {
                p.paura -= dt;
                vuole = Math.atan2(p.z - p.pz, p.x - p.px);
                veloce = p.base * 4.2;
            }
            const diff = angolo(vuole - p.ang);
            const giro = Math.max(-1, Math.min(1, diff * 1.5)) * (p.paura > 0 ? 4.5 : 1.4);
            p.ang = angolo(p.ang + giro * dt);
            p.curva += (giro * 0.25 - p.curva) * Math.min(1, dt * 5);
            p.v += (veloce - p.v) * Math.min(1, dt * (p.paura > 0 ? 6 : 1.5));
            p.x += Math.cos(p.ang) * p.v * dt;
            p.z += Math.sin(p.ang) * p.v * dt;
            p.uni.fase.value += dt * (3 + p.v * 16);
            p.uni.ampiezza.value = 0.05 + Math.min(0.14, p.v * 0.12);
            p.uni.curva.value = p.curva;
            // ogni tanto sale a dare un bacio alla superficie
            p.bacio -= dt;
            const quota = p.bacio < 1.2 ? -0.12 : p.y;
            if (p.bacio < 0) { goccia(p.x + Math.cos(p.ang) * 0.3, p.z + Math.sin(p.ang) * 0.3, 0.12, 0.02); p.bacio = rand(6, 16); }
            p.g.position.set(p.x, p.g.position.y + (quota - p.g.position.y) * Math.min(1, dt * 1.6), p.z);
            p.g.rotation.y = -p.ang;
            ombreggia(p.ombra, p.x, p.g.position.y, p.z);
        }
    }

    function aggiornaPapere(dt) {
        for (const p of papere) {
            p.timer -= dt;
            if (p.timer <= 0) { p.voglia = p.ang + rand(-1.6, 1.6); p.timer = rand(3, 7); }
            let vuole = p.voglia, veloce = 0.16;
            if (fuori(p.x, p.z, 0.86)) { vuole = Math.atan2(-p.z, -p.x); p.voglia = vuole; }
            if (cursore.attivo && p.paura <= 0 && ora - cursore.ultimo < 4) {
                const dx = cursore.x - p.x, dz = cursore.z - p.z, d = Math.hypot(dx, dz);
                if (d < 2.2 && d > 0.6) { vuole = Math.atan2(dz, dx); veloce = 0.24; }
            }
            for (const q of papere) {
                if (q === p) continue;
                const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
                if (d < 0.9 && d > 0) { const via = Math.atan2(dz, dx); vuole += angolo(via - vuole) * 0.5 * (1 - d / 0.9); }
            }
            if (p.paura > 0) { p.paura -= dt; vuole = p.voglia; veloce = 0.75; }
            const diff = angolo(vuole - p.ang);
            p.ang = angolo(p.ang + Math.max(-1, Math.min(1, diff)) * (p.paura > 0 ? 3 : 0.9) * dt);
            p.v += (veloce - p.v) * Math.min(1, dt * 1.2);
            p.x += Math.cos(p.ang) * p.v * dt;
            p.z += Math.sin(p.ang) * p.v * dt;
            // scia dietro la coda
            // anche ferma, dondolando fa piccoli cerchi intorno a sé
            p.menisco = (p.menisco ?? rand(0, 1)) - dt;
            if (p.menisco <= 0) { goccia(p.x, p.z, 0.22, 0.003); p.menisco = rand(0.5, 0.9); }
            p.scia -= dt;
            if (p.scia <= 0 && p.v > 0.05) {
                goccia(p.x - Math.cos(p.ang) * 0.28, p.z - Math.sin(p.ang) * 0.28, 0.14, 0.004 + p.v * 0.008);
                p.scia = 0.09;
            }
            // salto e schiacciata, a molla
            let y = 0;
            if (p.salto > 0) {
                const prima = p.salto;
                p.salto = Math.max(0, p.salto - dt * 1.9);
                y = Math.sin((1 - p.salto) * Math.PI) * 0.35 * Math.min(1, prima + 0.2);
                if (prima > 0 && p.salto === 0) goccia(p.x, p.z, 0.32, 0.05);
            }
            p.sv += (-p.schiaccia * 160 - p.sv * 9) * dt;
            p.schiaccia += p.sv * dt;
            const sq = Math.max(-0.4, Math.min(0.5, p.schiaccia));
            const [h, gx, gz] = ondaQui(p.x, p.z);
            const dondola = Math.sin(ora * 1.4 + p.x * 2) * 0.012;
            p.g.position.set(p.x, y + dondola + h * 0.05, p.z);
            p.g.rotation.set(gz * 0.06 + Math.sin(ora * 1.1 + p.z) * 0.04, Math.PI / 2 - p.ang, -gx * 0.06);
            p.corpo.scale.set(2.1 * (1 + sq * 0.35), 2.1 * (1 - sq * 0.6), 2.1 * (1 + sq * 0.35));
            ombreggia(p.ombra, p.x, 0, p.z);
            p.ombra.material.opacity = 0.3 * (1 - y);
        }
    }

    function aggiornaNinfee(dt) {
        for (const n of ninfee) {
            // le papere le spostano
            for (const p of papere) {
                const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz), min = n.r + 0.3;
                if (d < min && d > 0) { n.x += dx / d * (min - d) * 0.5; n.z += dz / d * (min - d) * 0.5; n.vr += (Math.random() - 0.5) * 0.02; }
            }
            n.x += Math.sin(ora * 0.05 + n.ux * 9) * 0.01 * dt;
            n.z += Math.cos(ora * 0.04 + n.uz * 7) * 0.01 * dt;
            n.rot += n.vr * dt;
            n.vr *= 0.995;
            const [h, gx, gz] = ondaQui(n.x, n.z);
            n.g.position.set(n.x, 0.015 + h * 0.035, n.z);
            n.g.rotation.set(gz * 0.04, n.rot, -gx * 0.04);
            ombreggia(n.ombra, n.x, 0, n.z);
        }
    }

    const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ss = new THREE.Vector3(), pp = new THREE.Vector3(), ee = new THREE.Euler();
    function aggiornaPetali(dt) {
        for (let i = 0; i < datiPetali.length; i++) {
            const p = datiPetali[i];
            p.x += (Math.sin(ora * 0.07 + p.uz * 6) * 0.05 + 0.02) * dt;
            p.z += Math.cos(ora * 0.06 + p.ux * 5) * 0.04 * dt;
            if (p.x > RX) p.x = -RX;
            for (const q of papere) {
                const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
                if (d < 0.35 && d > 0) { p.x += dx / d * (0.35 - d) * 0.6; p.z += dz / d * (0.35 - d) * 0.6; }
            }
            p.rot += p.vr * dt;
            const [h, gx, gz] = ondaQui(p.x, p.z);
            pp.set(p.x, 0.012 + h * 0.03, p.z);
            qq.setFromEuler(ee.set(gz * 0.1, p.rot, -gx * 0.1));
            ss.setScalar(p.s);
            petali.setMatrixAt(i, mm.compose(pp, qq, ss));
        }
        petali.instanceMatrix.needsUpdate = true;
    }

    /* --------------------------------------------------------- disegno */
    function passoSim() {
        if (!galleggia || !simA) { inCoda.length = 0; return; }
        const u = simMat.uniforms;
        u.quante.value = inCoda.length;
        inCoda.forEach(([x, z, r, f], i) => u.gocce.value[i].set((x + RX) / (RX * 2), (z + RZ) / (RZ * 2), r, f));
        inCoda.length = 0;
        u.stato.value = simA.texture;
        renderer.setRenderTarget(simB);
        renderer.render(simScena, simCam);
        [simA, simB] = [simB, simA];
    }

    const cc = new THREE.Color();
    function disegna() {
        acquaMat.uniforms.sim.value = simA ? simA.texture : null;
        acquaMat.uniforms.t.value = ora;
        renderer.setRenderTarget(rtSotto);
        renderer.render(sotto, camera);
        if (rtRiflessi) {
            // papere, ninfee e fiori capovolti sotto il pelo dell'acqua: il loro riflesso
            const colore = renderer.getClearColor(cc), alfa = renderer.getClearAlpha();
            acqua.visible = false;
            galleggianti.scale.y = -1;
            renderer.setClearColor(0x000000, 0);
            renderer.setRenderTarget(rtRiflessi);
            renderer.clear();
            renderer.render(sopra, camera);
            renderer.setClearColor(colore, alfa);
            galleggianti.scale.y = 1;
            acqua.visible = true;
        }
        renderer.setRenderTarget(null);
        renderer.render(sopra, camera);
    }

    const campioni = [];
    let alleggerito = false;
    let fermo = !!opts.still, pausa = false, via = false, raf = 0, prima = 0, accumulo = 0, partito = false;
    function aggiorna(dt) {
        aggiornaPesci(dt);
        aggiornaPapere(dt);
        aggiornaNinfee(dt);
        aggiornaPetali(dt);
    }
    function giro(tms) {
        raf = 0;
        if (via || pausa || fermo) return;
        const dt = Math.min(0.05, prima ? (tms - prima) / 1000 : 0.016);
        prima = tms;
        // se il computer fatica, si disegna a risoluzione più bassa (una volta sola)
        if (!alleggerito) {
            campioni.push(dt);
            if (campioni.length >= 120) {
                const media = campioni.reduce((a, b) => a + b, 0) / campioni.length;
                campioni.length = 0;
                if (media > 0.026) { alleggerito = true; renderer.setPixelRatio(1); resize(W, Hh); }
            }
        }
        ora += dt;
        aggiorna(dt);
        accumulo += dt;
        let n = 0;
        while (accumulo > 1 / 60 && n < 3) { passoSim(); accumulo -= 1 / 60; n++; }
        if (accumulo > 1 / 20) accumulo = 0;
        disegna();
        raf = requestAnimationFrame(giro);
    }
    function disegnaSeFermo() {
        if (!fermo || via) return;
        // un istante qualunque, come una foto
        for (let i = 0; i < 40; i++) { ora += 0.05; aggiorna(0.05); }
        recenti.length = 0;
        disegna();
    }
    function riparti() {
        if (via || pausa || fermo || !partito || raf) return;
        prima = 0;
        raf = requestAnimationFrame(giro);
    }

    function resize(w, h) {
        renderer.setSize(w, h, false);
        misura(w, h);
        costruisci();
        if (fermo) disegnaSeFermo();
    }
    resize(opts.width || innerWidth, opts.height || innerHeight);

    return {
        start() { partito = true; if (fermo) disegnaSeFermo(); else riparti(); },
        resize,
        pause(si) { pausa = !!si; if (!pausa) riparti(); },
        still(si) { fermo = !!si; if (fermo) { cancelAnimationFrame(raf); raf = 0; disegnaSeFermo(); } else riparti(); },
        dispose() {
            via = true;
            cancelAnimationFrame(raf);
            host.removeEventListener('pointermove', muovi);
            host.removeEventListener('pointerleave', esci);
            host.removeEventListener('pointerdown', tocca);
            rtSotto?.dispose(); rtRiflessi?.dispose(); simA?.dispose(); simB?.dispose();
            renderer.dispose();
        }
    };
}
