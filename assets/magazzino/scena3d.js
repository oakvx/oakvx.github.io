/* Base comune delle scene 3D del Magazzino: renderer, locale (muro, pavimento, lampada), texture disegnate,
   animazioni a tempo, ciclo di disegno che si ferma fuori schermo, fumetto, tocchi sugli oggetti, personaggi Kenney.
   Ogni gioco ci costruisce sopra il suo tavolo; le regole restano nei file dei giochi (funzioni pure, testate).
   Coordinate: y in alto, chi gioca sta verso +z e guarda verso -z. */
import * as THREE from 'three';
import { GLTFLoader } from '../../gioco/vendor/three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from '../../gioco/vendor/three/addons/utils/SkeletonUtils.js';

export { THREE };
export const calmo = () => document.documentElement.classList.contains('calm');
export const ora = () => performance.now();
export const liscia = t => t * t * (3 - 2 * t);
export const aspetta = ms => new Promise(r => setTimeout(r, calmo() ? 0 : ms));
export const ORO = '#d8b45a', CREMISI = '#c81035';

/* ------------------------------------------------------------------ texture disegnate */
export function tela(w, h, disegna) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    disegna(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
}
export function grana(g, w, h, forza = 10, n = 9000) {
    // tutti i puntini in un colpo solo sui pixel: decine di migliaia di fillRect bloccavano la pagina per centinaia di ms
    let img = null;
    try { img = g.getImageData && g.getImageData(0, 0, w, h); } catch { img = null; }
    if (!img || !img.data) {
        for (let i = 0; i < n; i++) {
            const v = (Math.random() - .5) * forza;
            g.fillStyle = v > 0 ? `rgba(255,255,255,${v / 100})` : `rgba(0,0,0,${-v / 100})`;
            g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
        }
        return;
    }
    const d = img.data, W = img.width, H = img.height;
    for (let i = 0; i < n; i++) {
        const v = (Math.random() - .5) * forza, c = v > 0 ? 255 : 0, a = Math.abs(v) / 100 * .56;   // 2×2 pixel ≈ l'area di un quadretto da 1,5
        const x0 = Math.random() * W | 0, y0 = Math.random() * H | 0;
        for (let y = y0; y < y0 + 2 && y < H; y++) for (let x = x0; x < x0 + 2 && x < W; x++) {
            const k = (y * W + x) * 4;
            d[k] += (c - d[k]) * a; d[k + 1] += (c - d[k + 1]) * a; d[k + 2] += (c - d[k + 2]) * a;
        }
    }
    g.putImageData(img, 0, 0);
}
/** Un SVG (le carte di disegno.js) in texture; null se il browser non lo legge. */
export function texDaSvg(svg, w = 400, h = 600) {
    return new Promise(ok => {
        const img = new Image();
        img.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
            const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); };
        img.onerror = () => ok(null);
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
}
/** Legno scuro a venature; con `assi` disegna anche le fughe fra le tavole. */
export function texLegno({ w = 1024, h = 512, assi = 0 } = {}) {
    return tela(w, h, (g, W, H) => {
        g.fillStyle = '#4a2815'; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 120 * H / 512; i++) {
            g.strokeStyle = `rgba(${20 + Math.random() * 40},${8 + Math.random() * 18},0,${.25 + Math.random() * .3})`;
            g.lineWidth = 1 + Math.random() * 3; g.beginPath();
            const y = Math.random() * H; g.moveTo(0, y);
            for (let x = 0; x <= W; x += 32) g.lineTo(x, y + Math.sin(x / 90 + i) * 6 + (Math.random() - .5) * 3);
            g.stroke();
        }
        g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 1; i < assi; i++) g.fillRect(0, i * H / assi - 1, W, 3);
        grana(g, W, H, 12, 8000);
    });
}
/** Il fondo del locale: buio caldo, luci sfocate; con `boiserie` la fascia di legno in basso. */
export function texMuro({ boiserie = true, luci = 22 } = {}) {
    return tela(1024, 512, (g, W, H) => {
        const gr = g.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, '#120a06'); gr.addColorStop(.58, '#2b150a'); gr.addColorStop(1, '#0a0503');
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        if (boiserie) {
            g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, H * .66, W, H * .34);
            g.strokeStyle = 'rgba(216,180,90,.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, H * .66); g.lineTo(W, H * .66); g.stroke();
        }
        for (let i = 0; i < luci; i++) {
            const x = Math.random() * W, y = H * (.12 + Math.random() * .45), r = 8 + Math.random() * 25;
            const b = g.createRadialGradient(x, y, 0, x, y, r);
            const col = Math.random() < .27 ? '200,16,53' : '255,190,110';
            b.addColorStop(0, `rgba(${col},.52)`); b.addColorStop(1, `rgba(${col},0)`);
            g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        }
        grana(g, W, H, 8, 6000);
    });
}
/** Panno verde con doppio filetto d'oro e una scritta in mezzo (opzionale) e una in basso. */
export function texPanno(w, h, { scritta = '', piede = '', colore = ['#16704a', '#083522'] } = {}) {
    return tela(2048, Math.round(2048 * h / w), (g, W, H) => {
        const gr = g.createRadialGradient(W / 2, H * .55, 60, W / 2, H / 2, W * .62);
        gr.addColorStop(0, colore[0]); gr.addColorStop(1, colore[1]);
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        grana(g, W, H, 9, 60000);
        g.strokeStyle = ORO; g.globalAlpha = .8; g.lineWidth = 7; g.strokeRect(46, 46, W - 92, H - 92);
        g.lineWidth = 2.5; g.strokeRect(70, 70, W - 140, H - 140); g.globalAlpha = 1;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        if (scritta) { g.fillStyle = 'rgba(216,180,90,.16)'; g.font = `700 ${W * .07}px "Magazzino", Arial, sans-serif`; g.fillText(scritta, W / 2, H * .5); }
        if (piede) { g.fillStyle = 'rgba(232,230,225,.3)'; g.font = `600 ${W * .016}px "Magazzino", Arial, sans-serif`; g.fillText(piede, W / 2, H - 120); }
    });
}

