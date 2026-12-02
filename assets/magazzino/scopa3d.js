/* Scopa 3D del Magazzino: un'osteria con modelli veri (Poly Haven, CC0, in osteria/: tavolo, sedia, botte,
   lampadario, bottiglie, caraffa, calici) e l'avversario seduto, un personaggio Kenney (CC0) — in due è l'avatar dell'amico.
   Finché i modelli non arrivano (o se non arrivano) restano il tavolo disegnato qui e il pupazzo di cartoncino.
   Le regole restano in scopa.js: qui si mette in scena lo stato che arriva, una mossa alla volta.
   Coordinate: y in alto, chi gioca sta verso +z e guarda verso -z; l'avversario siede dietro il bordo lontano. */
import * as THREE from 'three';
import { GLTFLoader } from '../../gioco/vendor/three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from '../../gioco/vendor/three/addons/utils/SkeletonUtils.js';
import { tela, grana, creaMazziere } from './blackjack3d.js';

const OSTERIA = new URL('osteria/', import.meta.url).href;
const PERSONAGGIO_PC = new URL('personaggi/male-b.glb', import.meta.url).href;
const caricatore = new GLTFLoader();
const caricaGlb = url => caricatore.loadAsync(url).catch(() => null);
/* mette un modello in scala: dimensioni [x, y, z] volute (null = segue le altre), base appoggiata a y = 0, centrato */
function inScala(obj, [w, h, d]) {
    const b = new THREE.Box3().setFromObject(obj), s = b.getSize(new THREE.Vector3());
    const k = h ? h / s.y : w ? w / s.x : d / s.z;
    obj.scale.set(w ? w / s.x : k, h ? h / s.y : k, d ? d / s.z : k);
    b.setFromObject(obj);
    obj.position.x -= (b.min.x + b.max.x) / 2; obj.position.y -= b.min.y; obj.position.z -= (b.min.z + b.max.z) / 2;
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const g = new THREE.Group(); g.add(obj); return g;
}
const BRACCIA = ['arm-left', 'arm-right', 'head'];
const soloOssa = (clip, ossa, dentro = true) => {
    const c = clip.clone();
    c.tracks = c.tracks.filter(t => ossa.some(o => t.name.startsWith(o + '.')) === dentro);
    return c;
};

const R = () => window.OAKVX.regia;
const D = () => window.OAKVX.disegno;
const calmo = () => document.documentElement.classList.contains('calm');
const ora = () => performance.now();
const liscia = t => t * t * (3 - 2 * t);
const aspetta = ms => new Promise(r => setTimeout(r, calmo() ? 0 : ms));
const ORO = '#d8b45a', CREMISI = '#c81035';

/* ------------------------------------------------------------------ texture */
const CARTA = { w: .17, h: .255, s: .0018 };
const cacheFacce = new Map();
function texDaSvg(svg) {
    return new Promise(ok => {
        const img = new Image();
        img.onload = () => { const c = document.createElement('canvas'); c.width = 400; c.height = 600; c.getContext('2d').drawImage(img, 0, 0, 400, 600);
            const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); };
        img.onerror = () => ok(null);
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
}
// la carta vera (immagine), con la carta disegnata come riserva se l'immagine non arriva
function texDaFoto(url, riserva) {
    return new Promise(ok => {
        const img = new Image();
        img.onload = () => {
            const c = document.createElement('canvas'); c.width = 400; c.height = 600;
            const g = c.getContext('2d');
            g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(0, 0, 400, 600, 28); g.fill(); g.save(); g.clip();
            const s = Math.min(400 / img.width, 600 / img.height), w = img.width * s, h = img.height * s;
            g.drawImage(img, (400 - w) / 2, (600 - h) / 2, w, h); g.restore();
            const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t);
        };
        img.onerror = () => ok(texDaSvg(riserva));
        img.src = url;
    });
}
function faccia(c) {
    if (c && c.coperta) c = null;                       // carte dell'avversario in due: si vede solo il dorso
    const k = c ? c.id : 'dorso';
    if (!cacheFacce.has(k)) cacheFacce.set(k, c ? (!D().carteVere ? texDaSvg(D().cartaDisegnata(c)) : texDaFoto(D().urlSiciliana(c.seme, c.valore), D().cartaDisegnata(c))) : texDaSvg(D().dorso('siciliane')));
    return cacheFacce.get(k);
}

