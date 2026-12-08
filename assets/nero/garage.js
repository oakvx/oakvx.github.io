/* Spinotto Felice, il garage: un'auto low-poly senza nessun marchio (scatola per la
   carrozzeria, cuneo per l'abitacolo, quattro cilindri per le ruote, due piani per i fari),
   cremisi e nera con il contorno a inchiostro, su una pedana che gira e si inclina verso
   il cursore. L'interruttore della luce (nero.js, [data-interruttore] su [data-luce]) qui
   non si tocca: si osserva la classe "accesa" della schermata e si accendono i fari con
   OAKVX.garageCalcoli.fari (garage-calcoli.js); la serranda la alza il CSS. L'inclinazione
   viene da OAKVX.calcoli.inclinazione (calcoli.js). Renderer, ciclo, pause, calma e
   pulizia stanno in creaScena (scena.js). Senza WebGL o in calma resta l'auto in SVG. */
import { creaScena, inchiostro, webgl, calmo, inquadra as inquadraScena, avvioPigro, collega } from './scena.js';

const CREMISI = '#E5243B', NERO = '#0c0c0c', GRAFITE = '#2a2a2a', GOMMA = '#151515', CERCHIO = '#4a4a4a';
const LUNGO = 2.4, ALTO = 0.5, LARGO = 1.1;  // carrozzeria
const SOTTO = 0.25;                           // da terra al fondo della carrozzeria
const RUOTA = 0.3, GOMMA_L = 0.22;            // raggio e larghezza delle ruote
const PASSO = 0.78, CARREGGIATA = 0.5;        // assi a ±PASSO, ruote a ±CARREGGIATA
const PEDANA = 1.75, PEDANA_H = 0.12;         // raggio e spessore della pedana
const GIRO = 0.4;                             // rad/s della pedana
const INCLINA = 0.12;                         // inclinazione massima verso il cursore, rad
const SPESSORE = 0.035;                       // filo d'inchiostro dei pezzi tondi, in proporzione
const BORDO = 0.03;                           // filo d'inchiostro dei pezzi squadrati, in unità di scena
const CIMA = SOTTO + ALTO;                    // tetto della carrozzeria
const CABINA = 0.42;                          // altezza dell'abitacolo

const box = document.querySelector('[data-garage]');
const tela = box && box.querySelector('[data-garage-tela]');
const luce = document.querySelector('[data-luce]');