/* ------------------------------------------------------------------ modelli */
const caricatore = new GLTFLoader();
export const caricaGlb = url => caricatore.loadAsync(url).catch(() => null);
/** Mette un modello in scala: dimensioni [x, y, z] volute (null = segue le altre), base a y = 0, centrato. */
export function inScala(obj, [w, h, d]) {
    const b = new THREE.Box3().setFromObject(obj), s = b.getSize(new THREE.Vector3());
    const k = h ? h / s.y : w ? w / s.x : d / s.z;
    obj.scale.set(w ? w / s.x : k, h ? h / s.y : k, d ? d / s.z : k);
    b.setFromObject(obj);
    obj.position.x -= (b.min.x + b.max.x) / 2; obj.position.y -= b.min.y; obj.position.z -= (b.min.z + b.max.z) / 2;
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const g = new THREE.Group(); g.add(obj); return g;
}
export const PERSONAGGI = new URL('personaggi/', import.meta.url).href;
const BRACCIA = ['arm-left', 'arm-right', 'head'];
const soloOssa = (clip, ossa, dentro = true) => {
    const c = clip.clone();
    c.tracks = c.tracks.filter(t => ossa.some(o => t.name.startsWith(o + '.')) === dentro);
    return c;
};
/** Un personaggio Kenney seduto (sit), alto `altezza`: braccia e testa animate a parte, così resta seduto mentre gesticola.
    Restituisce { g, testa, aggiorna(dt), fa(nome) } o null se il modello non arriva. Gesti: gioca, raccoglie, si, no. */
export async function personaggioSeduto(url, { altezza = .94 } = {}) {
    const gltf = await caricaGlb(url);
    if (!gltf) return null;
    const m = SkeletonUtils.clone(gltf.scene);
    const mixer = new THREE.AnimationMixer(m);
    const clip = n => gltf.animations.find(a => a.name === n);
    const sit = clip('sit') || clip('idle');
    if (!sit) return null;
    mixer.clipAction(soloOssa(sit, BRACCIA, false)).play();
    const azioni = { riposo: mixer.clipAction(soloOssa(sit, BRACCIA)).play() };
    for (const [k, n] of [['gioca', 'interact-right'], ['raccoglie', 'pick-up'], ['si', 'emote-yes'], ['no', 'emote-no']]) {
        if (clip(n)) { const a = mixer.clipAction(soloOssa(clip(n), BRACCIA)); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; azioni[k] = a; }
    }
    mixer.update(.4);
    const g = inScala(m, [null, altezza, null]);
    let corrente = 'riposo';
    return {
        g, testa: m.getObjectByName('head') || m,
        aggiorna(dt) { mixer.update(calmo() ? 0 : dt); },
        fa(nome) {
            if (!azioni[nome] || calmo()) return;
            const nuova = azioni[nome].reset().play();
            azioni[corrente].crossFadeTo(nuova, .18, false);
            corrente = nome;
            setTimeout(() => {
                if (corrente !== nome) return;
                const r = azioni.riposo.reset().play(); nuova.crossFadeTo(r, .3, false); corrente = 'riposo';
            }, Math.min(1600, nuova.getClip().duration * 1000));
        }
    };
}

