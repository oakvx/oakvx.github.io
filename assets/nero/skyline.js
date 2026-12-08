/* Home, sezione dei commit: lo skyline. Un giorno per colonna, una fila per giorno della
   settimana e una per settimana, a toni netti con il contorno a inchiostro: cremisi i giorni
   con commit, grafite gli altri. Le colonne salgono a cascata mentre la sezione entra in
   vista; sotto il puntatore una colonna si alza un poco e [data-commit-stato] dice data e
   numero. Renderer, ciclo, pause, calma e pulizia stanno in creaScena (scena.js); le altezze
   e la griglia in OAKVX.skylineCalcoli (skyline-calcoli.js).
   La scena nasce solo quando la sezione si avvicina e il muro dell'apertura non c'è più:
   una sola scena WebGL viva per volta. Senza WebGL o in calma resta il grafico a barre. */
import { creaScena, inchiostro, webgl, calmo } from './scena.js';

const CREMISI = '#E5243B', GRAFITE = '#3a3a3a', CREMA = '#e8e6e1', LASTRA = '#1c1c1c';
const PASSO = 1, LATO = 0.72;          // cella e base della colonna
const H_MAX = 5, CEPPO = 0.07;         // colonna del giorno record, gradino di ogni giorno
const BORDO = 0.026;                   // filo d'inchiostro, in unità di scena
const ALZATA = 0.28;                   // quanto sale la colonna sotto il puntatore
const ALTEZZA = 35 * Math.PI / 180;    // camera obliqua dall'alto
const GIRO = -32 * Math.PI / 180;      // e un po' di lato, per vedere due facce
const CASCATA = 0.55;                  // ritardo dell'ultima colonna rispetto alla prima
const SALITA = 1.3;                    // secondi minimi per la cascata intera

const chiaveOggi = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const morbido = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));

