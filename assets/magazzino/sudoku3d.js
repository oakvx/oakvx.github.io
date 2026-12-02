/* Sudoku 3D del Magazzino: una tavola di acero sul banco, con la griglia incisa; i numeri sono tessere di legno.
   Quelli dati sono di noce scuro, i tuoi di legno chiaro; un numero ripetuto diventa cremisi.
   Righe, colonne e riquadri della casella scelta si colorano sulla tavola, insieme agli appunti a matita.
   Le regole stanno in sudoku.js: qui si mette in scena lo stato che arriva; onTocco(i) quando si tocca una casella.
   Coordinate: y in alto, chi gioca sta verso +z; la tavola è centrata in (0, 0, ZC). */
import { THREE, texLegno, creaBase, calmo, liscia, tela, grana } from './scena3d.js';
import { RoundedBoxGeometry } from '/gioco/vendor/three/addons/RoundedBoxGeometry.js';

const LATO = 1.5, ZC = -.04, CELLA = LATO / 9, ALTO = .02, SPESSORE = .045;
const S = () => window.OAKVX.sudoku;

// tessere: tre stili (data, tua, sbagliata) per nove numeri, fatte una volta sola
const cacheTex = new Map();
function texTessera(v, stile) {
    const k = stile + v;
    if (!cacheTex.has(k)) cacheTex.set(k, tela(128, 128, (g, W, H) => {
        g.fillStyle = stile === 'data' ? '#4a2e1a' : '#efe3c8'; g.fillRect(0, 0, W, H);
        grana(g, W, H, stile === 'data' ? 10 : 14, 1600);
        g.font = '700 88px "Magazzino", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = stile === 'data' ? '#f1e6cc' : stile === 'errore' ? '#c81035' : '#2a1a0c';
        g.fillText(String(v), W / 2, H / 2 + 6);
    }));
    return cacheTex.get(k);
}

