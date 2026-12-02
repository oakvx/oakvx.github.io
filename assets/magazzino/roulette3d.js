/* Roulette 3D del Magazzino: un tavolo verde con il tappeto delle puntate e la ruota di mogano in fondo,
   la pallina d'avorio che corre sulla pista, rallenta e cade in una casella. Le fiches si impilano sul tappeto.
   Le regole stanno in roulette.js: qui si mostrano le puntate che arrivano e si gira la ruota sul numero deciso.
   onTocco(id, verso) quando si tocca una casella (verso -1 con tasto destro o dito tenuto giù).
   In orizzontale la ruota sta a sinistra e il tappeto è disteso; con lo schermo stretto la ruota va in alto
   e il tappeto si mette in piedi, con le scritte sempre dritte. Coordinate: y in alto, chi gioca sta verso +z. */
import { THREE, texLegno, creaBase, calmo, liscia, tela, grana, materialiFiche, geoFiche, CREMISI, ORO } from './scena3d.js';

const R = () => window.OAKVX.roulette;
const ROSSO = '#a3122c', NERO = '#151515', VERDE = '#0d6b3f';
const RAGGIO = .42, PASSO = Math.PI * 2 / 37;
// le caselle girano in senso orario viste dall'alto (0, 32, 15…), come sulle ruote vere
const ANGOLO = i => -i * PASSO;