function avviaGarage() {
    const F = window.OAKVX.garageCalcoli, C = window.OAKVX.calcoli, 
    const s = creaScena(tela, { fov: 30, alpha: true });
    if (!s) return null;
    const { THREE, renderer, scena, camera } = s;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    scena.add(new THREE.AmbientLight('#ffffff', 0.8));
    const sole = new THREE.DirectionalLight('#fff4e6', 2);
    sole.position.set(-2.5, 4, 3);
    scena.add(sole);

    // carrozzeria, abitacolo e pedana riscalano il filo per lato (BORDO), le ruote no
    const rosso = inchiostro(THREE, CREMISI), nero = inchiostro(THREE, NERO), grafite = inchiostro(THREE, GRAFITE);
    const gomma = inchiostro(THREE, GOMMA, { spessore: SPESSORE });
    const cerchio = inchiostro(THREE, CERCHIO);

    // inclinazione fuori, giro dentro: la pedana pende verso il cursore mentre gira
    const inclina = new THREE.Group();
    const pedana = new THREE.Group();
    inclina.add(pedana);
    scena.add(inclina);

    /* pedana: un disco basso, la faccia di sopra a quota 0 */
    const disco = new THREE.Mesh(new THREE.CylinderGeometry(PEDANA, PEDANA, PEDANA_H, 48), grafite.materiale);
    disco.position.y = -PEDANA_H / 2;
    pedana.add(disco);
    grafite.contorno(disco).scale.set(1 + BORDO / PEDANA, 1 + 2 * BORDO / PEDANA_H, 1 + BORDO / PEDANA);

    const auto = new THREE.Group();
    pedana.add(auto);

    /* carrozzeria: una scatola, il davanti verso +x. Il filo si scala per lato, così
       resta dello stesso spessore sulla faccia lunga e su quella corta */
    const carrozzeria = new THREE.Mesh(new THREE.BoxGeometry(LUNGO, ALTO, LARGO), rosso.materiale);
    carrozzeria.position.y = SOTTO + ALTO / 2;
    auto.add(carrozzeria);
    const filo = (d) => 1 + 2 * BORDO / d;
    rosso.contorno(carrozzeria).scale.set(filo(LUNGO), filo(ALTO), filo(LARGO));

    /* abitacolo: un cuneo (trapezio di profilo, estruso nella larghezza), parabrezza più
       inclinato del lunotto. Nero, senza fregi */
    const profilo = new THREE.Shape();
    profilo.moveTo(-0.85, 0);
    profilo.lineTo(0.55, 0);
    profilo.lineTo(0.12, CABINA);
    profilo.lineTo(-0.62, CABINA);
    profilo.closePath();
    const geoCabina = new THREE.ExtrudeGeometry(profilo, { depth: LARGO * 0.82, bevelEnabled: false });
    // centrato: il filo cresce attorno al centro e il suo fondo affonda nella carrozzeria
    geoCabina.center();
    const cabina = new THREE.Mesh(geoCabina, nero.materiale);
    cabina.position.set(-0.27, CIMA + CABINA / 2, 0);
    auto.add(cabina);
    nero.contorno(cabina).scale.set(filo(1.4), filo(CABINA), filo(LARGO * 0.82));

    /* ruote: quattro cilindri con l'asse lungo z, e un cerchio grigio sulla faccia esterna */
    const geoRuota = new THREE.CylinderGeometry(RUOTA, RUOTA, GOMMA_L, 24);
    geoRuota.rotateX(Math.PI / 2);
    const geoCerchio = new THREE.CylinderGeometry(RUOTA * 0.45, RUOTA * 0.45, 0.02, 20);
    geoCerchio.rotateX(Math.PI / 2);
    for (const x of [-PASSO, PASSO]) for (const z of [-CARREGGIATA, CARREGGIATA]) {
        const r = new THREE.Mesh(geoRuota, gomma.materiale);
        r.position.set(x, RUOTA, z);
        auto.add(r);
        gomma.contorno(r);
        const c = new THREE.Mesh(geoCerchio, cerchio.materiale);
        c.position.set(x, RUOTA, z + Math.sign(z) * (GOMMA_L / 2 + 0.01));
        auto.add(c);
    }

    /* fari: due piani sulla faccia davanti, che si accendono; dietro due piani rossi */
    const vetro = new THREE.MeshToonMaterial({ color: '#3a3a3a', emissive: '#fff1c9', emissiveIntensity: 0 });
    const stop = new THREE.MeshToonMaterial({ color: '#7a0f1d', emissive: '#ff2a3c', emissiveIntensity: 0 });
    const geoFaro = new THREE.PlaneGeometry(0.26, 0.12);
    const fari = [];
    for (const z of [-0.36, 0.36]) {
        const davanti = new THREE.Mesh(geoFaro, vetro);
        davanti.rotation.y = Math.PI / 2;
        davanti.position.set(LUNGO / 2 + 0.004, CIMA - 0.13, z);
        auto.add(davanti);
        const dietro = new THREE.Mesh(geoFaro, stop);
        dietro.rotation.y = -Math.PI / 2;
        dietro.position.set(-LUNGO / 2 - 0.004, CIMA - 0.13, z);
        auto.add(dietro);
        // la luce, poco davanti al faro: illumina la pedana davanti all'auto e gira con lei
        const p = new THREE.PointLight('#fff1c9', 0, 3.2, 1.2);
        p.position.set(LUNGO / 2 + 0.25, CIMA - 0.13, z);
        auto.add(p);
        fari.push(p);
    }

    /* inquadratura: la pedana (anche inclinata) e l'auto in ogni posizione del giro
       riempiono la tela (inquadra, scena.js) */
    const spigoli = [];
    const auraAuto = Math.hypot(LUNGO / 2 + 0.05, LARGO / 2 + 0.12);
    const tettoAuto = CIMA + CABINA + 0.03;
    for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
        const pendenza = Math.sin(INCLINA) * PEDANA;
        for (const y of [-PEDANA_H - pendenza, pendenza]) spigoli.push(new THREE.Vector3(x * PEDANA, y, z * PEDANA));
        spigoli.push(new THREE.Vector3(x * auraAuto, tettoAuto + Math.sin(INCLINA) * auraAuto, z * auraAuto));
    }
    const dir = new THREE.Vector3(0, 0.42, 1).normalize();
    const inquadra = () => inquadraScena(camera, spigoli, dir, new THREE.Vector3(0, tettoAuto / 2, 0), 1.08);

    /* stato: acceso dalla schermata, fari che lo inseguono, inclinazione verso il cursore */
    const acceso = () => !!luce && luce.classList.contains('accesa');
    let intensita = 0, emissivo = 0, rx = 0, ry = 0, mira = { rx: 0, ry: 0 };
    let buio = 0;                 // secondi da quando la luce è spenta (la serranda scende in 0.9 s)
    pedana.rotation.y = -0.6;     // di tre quarti, il muso verso chi guarda
    const applica = () => {
        for (const p of fari) p.intensity = intensita;
        vetro.emissiveIntensity = emissivo;
        stop.emissiveIntensity = emissivo * 0.4;
        inclina.rotation.x = -rx;
        inclina.rotation.z = -ry;
    };
    s.ciclo((dt) => {
        const on = acceso(), f = F.fari(on);
        intensita = C.smorza(intensita, f.intensita, dt, 7);
        emissivo = C.smorza(emissivo, f.emissivo, dt, 7);
        rx = C.smorza(rx, mira.rx, dt, 5);
        ry = C.smorza(ry, mira.ry, dt, 5);
        pedana.rotation.y += GIRO * dt;
        applica();
        // a serranda chiusa e fari spenti non serve girare: ci si ferma fino al prossimo scatto
        buio = on ? 0 : buio + dt;
        return on || buio < 1.2;
    });

    /* puntatore: la pedana pende verso il cursore (solo mouse e penna, non il tocco) */
    const muovi = (e) => {
        if (e.pointerType === 'touch') return;
        mira = C.inclinazione(e.clientX, e.clientY, box.getBoundingClientRect(), INCLINA);
        if (acceso()) s.risveglia(); // a serranda chiusa non si vede: niente giri a vuoto
    };
    const esce = () => { mira = { rx: 0, ry: 0 }; if (acceso()) s.risveglia(); };
    box.addEventListener('pointermove', muovi);
    box.addEventListener('pointerleave', esce);
    const mi = new MutationObserver(() => s.risveglia());
    if (luce) mi.observe(luce, { attributes: true, attributeFilter: ['class'] });

    /* calma: ferma, fari come l'interruttore, una resa sola (davanti c'è comunque l'SVG) */
    const fermo = () => {
        const f = F.fari(acceso());
        intensita = f.intensita; emissivo = f.emissivo; rx = ry = 0; mira = { rx: 0, ry: 0 };
        applica();
        s.ridisegna();
    };
    const mo = new MutationObserver(() => { if (calmo()) fermo(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const ro = new ResizeObserver(() => { inquadra(); s.ridisegna(); });
    ro.observe(tela);

    const smonta = () => {
        mi.disconnect(); mo.disconnect(); ro.disconnect();
        box.removeEventListener('pointermove', muovi);
        box.removeEventListener('pointerleave', esce);
        box.removeAttribute('data-3d');
    };

    inquadra();
    applica();
    s.ridisegna();
    return collega(box, tela, s, smonta);
}

/* avvio pigro: quando il garage è vicino e fuori dalla calma */
if (box && tela && webgl()) {
    avvioPigro(box, avviaGarage, {
        registra: 'garage', tela,
        pronto: () => window.OAKVX?.garageCalcoli && window.OAKVX?.calcoli,
    });
}