/** La sagoma di una foto (foto.js) seduta al posto del personaggio: stessa interfaccia di personaggioSeduto. */
export async function sagomaSeduta(url, { altezza = 1.12 } = {}) {
    const map = await new THREE.TextureLoader().loadAsync(url).catch(() => null);
    if (!map) return null;
    map.colorSpace = THREE.SRGBColorSpace;
    const largo = altezza * map.image.width / map.image.height;
    const geo = new THREE.PlaneGeometry(largo, altezza); geo.translate(0, altezza / 2, 0);
    // si illumina da sola un po': sotto la lampada una faccia piatta verrebbe scura
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .45, roughness: 1, transparent: true, alphaTest: .05 }));
    const g = new THREE.Group(), testa = new THREE.Object3D();
    testa.position.y = altezza * .72;
    g.add(m, testa);
    let t = 0, gesto = null;
    return {
        g, testa,
        aggiorna(dt) {
            if (calmo()) return;
            t += dt;
            m.scale.y = 1 + Math.sin(t * 1.7) * .006;      // respira
            let x = 0, z = Math.sin(t * .8) * .012;
            if (gesto) {
                gesto.k += dt / .7;
                const s = Math.sin(Math.min(1, gesto.k) * Math.PI);
                if (gesto.nome === 'no') z += Math.sin(gesto.k * Math.PI * 4) * .07 * s; else x = .2 * s;
                if (gesto.k >= 1) gesto = null;
            }
            m.rotation.set(x, 0, z);
        },
        fa(nome) { if (!calmo()) gesto = { nome, k: 0 }; }
    };
}