export async function creaScena(contenitore, { onTocco } = {}) {
    const base = await creaBase(contenitore, {
        lampada: { y: 3, z: ZC, intensita: 24, angolo: .8 },
        inquadra(camera, stretto) {
            if (stretto) { camera.fov = 50; camera.position.set(0, 4.3, 1.25); camera.lookAt(0, 0, ZC + .16); }
            else { camera.fov = 40; camera.position.set(0, 2.9, 1.5); camera.lookAt(0, 0, ZC + .16); }
        }
    });
    const { scena, anima } = base;

    // il banco e la tavola
    const banco = new THREE.Mesh(new THREE.BoxGeometry(3.2, .1, 2.3), new THREE.MeshStandardMaterial({ map: texLegno({ assi: 6 }), roughness: .62 }));
    banco.position.set(0, -.05, ZC); banco.receiveShadow = true; scena.add(banco);
    const bordo = new THREE.MeshStandardMaterial({ color: '#7a5434', roughness: .5 });
    const tavola = new THREE.Mesh(new THREE.BoxGeometry(LATO + .12, SPESSORE, LATO + .12), bordo);
    tavola.position.set(0, SPESSORE / 2, ZC); tavola.castShadow = true; tavola.receiveShadow = true; scena.add(tavola);

    // la superficie: un'unica tela ridisegnata a ogni cambio (griglia, colori della scelta, appunti)
    const PX = 1024, C = PX / 9;
    const superficie = document.createElement('canvas'); superficie.width = superficie.height = PX;
    const sg = superficie.getContext('2d');
    const venature = document.createElement('canvas'); venature.width = venature.height = PX;
    {   // l'acero, disegnato una volta
        const g = venature.getContext('2d');
        g.fillStyle = '#b8935f'; g.fillRect(0, 0, PX, PX);
        for (let y = 0; y < PX; y += 3) { g.fillStyle = `rgba(120,80,40,${.03 + .05 * Math.abs(Math.sin(y * .021) * Math.sin(y * .0037))})`; g.fillRect(0, y, PX, 2); }
        grana(g, PX, PX, 10, 30000);
    }
    const texSup = new THREE.CanvasTexture(superficie); texSup.colorSpace = THREE.SRGBColorSpace; texSup.anisotropy = 8;
    const piano = new THREE.Mesh(new THREE.PlaneGeometry(LATO, LATO), new THREE.MeshStandardMaterial({ map: texSup, roughness: .7 }));
    piano.rotation.x = -Math.PI / 2; piano.position.set(0, SPESSORE + .0006, ZC); piano.receiveShadow = true; scena.add(piano);

    function ridisegna(s, scelta) {
        sg.drawImage(venature, 0, 0);
        const P = S().PARENTI, v0 = scelta != null ? s.valori[scelta] : 0;
        if (scelta != null) {
            for (const j of P[scelta]) { sg.fillStyle = 'rgba(200,16,53,.16)'; sg.fillRect((j % 9) * C, Math.floor(j / 9) * C, C, C); }
            sg.fillStyle = 'rgba(200,16,53,.5)'; sg.fillRect((scelta % 9) * C, Math.floor(scelta / 9) * C, C, C);
        }
        if (v0) s.valori.forEach((v, i) => { if (v === v0 && i !== scelta) { sg.fillStyle = 'rgba(255,214,110,.55)'; sg.fillRect((i % 9) * C, Math.floor(i / 9) * C, C, C); } });
        // la griglia incisa: sottile tra le caselle, spessa tra i riquadri
        for (let k = 0; k <= 9; k++) {
            const p = Math.round(k * C), spessa = k % 3 === 0;
            sg.fillStyle = spessa ? 'rgba(60,34,14,.85)' : 'rgba(60,34,14,.35)';
            const w = spessa ? 7 : 2;
            sg.fillRect(p - w / 2, 0, w, PX); sg.fillRect(0, p - w / 2, PX, w);
        }
        // appunti a matita
        sg.fillStyle = 'rgba(30,18,8,.92)'; sg.font = `700 ${Math.round(C * .3)}px "Magazzino", Arial, sans-serif`; sg.textAlign = 'center'; sg.textBaseline = 'middle';
        s.note.forEach((m, i) => {
            if (!m || s.valori[i]) return;
            const x0 = (i % 9) * C, y0 = Math.floor(i / 9) * C;
            for (let v = 1; v <= 9; v++) if (m & (1 << v)) sg.fillText(String(v), x0 + ((v - 1) % 3 + .5) * C / 3, y0 + (Math.floor((v - 1) / 3) + .55) * C / 3);
        });
        texSup.needsUpdate = true;
    }

    // caselle toccabili (invisibili) e tessere
    const centro = i => ({ x: -LATO / 2 + CELLA * ((i % 9) + .5), z: ZC - LATO / 2 + CELLA * (Math.floor(i / 9) + .5) });
    const geoCasella = new THREE.PlaneGeometry(CELLA, CELLA), invisibile = new THREE.MeshBasicMaterial({ visible: false });
    const caselle = Array.from({ length: 81 }, (_, i) => {
        const m = new THREE.Mesh(geoCasella, invisibile); const p = centro(i);
        m.rotation.x = -Math.PI / 2; m.position.set(p.x, SPESSORE + .002, p.z); m.userData.i = i; scena.add(m);
        return m;
    });
    const geoTessera = new RoundedBoxGeometry(CELLA * .84, ALTO, CELLA * .84, 2, .007);
    const lato = { data: new THREE.MeshStandardMaterial({ color: '#3d2615', roughness: .55 }), tua: new THREE.MeshStandardMaterial({ color: '#d6c39c', roughness: .6 }) };
    const tessere = new Array(81).fill(null);
    const yT = SPESSORE + ALTO / 2 + .001;
    function tessera(i, v, stile) {
        let t = tessere[i];
        const chiave = stile + v;
        if (t && t.userData.chiave === chiave) return t;
        if (!t) {
            t = new THREE.Mesh(geoTessera, [null, null, null, null, null, null]);
            const p = centro(i); t.position.set(p.x, yT, p.z); t.rotation.y = ((i * 7919) % 11 - 5) * .006;
            t.castShadow = true; t.receiveShadow = true; t.userData.i = i; scena.add(t); tessere[i] = t;
        }
        const l = stile === 'data' ? lato.data : lato.tua;
        t.material = [l, l, new THREE.MeshStandardMaterial({ map: texTessera(v, stile), roughness: .55 }), l, l, l];
        t.userData.chiave = chiave;
        return t;
    }

    base.tocchi({
        bersagli: () => [...caselle, ...tessere.filter(Boolean)],
        tocca: m => { if (onTocco) onTocco(m.userData.i); }
    });

    let prima = null;
    function aggiorna(s, { scelta = null, istantaneo = false, nuova = false, messo = null } = {}) {
        ridisegna(s, scelta);
        const conf = S().conflitti(s);
        if (nuova) tessere.forEach((t, i) => { if (t) { scena.remove(t); tessere[i] = null; } });
        s.valori.forEach((v, i) => {
            if (!v) {
                const t = tessere[i];
                if (t) {
                    tessere[i] = null;
                    if (istantaneo || calmo()) scena.remove(t);
                    else anima(180, k => { t.position.y = yT + liscia(k) * .08; t.scale.setScalar(1 - k * .7); }).then(() => scena.remove(t));
                }
                return;
            }
            const stile = s.dati[i] ? 'data' : conf.has(i) ? 'errore' : 'tua';
            const t = tessera(i, v, stile);
            if (!istantaneo && !calmo() && (nuova || i === messo)) {
                // la tessera cade sulla casella
                const ritardo = nuova ? (Math.floor(i / 9) + (i % 9)) * 18 : 0;
                t.position.y = yT + .35;
                setTimeout(() => anima(300, k => { t.position.y = yT + Math.pow(1 - k, 3) * .35; }), ritardo);
            }
        });
        // a partita vinta le tessere saltano a onda, dal centro verso fuori
        if (s.fase === 'vinta' && prima && prima.fase === 'gioco' && !istantaneo && !calmo()) {
            anima(1300, k => tessere.forEach((t, i) => {
                if (!t) return;
                const d = Math.hypot((i % 9) - 4, Math.floor(i / 9) - 4) / 5.7;
                t.position.y = yT + Math.max(0, Math.sin((k * 2 - d * .6) * Math.PI)) * .06;
            }));
        }
        prima = s;
        return Promise.resolve();
    }

    return { aggiorna, distruggi: base.distruggi };
}
