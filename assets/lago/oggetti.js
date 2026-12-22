/* Le cose che galleggiano nel laghetto, modellate qui a mano: niente modelli presi dai giochi.
   Stanno distese sull'acqua, viste dall'alto: lunghe su x, larghe su z, la faccia verso +y.
   Ogni oggetto è una sola geometria con i colori nei vertici (una chiamata di disegno), più
   eventuali facce stampate e parti che fanno luce. */
import * as THREE from 'three';
import { mergeGeometries } from '../../gioco/vendor/three/addons/utils/BufferGeometryUtils.js';

const qui = f => new URL(f, import.meta.url).href;

/* una geometria tutta di un colore, pronta da fondere con le altre */
function tinta(g, colore) {
    const p = g.index ? g.toNonIndexed() : g;
    const c = new THREE.Color(colore), n = p.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    p.setAttribute('color', new THREE.BufferAttribute(col, 3));
    p.deleteAttribute('uv');
    return p;
}
function fondi(pezzi, opzioni) {
    const g = mergeGeometries(pezzi);
    pezzi.forEach(p => p.dispose());
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, ...opzioni }));
}
const luminoso = (g, colore) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: colore }));
const curva = punti => new THREE.CatmullRomCurve3(punti.map(p => new THREE.Vector3(...p)));

/* un profilo disegnato in pianta, con il suo spessore e i bordi smussati */
function lastra(forma, spessore, smusso) {
    return new THREE.ExtrudeGeometry(forma, { depth: spessore, bevelEnabled: true, bevelSize: smusso, bevelThickness: smusso, bevelSegments: 3, curveSegments: 10 })
        .rotateX(-Math.PI / 2);
}
function rettangolo(l, h, r) {
    const s = new THREE.Shape(), x = -l / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + l - r, y); s.quadraticCurveTo(x + l, y, x + l, y + r);
    s.lineTo(x + l, y + h - r); s.quadraticCurveTo(x + l, y + h, x + l - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
}

/* una faccia stampata: disegnata su una tela, stesa appena sopra l'oggetto */
function stampa(l, h, y, disegna, scala = 640) {
    const c = document.createElement('canvas');
    c.width = Math.round(l * scala); c.height = Math.round(h * scala);
    disegna(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6 }));
    m.position.y = y;
    return m;
}
function foto(file, fatto) {
    const t = new THREE.TextureLoader().load(qui(file), fatto, undefined, fatto);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}

/* ------------------------------------------------ la pistola dei portali
   Due gusci bianchi, la canna scura con la luce in fondo e tre artigli. Il corpo è girato
   intorno a x; la bocca è a destra. */
