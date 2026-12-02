/* Campo minato 3D del Magazzino: un vassoio di legno sul banco da lavoro, pieno di tessere di cartone.
   Una tessera aperta salta via e lascia il numero stampato sul fondo; le bandierine si piantano sulle tessere;
   una mina fa saltare tutto il vassoio. Le regole stanno in campominato.js: qui si mette in scena lo stato che arriva.
   onTocco(i) per un tocco, onLungo(i) per tasto destro o dito tenuto giù.
   Coordinate: y in alto, chi gioca sta verso +z; il vassoio è centrato in (0, 0, ZC). */
import { THREE, texLegno, creaBase, calmo, liscia, CREMISI, ORO, tela, grana } from './scena3d.js';
import { RoundedBoxGeometry } from '/gioco/vendor/three/addons/RoundedBoxGeometry.js';

const LATO = 1.5, ZC = -.04;
// i numeri: colori leggibili sul fondo scuro, nella tavolozza del sito
const COLORI = ['', '#7fb2e5', '#79c27a', '#e0405e', '#b28be0', ORO, '#5fc6c0', '#e8e6e1', '#9a958c'];

function texNumero(n) {
    return tela(128, 128, (g, W, H) => {
        g.clearRect(0, 0, W, H);
        g.font = '800 92px "Magazzino", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(String(n), W / 2 + 3, H / 2 + 7);
        g.fillStyle = COLORI[n]; g.fillText(String(n), W / 2, H / 2 + 4);
    });
}
function texCartone() {
    return tela(256, 256, (g, W, H) => {
        g.fillStyle = '#d6c29b'; g.fillRect(0, 0, W, H);
        // le onde del cartone ondulato, appena visibili
        g.strokeStyle = 'rgba(120,90,50,.10)'; g.lineWidth = 3;
        for (let y = 6; y < H; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
        grana(g, W, H, 14, 5000);
    });
}
function texFondo(n) {
    return tela(512, 512, (g, W, H) => {
        g.fillStyle = '#2a2018'; g.fillRect(0, 0, W, H);
        grana(g, W, H, 12, 9000);
        g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2;
        for (let k = 0; k <= n; k++) { const p = k / n * W; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, H); g.moveTo(0, p); g.lineTo(W, p); g.stroke(); }
    });
}