function texPanno(w, h) {
    return tela(2048, Math.round(2048 * h / w), (g, W, H) => {
        const gr = g.createRadialGradient(W / 2, H * .55, 60, W / 2, H / 2, W * .62);
        gr.addColorStop(0, '#16704a'); gr.addColorStop(1, '#083522');
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        grana(g, W, H, 9, 60000);
        g.strokeStyle = ORO; g.globalAlpha = .8; g.lineWidth = 7; g.strokeRect(46, 46, W - 92, H - 92);
        g.lineWidth = 2.5; g.strokeRect(70, 70, W - 140, H - 140); g.globalAlpha = 1;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = 'rgba(216,180,90,.16)'; g.font = `700 ${W * .07}px "Magazzino", Arial, sans-serif`; g.fillText('Settebello o niente', W / 2, H * .5);
        g.fillStyle = 'rgba(232,230,225,.3)'; g.font = `600 ${W * .016}px "Magazzino", Arial, sans-serif`;
        g.fillText('OAKVX  ·  OSTERIA DEL MAGAZZINO  ·  SI GIOCA A 11', W / 2, H - 120);
    });
}
function texLegno() {
    return tela(1024, 512, (g, W, H) => {
        g.fillStyle = '#4a2815'; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 120; i++) {
            g.strokeStyle = `rgba(${20 + Math.random() * 40},${8 + Math.random() * 18},0,${.25 + Math.random() * .3})`;
            g.lineWidth = 1 + Math.random() * 3; g.beginPath();
            const y = Math.random() * H; g.moveTo(0, y);
            for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin(x / 90 + i) * 6 + (Math.random() - .5) * 3);
            g.stroke();
        }
        g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 1; i < 4; i++) g.fillRect(0, i * H / 4 - 1, W, 3);   // le assi
        grana(g, W, H, 12, 8000);
    });
}
function texMuro() {
    return tela(1024, 512, (g, W, H) => {
        const gr = g.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, '#120a06'); gr.addColorStop(.55, '#2b150a'); gr.addColorStop(1, '#0a0503');
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        // la boiserie in basso
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, H * .66, W, H * .34);
        g.strokeStyle = 'rgba(216,180,90,.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, H * .66); g.lineTo(W, H * .66); g.stroke();
        for (let i = 0; i < 22; i++) {
            const x = Math.random() * W, y = H * (.12 + Math.random() * .42), r = 8 + Math.random() * 24;
            const b = g.createRadialGradient(x, y, 0, x, y, r);
            const col = Math.random() < .25 ? '200,16,53' : '255,190,110';
            b.addColorStop(0, `rgba(${col},.5)`); b.addColorStop(1, `rgba(${col},0)`);
            g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        }
        grana(g, W, H, 8, 6000);
    });
}

/* ------------------------------------------------------------------ posti sul panno */
const giro = id => { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0; return ((Math.abs(h) % 100) / 100 - .5) * .1; };
function posti(st, stretto) {
    const out = new Map();
    const n = st.tavolo.length, per = n <= (stretto ? 4 : 6) ? n : Math.ceil(n / 2), righe = Math.ceil(n / per) || 1;
    const passo = stretto ? .19 : .21;
    st.tavolo.forEach((c, j) => {
        const col = j % per, riga = Math.floor(j / per);
        out.set(c.id, { zona: 'tavolo', i: j, pos: [(col - (per - 1) / 2) * passo, .003, -.1 + (riga - (righe - 1) / 2) * .29], rot: [0, giro(c.id), 0] });
    });
    const m0 = st.mani[0];
    m0.forEach((c, i) => { const d = i - (m0.length - 1) / 2; out.set(c.id, { zona: 'mano', i, pos: stretto ? [d * .215, .16 - Math.abs(d) * .01, .5] : [d * .2, .17 - Math.abs(d) * .01, .5], rot: [stretto ? .62 : 1.0, -d * .07, 0] }); });
    const m1 = st.mani[1];
    m1.forEach((c, i) => { const d = i - (m1.length - 1) / 2; out.set(c.id, { zona: 'altra', i, pos: [d * .11, .004 + i * .002, -.6], rot: [0, d * .12, Math.PI] }); });
    return out;
}