function portalgun() {
    const g = new THREE.Group();
    const tornito = profilo => new THREE.LatheGeometry(profilo.map(([x, r]) => new THREE.Vector2(r, x)), 28).rotateZ(-Math.PI / 2);
    const pezzi = [
        // guscio dietro, a uovo, e guscio davanti che si stringe
        tinta(tornito([[-0.44, 0], [-0.43, 0.06], [-0.38, 0.115], [-0.28, 0.16], [-0.16, 0.178], [-0.06, 0.17], [-0.035, 0.15], [-0.035, 0]]), '#c3c9cc'),
        tinta(tornito([[0.015, 0], [0.015, 0.145], [0.04, 0.158], [0.14, 0.142], [0.22, 0.115], [0.235, 0.1], [0.235, 0]]), '#c3c9cc'),
        // quello che si vede tra un guscio e l'altro, e la canna
        tinta(new THREE.CylinderGeometry(0.128, 0.128, 0.09, 24).rotateZ(Math.PI / 2).translate(-0.01, 0, 0), '#16181b'),
        tinta(new THREE.CylinderGeometry(0.066, 0.078, 0.2, 20).rotateZ(Math.PI / 2).translate(0.31, 0, 0), '#1c1f23'),
        tinta(new THREE.TorusGeometry(0.07, 0.016, 8, 24).rotateY(Math.PI / 2).translate(0.41, 0, 0), '#3a3f45'),
        // impugnatura e maniglia, di fianco
        tinta(new THREE.TubeGeometry(curva([[-0.2, -0.02, 0.13], [-0.24, -0.03, 0.23], [-0.33, -0.03, 0.26], [-0.4, -0.02, 0.17], [-0.38, 0, 0.09]]), 20, 0.026, 8), '#1c1f23')
    ];
    // i cavi neri che vanno dal guscio dietro alla canna
    for (const lato of [-1, 1]) {
        pezzi.push(tinta(new THREE.TubeGeometry(curva([[-0.12, 0.1, lato * 0.12], [0, 0.13, lato * 0.14], [0.14, 0.09, lato * 0.13], [0.27, 0.04, lato * 0.06]]), 20, 0.011, 6), '#121416'));
    }
    // gli artigli: partono dal guscio, si aprono e si richiudono davanti alla bocca
    for (const a of [90, 196, 344]) {
        const k = THREE.MathUtils.degToRad(a), cy = Math.sin(k), cz = Math.cos(k);
        const p = [[0.15, 0.13], [0.24, 0.225], [0.37, 0.24], [0.5, 0.135]].map(([x, r]) => [x, cy * r, cz * r]);
        pezzi.push(tinta(new THREE.TubeGeometry(curva(p), 14, 0.027, 7), '#24282d'));
        pezzi.push(tinta(new THREE.ConeGeometry(0.027, 0.075, 7).rotateZ(-Math.PI / 2 - 0.65).rotateX(Math.PI / 2 - k).translate(0.522, cy * 0.112, cz * 0.112), '#24282d'));
    }
    const corpo = fondi(pezzi, { roughness: 0.32, metalness: 0.05 });
    corpo.material.side = THREE.DoubleSide;
    const luce = luminoso(new THREE.SphereGeometry(0.052, 16, 12).translate(0.405, 0, 0), '#4fb4ff');
    const spia = luminoso(new THREE.CapsuleGeometry(0.017, 0.12, 4, 10).rotateZ(Math.PI / 2).translate(0.13, 0.142, 0), '#4fb4ff');
    spia.material = luce.material;
    g.add(corpo, luce, spia);
    for (const m of g.children) m.position.y = 0.06;   // gli artigli di fianco restano fuori dall'acqua
    g.scale.setScalar(1.35);
    g.userData.luce = luce.material;
    return g;
}

/* ------------------------------------------------ il piede di porco
   Un tondo esagonale rosso: collo d'oca da una parte, scalpello dall'altra, ferro nudo sulle punte. */
function piede() {
    const r = 0.03;
    const asta = curva([[-0.5, 0, 0], [-0.3, 0, 0], [0, 0, 0], [0.26, 0, 0], [0.38, 0, -0.012], [0.47, 0, -0.07], [0.485, 0, -0.16], [0.43, 0, -0.225], [0.36, 0, -0.235]]);
    const g = new THREE.TubeGeometry(asta, 90, r, 6).toNonIndexed();
    const p = g.attributes.position, col = [];
    const rosso = new THREE.Color('#b3121b'), ferro = new THREE.Color('#8d9196'), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        const nudo = Math.max(THREE.MathUtils.smoothstep(-x, 0.4, 0.43), THREE.MathUtils.smoothstep(-z, 0.19, 0.215));
        c.copy(rosso).lerp(ferro, nudo);
        col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.deleteAttribute('uv');
    // le punte schiacciate: uno scalpello dritto e l'unghia con la tacca per i chiodi
    const punta = (l, largo) => {
        const s = new THREE.Shape();
        s.moveTo(0, -r); s.lineTo(l, -largo); s.lineTo(l * 0.72, 0); s.lineTo(l, largo); s.lineTo(0, r); s.closePath();
        return s;
    };
    const dritta = new THREE.Shape();
    dritta.moveTo(0, -r); dritta.lineTo(-0.1, -0.042); dritta.lineTo(-0.1, 0.042); dritta.lineTo(0, r); dritta.closePath();
    const gruppo = new THREE.Group().add(fondi([
        g,
        tinta(lastra(dritta, 0.012, 0.004), '#8d9196').translate(-0.49, 0.002, 0),
        tinta(lastra(punta(0.12, 0.05), 0.012, 0.004), '#8d9196').rotateY(Math.PI).translate(0.37, 0.002, -0.235)
    ], { roughness: 0.42, metalness: 0.35, flatShading: true }));
    gruppo.scale.setScalar(1.25);
    return gruppo;
}