export async function creaScena(contenitore, { onTocco, onLungo } = {}) {
    const base = await creaBase(contenitore, {
        lampada: { y: 3, z: ZC, intensita: 40, angolo: .8 },
        inquadra(camera, stretto) {
            if (stretto) { camera.fov = 50; camera.position.set(0, 4.3, 1.05); camera.lookAt(0, 0, ZC + .06); }
            else { camera.fov = 40; camera.position.set(0, 2.75, 1.3); camera.lookAt(0, 0, ZC + .1); }
        }
    });
    const { scena, camera, anima, ogniFotogramma } = base;

    // il banco da lavoro e il vassoio
    const legno = new THREE.MeshStandardMaterial({ map: texLegno({ assi: 6 }), roughness: .62 });
    const banco = new THREE.Mesh(new THREE.BoxGeometry(3.2, .1, 2.3), legno);
    banco.position.set(0, -.05, ZC); banco.receiveShadow = true; scena.add(banco);
    const cornice = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: .5 });
    const B = LATO / 2 + .045;
    for (const [w, d, x, z] of [[LATO + .18, .09, 0, -B], [LATO + .18, .09, 0, B], [.09, LATO, -B, 0], [.09, LATO, B, 0]]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, .07, d), cornice);
        m.position.set(x, .035, ZC + z); m.castShadow = true; m.receiveShadow = true; scena.add(m);
    }
    // targhetta di ottone sul bordo davanti
    const targa = new THREE.Mesh(new THREE.PlaneGeometry(.42, .05), new THREE.MeshStandardMaterial({
        map: tela(512, 64, (g, W, H) => { g.fillStyle = '#b8954a'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a1a0c'; g.font = '700 34px "Magazzino", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CAMPO MINATO · B-05', W / 2, H / 2 + 2); }),
        metalness: .7, roughness: .35
    }));
    targa.position.set(0, .036, ZC + B + .046); targa.rotation.x = -.35; scena.add(targa);

    // materiali comuni
    const cartone = new THREE.MeshStandardMaterial({ map: texCartone(), color: '#cdb994', roughness: .88 });
    const bordoTessera = new THREE.MeshStandardMaterial({ color: '#a58a5c', roughness: .9 });
    const matNumeri = COLORI.map((_, n) => n ? new THREE.MeshBasicMaterial({ map: texNumero(n), transparent: true, depthWrite: false }) : null);
    const ferroNero = new THREE.MeshStandardMaterial({ color: '#141414', roughness: .35, metalness: .6 });
    const lucina = new THREE.MeshStandardMaterial({ color: CREMISI, emissive: CREMISI, emissiveIntensity: 1.6 });
    const asta = new THREE.MeshStandardMaterial({ color: '#d8d2c4', roughness: .5, metalness: .4 });
    const stoffa = new THREE.MeshStandardMaterial({ color: CREMISI, roughness: .7, side: THREE.DoubleSide });

    // stato della griglia in scena
    let st = null, n = 0, cella = 0, h = 0, geoTessera = null, fondo = null, gruppo = new THREE.Group();
    scena.add(gruppo);
    let tessere = [], numeri = [], bandiere = [], mine = [], sopra = -1, occupato = false;
    const centro = i => ({ x: -LATO / 2 + cella * ((i % st.colonne) + .5), z: ZC - LATO / 2 + cella * (Math.floor(i / st.colonne) + .5) });

    // cursore della tastiera: una cornice cremisi intorno alla casella
    const cursoreM = new THREE.Mesh(new THREE.RingGeometry(.7, .78, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: CREMISI, transparent: true, opacity: .95, depthTest: false }));
    cursoreM.rotation.x = -Math.PI / 2; cursoreM.renderOrder = 5; cursoreM.visible = false; scena.add(cursoreM);

    function costruisci(s) {
        scena.remove(gruppo); gruppo = new THREE.Group(); scena.add(gruppo);
        n = s.colonne; cella = LATO / n; h = Math.max(.028, cella * .36);
        if (geoTessera) geoTessera.dispose();
        geoTessera = new RoundedBoxGeometry(cella * .9, h, cella * .9, 2, Math.min(.012, cella * .12));
        fondo = new THREE.Mesh(new THREE.PlaneGeometry(LATO, LATO), new THREE.MeshStandardMaterial({ map: texFondo(n), roughness: .95 }));
        fondo.rotation.x = -Math.PI / 2; fondo.position.set(0, .001, ZC); fondo.receiveShadow = true; gruppo.add(fondo);
        tessere = s.celle.map((_, i) => {
            const m = new THREE.Mesh(geoTessera, [cartone, cartone, cartone, bordoTessera, cartone, cartone]);
            m.userData.i = i; m.castShadow = true; m.receiveShadow = true;
            const p = centro(i); m.position.set(p.x, h / 2 + .002, p.z);
            m.rotation.y = ((i * 7919) % 13 - 6) * .004;      // nessuna tessera è perfettamente dritta
            gruppo.add(m);
            return m;
        });
        numeri = s.celle.map(() => null); bandiere = s.celle.map(() => null); mine = s.celle.map(() => null);
        cursoreM.scale.setScalar(cella * .62);
    }

    function numero(i, v) {
        if (numeri[i] || !v) return;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(cella * .8, cella * .8), matNumeri[v]);
        const p = centro(i); m.rotation.x = -Math.PI / 2; m.position.set(p.x, .003, p.z);
        gruppo.add(m); numeri[i] = m;
    }
    function bandierina(i) {
        const g = new THREE.Group(), a = cella * .62;
        const palo = new THREE.Mesh(new THREE.CylinderGeometry(cella * .025, cella * .025, a, 6), asta); palo.position.y = a / 2;
        const forma = new THREE.Shape(); forma.moveTo(0, 0); forma.lineTo(cella * .36, -cella * .11); forma.lineTo(0, -cella * .22);
        const telo = new THREE.Mesh(new THREE.ShapeGeometry(forma), stoffa); telo.position.y = a; telo.castShadow = true;
        const piede = new THREE.Mesh(new THREE.CylinderGeometry(cella * .08, cella * .1, cella * .04, 10), ferroNero); piede.position.y = cella * .02;
        g.add(palo, telo, piede); g.userData.telo = telo;
        const p = centro(i); g.position.set(p.x - cella * .08, h + .002, p.z); g.rotation.y = -.5;
        gruppo.add(g); bandiere[i] = g;
        return g;
    }
    function mina(i) {
        if (mine[i]) return mine[i];
        const g = new THREE.Group(), r = cella * .24;
        const palla = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), ferroNero); palla.castShadow = true;
        g.add(palla);
        const punta = new THREE.ConeGeometry(r * .22, r * .7, 6);
        for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [.7, .7, 0], [-.7, .7, 0], [0, .7, .7], [0, .7, -.7]]) {
            const c = new THREE.Mesh(punta, ferroNero), v = new THREE.Vector3(x, y, z).normalize();
            c.position.copy(v).multiplyScalar(r * 1.05); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); g.add(c);
        }
        const luce = new THREE.Mesh(new THREE.SphereGeometry(r * .22, 8, 6), lucina); luce.position.set(0, r * .55, r * .78); g.add(luce);
        const p = centro(i); g.position.set(p.x, r + .003, p.z);
        gruppo.add(g); mine[i] = g;
        return g;
    }

    // tessere che volano via: si alzano, girano e spariscono
    const inVolo = new Set();
    function vola(i, ritardo) {
        const m = tessere[i];
        if (!m || !m.visible || inVolo.has(m)) return Promise.resolve();
        inVolo.add(m);
        const da = m.position.clone(), giro = (Math.random() - .5) * 3, dx = (Math.random() - .5) * cella * 1.5;
        return new Promise(r => setTimeout(r, calmo() ? 0 : ritardo)).then(() => anima(320, k => {
            const e = liscia(k);
            m.position.set(da.x + dx * e, da.y + Math.sin(Math.PI * Math.min(1, k * 1.2)) * cella * 1.6, da.z - cella * .6 * e);
            m.rotation.x = giro * e; m.rotation.z = giro * .6 * e;
            m.scale.setScalar(1 - e * .9);
        })).then(() => { m.visible = false; inVolo.delete(m); });
    }
    function rimetti(i) {
        const m = tessere[i], p = centro(i);
        m.visible = true; m.scale.setScalar(1); m.rotation.set(0, ((i * 7919) % 13 - 6) * .004, 0); m.position.set(p.x, h / 2 + .002, p.z);
    }

    // il botto: lampo arancio, il vassoio trema, le tessere vicine saltano
    const lampo = new THREE.PointLight('#ff8a3a', 0, 3, 1.6); scena.add(lampo);
    let tremaFino = 0;
    ogniFotogramma((t, dt) => {
        // la tessera sotto il mouse si alza appena
        if (!occupato) tessere.forEach((m, i) => {
            if (!m.visible || inVolo.has(m)) return;
            const alto = i === sopra && st && st.fase === 'gioco' && !st.celle[i].aperta ? cella * .12 : 0;
            const y0 = h / 2 + .002;
            m.position.y += (y0 + alto - m.position.y) * (calmo() ? 1 : Math.min(1, dt * 14));
        });
        bandiere.forEach((b, i) => { if (b) { const y = tessere[i] && tessere[i].visible ? tessere[i].position.y + h / 2 : .002; b.position.y = y; if (!calmo()) b.userData.telo.rotation.y = Math.sin(t / 380 + i) * .25; } });
        if (lampo.intensity > 0) lampo.intensity = Math.max(0, lampo.intensity - dt * 30);
        if (t < tremaFino && !calmo()) { const f = (tremaFino - t) / 600 * .012; camera.position.x += (Math.random() - .5) * f; camera.position.y += (Math.random() - .5) * f; }
    });

    base.tocchi({
        bersagli: () => tessere.filter(m => m.visible),
        su: m => { sopra = m ? m.userData.i : -1; },
        puntatore: m => !!m && st && st.fase === 'gioco',
        // i tocchi non aspettano le animazioni: lo stato cambia subito, la scena va in coda
        tocca: m => { if (onTocco) onTocco(m.userData.i); },
        lungo: m => { if (onLungo) onLungo(m.userData.i); }
    });

    /* porta la scena allo stato delle regole */
    async function applica(s, { istantaneo = false, nuova = false, toccata = null } = {}) {
        const rifai = !st || nuova || s.celle.length !== tessere.length || s.colonne !== n;
        const prima = st;
        st = s;
        if (rifai) {
            costruisci(s);
            if (nuova && !istantaneo && !calmo()) {
                // le tessere cadono nel vassoio a onda
                const fatto = [];
                tessere.forEach((m, i) => { const y = m.position.y; m.position.y = y + .6 + (i % 7) * .02; fatto.push(new Promise(r => setTimeout(r, (Math.floor(i / n) + (i % n)) * 14)).then(() => anima(260, k => { m.position.y = y + (1 - liscia(k)) * (.6 + (i % 7) * .02); }))); });
                await Promise.all(fatto);
            }
        }
        const finePartita = s.fase !== 'gioco' && (!prima || prima.fase === 'gioco' || rifai);
        const voli = [];
        const da = toccata != null ? centro(toccata) : null;
        s.celle.forEach((x, i) => {
            // tessere aperte: via, con il numero sotto
            if (x.aperta && !x.mina) {
                numero(i, x.vicine);
                if (tessere[i].visible) {
                    if (istantaneo || rifai) tessere[i].visible = false;
                    else { const p = centro(i), d = da ? Math.hypot(p.x - da.x, p.z - da.z) / cella : 0; voli.push(vola(i, Math.min(600, d * 38))); }
                }
            } else if (!x.aperta && !tessere[i].visible && !inVolo.has(tessere[i])) rimetti(i);
            // bandierine
            if (x.bandiera && !bandiere[i]) {
                const b = bandierina(i);
                if (!istantaneo && !rifai && !calmo() && !finePartita) { b.scale.setScalar(.01); anima(220, k => b.scale.setScalar(Math.max(.01, liscia(k) * (1 + Math.sin(Math.PI * k) * .3)))); }
            } else if (!x.bandiera && bandiere[i]) { gruppo.remove(bandiere[i]); bandiere[i] = null; }
        });
        await Promise.all(voli);

        if (s.fase === 'persa') {
            // la mina toccata salta subito, le altre si scoprono una dopo l'altra
            const botto = s.scoppio;
            if (botto != null) {
                mina(botto); tessere[botto].visible = false;
                if (!mine[botto].userData.segno) {
                    const segno = new THREE.Mesh(new THREE.PlaneGeometry(cella * .96, cella * .96), new THREE.MeshBasicMaterial({ color: CREMISI }));
                    const p = centro(botto); segno.rotation.x = -Math.PI / 2; segno.position.set(p.x, .0025, p.z); gruppo.add(segno); mine[botto].userData.segno = segno;
                }
                if (!istantaneo && finePartita) {
                    const p = centro(botto); lampo.position.set(p.x, .25, p.z); lampo.intensity = 22; tremaFino = performance.now() + 600;
                    const intorno = window.OAKVX.campominato.vicini(s, botto).filter(k => tessere[k].visible && !s.celle[k].bandiera);
                    await Promise.all(intorno.map((k, j) => vola(k, j * 20)));
                }
            }
            const altre = s.celle.map((x, i) => i).filter(i => s.celle[i].mina && i !== botto && !s.celle[i].bandiera);
            for (const [j, i] of altre.entries()) {
                if (!istantaneo && finePartita && !calmo()) await new Promise(r => setTimeout(r, Math.max(25, 140 - j * 6)));
                tessere[i].visible = false; mina(i);
            }
            // bandierine sbagliate: la tessera si gira e mostra che lì non c'era niente
            s.celle.forEach((x, i) => { if (x.bandiera && !x.mina && bandiere[i]) bandiere[i].userData.telo.material = new THREE.MeshStandardMaterial({ color: '#555049', roughness: .8, side: THREE.DoubleSide }); });
        } else mine.forEach((m, i) => { if (m) { gruppo.remove(m); if (m.userData.segno) gruppo.remove(m.userData.segno); mine[i] = null; } });

        if (s.fase === 'vinta' && finePartita && !istantaneo && !calmo()) {
            // le tessere rimaste (le mine) saltellano con le loro bandierine
            const rimaste = tessere.filter(m => m.visible);
            await anima(900, k => rimaste.forEach((m, j) => { m.position.y = h / 2 + .002 + Math.max(0, Math.sin((k * 2.5 - (j % 9) * .07) * Math.PI)) * cella * .5; }));
        }
    }

    let fila = Promise.resolve();
    function aggiorna(s, opz = {}) {
        fila = fila.then(async () => { occupato = true; try { await applica(s, opz); } finally { occupato = false; } }).catch(e => console.warn('campo minato 3d:', e));
        return fila;
    }
    function cursore(i) {
        if (i == null || !st) { cursoreM.visible = false; return; }
        const p = centro(i); cursoreM.position.set(p.x, h + .01, p.z); cursoreM.visible = true;
    }

    return { aggiorna, cursore, distruggi: base.distruggi };
}