function avviaSkyline(box, tela, dati) {
    const K = window.OAKVX.skylineCalcoli, C = window.OAKVX.calcoli;
    const stato = box.querySelector('[data-commit-stato]');
    const s = creaScena(tela, { fov: 30, alpha: true });
    if (!s) return null;
    const { THREE, renderer, scena, camera } = s;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const canvas = renderer.domElement;

    // tre toni netti: cime chiare, fianco sinistro a mezza luce, fronte in ombra; la luce
    // arriva da dietro e le ombre cadono sulla lastra verso chi guarda. Intensità basse:
    // il cremisi satura subito e le facce si confonderebbero
    scena.add(new THREE.AmbientLight('#ffffff', 0.65));
    const luce = new THREE.DirectionalLight('#fff4e6', 2.7);
    luce.castShadow = true;
    luce.shadow.mapSize.set(1024, 1024);
    luce.shadow.bias = -0.0008;
    luce.shadow.normalBias = 0.02;
    scena.add(luce, luce.target);

    const cubo = new THREE.BoxGeometry(1, 1, 1);
    const rosso = inchiostro(THREE, CREMISI), grigio = inchiostro(THREE, GRAFITE), crema = inchiostro(THREE, CREMA);
    const pietra = inchiostro(THREE, LASTRA);
    const citta = new THREE.Group();
    scena.add(citta);

    const lastra = new THREE.Mesh(cubo, pietra.materiale);
    lastra.receiveShadow = true;
    citta.add(lastra);
    const filoLastra = pietra.contorno(lastra);

    /* stato */
    let colonne = [], meshes = [], larga = 0, fonda = 0, firma = '';
    let alto = 0, salita = 0, sopra = null, base = stato ? stato.textContent : '';
    const lingua = () => (document.documentElement.lang === 'en' ? 'en-GB' : 'it-IT');
    const dataBreve = (k) => new Date(k + 'T12:00:00').toLocaleDateString(lingua(), { day: 'numeric', month: 'short', year: 'numeric' });
    const dice = (c, k) => (lingua() === 'en-GB' ? `${c} commit${c === 1 ? '' : 's'} · ${dataBreve(k)}` : `${c} commit · ${dataBreve(k)}`);

    /* costruisce (o ricostruisce) le colonne dai conteggi; le colonne già salite restano su */
    const costruisci = (giorni) => {
        const nuova = JSON.stringify(giorni);
        if (nuova === firma) return;
        firma = nuova;
        const prima = new Map(colonne.map(c => [c.data, c]));
        for (const c of colonne) citta.remove(c.mesh);
        const celle = K.griglia(giorni, chiaveOggi());
        const h = K.altezze(celle.map(c => c.c), H_MAX);
        const settimane = celle.length ? celle[celle.length - 1].x + 1 : 1;
        larga = settimane * PASSO; fonda = 7 * PASSO;
        const diagonale = Math.max(settimane - 1 + 6 * 0.6, 1);
        colonne = celle.map((cella, i) => {
            const vecchia = prima.get(cella.data);
            const pieno = cella.c > 0;
            const ink = pieno ? rosso : grigio;
            const mesh = new THREE.Mesh(cubo, ink.materiale);
            mesh.castShadow = true; // le ombre solo sulla lastra: sulle colonne sporcherebbero il dato
            const filo = ink.contorno(mesh);
            mesh.position.set((cella.x + 0.5) * PASSO - larga / 2, 0, (cella.z + 0.5) * PASSO - fonda / 2);
            citta.add(mesh);
            return {
                ...cella, mesh, filo, ink,
                h: CEPPO + h[i],
                ritardo: (cella.x + cella.z * 0.6) / diagonale * CASCATA,
                g: vecchia ? vecchia.g : 0, v: vecchia ? vecchia.v : 0, su: 0,
            };
        });
        meshes = colonne.map(c => c.mesh);
        sopra = null;
        // lastra sotto la città, un filo più larga
        lastra.scale.set(larga + 0.5, 0.16, fonda + 0.5);
        lastra.position.y = -0.08;
        filoLastra.scale.set(1 + 2 * BORDO / lastra.scale.x, 1 + 2 * BORDO / 0.16, 1 + 2 * BORDO / lastra.scale.z);
        // ombre: la camera della luce copre la città intera
        const r = Math.hypot(larga, fonda) / 2 + H_MAX * 0.6;
        Object.assign(luce.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 40 });
        luce.shadow.camera.updateProjectionMatrix();
        luce.position.set(1.8, 7.4, -9.2);
        inquadra();
    };

    /* inquadratura: la lastra e le cime delle colonne (alzata compresa) riempiono la tela.
       Si proietta, si ricentra e si regola la distanza; tre passate bastano a convergere */
    const dir = new THREE.Vector3(Math.sin(GIRO) * Math.cos(ALTEZZA), Math.sin(ALTEZZA), Math.cos(GIRO) * Math.cos(ALTEZZA));
    const centro = new THREE.Vector3(), destra = new THREE.Vector3(), su = new THREE.Vector3(), q = new THREE.Vector3();
    const inquadra = () => {
        const punti = [];
        for (const x of [-1, 1]) for (const z of [-1, 1]) {
            punti.push([x * (larga / 2 + 0.3), -0.16, z * (fonda / 2 + 0.3)], [x * (larga / 2 + 0.3), 0, z * (fonda / 2 + 0.3)]);
            for (const c of colonne) punti.push([c.mesh.position.x + x * LATO / 2, c.h + ALZATA, c.mesh.position.z + z * LATO / 2]);
        }
        const tv = Math.tan(camera.fov / 2 * Math.PI / 180), th = tv * camera.aspect;
        let dist = 30;
        centro.set(0, H_MAX * 0.3, 0);
        for (let passata = 0; passata < 3; passata++) {
            camera.position.copy(centro).addScaledVector(dir, dist);
            camera.lookAt(centro);
            camera.updateMatrixWorld();
            let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
            for (const [x, y, z] of punti) {
                q.set(x, y, z).project(camera);
                x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
            }
            destra.setFromMatrixColumn(camera.matrixWorld, 0);
            su.setFromMatrixColumn(camera.matrixWorld, 1);
            centro.addScaledVector(destra, (x0 + x1) / 2 * th * dist).addScaledVector(su, (y0 + y1) / 2 * tv * dist);
            dist *= Math.max((x1 - x0) / 2, (y1 - y0) / 2) * 1.08;
        }
        camera.position.copy(centro).addScaledVector(dir, dist);
        camera.lookAt(centro);
    };

    /* forma di ogni colonna: altezza attuale, alzata, filo d'inchiostro di spessore costante */
    const applica = () => {
        for (const c of colonne) {
            const hh = Math.max(c.h * c.g, 0.002);
            c.mesh.scale.set(LATO, hh, LATO);
            c.mesh.position.y = hh / 2 + c.su;
            c.filo.scale.set(1 + 2 * BORDO / LATO, 1 + 2 * BORDO / hh, 1 + 2 * BORDO / LATO);
        }
    };

    /* quanto è entrata la sezione: 0 sotto lo schermo, 1 quando la città è tutta in vista */
    const entrata = () => {
        const r = tela.getBoundingClientRect();
        return Math.min(1, Math.max(0, (C.progresso(r.top, r.height, innerHeight) - 0.08) / 0.32));
    };

    s.ciclo((dt) => {
        alto = Math.max(alto, entrata());
        salita = Math.min(alto, salita + dt / SALITA);
        let fermo = salita >= alto; // a metà salita si riparte con lo scorrimento
        for (const c of colonne) {
            const meta = morbido((salita - c.ritardo) / (1 - CASCATA));
            // molla poco smorzata: la colonna arriva e rimbalza appena
            c.v += ((meta - c.g) * 120 - c.v * 15) * dt;
            c.g += c.v * dt;
            c.su = C.smorza(c.su, c === sopra ? ALZATA : 0, dt, 14);
            if (Math.abs(meta - c.g) + Math.abs(c.v) > 1e-3 || Math.abs((c === sopra ? ALZATA : 0) - c.su) > 1e-3) fermo = false;
        }
        applica();
        return !fermo;
    });
    const risveglia = () => s.risveglia();
    const scorre = () => { if (salita < 1) risveglia(); else removeEventListener('scroll', scorre); };
    addEventListener('scroll', scorre, { passive: true });

    /* puntatore: raycast sulle colonne, la colonna sale e lo stato dice data e numero */
    const raggio = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const segna = (c) => {
        if (c === sopra) return;
        if (sopra) sopra.mesh.material = sopra.ink.materiale;
        // durante il passaggio lo stato non si legge a voce: il dato per i lettori di schermo è il grafico a barre
        if (!sopra && c && stato) { base = stato.textContent; stato.setAttribute('aria-live', 'off'); }
        sopra = c;
        if (c) c.mesh.material = crema.materiale;
        canvas.style.cursor = c ? 'crosshair' : '';
        if (stato) {
            stato.textContent = c ? dice(c.c, c.data) : base;
            if (!c) setTimeout(() => { if (!sopra) stato.setAttribute('aria-live', 'polite'); }, 0);
        }
        risveglia();
    };
    const muovi = (e) => {
        if (e.pointerType === 'touch' && e.type === 'pointermove') return;
        const b = canvas.getBoundingClientRect();
        ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
        raggio.setFromCamera(ndc, camera);
        const hit = raggio.intersectObjects(meshes, false)[0];
        segna(hit ? colonne[meshes.indexOf(hit.object)] : null);
    };
    const esce = () => segna(null);
    canvas.addEventListener('pointermove', muovi);
    canvas.addEventListener('pointerdown', muovi);
    canvas.addEventListener('pointerleave', esce);

    /* dati in diretta da GitHub (nero.js): stesse colonne, quelle nuove salgono */
    const suCommit = (e) => {
        if (sopra && stato) base = stato.textContent;
        if (e.detail && e.detail.giorni) { costruisci(e.detail.giorni); applica(); risveglia(); s.ridisegna(); }
    };
    addEventListener('nero:commit', suCommit);

    /* calma: città salita e ferma, una resa sola; il grafico a barre torna davanti (CSS) */
    const fermaTutto = () => {
        segna(null);
        alto = salita = 1;
        for (const c of colonne) { c.g = 1; c.v = 0; c.su = 0; }
        applica();
        s.ridisegna();
    };
    const mo = new MutationObserver(() => { if (calmo()) fermaTutto(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const ro = new ResizeObserver(() => { inquadra(); s.ridisegna(); });
    ro.observe(tela);

    const smonta = () => {
        mo.disconnect(); ro.disconnect();
        removeEventListener('scroll', scorre);
        removeEventListener('nero:commit', suCommit);
        canvas.removeEventListener('pointermove', muovi);
        canvas.removeEventListener('pointerdown', muovi);
        canvas.removeEventListener('pointerleave', esce);
        if (sopra && stato) { stato.textContent = base; stato.setAttribute('aria-live', 'polite'); }
        box.removeAttribute('data-3d');
    };
    tela.addEventListener('oakvx:scena-persa', smonta, { once: true });

    costruisci(dati.giorni || {});
    applica();
    s.ridisegna();
    box.setAttribute('data-3d', '');
    return {
        distruggi() {
            if (!box.hasAttribute('data-3d')) return;
            smonta();
            crema.materiale.dispose();
            if (crema.materiale.gradientMap) crema.materiale.gradientMap.dispose();
            s.distruggi();
        },
    };
}

/* avvio pigro: quando la sezione è vicina, fuori dalla calma e senza il muro vivo */
const box = document.querySelector('[data-commit-sito]');
const tela = box && box.querySelector('[data-skyline]');
if (box && tela && webgl()) {
    let dati = null;
    try { dati = JSON.parse(document.getElementById('commit-sito-dati')?.textContent || 'null'); } catch {}
    addEventListener('nero:commit', (e) => { if (e.detail && e.detail.giorni) dati = e.detail; });
    let vicina = false, avviato = null;
    const muro = () => !!document.querySelector('[data-muro].muro--vivo');
    const prova = () => {
        if (avviato || !vicina || calmo() || muro() || !dati || !window.OAKVX?.skylineCalcoli || !window.OAKVX?.calcoli) return;
        avviato = avviaSkyline(box, tela, dati);
        // un solo tentativo: se creaScena non ce la fa (null) resta il grafico a barre, senza riprovare a ogni giro
        io.disconnect(); mo.disconnect();
        if (!avviato) { avviato = true; return; }
        window.OAKVX.skyline = avviato;
        tela.addEventListener('oakvx:scena-persa', () => { window.OAKVX.skyline = null; }, { once: true });
    };
    const io = new IntersectionObserver((voci) => { vicina = voci[voci.length - 1].isIntersecting; prova(); }, { rootMargin: '300px 0px' });
    io.observe(box);
    const mo = new MutationObserver(prova);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const sezioneMuro = document.querySelector('[data-muro]');
    if (sezioneMuro) mo.observe(sezioneMuro, { attributes: true, attributeFilter: ['class'] });
}