/* ------------------------------------------------------------------ scena */
export async function creaScena(contenitore, { onCarta, onTavolo } = {}) {
    try { await document.fonts.load('600 64px "Magazzino"'); await document.fonts.load('700 40px "Magazzino"'); } catch {}
    const telefono = matchMedia('(max-width: 760px)').matches;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, telefono ? 1.5 : 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    contenitore.prepend(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const scena = new THREE.Scene();
    scena.background = new THREE.Color('#0a0503');
    scena.fog = new THREE.Fog('#0a0503', 4, 9);
    const camera = new THREE.PerspectiveCamera(42, 1, .05, 30);

    // luci: la lampada d'osteria sopra il tavolo
    scena.add(new THREE.HemisphereLight('#ffd9a8', '#1a0c06', .55));
    const lampada = new THREE.SpotLight('#ffe2b8', 34, 8, .7, .55, 1.6);
    lampada.position.set(0, 2.6, -.1); lampada.target.position.set(0, 0, -.1);
    lampada.castShadow = true; lampada.shadow.mapSize.set(telefono ? 1024 : 2048, telefono ? 1024 : 2048); lampada.shadow.bias = -.0004; lampada.shadow.radius = 4;
    scena.add(lampada, lampada.target);
    const riempi = new THREE.DirectionalLight('#9fb7ff', .22); riempi.position.set(-2, 2, 3); scena.add(riempi);
    // il paralume, smaltato verde, con la lampadina accesa
    const paralume = new THREE.Group();
    const smalto = new THREE.MeshStandardMaterial({ color: '#1f3b2c', roughness: .35, metalness: .4, side: THREE.DoubleSide });
    const cono = new THREE.Mesh(new THREE.CylinderGeometry(.07, .3, .18, 40, 1, true), smalto);
    const lampadina = new THREE.Mesh(new THREE.SphereGeometry(.05, 20, 12), new THREE.MeshBasicMaterial({ color: '#fff3d6' }));
    lampadina.position.y = -.06;
    const filo = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, 2, 6), new THREE.MeshBasicMaterial({ color: '#111' })); filo.position.y = 1.08;
    paralume.add(cono, lampadina, filo); paralume.position.set(0, 1.95, -.35); scena.add(paralume);

    // il locale
    const muro = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), new THREE.MeshBasicMaterial({ map: texMuro(), fog: false }));
    muro.position.set(0, 1.3, -2.7); scena.add(muro);
    const pavimento = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: '#060302', roughness: 1 }));
    pavimento.rotation.x = -Math.PI / 2; pavimento.position.y = -.8; pavimento.receiveShadow = true; scena.add(pavimento);

    // il tavolo: legno, e sopra il panno verde
    const TW = 2.4, TD = 1.76, TZ = -.08;
    const legno = new THREE.MeshStandardMaterial({ map: texLegno(), roughness: .62 });
    const piano = new THREE.Mesh(new THREE.BoxGeometry(TW, .09, TD), legno);
    piano.position.set(0, -.045, TZ); piano.receiveShadow = true; piano.castShadow = true; scena.add(piano);
    const PW = 2.04, PD = 1.42;
    const panno = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), new THREE.MeshStandardMaterial({ map: texPanno(PW, PD), roughness: .96 }));
    panno.rotation.x = -Math.PI / 2; panno.position.set(0, .0008, TZ); panno.receiveShadow = true; scena.add(panno);
    const gambe = [];
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
        const gamba = new THREE.Mesh(new THREE.BoxGeometry(.09, .75, .09), legno);
        gamba.position.set(x * (TW / 2 - .1), -.47, TZ + z * (TD / 2 - .1)); scena.add(gamba); gambe.push(gamba);
    }
    // un bicchiere di rosso, dalla parte dell'avversario
    const bicchiere = new THREE.Group();
    const vetro = new THREE.Mesh(new THREE.CylinderGeometry(.042, .034, .11, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .22, roughness: .05, metalness: .1, side: THREE.DoubleSide }));
    vetro.position.y = .055;
    const vino = new THREE.Mesh(new THREE.CylinderGeometry(.038, .033, .06, 28), new THREE.MeshStandardMaterial({ color: '#5a0a16', roughness: .2, transparent: true, opacity: .9 }));
    vino.position.y = .032;
    bicchiere.add(vetro, vino); bicchiere.position.set(-.7, 0, -.62); scena.add(bicchiere);

    /* l'osteria vera: arriva dopo, senza fermare la partita */
    const PAV = -.8;
    Promise.all(['dining_table', 'painted_wooden_chair_02', 'wine_barrel_01', 'lantern_chandelier_01', 'Shelf_01', 'wine_bottles_01', 'jug_01', 'brass_goblets']
        .map(n => caricaGlb(OSTERIA + n + '.glb'))).then(([tavoloM, sediaM, botteM, lampadarioM, mensolaM, bottiglieM, caraffaM, caliciM]) => {
        if (tavoloM) {
            const m = tavoloM.scene, b = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
            if (b.z > b.x) m.rotation.y = Math.PI / 2;
            const t = inScala(m, [TW, -PAV - .002, TD]); t.position.set(0, PAV, TZ); scena.add(t);
            piano.visible = false; gambe.forEach(g => { g.visible = false; });
        }
        if (sediaM) { const c = inScala(sediaM.scene, [null, 1.05, null]); c.position.set(0, PAV, TZ - TD / 2 - .36); scena.add(c); sedia = c; }
        if (botteM) { const c = inScala(botteM.scene, [null, 1.05, null]); c.rotation.y = .5; c.position.set(-2.1, PAV, -1.9); scena.add(c);
            const c2 = c.clone(); c2.rotation.y = -.3; c2.position.set(-1.25, PAV, -2.2); scena.add(c2); }
        if (mensolaM) {
            const c = inScala(mensolaM.scene, [1.6, null, null]); c.position.set(1.7, .55, -2.55); scena.add(c);
            if (bottiglieM) { const b2 = inScala(bottiglieM.scene, [null, .34, null]); const sopra = new THREE.Box3().setFromObject(c).max.y; b2.position.set(1.55, sopra, -2.5); scena.add(b2); }
        }
        if (lampadarioM) { const c = inScala(lampadarioM.scene, [.62, null, null]); c.position.set(0, 1.75, -.35); c.traverse(o => { o.castShadow = false; }); scena.add(c); paralume.visible = false; }
        if (caraffaM) { const c = inScala(caraffaM.scene, [null, .2, null]); c.position.set(-.86, 0, -.66); scena.add(c); bicchiere.position.set(-.62, 0, -.7); }
        if (caliciM) { const c = inScala(caliciM.scene, [null, .13, null]); c.position.set(-.62, 0, -.72); scena.add(c); bicchiere.visible = false; }
        renderer.shadowMap.needsUpdate = true;
    });
    let sedia = null;

    // l'avversario: il pupazzo del blackjack, con la coppola
    const mz = creaMazziere({ gilet: '#2c2f36', papillon: CREMISI, targa: 'SCOPA', berretto: '#3a3128' });
    mz.radice.position.y = -.42; scena.add(mz.radice); mz.posa(R().posa('riposo', 0));

    /* l'avversario vero: personaggio Kenney seduto. Le braccia hanno un'animazione a parte (BRACCIA), così quando gioca
       la carta muove solo il braccio e resta seduto. */
    let avversario = null, urlAvversario = null;
    async function personaggio(url) {
        url = url || PERSONAGGIO_PC;
        if (url === urlAvversario) return;
        urlAvversario = url;
        const gltf = await caricaGlb(url);
        if (!gltf || url !== urlAvversario) return;
        const m = SkeletonUtils.clone(gltf.scene);
        const mixer = new THREE.AnimationMixer(m);
        const clip = n => gltf.animations.find(a => a.name === n);
        const sit = clip('sit') || clip('idle');
        if (!sit) return;
        const corpo = mixer.clipAction(soloOssa(sit, BRACCIA, false)).play();
        const azioni = { riposo: mixer.clipAction(soloOssa(sit, BRACCIA)).play() };
        for (const [k, n] of [['gioca', 'interact-right'], ['raccoglie', 'pick-up'], ['si', 'emote-yes'], ['no', 'emote-no']]) {
            if (clip(n)) { const a = mixer.clipAction(soloOssa(clip(n), BRACCIA)); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; azioni[k] = a; }
        }
        mixer.update(.4);
        // seduto: il sedere sulla sedia, la testa ben sopra il tavolo
        const g = inScala(m, [null, .94, null]);
        g.position.set(0, -.24, TZ - TD / 2 - .34);
        const testa = m.getObjectByName('head') || m;
        if (avversario) scena.remove(avversario.g); else { scena.remove(mz.radice); }
        avversario = { g, mixer, azioni, corrente: 'riposo', testa, corpo };
        scena.add(g);
        renderer.shadowMap.needsUpdate = true;
    }
    function fa(nome) {
        const a = avversario; if (!a || !a.azioni[nome] || calmo()) return;
        const nuova = a.azioni[nome].reset().play();
        a.azioni[a.corrente].crossFadeTo(nuova, .18, false);
        a.corrente = nome;
        const torna = () => { if (a.corrente !== nome) return; const r = a.azioni.riposo.reset().play(); nuova.crossFadeTo(r, .3, false); a.corrente = 'riposo'; };
        setTimeout(torna, Math.min(1600, nuova.getClip().duration * 1000));
    }
    personaggio(null);

    // fumetto
    const fumetto = document.createElement('div'); fumetto.className = 'bj3d__fumetto'; fumetto.setAttribute('aria-hidden', 'true'); contenitore.append(fumetto);

    // dimensioni e inquadratura
    let stretto = false;
    function dimensiona() {
        const w = contenitore.clientWidth, h = contenitore.clientHeight;
        renderer.setSize(w, h, false); camera.aspect = w / h;
        stretto = camera.aspect < 1;
        if (stretto) { camera.fov = 62; camera.position.set(0, 2.5, 1.62); camera.lookAt(0, -.05, -.2); }   // telefono: più dall'alto, il tavolo riempie lo schermo
        else { camera.fov = 44; camera.position.set(0, 1.42, 2.1); camera.lookAt(0, .34, -.3); }
        camera.updateProjectionMatrix();
        if (prima && !occupato) disponi(prima, true);
    }

    // mazzo e prese: blocchi che crescono e calano
    const latoCarta = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: .6 });
    const dorsoTex = await faccia(null);
    const dorsoM = new THREE.MeshStandardMaterial({ map: dorsoTex, roughness: .55 });
    const geoBlocco = new THREE.BoxGeometry(CARTA.w, 1, CARTA.h); geoBlocco.translate(0, .5, 0);
    function blocco(x, z, ry) {
        const m = new THREE.Mesh(geoBlocco, [latoCarta, latoCarta, dorsoM, latoCarta, latoCarta, latoCarta]);
        m.position.set(x, 0, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; m.visible = false; scena.add(m);
        return m;
    }
    const mazzo = blocco(0, 0, .18), prese = [blocco(0, 0, -.12), blocco(0, 0, .1)];
    const posMazzo = () => [stretto ? -.62 : -.86, 0, -.2];
    const posPresa = chi => chi === 0 ? [stretto ? .62 : .88, 0, .38] : [stretto ? .62 : .88, 0, -.56];
    const quanti = { mazzo: 0, prese: [0, 0] };
    function alza(m, n, pos) { m.visible = n > 0; m.scale.y = Math.max(1e-4, n * CARTA.s); m.position.set(pos[0], 0, pos[2]); }
    function blocchi() { alza(mazzo, quanti.mazzo, posMazzo()); alza(prese[0], quanti.prese[0], posPresa(0)); alza(prese[1], quanti.prese[1], posPresa(1)); }
    const cima = (m, n) => [m.position.x, n * CARTA.s + .002, m.position.z];

    // animazioni: una lista di passi con durata, il ciclo li avanza
    const vive = new Set();
    const anima = (durata, passo) => new Promise(fine => {
        if (calmo() || durata <= 0) { passo(1); fine(); return; }
        const inizio = ora();
        vive.add({ f: t => { const k = Math.min(1, (t - inizio) / durata); passo(k); if (k >= 1) { fine(); return true; } return false; } });
    });
    let parlaFino = 0, parlaDa = 0, prossimoBattito = ora() + 2500, battito = 0, gestoInCorso = false;
    async function gesto(nome, durata, durante) {
        gestoInCorso = true;
        if (avversario) fa('gioca');
        await anima(durata, k => { if (!avversario) mz.posa(R().posa(nome, k)); if (durante) durante(k); });
        if (!avversario) mz.posa(R().posa('riposo', 0));
        gestoInCorso = false;
    }

    // carte: un perno che vola (g) e dentro la carta (m), che si alza quando la indichi
    const carte = new Map();
    const geoCarta = new THREE.BoxGeometry(CARTA.w, CARTA.s, CARTA.h);
    async function creaCarta(c) {
        const f = await faccia(c);
        const fronte = new THREE.MeshStandardMaterial({ map: f, roughness: .55, emissive: CREMISI, emissiveIntensity: 0 });
        const m = new THREE.Mesh(geoCarta, [latoCarta, latoCarta, fronte, dorsoM, latoCarta, latoCarta]);
        m.castShadow = true; m.receiveShadow = true;
        const g = new THREE.Group(); g.add(m); scena.add(g);
        const x = { id: c.id, g, m, fronte, alto: 0, zona: null, i: -1 };
        m.userData.carta = x;
        carte.set(c.id, x);
        return x;
    }
    function togli(x) { scena.remove(x.g); x.fronte.dispose(); carte['delete'](x.id); }
    function metti(x, p) { x.g.position.set(...p.pos); x.g.rotation.set(...p.rot); }
    function vola(x, p, { durata = 420, arco = .16, chi = null, nome = 'lancia' } = {}) {
        const da = x.g.position.toArray(), rda = [x.g.rotation.x, x.g.rotation.y, x.g.rotation.z];
        const passo = k => {
            const e = liscia(k);
            x.g.position.set(da[0] + (p.pos[0] - da[0]) * e, da[1] + (p.pos[1] - da[1]) * e + Math.sin(Math.PI * k) * arco, da[2] + (p.pos[2] - da[2]) * e);
            x.g.rotation.set(rda[0] + (p.rot[0] - rda[0]) * e, rda[1] + (p.rot[1] - rda[1]) * e, rda[2] + (p.rot[2] - rda[2]) * e);
        };
        return chi === 1 ? gesto(nome, durata, passo) : anima(durata, passo);
    }

    // stato messo in scena e scelta del giocatore
    let prima = null, occupato = false, attiva = false, scelta = null, segnate = [], sopra = null;
    function evidenzia() {
        for (const x of carte.values()) {
            const scelto = x.zona === 'mano' && x.i === scelta, segnato = x.zona === 'tavolo' && segnate.includes(x.id);
            const indicato = sopra === x && ((x.zona === 'mano' && attiva) || (x.zona === 'tavolo' && scelta != null));
            x.alto = scelto ? .07 : segnato ? .035 : indicato ? .035 : 0;
            x.fronte.emissiveIntensity = segnato || scelto ? .28 : 0;
            // la tua mano si spegne un po' mentre gioca l'altro
            if (x.zona === 'mano') x.fronte.color.setScalar(attiva ? 1 : .58);
        }
    }
    function disponi(st, subito) {
        const P = posti(st, stretto);
        const muovi = [];
        for (const [id, p] of P) {
            const x = carte.get(id);
            if (!x) continue;
            x.zona = p.zona; x.i = p.i;
            if (subito) metti(x, p);
            else if (x.g.position.distanceTo(new THREE.Vector3(...p.pos)) > .001 || Math.abs(x.g.rotation.x - p.rot[0]) > .01) muovi.push(vola(x, p, { durata: 300, arco: 0 }));
        }
        blocchi();
        return Promise.all(muovi);
    }

    async function applica(st, opz = {}) {
        scelta = opz.scelta ?? null; segnate = opz.segnate || []; attiva = !!opz.attiva;
        const istantaneo = opz.istantaneo || !prima;
        const totale = s => s.prese[0].length + s.prese[1].length;
        // una smazzata nuova: tutto torna nel mazzo
        if (prima && !istantaneo && (opz.nuova || totale(st) < totale(prima))) {
            const tutte = [...carte.values()], dove = posMazzo();
            await Promise.all(tutte.map((x, k) => vola(x, { pos: [dove[0], .03 + k * .002, dove[2]], rot: [0, .18, Math.PI] }, { durata: 380, arco: .12 })));
            tutte.forEach(togli);
            quanti.prese = [0, 0]; quanti.mazzo = 40; blocchi();
            prima = { mani: [[], []], tavolo: [], prese: [[], []] };
        }
        if (istantaneo) {
            for (const x of [...carte.values()]) togli(x);
            const P = posti(st, stretto);
            await Promise.all([...st.tavolo, ...st.mani[0], ...st.mani[1]].map(c => creaCarta(c)));
            quanti.mazzo = st.mazzo.length; quanti.prese = [st.prese[0].length, st.prese[1].length];
            for (const [id, p] of P) { const x = carte.get(id); x.zona = p.zona; x.i = p.i; metti(x, p); }
            blocchi(); prima = st; evidenzia();
            return;
        }

        // in due le carte dell'altro arrivano coperte (altro-0, altro-1…): quella giocata si prende da una coperta sparita,
        // si mette al suo posto la carta vera e poi vola come le altre
        const u0 = st.ultimaMossa;
        if (u0 && u0.chi === 1 && u0.carta && !carte.has(u0.carta.id) && prima.mani[1].some(c => c.coperta)) {
            const restano = new Set(st.mani[1].map(c => c.id));
            const vecchia = prima.mani[1].filter(c => !restano.has(c.id)).map(c => carte.get(c.id)).find(Boolean)
                || [...carte.values()].filter(x => x.zona === 'altra').pop();
            if (vecchia) {
                const x = await creaCarta(u0.carta);
                x.g.position.copy(vecchia.g.position); x.g.rotation.copy(vecchia.g.rotation); x.zona = 'altra';
                togli(vecchia);
                prima = { ...prima, mani: [prima.mani[0], [...prima.mani[1].filter(c => c.id !== vecchia.id), u0.carta]] };
            }
        }
        // la mossa appena fatta
        const u = st.ultimaMossa, nelle = (s, chi, id) => s.mani[chi].some(c => c.id === id);
        if (u && carte.has(u.carta.id) && nelle(prima, u.chi, u.carta.id) && !nelle(st, u.chi, u.carta.id)) {
            const x = carte.get(u.carta.id);
            x.alto = 0; x.zona = null;
            if (u.presa) {
                const prima1 = carte.get(u.presa[0].id);
                const sopraPresa = prima1 ? prima1.g.position : new THREE.Vector3(0, 0, -.1);
                await vola(x, { pos: [sopraPresa.x + .045, .012, sopraPresa.z + .05], rot: [0, .12, 0] }, { chi: u.chi, nome: 'gira', arco: .22, durata: 480 });
                const prese1 = u.presa.map(c => carte.get(c.id)).filter(Boolean);
                prese1.forEach(p => { p.alto = .04; p.fronte.emissiveIntensity = .3; p.zona = null; });
                x.fronte.emissiveIntensity = .3;
                await aspetta(420);
                const tutte = [x, ...prese1], base = quanti.prese[u.chi], dove = posPresa(u.chi);
                await Promise.all(tutte.map((t, k) => vola(t, { pos: [dove[0], (base + k + 1) * CARTA.s, dove[2]], rot: [0, u.chi ? .1 : -.12, Math.PI] }, { durata: 400, arco: .1 })));
                tutte.forEach(togli);
                quanti.prese[u.chi] = base + tutte.length; blocchi();
            } else {
                const p = posti(st, stretto).get(u.carta.id);
                if (p) await vola(x, p, { chi: u.chi, nome: 'gira', arco: .2, durata: 460 });
            }
        }
        // a fine smazzata quello che resta in tavola va a chi ha preso per ultimo
        const visibili = new Set([...st.tavolo, ...st.mani[0], ...st.mani[1]].map(c => c.id));
        const avanzi = [...carte.values()].filter(x => !visibili.has(x.id));
        if (avanzi.length) {
            const chi = st.ultimoAPrendere ?? 0, dove = posPresa(chi), base = quanti.prese[chi];
            await Promise.all(avanzi.map((t, k) => vola(t, { pos: [dove[0], (base + k + 1) * CARTA.s, dove[2]], rot: [0, .1, Math.PI] }, { durata: 420, arco: .12 })));
            avanzi.forEach(togli);
        }
        quanti.prese = [st.prese[0].length, st.prese[1].length];
        await disponi(st, false);

        // le carte nuove: il pupazzo le prende dal mazzo e le lancia
        const P = posti(st, stretto);
        const nuove = st.tavolo.filter(c => !carte.has(c.id));
        const m0 = st.mani[0].filter(c => !carte.has(c.id)), m1 = st.mani[1].filter(c => !carte.has(c.id));
        for (let i = 0; i < Math.max(m0.length, m1.length); i++) { if (m0[i]) nuove.push(m0[i]); if (m1[i]) nuove.push(m1[i]); }
        quanti.mazzo = st.mazzo.length + nuove.length; blocchi();
        for (const c of nuove) {
            const x = await creaCarta(c), p = P.get(c.id);
            x.zona = p.zona; x.i = p.i;
            x.g.position.set(...cima(mazzo, quanti.mazzo)); x.g.rotation.set(0, .18, Math.PI);
            quanti.mazzo--; blocchi();
            await vola(x, p, { chi: 1, nome: 'lancia', arco: .2, durata: 380 });
        }
        quanti.mazzo = st.mazzo.length; blocchi();
        prima = st; evidenzia();
    }

    let fila = Promise.resolve();
    function aggiorna(st, opz = {}) {
        fila = fila.then(async () => { occupato = true; try { await applica(st, opz); } finally { occupato = false; } }).catch(e => console.warn('scopa 3d:', e));
        return fila;
    }

    // tocchi sul panno: le carte della mano, e quelle in tavola quando c'è da scegliere
    const raggio = new THREE.Raycaster(), punto = new THREE.Vector2();
    function cosaC(e) {
        const r = renderer.domElement.getBoundingClientRect();
        punto.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raggio.setFromCamera(punto, camera);
        const bersagli = [...carte.values()].filter(x => x.zona === 'mano' || x.zona === 'tavolo').map(x => x.m);
        const hit = raggio.intersectObjects(bersagli, false)[0];
        return hit ? hit.object.userData.carta : null;
    }
    renderer.domElement.addEventListener('click', e => {
        if (occupato) return;
        const x = cosaC(e);
        if (!x) return;
        if (x.zona === 'mano' && attiva && onCarta) onCarta(x.i);
        else if (x.zona === 'tavolo' && scelta != null && onTavolo) onTavolo(x.i);
    });
    renderer.domElement.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        const x = occupato ? null : cosaC(e);
        if (x !== sopra) { sopra = x; evidenzia(); }
        const tocca = x && ((x.zona === 'mano' && attiva) || (x.zona === 'tavolo' && scelta != null));
        renderer.domElement.style.cursor = tocca ? 'pointer' : '';
    });
    renderer.domElement.addEventListener('pointerleave', () => { if (sopra) { sopra = null; evidenzia(); } });

    let raf = 0, visibile = true;
    const io = new IntersectionObserver(([e]) => { visibile = e.isIntersecting; if (visibile && !raf) raf = requestAnimationFrame(ciclo); }); io.observe(contenitore);
    let tPrima = 0;
    function ciclo(t) {
        raf = 0;
        const dt = tPrima ? Math.min(.05, (t - tPrima) / 1000) : 0; tPrima = t;
        if (avversario) avversario.mixer.update(calmo() ? 0 : dt);
        for (const a of [...vive]) if (a.f(t)) vive['delete'](a);
        // la carta indicata si alza lungo la sua faccia
        for (const x of carte.values()) x.m.position.y += (x.alto - x.m.position.y) * (calmo() ? 1 : .22);
        if (!calmo()) { mz.radice.rotation.z = Math.sin(t / 1400) * .012; if (!gestoInCorso) mz.collo.rotation.z = Math.sin(t / 1900) * .04; paralume.rotation.z = Math.sin(t / 2300) * .015; }
        if (t > prossimoBattito) { battito = t + 130; prossimoBattito = t + 2200 + Math.random() * 2600; }
        const occhi = t < battito ? 'chiusi' : 'aperti';
        const bocca = t < parlaFino ? R().bocca(t - parlaDa) : 'chiusa';
        mz.cambiaFaccia(`${bocca}-${occhi}`);
        const p = new THREE.Vector3(); (avversario ? avversario.testa : mz.collo).getWorldPosition(p); p.y += avversario ? .42 : .4; p.project(camera);
        fumetto.style.transform = `translate(${(p.x + 1) / 2 * contenitore.clientWidth}px, ${(1 - p.y) / 2 * contenitore.clientHeight}px) translate(-50%, -100%)`;
        renderer.render(scena, camera);
        if (visibile && !document.hidden) raf = requestAnimationFrame(ciclo);
    }
    dimensiona();
    const ro = new ResizeObserver(dimensiona); ro.observe(contenitore);
    raf = requestAnimationFrame(ciclo);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !raf) raf = requestAnimationFrame(ciclo); });

    async function parla(testo) {
        fumetto.textContent = testo; fumetto.classList.add('acceso');
        const durata = Math.min(1800, 420 + testo.length * 45);
        parlaDa = ora(); parlaFino = parlaDa + durata;
        await aspetta(durata + 200);
        fumetto.classList.remove('acceso');
    }

    return {
        aggiorna, parla, personaggio,
        reagisci(chi) { fa(chi === 1 ? 'si' : 'no'); },
        segna(opz) { scelta = opz.scelta ?? null; segnate = opz.segnate || []; attiva = !!opz.attiva; evidenzia(); },
        distruggi() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); renderer.dispose(); renderer.domElement.remove(); fumetto.remove(); }
    };
}
