/* Texas hold'em 3D del Magazzino: un tavolo ovale col bordo imbottito sotto la lampada, tre del magazzino seduti
   (personaggi Kenney), le carte francesi di disegno.js, le fiches del deposito e il bottone del mazziere.
   Chi è di turno ha la targhetta cremisi e un anello acceso sul panno davanti al posto; a fine mano
   chi vince ha la targhetta d'oro e le fiches del piatto gli scivolano davanti.
   Le regole stanno in texas.js: qui si mette in scena lo stato che arriva (aggiorna) e i gesti (mossa).
   Posti: 0 sei tu, verso chi guarda (+z); poi in senso orario 1 a sinistra, 2 in fondo, 3 a destra. */
import { THREE, texDaSvg, texLegno, creaBase, calmo, liscia, tela, grana, pilaFiches, personaggioSeduto, sagomaSeduta, PERSONAGGI, CREMISI, ORO, aspetta } from './scena3d.js';

const X = () => window.OAKVX.texas;
const A = 1.42, B = .82;                              // i semiassi del panno
const CARTA = { w: .19, h: .27, s: .0018 };
const POSTI = [[0, 1], [-1, 0], [0, -1], [1, 0]];     // direzione di ogni posto dal centro
// in verticale il tavolo si gira per il lungo: i semiassi si scambiano
const SEMI = { a: A, b: B };
const punto = (i, k) => new THREE.Vector3(POSTI[i][0] * SEMI.a * k, 0, POSTI[i][1] * SEMI.b * k);

const cacheFacce = new Map();
function faccia(c) {
    const k = c ? `${c.seme}-${c.valore}` : 'dorso';
    if (!cacheFacce.has(k)) cacheFacce.set(k, texDaSvg(c ? window.OAKVX.disegno.carta(c) : window.OAKVX.disegno.dorso('francesi')));
    return cacheFacce.get(k);
}
function scomponi(importo) {
    const out = [];
    for (const v of [500, 100, 25, 10, 5, 1]) { const n = Math.floor(importo / v); if (n) { out.push([v, Math.min(n, 12)]); importo -= n * v; } }
    return out;
}
/** Un mucchietto di fiches per l'importo, pile affiancate. */
function mucchio(importo) {
    const g = new THREE.Group();
    scomponi(importo).forEach(([v, n], i) => { const p = pilaFiches(v, n); p.position.set((i % 3) * .082 - .082, 0, Math.floor(i / 3) * .082); g.add(p); });
    return g;
}
const ellisse = (a, b) => { const s = new THREE.Shape(); s.absellipse(0, 0, a, b, 0, Math.PI * 2, false, 0); return s; };