/* ------------------------------------------------ l'asso di denari */
function carta(fatto) {
    const l = 0.36, h = 0.576;
    const g = new THREE.PlaneGeometry(l, h, 6, 10).rotateX(-Math.PI / 2);
    // bagnata, si imbarca un po'
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, 0.02 + p.getX(i) * p.getX(i) * 0.5 + p.getZ(i) * p.getZ(i) * 0.16);
    g.computeVertexNormals();
    return new THREE.Group().add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: foto('asso-di-denari.webp', fatto), roughness: 0.55, side: THREE.DoubleSide })));
}

/* ------------------------------------------------ la piastrella di maiolica */
function piastrella(fatto) {
    const g = new THREE.Group();
    g.add(fondi([tinta(lastra(rettangolo(0.46, 0.46, 0.012), 0.03, 0.006), '#c98d68')], { roughness: 0.9 }));
    const smalto = new THREE.Mesh(new THREE.PlaneGeometry(0.462, 0.462).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: foto('piastrella.webp', fatto), roughness: 0.18 }));
    smalto.position.y = 0.038;
    g.add(smalto);
    return g;
}

/* ------------------------------------------------ la cartuccia */
function cartuccia() {
    const g = new THREE.Group();
    const s = new THREE.Shape();
    // l'angolo tagliato, come quelle vere
    s.moveTo(-0.2, -0.22); s.lineTo(0.2, -0.22); s.lineTo(0.2, 0.17); s.lineTo(0.15, 0.22); s.lineTo(-0.2, 0.22); s.closePath();
    const pezzi = [tinta(lastra(s, 0.05, 0.008), '#8f9298')];
    for (let i = 0; i < 4; i++) pezzi.push(tinta(new THREE.BoxGeometry(0.3, 0.008, 0.008).translate(-0.02, 0.06, -0.205 + i * 0.016), '#63666c'));
    g.add(fondi(pezzi, { roughness: 0.6 }));
    g.add(stampa(0.3, 0.27, 0.061, (c, l, h) => {
        const f = c.createLinearGradient(0, 0, l, h);
        f.addColorStop(0, '#7a2f8f'); f.addColorStop(1, '#ee6b9b');
        c.fillStyle = f; c.fillRect(0, 0, l, h);
        c.fillStyle = '#ffe36a';
        for (let i = 0; i < 9; i++) c.fillRect(((i * 53) % 100) / 100 * l, ((i * 37 + 9) % 100) / 100 * h * 0.55, 4, 4);
        c.fillStyle = '#0b1a1c'; c.fillRect(0, h * 0.72, l, h * 0.28);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = '#fff'; c.font = `900 ${h * 0.3}px Archivo, Arial, sans-serif`; c.fillText('oakvx', l / 2, h * 0.4, l * 0.86);
        c.font = `700 ${h * 0.12}px monospace`; c.fillText('32 KB', l / 2, h * 0.87);
    }));
    return g;
}

/* ------------------------------------------------ il blocco di Scratch
   Quello con il cappello: da lì comincia ogni programma. */
