/* Solitario 3D del Magazzino: scrivania di legno con il panno verde, carte francesi vere (disegno.js) che volano
   e si girano. Le regole stanno in solitario.js:
   qui si mette in scena lo stato che arriva; un tocco su una carta o su un posto vuoto torna alla pagina (onTocco).
   Coordinate: y in alto, chi gioca sta verso +z; in alto le basi e il mazzo, sotto le sette colonne. */
import { THREE, texDaSvg, texLegno, texPanno, creaBase, calmo, liscia, CREMISI, tela } from './scena3d.js';

const D = () => window.OAKVX.disegno;
const S = () => window.OAKVX.solitario;
const CARTA = { w: .17, h: .245, s: .0016 };
const PASSO_X = .215, Z_ALTO = -.62, Z_COLONNE = -.3;
const GIU_COPERTA = .036, GIU_SCOPERTA = .062;

const cacheFacce = new Map();
function faccia(c) {
    const k = c ? c.id : 'dorso';
    if (!cacheFacce.has(k)) cacheFacce.set(k, texDaSvg(c ? D().carta(c) : D().dorso('francesi')));
    return cacheFacce.get(k);
}

export async function creaScena(contenitore, { onTocco } = {}) {
    let stretto = false;
    const base = await creaBase(contenitore, {
        lampada: { y: 2.9, z: -.15, intensita: 36, angolo: .75 },
        inquadra(camera, v) {
            stretto = v;
            // dall'alto: le sette colonne devono stare tutte nello schermo
            if (v) { camera.fov = 52; camera.position.set(0, 3.3, .72); camera.lookAt(0, 0, -.26); }
            else { camera.fov = 40; camera.position.set(0, 1.78, .9); camera.lookAt(0, 0, -.26); }
        }
    });
    const { scena, anima, ogniFotogramma } = base;

    // la scrivania e il panno
    const TW = 2.5, TD = 1.9, TZ = -.12;
    const legno = new THREE.MeshStandardMaterial({ map: texLegno({ assi: 5 }), roughness: .6 });
    const piano = new THREE.Mesh(new THREE.BoxGeometry(TW, .09, TD), legno);
    piano.position.set(0, -.045, TZ); piano.receiveShadow = true; scena.add(piano);
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
        const g = new THREE.Mesh(new THREE.BoxGeometry(.09, .75, .09), legno);
        g.position.set(x * (TW / 2 - .1), -.47, TZ + z * (TD / 2 - .1)); scena.add(g);
    }
    const PW = 2.12, PD = 1.62;
    const panno = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), new THREE.MeshStandardMaterial({ map: texPanno(PW, PD, { piede: 'OAKVX  ·  SOLITARIO DEL MAGAZZINO  ·  CON CALMA' }), roughness: .96 }));
    panno.rotation.x = -Math.PI / 2; panno.position.set(0, .0008, TZ); panno.receiveShadow = true; scena.add(panno);
    // una tazzina di caffè, che il solitario è lungo
    const tazza = new THREE.Group();
    const ceramica = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: .25 });
    const corpoTazza = new THREE.Mesh(new THREE.CylinderGeometry(.045, .034, .06, 28, 1, true), ceramica); corpoTazza.position.y = .033;
    const fondoTazza = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .006, 28), ceramica); fondoTazza.position.y = .006;
    const caffe = new THREE.Mesh(new THREE.CircleGeometry(.042, 28), new THREE.MeshStandardMaterial({ color: '#2a140a', roughness: .15 })); caffe.rotation.x = -Math.PI / 2; caffe.position.y = .05;
    const manico = new THREE.Mesh(new THREE.TorusGeometry(.018, .005, 8, 16, Math.PI * 1.3), ceramica); manico.position.set(.05, .035, 0); manico.rotation.z = -Math.PI * .65;
    const piattino = new THREE.Mesh(new THREE.CylinderGeometry(.075, .065, .008, 32), ceramica); piattino.position.y = .004;
    [corpoTazza, fondoTazza, caffe, manico, piattino].forEach(m => { m.castShadow = true; m.receiveShadow = true; tazza.add(m); });
    tazza.position.set(1.05, 0, .45); scena.add(tazza);

    // i posti vuoti: cornici sul panno, toccabili
    const posti = [];
    function cornice(pos, x, z, segno) {
        const tex = tela(200, 290, (g, W, H) => {
            g.strokeStyle = 'rgba(232,230,225,.55)'; g.lineWidth = 6; g.setLineDash([16, 10]);
            g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 18); g.stroke(); g.setLineDash([]);
            if (segno) { g.fillStyle = 'rgba(232,230,225,.35)'; g.font = `700 ${segno.length > 1 ? 54 : 110}px "Magazzino", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(segno, W / 2, H / 2 + 6); }
        });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(CARTA.w * 1.04, CARTA.h * 1.04), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.position.set(x, .0015, z); m.userData.pos = pos; scena.add(m); posti.push(m);
        return m;
    }
    const colX = i => (i - 3) * PASSO_X;
    cornice({ zona: 'mazzo' }, colX(0), Z_ALTO, '↻');
    cornice({ zona: 'scarti' }, colX(1), Z_ALTO, '');
    for (let i = 0; i < 4; i++) cornice({ zona: 'base', i }, colX(3 + i), Z_ALTO, 'A');
    for (let i = 0; i < 7; i++) cornice({ zona: 'colonna', i, k: -1 }, colX(i), Z_COLONNE, 'K');

    // dove va ogni carta
    function posto(p, s) {
        const y0 = .003;
        if (p.zona === 'mazzo') return { x: colX(0), y: y0 + p.k * CARTA.s * .6, z: Z_ALTO, giu: true, ry: 0 };
        if (p.zona === 'scarti') {
            const n = s.scarti.length, dalla = Math.max(0, n - (s.pesca === 3 ? 3 : 1));
            const ventaglio = p.k >= dalla ? (p.k - dalla) * .042 : 0;
            return { x: colX(1) + ventaglio, y: y0 + p.k * CARTA.s * .6, z: Z_ALTO, giu: false, ry: 0 };
        }
        if (p.zona === 'base') return { x: colX(3 + p.i), y: y0 + p.k * CARTA.s * .6, z: Z_ALTO, giu: false, ry: 0 };
        // colonne: le coperte fitte, le scoperte larghe; una colonna lunga si stringe per restare sul panno
        const col = s.colonne[p.i];
        const coperte = col.filter(c => !c.scoperta).length, scoperte = col.length - coperte;
        const spazio = .86 - CARTA.h;            // sotto c'è la barra dei comandi
        let gc = GIU_COPERTA, gs = GIU_SCOPERTA;
        const serve = coperte * gc + Math.max(0, scoperte - 1) * gs;
        if (serve > spazio) { const f = spazio / serve; gc *= f; gs *= f; }
        let z = Z_COLONNE;
        for (let k = 0; k < p.k; k++) z += col[k].scoperta ? gs : gc;
        return { x: colX(p.i), y: y0 + p.k * CARTA.s * 1.4, z, giu: !col[p.k].scoperta, ry: 0 };
    }

    // le carte
    const latoCarta = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: .6 });
    const dorsoM = new THREE.MeshStandardMaterial({ map: await faccia(null), roughness: .55 });
    const geoCarta = new THREE.BoxGeometry(CARTA.w, CARTA.s, CARTA.h);
    const carte = new Map();
    async function carta(c) {
        if (carte.has(c.id)) return carte.get(c.id);
        const fronte = new THREE.MeshStandardMaterial({ map: await faccia(c), roughness: .55, emissive: CREMISI, emissiveIntensity: 0 });
        const m = new THREE.Mesh(geoCarta, [latoCarta, latoCarta, fronte, dorsoM, latoCarta, latoCarta]);
        m.castShadow = true; m.receiveShadow = true;
        const x = { id: c.id, m, fronte, pos: null, alto: 0, alzo: 0, posa: null };
        m.userData.carta = x;
        scena.add(m);
        carte.set(c.id, x);
        return x;
    }
    const metti = (x, t) => { x.m.position.set(t.x, t.y + x.alzo, t.z); x.m.rotation.set(0, t.ry, t.giu ? Math.PI : 0); x.posa = t; };
    async function vola(x, t, durata) {
        const da = x.m.position.clone(), rz0 = x.m.rotation.z, rz1 = t.giu ? Math.PI : 0;
        const lontano = Math.hypot(t.x - da.x, t.z - da.z);
        const arco = Math.min(.18, .05 + lontano * .12);
        x.posa = t;
        await anima(durata, k => {
            const e = liscia(k);
            x.m.position.set(da.x + (t.x - da.x) * e, da.y + (t.y - da.y) * e + Math.sin(Math.PI * k) * arco, da.z + (t.z - da.z) * e);
            x.m.rotation.z = rz0 + (rz1 - rz0) * e;
            x.m.rotation.x = -Math.sin(Math.PI * k) * .25;
        });
        x.m.rotation.x = 0;
    }

    // scelta e indicazione
    let st = null, scelta = null, sopra = null, occupato = false;
    const nellaScelta = x => scelta && x.pos && x.pos.zona === scelta.zona && x.pos.i === scelta.i
        && (scelta.zona !== 'colonna' || x.pos.k >= scelta.k) && (scelta.zona !== 'scarti' || x.pos.k === st.scarti.length - 1);
    const prendibile = x => x && x.pos && st && st.fase === 'gioco' && (x.pos.zona === 'mazzo' || !!S().prese(st, { zona: x.pos.zona, i: x.pos.i, k: x.pos.k }));
    function evidenzia() {
        for (const x of carte.values()) {
            const sc = nellaScelta(x), su = !sc && sopra && sopra.userData.carta === x && prendibile(x);
            x.alto = sc ? .03 : su ? .015 : 0;
            x.fronte.emissiveIntensity = sc ? .3 : 0;
        }
        for (const p of posti) p.material.opacity = sopra === p ? 1 : .7;
    }
    const posDi = m => {
        if (m.userData.carta) { const p = m.userData.carta.pos; return p.zona === 'mazzo' ? { zona: 'mazzo' } : { zona: p.zona, i: p.i, k: p.k }; }
        return m.userData.pos;
    };
    base.tocchi({
        bersagli: () => [...[...carte.values()].map(x => x.m), ...posti],
        su: m => { sopra = m; evidenzia(); },
        puntatore: m => !occupato && !!m && (m.userData.pos || prendibile(m.userData.carta)),
        tocca: m => { if (!occupato && onTocco) onTocco(posDi(m)); }
    });

    ogniFotogramma(() => {
        for (const x of carte.values()) {
            const v = x.alzo + (x.alto - x.alzo) * (calmo() ? 1 : .25);
            if (Math.abs(v - x.alzo) > 1e-5 && x.posa) { x.alzo = v; x.m.position.y = x.posa.y + v; }
        }
    });

    /* porta la scena allo stato delle regole */
    async function applica(s, { scelta: sc = null, istantaneo = false, veloce = false, nuova = false } = {}) {
        scelta = sc;
        const P = S().posizioni(s);
        st = s;
        const tutte = [...s.mazzo, ...s.scarti, ...s.basi.flat(), ...s.colonne.flat()];
        await Promise.all(tutte.map(carta));
        const muovi = [];
        let ritardo = 0;
        // prima le carte che restano più in basso, così chi vola arriva sopra
        const ordine = tutte.map(c => ({ c, p: P.get(c.id) })).sort((a, b) => (a.p.k || 0) - (b.p.k || 0));
        for (const { c, p } of ordine) {
            const x = carte.get(c.id), t = posto(p, s);
            const prima = x.pos;
            x.pos = p;
            if (istantaneo || !x.posa) { metti(x, t); continue; }
            const cambiata = !x.posa || Math.abs(x.posa.x - t.x) + Math.abs(x.posa.z - t.z) + Math.abs(x.posa.y - t.y) > 1e-4 || x.posa.giu !== t.giu;
            if (!cambiata) continue;
            const dalMazzo = prima && prima.zona === 'mazzo' && p.zona === 'scarti';
            const d = nuova ? ritardo++ * 12 : dalMazzo ? ritardo++ * 70 : 0;
            muovi.push(new Promise(r => setTimeout(r, calmo() ? 0 : d)).then(() => vola(x, t, veloce ? 150 : nuova ? 420 : 300)));
        }
        await Promise.all(muovi);
        evidenzia();
        // a partita vinta le carte saltellano sulle basi
        if (s.fase === 'vinta' && !istantaneo && !calmo()) {
            const basi = [...carte.values()].filter(x => x.pos.zona === 'base');
            await anima(900, k => basi.forEach((x, j) => { x.m.position.y = x.posa.y + Math.max(0, Math.sin((k * 3 - (j % 13) * .08) * Math.PI)) * .05; }));
            basi.forEach(x => metti(x, x.posa));
        }
    }
    let fila = Promise.resolve();
    function aggiorna(s, opz = {}) {
        fila = fila.then(async () => { occupato = true; try { await applica(s, opz); } finally { occupato = false; } }).catch(e => console.warn('solitario 3d:', e));
        return fila;
    }
    base.alDimensionare(() => { if (st && !occupato) for (const x of carte.values()) if (x.pos) metti(x, posto(x.pos, st)); });

    // al solitario nessuno parla: i messaggi stanno nella barra
    return { aggiorna, distruggi: base.distruggi };
}