export async function creaScena(contenitore, { avversari, nomeTu = 'Tu', testi = {}, foto = null } = {}) {
    const base = await creaBase(contenitore, {
        lampada: { y: 3.1, z: 0, intensita: 30, angolo: .85 },
        inquadra(camera, stretto) {
            if (stretto) { camera.fov = 60; camera.position.set(0, 4.2, 2.15); camera.lookAt(0, 0, -.12); }
            else { camera.fov = 38; camera.position.set(0, 3.2, 2.75); camera.lookAt(0, 0, -.2); }
        }
    });
    const { scena, anima, ogniFotogramma, renderer } = base;

    /* --- il tavolo: base di legno, panno ovale, bordo imbottito --- */
    const legno = new THREE.MeshStandardMaterial({ map: texLegno({ assi: 0 }), roughness: .5 });
    const piede = new THREE.Mesh(new THREE.ExtrudeGeometry(ellisse(A + .2, B + .2), { depth: .1, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 3, curveSegments: 96 }), legno);
    piede.rotation.x = Math.PI / 2; piede.position.y = -.03; piede.receiveShadow = true; piede.castShadow = true;
    const panno = new THREE.Mesh(new THREE.ShapeGeometry(ellisse(A, B), 96), new THREE.MeshStandardMaterial({
        map: tela(1024, 600, (g, W, H) => {
            const r = g.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, W * .55); r.addColorStop(0, '#15714a'); r.addColorStop(1, '#073a24');
            g.fillStyle = r; g.fillRect(0, 0, W, H); grana(g, W, H, 9, 40000);
            // il filetto d'oro attorno al posto delle carte comuni
            g.strokeStyle = 'rgba(216,180,90,.45)'; g.lineWidth = 3; g.beginPath(); g.ellipse(W / 2, H / 2, W * .3, H * .27, 0, 0, 7); g.stroke();
            g.fillStyle = 'rgba(216,180,90,.18)'; g.font = '700 30px "Magazzino", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('OAKVX · TEXAS HOLD’EM', W / 2, H * .72);
        }),
        roughness: .96
    }));
    // la ShapeGeometry ha UV in coordinate del piano: le riporto da 0 a 1
    { const uv = panno.geometry.attributes.uv, p = panno.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + A) / (2 * A), (p.getY(i) + B) / (2 * B)); }
    panno.rotation.x = -Math.PI / 2; panno.position.y = .001; panno.receiveShadow = true;
    const cuoio = new THREE.MeshStandardMaterial({ color: '#2a1610', roughness: .42, metalness: .05 });
    const bordoForma = ellisse(A + .17, B + .17); bordoForma.holes.push(ellisse(A, B));
    const bordo = new THREE.Mesh(new THREE.ExtrudeGeometry(bordoForma, { depth: .02, bevelEnabled: true, bevelThickness: .035, bevelSize: .035, bevelSegments: 6, curveSegments: 120 }), cuoio);
    bordo.rotation.x = -Math.PI / 2; bordo.position.y = .02; bordo.castShadow = true; bordo.receiveShadow = true;
    const tavoloG = new THREE.Group(); tavoloG.add(piede, panno, bordo); scena.add(tavoloG);

    /* --- i tre del magazzino, seduti fuori dal bordo --- */
    const persone = [null, null, null, null];
    avversari.forEach(async (a, k) => {
        // chi hai caricato tu (foto.js) prende il posto di fronte
        const i = k + 1, p = (foto && i === 2 && await sagomaSeduta(foto, { altezza: .78 })) || await personaggioSeduto(PERSONAGGI + a.modello, { altezza: .98 });
        if (!p) return;
        persone[i] = p; siedi(i);
        p.g.rotation.y = Math.atan2(-POSTI[i][0], -POSTI[i][1]);
        scena.add(p.g);
        renderer.shadowMap.needsUpdate = true;
    });
    function siedi(i) {
        const p = persone[i]; if (!p) return;
        const d = punto(i, 1), fuori = new THREE.Vector3(POSTI[i][0], 0, POSTI[i][1]).multiplyScalar(.36);
        p.g.position.set(d.x + fuori.x, foto && i === 2 ? -.07 : -.26, d.z + fuori.z);
    }
    ogniFotogramma((t, dt) => persone.forEach(p => p && p.aggiorna(dt)));

    /* --- targhette: nome, gettoni, ultima mossa; cremisi per chi è di turno, oro per chi vince --- */
    const targhe = POSTI.map((_, i) => {
        const c = document.createElement('canvas'); c.width = 512; c.height = 176;
        const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(.46, .158), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
        m.rotation.x = -Math.PI / 2 + .55;
        m.renderOrder = 2; scena.add(m);
        return { c, tex, m, chiave: '', metti() {
            const v = SEMI.a < SEMI.b, lato = i === 1 || i === 3;
            const p = i === 0 ? new THREE.Vector3(SEMI.a * .46, 0, SEMI.b * .62) : punto(i, i === 2 ? .8 : lato && v ? .6 : .78);
            m.position.set(p.x, .045, p.z + (lato ? (v ? .3 : .2) : 0)); m.scale.setScalar(1);
        } };
    });
    targhe.forEach(t => t.metti());
    function targa(i, { nome, gettoni, mossa, stato }) {
        const t = targhe[i], chiave = [nome, gettoni, mossa, stato].join('|');
        if (t.chiave === chiave) return;
        t.chiave = chiave;
        const g = t.c.getContext('2d'), W = t.c.width, H = t.c.height;
        g.clearRect(0, 0, W, H);
        const fondo = stato === 'turno' ? CREMISI : stato === 'vince' ? ORO : 'rgba(14,10,8,.86)';
        g.globalAlpha = stato === 'fuori' ? .5 : 1;
        g.fillStyle = fondo; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 26); g.fill();
        g.strokeStyle = stato === 'turno' ? '#fff' : 'rgba(216,180,90,.6)'; g.lineWidth = stato === 'turno' ? 6 : 3; g.stroke();
        const testo = stato === 'vince' ? '#1a1206' : '#f4f1ea';
        g.fillStyle = testo; g.textBaseline = 'middle';
        g.font = '700 58px "Magazzino", Arial, sans-serif'; g.textAlign = 'left'; g.fillText(nome, 34, 62, W * .55);
        g.textAlign = 'right'; g.font = '700 50px "Magazzino", Arial, sans-serif'; g.fillText(gettoni, W - 34, 62);
        g.textAlign = 'left'; g.font = '600 40px "Magazzino", Arial, sans-serif'; g.globalAlpha *= .85; g.fillText(mossa || ' ', 34, 128, W - 68);
        g.globalAlpha = 1;
        t.tex.needsUpdate = true;
    }

    // l'anello acceso davanti al posto di chi deve parlare
    const anello = new THREE.Mesh(new THREE.RingGeometry(.3, .335, 72), new THREE.MeshBasicMaterial({ color: CREMISI, transparent: true, opacity: .9, depthWrite: false }));
    anello.rotation.x = -Math.PI / 2; anello.scale.set(1.25, .7, 1); anello.position.y = .004; anello.visible = false; scena.add(anello);
    const lampo = new THREE.PointLight(CREMISI, 0, 1.2, 1.6); lampo.position.y = .25; scena.add(lampo);
    let doveAnello = -1;
    ogniFotogramma(t => {
        if (!anello.visible) return;
        const k = calmo() ? 1 : .65 + .35 * Math.sin(t / 260);
        anello.material.opacity = .45 + .5 * k; lampo.intensity = .6 * k;
    });
    function accendi(i) {
        if (i === doveAnello) return;
        doveAnello = i;
        anello.visible = i >= 0;
        lampo.intensity = 0;
        if (i < 0) return;
        const p = i === 0 ? new THREE.Vector3(0, 0, SEMI.b * .6) : punto(i, .62);
        anello.position.x = p.x; anello.position.z = p.z;
        lampo.position.x = p.x; lampo.position.z = p.z;
    }

    // il bottone del mazziere
    const bottone = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .014, 40), [
        new THREE.MeshStandardMaterial({ color: '#e8e2d2', roughness: .4 }),
        new THREE.MeshStandardMaterial({ roughness: .4, map: tela(128, 128, (g, W, H) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, W, H); g.fillStyle = '#151515'; g.font = '700 84px "Magazzino", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('D', W / 2, H / 2 + 5); }) }),
        new THREE.MeshStandardMaterial({ color: '#e8e2d2' })
    ]);
    bottone.position.y = .008; bottone.rotation.y = Math.PI / 2; bottone.castShadow = true; bottone.visible = false; scena.add(bottone);
    const posBottone = i => { const p = i === 0 ? new THREE.Vector3(-.34, 0, SEMI.b * .6) : punto(i, .6); const lato = new THREE.Vector3(-POSTI[i][1], 0, POSTI[i][0]).multiplyScalar(i === 0 ? .14 : .28); return p.add(lato); };

    /* --- carte --- */
    const latoCarta = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: .6 });
    const dorso = new THREE.MeshStandardMaterial({ map: await faccia(null), roughness: .55 });
    const geoCarta = new THREE.BoxGeometry(CARTA.w, CARTA.s, CARTA.h);
    const carte = new Map();                       // chiave → { g (posizione e giro), m (si gira) }
    const DA = new THREE.Vector3(0, .02, -.18);    // da dove partono: dal centro, il mazziere non c'è
    async function nuovaCarta(chiave, c) {
        const fronte = new THREE.MeshStandardMaterial({ map: await faccia(c), roughness: .55 });
        const g = new THREE.Group(), m = new THREE.Mesh(geoCarta, [latoCarta, latoCarta, dorso, fronte, latoCarta, latoCarta]);
        m.castShadow = true; m.receiveShadow = true; g.add(m);
        g.position.copy(DA); scena.add(g);
        const o = { g, m, carta: c, scoperta: false };
        carte.set(chiave, o);
        return o;
    }
    const scopri = (o, si, istantaneo) => {
        if (o.scoperta === si) return Promise.resolve();
        o.scoperta = si;
        const da = o.m.rotation.z, a = si ? Math.PI : 0;
        if (istantaneo) { o.m.rotation.z = a; return Promise.resolve(); }
        return anima(320, k => { o.m.rotation.z = da + (a - da) * liscia(k); o.m.position.y = Math.sin(k * Math.PI) * .07; });
    };
    function vola(o, verso, ry, durata = 360, istantaneo = false) {
        const da = o.g.position.clone(), r0 = o.g.rotation.y;
        if (istantaneo) { o.g.position.copy(verso); o.g.rotation.y = ry; return Promise.resolve(); }
        return anima(durata, k => { const e = liscia(k); o.g.position.lerpVectors(da, verso, e); o.g.position.y = verso.y + Math.sin(k * Math.PI) * .12; o.g.rotation.y = r0 + (ry - r0) * e; });
    }
    function togliCarte(filtro, istantaneo) {
        const via = [];
        for (const [k, o] of carte) if (filtro(k)) {
            carte['delete'](k);
            if (istantaneo || calmo()) { scena.remove(o.g); continue; }
            via.push(vola(o, new THREE.Vector3(DA.x, .02, DA.z), o.g.rotation.y + .6, 300).then(() => scena.remove(o.g)));
        }
        return Promise.all(via);
    }
    // dove sta la carta n di un posto: la tua più grande e inclinata verso di te
    function posCarta(i, n) {
        if (i === 0) return { p: new THREE.Vector3((n - .5) * .21, .03 + n * .002, SEMI.b * .58), ry: (n - .5) * -.12 };
        const p = punto(i, .62), lato = new THREE.Vector3(-POSTI[i][1], 0, POSTI[i][0]).multiplyScalar((n - .5) * .15);
        return { p: p.add(lato).setY(.012 + n * .002), ry: Math.atan2(POSTI[i][0], POSTI[i][1]) + (n - .5) * .2 };
    }
    const verticale = () => SEMI.a < SEMI.b;
    const posComune = n => (verticale() ? new THREE.Vector3((n - 2) * .2, .012, -.5) : new THREE.Vector3((n - 2) * .225, .012, -.12));

    /* --- fiches: la puntata di ognuno davanti al posto, il piatto in mezzo --- */
    const posPuntata = i => (i === 0 ? new THREE.Vector3(0, 0, SEMI.b * .3) : punto(i, .4));
    const POS_PIATTO = new THREE.Vector3(0, 0, .2);
    const mucchi = [null, null, null, null], importi = [0, 0, 0, 0];
    let piattoG = null, piattoImporto = 0;
    function mettiMucchio(i, importo) {
        if (importi[i] === importo) return;
        if (mucchi[i]) scena.remove(mucchi[i]);
        mucchi[i] = importo ? mucchio(importo) : null; importi[i] = importo;
        if (mucchi[i]) { mucchi[i].position.copy(posPuntata(i)); scena.add(mucchi[i]); }
    }
    function mettiPiatto(importo) {
        if (piattoImporto === importo) return;
        if (piattoG) scena.remove(piattoG);
        piattoG = importo ? mucchio(importo) : null; piattoImporto = importo;
        if (piattoG) { piattoG.position.copy(POS_PIATTO); scena.add(piattoG); }
    }
    /** Le puntate scivolano nel piatto. */
    async function raccogli(istantaneo) {
        const vanno = mucchi.map((m, i) => (m ? i : -1)).filter(i => i >= 0);
        if (!vanno.length) return;
        if (!istantaneo && !calmo()) await Promise.all(vanno.map(i => { const m = mucchi[i], da = m.position.clone(); return anima(380, k => m.position.lerpVectors(da, POS_PIATTO, liscia(k))); }));
        vanno.forEach(i => { scena.remove(mucchi[i]); mucchi[i] = null; importi[i] = 0; });
    }

    /* --- i gesti --- */
    function mossa(i, m) {
        const p = persone[i];
        if (p) p.fa(m === 'lascia' ? 'no' : m === 'passa' ? 'si' : 'gioca');
        if (i > 0 && p && testi.mosse && testi.mosse[m]) { base.fumettoSu(p.testa, i === 2 ? .26 : .42); base.parla(testi.mosse[m][0].toUpperCase() + testi.mosse[m].slice(1) + '.'); }
    }

    let mano = -1, pagato = -1, dealer = 0;
    // girando il telefono si rimette tutto al suo posto
    base.alDimensionare(stretto => {
        const nuovi = stretto ? { a: B, b: A } : { a: A, b: B };
        if (nuovi.a === SEMI.a) return;
        Object.assign(SEMI, nuovi);
        tavoloG.rotation.y = stretto ? Math.PI / 2 : 0;
        for (let i = 1; i < 4; i++) siedi(i);
        targhe.forEach(t => t.metti());
        const acceso = doveAnello; doveAnello = -2; accendi(acceso);
        const pb = posBottone(dealer); bottone.position.set(pb.x, .008, pb.z);
        for (const o of carte.values()) if (o.dove) { const { p, ry } = o.dove(); o.g.position.copy(p); o.g.rotation.y = ry; }
        mucchi.forEach((m, i) => m && m.position.copy(posPuntata(i)));
    });
    const numero = n => n.toLocaleString(document.documentElement.lang === 'en' ? 'en-GB' : 'it-IT');
    async function aggiorna(s, { istantaneo = false, seduto = true, visibili = [] } = {}) {
        istantaneo = istantaneo || calmo();
        const inMano = ['preflop', 'flop', 'turn', 'river'].includes(s.fase);
        const lavori = [];
        // se arrivano carte nuove, intanto il turno non è di nessuno
        const arrivano = s.numero !== mano || s.tavolo.some((c, n) => !carte.has(`t${n}`));
        if (s.fase === 'fine') accendi(-1); else targhette(s, seduto, !arrivano);
        // mano nuova: via le carte vecchie, le puntate restano dove le mette lo stato
        if (s.numero !== mano) {
            if (mano !== -1 || istantaneo) { await togliCarte(() => true, istantaneo); mettiPiatto(0); }
            mano = s.numero;
            if (s.fase !== 'attesa' && s.giocatori.some(g => g.mano.length)) {
                bottone.visible = true;
                dealer = s.dealer;
                const pb = posBottone(s.dealer);
                if (istantaneo) bottone.position.set(pb.x, .008, pb.z);
                else { const da = bottone.position.clone(); lavori.push(anima(420, k => { bottone.position.lerpVectors(da, pb, liscia(k)); bottone.position.y = .008; })); }
            }
        }
        if (s.fase === 'attesa' && !s.giocatori.some(g => g.mano.length)) bottone.visible = bottone.visible && seduto;

        // le carte coperte di ognuno (le tue scoperte); chi lascia le butta
        const ordine = [];
        for (let n = 0; n < 2; n++) for (let k = 1; k <= 4; k++) ordine.push([(s.dealer + k) % 4, n]);
        let ritardo = 0;
        for (const [i, n] of ordine) {
            const g = s.giocatori[i], chiave = `p${i}-${n}`;
            if (!g.mano[n] || g.fuori) { if (carte.has(chiave)) lavori.push(togliCarte(k => k === chiave, istantaneo)); continue; }
            let o = carte.get(chiave);
            if (!o) {
                o = await nuovaCarta(chiave, g.mano[n]);
                o.dove = () => posCarta(i, n);
                const { p, ry } = posCarta(i, n), r = ritardo;
                ritardo += 90;
                lavori.push(aspetta(istantaneo ? 0 : r).then(() => vola(o, p, ry, 360, istantaneo)).then(() => (i === 0 ? scopri(o, true, istantaneo) : null)));
            } else if (i !== 0 && visibili[i]) lavori.push(scopri(o, true, istantaneo));
        }
        // le carte comuni, una dopo l'altra
        await Promise.all(lavori.splice(0));
        if (!inMano && s.fase === 'fine') await raccogli(istantaneo);
        else if (s.tavolo.length && !carte.has(`t${s.tavolo.length - 1}`)) await raccogli(istantaneo);
        for (let n = 0; n < s.tavolo.length; n++) {
            const chiave = `t${n}`;
            if (carte.has(chiave)) continue;
            const o = await nuovaCarta(chiave, s.tavolo[n]);
            o.dove = () => ({ p: posComune(n), ry: 0 });
            if (istantaneo) { vola(o, posComune(n), 0, 0, true); scopri(o, true, true); continue; }
            await vola(o, posComune(n), 0, 300);
            await scopri(o, true);
        }

        // fiches: puntate di questo giro davanti ai posti, il resto nel piatto
        const puntate = s.giocatori.map(g => g.puntata);
        const tot = s.giocatori.reduce((a, g) => a + g.messo, 0);
        if (s.fase === 'fine' && s.esito) {
            // il piatto va a chi ha vinto
            for (let i = 0; i < 4; i++) mettiMucchio(i, 0);
            const vinte = s.esito.vinte;
            if (pagato !== s.numero && (piattoImporto || tot)) {
                pagato = s.numero;
                if (!piattoImporto) mettiPiatto(tot);
                const p0 = piattoG; piattoG = null; piattoImporto = 0;
                if (p0) scena.remove(p0);
                const vincitori = vinte.map((v, i) => i).filter(i => vinte[i] > 0);
                await Promise.all(vincitori.map(async i => {
                    const m = mucchio(vinte[i]); m.position.copy(POS_PIATTO); scena.add(m);
                    const dove = i === 0 ? new THREE.Vector3(0, 0, SEMI.b * .78) : punto(i, .9);
                    if (!istantaneo) await anima(620, k => m.position.lerpVectors(POS_PIATTO, dove, liscia(k)));
                    if (!istantaneo) await aspetta(500);
                    scena.remove(m);
                }));
            }
        } else {
            puntate.forEach((v, i) => mettiMucchio(i, v));
            mettiPiatto(tot - puntate.reduce((a, v) => a + v, 0));
        }

        targhette(s, seduto, true);
    }
    /** Targhette e anello; senza `turno` nessuno è acceso (mentre le carte volano il turno non è ancora di nessuno). */
    function targhette(s, seduto, turno) {
        const inMano = ['preflop', 'flop', 'turn', 'river'].includes(s.fase) && turno;
        s.giocatori.forEach((g, i) => {
            const vince = s.fase === 'fine' && s.esito && s.esito.vinte[i] > 0;
            const nome = i === 0 ? nomeTu : g.nome;
            let riga = g.ultima && testi.mosse ? testi.mosse[g.ultima] || '' : '';
            if (vince) riga = '+' + numero(s.esito.vinte[i]) + (s.esito.mostra && s.esito.mani[i] ? ' · ' + X().nomeMano(s.esito.mani[i], document.documentElement.lang === 'en' ? 'en' : 'it') : '');
            else if (s.fase === 'fine' && s.esito && s.esito.mostra && s.esito.mani[i]) riga = X().nomeMano(s.esito.mani[i], document.documentElement.lang === 'en' ? 'en' : 'it');
            if (s.dealer === i && inMano && !riga) riga = testi.dealer || 'D';
            const stato = inMano && s.turno === i ? 'turno' : vince ? 'vince' : (g.fuori && inMano) || (i === 0 && !seduto) ? 'fuori' : '';
            targa(i, { nome, gettoni: i === 0 && !seduto ? '—' : numero(g.gettoni), mossa: riga, stato });
        });
        accendi(inMano ? s.turno : -1);
    }

    return { aggiorna, mossa, distruggi: base.distruggi };
}