/* ------------------------------------------------------------------ fiches */
export const COLORI_FICHE = { 1: ['#e8e6e1', '#1d3f8f'], 5: ['#c81035', '#f4f1ea'], 10: ['#1f4fb8', '#f4f1ea'], 25: ['#1f7a3d', '#f4f1ea'], 100: ['#111', '#d8b45a'], 500: ['#5b2a86', '#f4f1ea'] };
const matFiche = new Map();
export function materialiFiche(valore) {
    if (matFiche.has(valore)) return matFiche.get(valore);
    const [base, righe] = COLORI_FICHE[valore];
    const sopra = tela(256, 256, (g, W, H) => {
        g.fillStyle = base; g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, 7); g.fill();
        g.fillStyle = righe; for (let i = 0; i < 8; i++) { g.save(); g.translate(W / 2, H / 2); g.rotate(i * Math.PI / 4); g.fillRect(-10, -W / 2, 20, 34); g.restore(); }
        g.strokeStyle = righe; g.lineWidth = 5; g.setLineDash([8, 8]); g.beginPath(); g.arc(W / 2, H / 2, W * .33, 0, 7); g.stroke(); g.setLineDash([]);
        g.fillStyle = righe; g.font = `700 ${valore >= 100 ? 54 : 64}px "Magazzino", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(valore), W / 2, H / 2 + 3);
    });
    const lato = tela(256, 32, (g, W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H); g.fillStyle = righe; for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 6, 0, 14, H); });
    const m = [new THREE.MeshStandardMaterial({ map: lato, roughness: .5 }), new THREE.MeshStandardMaterial({ map: sopra, roughness: .45 }), new THREE.MeshStandardMaterial({ map: sopra, roughness: .45 })];
    matFiche.set(valore, m);
    return m;
}
export const geoFiche = new THREE.CylinderGeometry(.038, .038, .011, 40);
export function pilaFiches(valore, quante) {
    const g = new THREE.Group();
    for (let i = 0; i < quante; i++) {
        const f = new THREE.Mesh(geoFiche, materialiFiche(valore));
        f.position.y = .0055 + i * .0112; f.rotation.y = Math.random() * 6; f.position.x = (Math.random() - .5) * .003; f.castShadow = true; f.receiveShadow = true;
        g.add(f);
    }
    return g;
}
/* ------------------------------------------------------------------ la base */
/**
 * Crea renderer, scena, camera, luci e locale dentro `contenitore`.
 * opz.inquadra(camera, stretto): posiziona la camera (stretto = schermo più alto che largo).
 * opz.lampada: { y, z, intensita, angolo } della luce calda sopra il tavolo.
 * Restituisce gli strumenti comuni: anima, ogniFotogramma, parla, fumettoSu, tocchi, distruggi…
 */
export async function creaBase(contenitore, { inquadra, lampada: L = {}, muro = {}, esposizione = 1.05 } = {}) {
    try { await document.fonts.load('600 64px "Magazzino"'); await document.fonts.load('700 40px "Magazzino"'); } catch {}
    const telefono = matchMedia('(max-width: 760px)').matches;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, telefono ? 1.5 : 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = esposizione;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    contenitore.prepend(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const scena = new THREE.Scene();
    scena.background = new THREE.Color('#0a0503');
    scena.fog = new THREE.Fog('#0a0503', 4, 9);
    const camera = new THREE.PerspectiveCamera(42, 1, .05, 30);

    // luci: lampada calda sopra il tavolo, un po' di cielo e un filo di blu da sinistra
    scena.add(new THREE.HemisphereLight('#ffd9a8', '#1a0c06', .55));
    const luce = new THREE.SpotLight('#ffe2b8', L.intensita ?? 34, 9, L.angolo ?? .7, .55, 1.6);
    luce.position.set(0, L.y ?? 2.8, L.z ?? -.1); luce.target.position.set(0, 0, L.z ?? -.1);
    luce.castShadow = true; luce.shadow.mapSize.set(telefono ? 1024 : 2048, telefono ? 1024 : 2048); luce.shadow.bias = -.0004; luce.shadow.radius = 4;
    scena.add(luce, luce.target);
    const riempi = new THREE.DirectionalLight('#9fb7ff', .22); riempi.position.set(-2, 2, 3); scena.add(riempi);

    // il locale
    const fondo = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), new THREE.MeshBasicMaterial({ map: texMuro(muro), fog: false }));
    fondo.position.set(0, 1.3, -2.7); scena.add(fondo);
    const pavimento = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: '#060302', roughness: 1 }));
    pavimento.rotation.x = -Math.PI / 2; pavimento.position.y = -.8; pavimento.receiveShadow = true; scena.add(pavimento);

    // animazioni a tempo: ogni passo riceve k da 0 a 1; con le animazioni ferme salta subito alla fine
    const vive = new Set();
    const anima = (durata, passo) => new Promise(fine => {
        if (calmo() || durata <= 0) { passo(1); fine(); return; }
        const inizio = ora();
        vive.add(t => { const k = Math.min(1, (t - inizio) / durata); passo(k); if (k >= 1) { fine(); return true; } return false; });
    });
    const fotogrammi = new Set();
    const ogniFotogramma = f => { fotogrammi.add(f); return () => fotogrammi['delete'](f); };

    // fumetto: segue un oggetto della scena
    const fumetto = document.createElement('div'); fumetto.className = 'bj3d__fumetto'; fumetto.setAttribute('aria-hidden', 'true'); contenitore.append(fumetto);
    let sopraDi = null, alzo = .4, parlaDa = 0, parlaFino = 0;
    const fumettoSu = (obj, alto = .4) => { sopraDi = obj; alzo = alto; };
    const vettore = new THREE.Vector3();
    async function parla(testo) {
        fumetto.textContent = testo; fumetto.classList.add('acceso');
        const durata = Math.min(1800, 420 + testo.length * 45);
        parlaDa = ora(); parlaFino = parlaDa + durata;
        await aspetta(durata + 200);
        fumetto.classList.remove('acceso');
    }
    /** Da quanto parla (ms) o null se sta zitto: per muovere la bocca. */
    const parlando = t => (t < parlaFino ? t - parlaDa : null);

    // dimensioni e inquadratura
    let stretto = false;
    const alDimensionare = new Set();
    function dimensiona() {
        const w = contenitore.clientWidth, h = contenitore.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false); camera.aspect = w / h;
        stretto = camera.aspect < 1;
        if (inquadra) inquadra(camera, stretto);
        camera.updateProjectionMatrix();
        for (const f of alDimensionare) f(stretto);
    }

    // il ciclo: si ferma quando la scena non si vede o la scheda è nascosta
    let raf = 0, visibile = true, tPrima = 0;
    function ciclo(t) {
        raf = 0;
        const dt = tPrima ? Math.min(.05, (t - tPrima) / 1000) : 0; tPrima = t;
        for (const a of [...vive]) if (a(t)) vive['delete'](a);
        for (const f of fotogrammi) f(t, dt);
        if (sopraDi) {
            sopraDi.getWorldPosition(vettore); vettore.y += alzo; vettore.project(camera);
            fumetto.style.transform = `translate(${(vettore.x + 1) / 2 * contenitore.clientWidth}px, ${(1 - vettore.y) / 2 * contenitore.clientHeight}px) translate(-50%, -100%)`;
        }
        renderer.render(scena, camera);
        if (visibile && !document.hidden) raf = requestAnimationFrame(ciclo); else tPrima = 0;
    }
    const riparti = () => { if (!raf && visibile && !document.hidden) raf = requestAnimationFrame(ciclo); };
    const io = new IntersectionObserver(([e]) => { visibile = e.isIntersecting; riparti(); }); io.observe(contenitore);
    const ro = new ResizeObserver(dimensiona); ro.observe(contenitore);
    document.addEventListener('visibilitychange', riparti);
    dimensiona();
    raf = requestAnimationFrame(ciclo);

    /* tocchi: bersagli() restituisce i mesh toccabili; su(mesh|null, punto) quando il mouse ci passa sopra; tocca(mesh, evento, punto) al clic.
       seguire: su() anche quando il mouse si muove sulla stessa superficie.
       lungo(mesh, punto), se c'è: tasto destro o dito tenuto giù (450 ms), e il clic che segue non conta.
       Un trascinamento (più di 8 px) non vale come tocco. */
    const raggio = new THREE.Raycaster(), punto = new THREE.Vector2();
    function colpo(e, lista) {
        const r = renderer.domElement.getBoundingClientRect();
        punto.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raggio.setFromCamera(punto, camera);
        return raggio.intersectObjects(lista, false)[0] || null;
    }
    function tocchi({ bersagli, su, tocca, lungo, puntatore = m => !!m, seguire = false }) {
        const el = renderer.domElement;
        let giu = null, sopra = null, timer = 0, usato = false;
        const ferma = () => { clearTimeout(timer); timer = 0; };
        el.addEventListener('pointerdown', e => {
            giu = { x: e.clientX, y: e.clientY }; usato = false; ferma();
            if (lungo && e.pointerType !== 'mouse') {
                timer = setTimeout(() => { timer = 0; const h = colpo(giu, bersagli()); if (h) { usato = true; lungo(h.object, h.point); if (navigator.vibrate) navigator.vibrate(15); } }, 450);
            }
        });
        el.addEventListener('pointerup', ferma);
        el.addEventListener('pointercancel', ferma);
        el.addEventListener('click', e => {
            if (usato) { usato = false; return; }
            if (giu && Math.hypot(e.clientX - giu.x, e.clientY - giu.y) > 8) return;
            const h = colpo(e, bersagli());
            if (h) tocca(h.object, e, h.point);
        });
        if (lungo) el.addEventListener('contextmenu', e => {
            e.preventDefault(); ferma();
            if (usato) return;
            const h = colpo(e, bersagli());
            if (h) lungo(h.object, h.point);
        });
        el.addEventListener('pointermove', e => {
            if (giu && timer && Math.hypot(e.clientX - giu.x, e.clientY - giu.y) > 8) ferma();
            if (e.pointerType !== 'mouse') return;
            const h = colpo(e, bersagli()), m = h ? h.object : null;
            if (m !== sopra || (h && seguire)) { sopra = m; if (su) su(m, h ? h.point : null); }
            el.style.cursor = puntatore(m, h ? h.point : null) ? 'pointer' : '';
        });
        el.addEventListener('pointerleave', () => { if (sopra) { sopra = null; if (su) su(null); } el.style.cursor = ''; });
    }

    return {
        THREE, renderer, scena, camera, luce, fondo, pavimento, telefono, contenitore,
        anima, ogniFotogramma, parla, parlando, fumettoSu, tocchi,
        get stretto() { return stretto; },
        alDimensionare(f) { alDimensionare.add(f); f(stretto); },
        distruggi() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', riparti); renderer.dispose(); renderer.domElement.remove(); fumetto.remove(); }
    };
}