function scratch(lingua) {
    const g = new THREE.Group(), l = 0.86, h = 0.28, x = -l / 2, y = -h / 2;
    const s = new THREE.Shape();
    s.moveTo(x, y);
    // il dente sotto, dove si attacca il blocco dopo
    s.lineTo(x + 0.08, y); s.lineTo(x + 0.1, y - 0.035); s.lineTo(x + 0.17, y - 0.035); s.lineTo(x + 0.19, y);
    s.lineTo(x + l, y); s.lineTo(x + l, y + h);
    s.lineTo(x + 0.36, y + h);
    s.bezierCurveTo(x + 0.27, y + h + 0.09, x + 0.09, y + h + 0.09, x, y + h);
    s.closePath();
    g.add(fondi([tinta(lastra(s, 0.05, 0.012), '#f0a000')], { roughness: 0.45 }));
    g.add(stampa(l * 0.96, h, 0.066, (c, w, k) => {
        c.fillStyle = '#fff'; c.textBaseline = 'middle';
        c.font = `700 ${k * 0.36}px "Helvetica Neue", Arial, sans-serif`;
        const testo = lingua === 'en' ? 'when          clicked' : 'quando si clicca';
        const largo = w * (lingua === 'en' ? 0.92 : 0.68);
        c.fillText(testo, w * 0.05, k * 0.55, largo);
        // la bandierina verde
        const bx = lingua === 'en' ? w * 0.05 + Math.min(largo, c.measureText('when ').width) : w * 0.78, by = k * 0.28, u = k * 0.5;
        c.strokeStyle = '#2f7d32'; c.lineWidth = u * 0.12; c.lineCap = 'round';
        c.beginPath(); c.moveTo(bx + u * 0.1, by); c.lineTo(bx + u * 0.1, by + u * 1.1); c.stroke();
        c.fillStyle = '#4cbf56'; c.beginPath(); c.moveTo(bx + u * 0.1, by);
        c.quadraticCurveTo(bx + u * 0.4, by - u * 0.12, bx + u * 0.6, by + u * 0.06); c.quadraticCurveTo(bx + u * 0.8, by + u * 0.16, bx + u, by + u * 0.04);
        c.lineTo(bx + u, by + u * 0.6); c.quadraticCurveTo(bx + u * 0.75, by + u * 0.74, bx + u * 0.55, by + u * 0.6); c.quadraticCurveTo(bx + u * 0.35, by + u * 0.5, bx + u * 0.1, by + u * 0.62);
        c.closePath(); c.fill();
    }));
    return g;
}

const COSTRUTTORI = { portalgun, piede, carta, piastrella, cartuccia, scratch };
/** quali hanno una foto da aspettare prima del primo disegno */
export const CON_FOTO = ['carta', 'piastrella'];

/** Il modello di un oggetto. `fatto` arriva (una volta) solo per quelli con la foto. */
export function modello(id, { fatto, lingua } = {}) {
    if (id === 'scratch') return scratch(lingua);
    return COSTRUTTORI[id](fatto);
}

/* ------------------------------------------------ i portali: un anello che gira sull'acqua */
export function portale(colore) {
    const mat = new THREE.ShaderMaterial({
        uniforms: { t: { value: 0 }, apri: { value: 0 }, colore: { value: new THREE.Color(colore) } },
        vertexShader: 'varying vec2 vQ; void main() { vQ = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: /* glsl */`
            uniform float t, apri; uniform vec3 colore; varying vec2 vQ;
            void main() {
                float r = length(vQ), a = atan(vQ.y, vQ.x);
                float bordo = 0.72 + 0.035 * sin(a * 5.0 + t * 4.0) + 0.02 * sin(a * 11.0 - t * 7.0);
                float anello = exp(-pow((r - bordo) * 11.0, 2.0));
                float alone = exp(-max(0.0, r - bordo) * 9.0) * 0.45 * smoothstep(1.0, 0.8, r);
                float buio = smoothstep(bordo, bordo - 0.14, r);
                float vortice = 0.5 + 0.5 * sin(a * 3.0 + r * 13.0 - t * 5.0);
                vec3 c = colore * (anello * 1.5 + alone + buio * vortice * 0.3) + vec3(anello * anello * 0.45);
                gl_FragColor = vec4(c, clamp(anello + alone + buio * 0.88, 0.0, 1.0) * apri);
                #include <colorspace_fragment>
            }`,
        transparent: true, depthWrite: false
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat);
    m.position.y = 0.02;
    m.renderOrder = 4;
    m.visible = false;
    return m;
}