export async function creaScena(contenitore, { onTocco, etichetta = c => c.etichetta } = {}) {
    let verticale = null;
    const base = await creaBase(contenitore, {
        lampada: { y: 3.2, z: 0, intensita: 30, angolo: .9 },
        inquadra(camera, stretto) {
            if (stretto) { camera.fov = 52; camera.position.set(0, 3.5, 1.75); camera.lookAt(0, 0, -.14); }
            else { camera.fov = 38; camera.position.set(-.22, 2.35, 1.95); camera.lookAt(-.22, 0, .02); }
        }
    });
    const { scena, anima, ogniFotogramma } = base;

    // il tavolo
    const legno = new THREE.MeshStandardMaterial({ map: texLegno({ assi: 3 }), roughness: .55 });
    const tavolo = new THREE.Mesh(new THREE.BoxGeometry(4, .12, 3.2), legno);
    tavolo.position.set(0, -.06, 0); tavolo.receiveShadow = true; scena.add(tavolo);
    const feltro = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 2.9), new THREE.MeshStandardMaterial({
        map: tela(1024, 800, (g, W, H) => { const r = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * .7); r.addColorStop(0, '#11603d'); r.addColorStop(1, '#062a1a'); g.fillStyle = r; g.fillRect(0, 0, W, H); grana(g, W, H, 9, 40000); }),
        roughness: .97
    }));
    feltro.rotation.x = -Math.PI / 2; feltro.position.y = .001; feltro.receiveShadow = true; scena.add(feltro);

    /* --- la ruota --- */
    const ruota = new THREE.Group(); scena.add(ruota);
    const mogano = new THREE.MeshStandardMaterial({ color: '#4a1f12', roughness: .35, metalness: .05 });
    const ottone = new THREE.MeshStandardMaterial({ color: '#c9a24c', roughness: .25, metalness: .9 });
    {   // la conca: bordo, pista inclinata della pallina
        const profilo = [[RAGGIO + .07, 0], [RAGGIO + .07, .11], [RAGGIO + .02, .12], [RAGGIO, .105], [RAGGIO * .8, .075], [RAGGIO * .79, .06]].map(([x, y]) => new THREE.Vector2(x, y));
        const conca = new THREE.Mesh(new THREE.LatheGeometry(profilo, 96), mogano);
        conca.castShadow = true; conca.receiveShadow = true; ruota.add(conca);
        const fondo = new THREE.Mesh(new THREE.CylinderGeometry(RAGGIO * .8, RAGGIO + .07, .02, 64), mogano); fondo.position.y = .01; ruota.add(fondo);
        // i deflettori di ottone sulla pista
        for (let k = 0; k < 8; k++) {
            const d = new THREE.Mesh(new THREE.BoxGeometry(.03, .008, .012), ottone), a = k * Math.PI / 4 + .2, r = RAGGIO * .9;
            d.position.set(Math.cos(a) * r, .093, -Math.sin(a) * r); d.rotation.y = a; ruota.add(d);
        }
    }
    // la testa che gira: caselle colorate, numeri, separatori, il torrino
    const testa = new THREE.Group(); testa.position.y = .045; ruota.add(testa);
    const texNum = n => tela(96, 96, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#f4f1ea'; g.font = '700 58px "Magazzino", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), W / 2, H / 2 + 4); });
    R().RUOTA.forEach((n, i) => {
        const col = R().colore(n) === 'rosso' ? ROSSO : R().colore(n) === 'nero' ? NERO : VERDE;
        const anello = new THREE.Mesh(new THREE.RingGeometry(RAGGIO * .6, RAGGIO * .79, 3, 1, ANGOLO(i) - PASSO / 2, PASSO), new THREE.MeshStandardMaterial({ color: col, roughness: .45, side: THREE.DoubleSide }));
        anello.rotation.x = -Math.PI / 2; anello.position.y = .012; testa.add(anello);
        const casella = new THREE.Mesh(new THREE.RingGeometry(RAGGIO * .43, RAGGIO * .6, 3, 1, ANGOLO(i) - PASSO / 2, PASSO), new THREE.MeshStandardMaterial({ color: col, roughness: .6, side: THREE.DoubleSide }));
        casella.rotation.x = -Math.PI / 2; casella.position.y = .003; casella.receiveShadow = true; testa.add(casella);
        const num = new THREE.Mesh(new THREE.PlaneGeometry(.042, .042), new THREE.MeshBasicMaterial({ map: texNum(n), transparent: true, depthWrite: false }));
        const a = ANGOLO(i), r = RAGGIO * .7;
        num.position.set(Math.cos(a) * r, .0135, -Math.sin(a) * r); num.rotation.set(-Math.PI / 2, a + Math.PI / 2, 0, 'YXZ'); testa.add(num);
        // separatore tra una casella e l'altra
        const b = ANGOLO(i) - PASSO / 2, sep = new THREE.Mesh(new THREE.BoxGeometry(RAGGIO * .17, .014, .004), ottone);
        sep.position.set(Math.cos(b) * RAGGIO * .515, .009, -Math.sin(b) * RAGGIO * .515); sep.rotation.y = b; testa.add(sep);
    });
    {
        const cono = new THREE.Mesh(new THREE.CylinderGeometry(.06, RAGGIO * .43, .035, 48), mogano); cono.position.y = .02; cono.castShadow = true; testa.add(cono);
        const torre = new THREE.Mesh(new THREE.CylinderGeometry(.018, .028, .07, 24), ottone); torre.position.y = .07; testa.add(torre);
        for (let k = 0; k < 4; k++) {
            const braccio = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .14, 10), ottone);
            braccio.rotation.z = Math.PI / 2; braccio.rotation.y = k * Math.PI / 2; braccio.position.y = .085; testa.add(braccio);
            const pomo = new THREE.Mesh(new THREE.SphereGeometry(.011, 12, 8), ottone);
            pomo.position.set(Math.cos(k * Math.PI / 2) * .07, .085, -Math.sin(k * Math.PI / 2) * .07); testa.add(pomo);
        }
    }
    const pallina = new THREE.Mesh(new THREE.SphereGeometry(.014, 20, 14), new THREE.MeshStandardMaterial({ color: '#f6f3ea', roughness: .18 }));
    pallina.castShadow = true; ruota.add(pallina);
    const R_PISTA = RAGGIO * .9, R_CASELLA = RAGGIO * .515, Y_PISTA = .1, Y_CASELLA = .06;

    let angoloRuota = 0, girando = false, casellaPallina = R().RUOTA.indexOf(0);
    const mettiPallina = (a, r, y) => pallina.position.set(Math.cos(a) * r, y, -Math.sin(a) * r);
    ogniFotogramma((t, dt) => {
        if (girando) return;
        if (!calmo()) angoloRuota += dt * .3;
        testa.rotation.y = angoloRuota;
        mettiPallina(angoloRuota + ANGOLO(casellaPallina), R_CASELLA, Y_CASELLA);
    });

    /** Gira e fa cadere la pallina sul numero n; si risolve quando è ferma. */
    async function gira(n) {
        const indice = R().RUOTA.indexOf(n);
        if (calmo()) { casellaPallina = indice; return; }
        girando = true;
        const D = 5600, kd = .7, w0 = angoloRuota, Aw = Math.PI * 3.2;
        const ruotaA = k => w0 + Aw * (1 - (1 - k) * (1 - k));
        const a0 = angoloRuota + ANGOLO(casellaPallina), delta = .7;
        const meta = ruotaA(kd) + ANGOLO(indice) + delta;
        const giri = Math.PI * 10;
        const Ab = giri + (((a0 - meta - giri) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const corsa = u => .3 * u + .7 * u * (2 - u);            // rallenta ma non si ferma prima di cadere
        let ad = a0;
        await anima(D, k => {
            angoloRuota = ruotaA(k); testa.rotation.y = angoloRuota;
            if (k < kd) {
                const u = k / kd;
                ad = a0 - Ab * corsa(u);
                // all'inizio la pallina sale dalla casella alla pista
                const su = Math.min(1, k / .06);
                mettiPallina(ad, R_CASELLA + (R_PISTA - R_CASELLA) * liscia(su), Y_CASELLA + (Y_PISTA - Y_CASELLA) * liscia(su));
            } else {
                const u = (k - kd) / (1 - kd), giu = liscia(Math.min(1, u * 1.7));
                const dentro = angoloRuota + ANGOLO(indice);
                const a = ad + (dentro - ad) * liscia(u);
                const salto = Math.abs(Math.sin(u * Math.PI * 4)) * (1 - u) * (1 - u) * .028;
                mettiPallina(a, R_PISTA + (R_CASELLA - R_PISTA) * giu, Y_PISTA + (Y_CASELLA - Y_PISTA) * giu + salto);
            }
        });
        casellaPallina = indice; girando = false;
    }

    /* --- il tappeto --- */
    let U = .13, x0 = 0, z0 = 0, tappeto = null, sopra = null, cursoreId = null;
    // in piedi le righe si specchiano: 1, 2, 3 da sinistra a destra e le puntate semplici a sinistra
    const rigaV = c => R().RIGHE - c.riga - c.h;
    const centroDi = c => verticale
        ? { x: x0 + (rigaV(c) + c.h / 2) * U, z: z0 + (c.col + c.w / 2) * U, w: c.h * U, d: c.w * U }
        : { x: x0 + (c.col + c.w / 2) * U, z: z0 + (c.riga + c.h / 2) * U, w: c.w * U, d: c.h * U };
    function disegnaTappeto() {
        const PX = 110, W = (verticale ? R().RIGHE : R().COLONNE) * PX, H = (verticale ? R().COLONNE : R().RIGHE) * PX;
        return tela(W, H, (g) => {
            g.clearRect(0, 0, W, H);
            for (const c of R().TAPPETO) {
                const x = (verticale ? rigaV(c) : c.col) * PX, y = (verticale ? c.col : c.riga) * PX, w = (verticale ? c.h : c.w) * PX, h = (verticale ? c.w : c.h) * PX;
                const col = c.tipo === 'pieno' ? (R().colore(c.n) === 'rosso' ? ROSSO : R().colore(c.n) === 'nero' ? NERO : VERDE) : 'rgba(0,0,0,0)';
                g.fillStyle = col; g.fillRect(x + 5, y + 5, w - 10, h - 10);
                g.strokeStyle = 'rgba(240,226,180,.85)'; g.lineWidth = 4; g.strokeRect(x + 2, y + 2, w - 4, h - 4);
                if (c.id === 'rosso' || c.id === 'nero') {
                    g.fillStyle = c.id === 'rosso' ? ROSSO : NERO; g.beginPath();
                    const cx = x + w / 2, cy = y + h / 2, rx = Math.min(w, h) * .42, ry = Math.min(w, h) * .3;
                    if (w >= h) { g.moveTo(cx - rx, cy); g.lineTo(cx, cy - ry); g.lineTo(cx + rx, cy); g.lineTo(cx, cy + ry); } else { g.moveTo(cx, cy - rx); g.lineTo(cx + ry, cy); g.lineTo(cx, cy + rx); g.lineTo(cx - ry, cy); }
                    g.closePath(); g.fill(); g.strokeStyle = 'rgba(240,226,180,.85)'; g.lineWidth = 3; g.stroke();
                    continue;
                }
                const testo = etichetta(c);
                g.fillStyle = '#f4ecd6'; g.textAlign = 'center'; g.textBaseline = 'middle';
                g.font = `700 ${c.tipo === 'pieno' ? 52 : testo.length > 5 ? 30 : 38}px "Magazzino", Arial, sans-serif`;
                g.fillText(testo, x + w / 2, y + h / 2 + 3);
            }
        });
    }
    // evidenza della casella sotto il dito (o del cursore della tastiera)
    const luce = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: .22, depthWrite: false }));
    luce.rotation.x = -Math.PI / 2; luce.visible = false; luce.renderOrder = 2; scena.add(luce);
    const cornice = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)), new THREE.LineBasicMaterial({ color: CREMISI }));
    cornice.rotation.x = -Math.PI / 2; cornice.visible = false; scena.add(cornice);
    function evidenzia() {
        const c = sopra && R().TAPPETO.find(x => x.id === sopra);
        luce.visible = !!c && !girando;
        if (c) { const p = centroDi(c); luce.position.set(p.x, .004, p.z); luce.scale.set(p.w - .01, p.d - .01, 1); }
        const k = cursoreId && R().TAPPETO.find(x => x.id === cursoreId);
        cornice.visible = !!k;
        if (k) { const p = centroDi(k); cornice.position.set(p.x, .005, p.z); cornice.scale.set(p.w - .01, p.d - .01, 1); }
    }
    const casellaDa = p => {
        if (!p) return null;
        const a = Math.floor((p.x - x0) / U), b = Math.floor((p.z - z0) / U);
        return verticale ? R().casellaIn(b, R().RIGHE - 1 - a) : R().casellaIn(a, b);
    };

    // fiches: una pila per casella
    const pile = new Map();
    let puntateMostrate = {};
    function pila(id, importo) {
        const g = new THREE.Group(), valori = R().fiches(importo).slice(0, 14).reverse();
        valori.forEach((v, i) => {
            const f = new THREE.Mesh(geoFiche, materialiFiche(v));
            f.position.y = .0055 + i * .0112; f.rotation.y = (i * 2.4) % 6.28; f.position.x = ((i * 37) % 7 - 3) * .0006;
            f.castShadow = true; f.receiveShadow = true; g.add(f);
        });
        const c = R().TAPPETO.find(x => x.id === id), p = centroDi(c);
        g.position.set(p.x, .002, p.z);
        return g;
    }
    function mostraPile(puntate, { istantaneo = false } = {}) {
        for (const [id, g] of pile) if (!puntate[id] || puntate[id] !== puntateMostrate[id]) { scena.remove(g); pile['delete'](id); }
        for (const [id, v] of Object.entries(puntate)) {
            if (pile.has(id)) continue;
            const g = pila(id, v); scena.add(g); pile.set(id, g);
            if (!istantaneo && !calmo() && v > (puntateMostrate[id] || 0)) { const y = g.position.y; g.position.y = y + .12; anima(180, k => { g.position.y = y + (1 - liscia(k)) * .12; }); }
        }
        puntateMostrate = { ...puntate };
    }

    // il segnaposto d'ottone sul numero uscito
    const segno = new THREE.Group();
    { const b = new THREE.Mesh(new THREE.CylinderGeometry(.02, .024, .05, 20), ottone); b.position.y = .025; const p = new THREE.Mesh(new THREE.SphereGeometry(.022, 16, 10), ottone); p.position.y = .06; segno.add(b, p); b.castShadow = p.castShadow = true; }
    segno.visible = false; scena.add(segno);
    let ultimo = null;

    function disponi(v) {
        verticale = v;
        if (verticale) { U = .112; ruota.position.set(0, 0, -.98); x0 = -R().RIGHE * U / 2; z0 = -.42; }
        else { U = .13; ruota.position.set(-1.2, 0, -.02); x0 = -.52; z0 = -R().RIGHE * U / 2 + .06; }
        if (tappeto) { scena.remove(tappeto); tappeto.material.map.dispose(); }
        const w = (verticale ? R().RIGHE : R().COLONNE) * U, d = (verticale ? R().COLONNE : R().RIGHE) * U;
        tappeto = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: disegnaTappeto(), transparent: true, roughness: .95 }));
        tappeto.rotation.x = -Math.PI / 2; tappeto.position.set(x0 + w / 2, .002, z0 + d / 2); tappeto.receiveShadow = true; scena.add(tappeto);
        // le pile e il segnaposto si rimettono al loro posto
        const p = { ...puntateMostrate }; puntateMostrate = {}; for (const g of pile.values()) scena.remove(g); pile.clear(); mostraPile(p, { istantaneo: true });
        if (ultimo != null) { const c = centroDi(R().TAPPETO.find(x => x.id === 'n' + ultimo)); segno.position.set(c.x, .002, c.z); }
        evidenzia();
    }
    base.alDimensionare(st => { if (st !== verticale) disponi(st); });

    base.tocchi({
        bersagli: () => [tappeto],
        seguire: true,
        su: (m, p) => { const c = casellaDa(p); const id = c ? c.id : null; if (id !== sopra) { sopra = id; evidenzia(); } },
        puntatore: (m, p) => !girando && !!casellaDa(p),
        tocca: (m, e, p) => { const c = casellaDa(p); if (c && !girando && onTocco) onTocco(c.id, 1); },
        lungo: (m, p) => { const c = casellaDa(p); if (c && !girando && onTocco) onTocco(c.id, -1); }
    });

    /* porta in scena le puntate; con opz.esito spazza via le perdenti e paga le vincenti */
    async function aggiorna(puntate, { istantaneo = false, esito = null, storia = null } = {}) {
        if (storia && storia.length && !girando) { casellaPallina = R().RUOTA.indexOf(storia[0]); }
        if (esito) {
            ultimo = esito.n;
            const c = centroDi(R().TAPPETO.find(x => x.id === 'n' + esito.n));
            segno.position.set(c.x, .002, c.z); segno.visible = true;
            if (!calmo()) { segno.position.y = .3; anima(260, k => { segno.position.y = .3 * (1 - liscia(k)); }); }
            // le perdenti scivolano verso la ruota, le vincenti ricevono la vincita accanto e poi tornano a chi gioca
            const via = [], vinte = [];
            for (const [id, g] of pile) (R().copre(id, esito.n) ? vinte : via).push([id, g]);
            await Promise.all(via.map(([, g]) => {
                const da = g.position.clone(), a = ruota.position.clone();
                return anima(calmo() ? 0 : 520, k => { const e = liscia(k); g.position.set(da.x + (a.x - da.x) * e * .6, da.y, da.z + (a.z - da.z) * e * .6); g.scale.setScalar(1 - e); });
            }));
            via.forEach(([id, g]) => { scena.remove(g); pile['delete'](id); });
            const premi = vinte.map(([id, g]) => {
                const p = pila(id, esito.puntate[id] * R().quota(id)); p.position.x += .03; p.position.z -= .02; scena.add(p);
                if (!calmo()) { const y = p.position.y; p.position.y = .25; anima(320, k => { p.position.y = y + (1 - liscia(k)) * .25; }); }
                return p;
            });
            await new Promise(r => setTimeout(r, calmo() ? 0 : 1500));
            const tutte = [...vinte.map(([, g]) => g), ...premi];
            await Promise.all(tutte.map(g => { const da = g.position.clone(); return anima(calmo() ? 0 : 480, k => { const e = liscia(k); g.position.z = da.z + e * 1.2; g.scale.setScalar(1 - e * .8); }); }));
            tutte.forEach(g => scena.remove(g)); vinte.forEach(([id]) => pile['delete'](id));
            puntateMostrate = {};
        } else if (Object.keys(puntate).length) segno.visible = false;
        mostraPile(puntate, { istantaneo });
        evidenzia();
    }
    function cursore(id) { cursoreId = id; evidenzia(); }

    return {
        aggiorna,
        gira: async n => { girando = true; evidenzia(); try { await gira(n); } finally { girando = false; } },
        cursore,
        distruggi: base.distruggi
    };
}
