/* Sicurezza, i progetti: un lucchetto a toni netti con il contorno a inchiostro, fermo a
   sinistra delle scelte. L'arco è aperto prima della prima scelta e si chiude man mano che
   le scelte passano; all'ultima scatta giù con un piccolo rimbalzo. L'angolo viene da
   OAKVX.lucchettoCalcoli.arco (lucchetto-calcoli.js), la porzione superata da
   OAKVX.calcoli.progresso sulla sezione. Renderer, ciclo, pause, calma e pulizia stanno in
   creaScena (scena.js). Senza WebGL o in calma resta il lucchetto in SVG, chiuso e fermo.
   Nel nastro orizzontale (nero.js) position: sticky non basta: il lucchetto si tiene
   fermo a sinistra spostandolo con translate, e le scelte gli scorrono sopra; mentre una
   lo copre il lucchetto si spegne, il testo resta sempre davanti e leggibile. */
import { creaScena, inchiostro, webgl, calmo } from './scena.js';

const CREMISI = '#E5243B', GRAFITE = '#4a4a4a', BUCO = '#0c0c0c';
const LARGO = 1.5, ALTO = 1.2, FONDO = 0.56, SMUSSO = 0.09;  // corpo
const R = 0.47, TUBO = 0.105;          // arco: raggio della curva e del tubo
const FUORI = 0.44;                    // gambe sopra il corpo, ad arco chiuso
const DENTRO_CORTA = 0.2, DENTRO_LUNGA = 0.5; // gambe dentro il corpo, ad arco chiuso
const ALZATA = 0.3;                    // quanto sale l'arco prima di girare
const BORDO = 0.03;                    // filo d'inchiostro, in unità di scena
const SCATTO = 0.06, SGANCIO = 0.12;   // sotto SCATTO l'arco scatta chiuso, sopra SGANCIO si riapre
const SALE = 0.12;                     // l'arco è tutto alzato da questo angolo in su
const CADUTA = 40;                     // accelerazione dello scatto, in radianti al secondo quadro
const SALTO = 0.07, SALTO_1 = 0.14, SALTO_2 = 0.09; // rimbalzo dell'arco sul corpo: altezza, durata dei due saltelli
/* due saltelli a parabola dopo lo scatto, il secondo più basso; poi fermo */
const salto = (t) => {
    if (t < SALTO_1) { const u = t / SALTO_1; return SALTO * 4 * u * (1 - u); }
    if (t < SALTO_1 + SALTO_2) { const u = (t - SALTO_1) / SALTO_2; return SALTO * 0.3 * 4 * u * (1 - u); }
    return 0;
};
const GIRATO = -0.34, GIRO = 0.22;     // lucchetto girato di lato da aperto, e quanto torna chiudendosi
const LINEA = 0.45;                    // in verticale: una scelta è "passata" quando la sua cima arriva qui
const CIMA = ALTO / 2;

const sezione = document.querySelector('[data-lucchetto]');
const box = sezione && sezione.querySelector('.lucchetto');
const tela = sezione && sezione.querySelector('[data-lucchetto-tela]');
const capitoli = sezione ? Array.from(sezione.querySelectorAll(':scope > .capitolo')) : [];
const main = document.querySelector('main.pagina');
const orizzontale = () => !!main && main.classList.contains('orizzontale');

/* porzione di elenco superata: 0 quando la prima scelta arriva alla linea di lettura, 1
   quando ci arriva l'ultima. progresso() è lineare nello scorrimento: basta sapere quanto
   vale nei due istanti (sezione spostata di linea - posizione della scelta) e riscalare */
function avanzamento() {
    const C = window.OAKVX && window.OAKVX.calcoli;
    if (!C || capitoli.length < 2) return 0;
    const r = sezione.getBoundingClientRect();
    const primo = capitoli[0], ultimo = capitoli[capitoli.length - 1];
    let inizio, misura, vista, a, b, linea;
    if (orizzontale()) {
        // nel nastro: una scelta conta quando arriva accanto al lucchetto fermo. L'ultima ci
        // arriva senza coprirlo, così lo scatto finale si vede a lucchetto acceso
        const cs = getComputedStyle(sezione);
        inizio = r.left; misura = r.width; vista = innerWidth;
        a = primo.offsetLeft; b = ultimo.offsetLeft;
        linea = (parseFloat(cs.paddingLeft) || 0) + box.offsetWidth + (parseFloat(cs.columnGap) || 0);
    } else {
        inizio = r.top; misura = r.height; vista = innerHeight;
        a = primo.offsetTop; b = ultimo.offsetTop;
        linea = vista * LINEA;
    }
    const p0 = C.progresso(linea - a, misura, vista), p1 = C.progresso(linea - b, misura, vista);
    if (p1 - p0 < 1e-6) return 0;
    return (C.progresso(inizio, misura, vista) - p0) / (p1 - p0);
}

/* nel nastro orizzontale: il lucchetto resta al bordo sinistro finché l'ultima scelta non
   gli arriva accanto, poi se ne va con lei. In verticale ci pensa position: sticky (CSS).
   Le scelte gli scorrono sopra: quando una lo copre il lucchetto si spegne (CSS), mai il testo */
const MARGINE = 6; // px di sovrapposizione tollerati prima di spegnere il lucchetto
function fissa() {
    if (!box) return;
    if (!orizzontale() || !capitoli.length) {
        box.style.translate = '';
        box.classList.remove('lucchetto--sotto');
        return;
    }
    const cs = getComputedStyle(sezione);
    const bordo = parseFloat(cs.paddingLeft) || 0, gola = parseFloat(cs.columnGap) || 0;
    const naturale = sezione.getBoundingClientRect().left + box.offsetLeft;
    const massimo = capitoli[capitoli.length - 1].offsetLeft - gola - box.offsetWidth - box.offsetLeft;
    const spinta = Math.max(0, Math.min(massimo, bordo - naturale));
    // il translate in linea vince anche sulla parallasse del nastro, che qui non serve
    box.style.translate = `${spinta.toFixed(2)}px 0`;
    const sx = naturale + spinta, dx = sx + box.offsetWidth;
    const sotto = capitoli.some((c) => {
        const r = c.getBoundingClientRect(); // con la parallasse: conta dove il testo si vede
        return r.left < dx - MARGINE && r.right > sx + MARGINE;
    });
    box.classList.toggle('lucchetto--sotto', sotto);
}

/* ombra a macchia sotto il lucchetto */
function telaOmbra(THREE) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    const g = cv.getContext('2d');
    const r = g.createRadialGradient(128, 32, 0, 128, 32, 120);
    r.addColorStop(0, 'rgba(0,0,0,.75)');
    r.addColorStop(0.55, 'rgba(0,0,0,.35)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.setTransform(1, 0, 0, 0.26, 0, 23.7); // ellisse schiacciata: in verticale 120px diventano 31
    g.fillStyle = r;
    g.fillRect(0, -100, 256, 300);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function avviaLucchetto() {
    const K = window.OAKVX.lucchettoCalcoli, C = window.OAKVX.calcoli;
    const s = creaScena(tela, { fov: 30, alpha: true });
    if (!s) return null;
    const { THREE, renderer, scena, camera } = s;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // luce da sinistra in alto: fronte pieno, fianco destro e cima dell'arco nei toni bassi
    scena.add(new THREE.AmbientLight('#ffffff', 0.95));
    const luce = new THREE.DirectionalLight('#fff4e6', 2.2);
    luce.position.set(-2.2, 3, 3.6);
    scena.add(luce);

    const rosso = inchiostro(THREE, CREMISI), grigio = inchiostro(THREE, GRAFITE), scuro = inchiostro(THREE, BUCO);
    const lucchetto = new THREE.Group();
    scena.add(lucchetto);

    /* corpo: scatola arrotondata (forma estrusa con smusso), centrata nell'origine */
    const forma = new THREE.Shape();
    {
        const w = LARGO - 2 * SMUSSO, h = ALTO - 2 * SMUSSO, r = 0.12, x = -w / 2, y = -h / 2;
        forma.moveTo(x + r, y);
        forma.lineTo(x + w - r, y); forma.quadraticCurveTo(x + w, y, x + w, y + r);
        forma.lineTo(x + w, y + h - r); forma.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        forma.lineTo(x + r, y + h); forma.quadraticCurveTo(x, y + h, x, y + h - r);
        forma.lineTo(x, y + r); forma.quadraticCurveTo(x, y, x + r, y);
    }
    const geoCorpo = new THREE.ExtrudeGeometry(forma, {
        depth: FONDO - 2 * SMUSSO, bevelEnabled: true, bevelThickness: SMUSSO, bevelSize: SMUSSO, bevelSegments: 4, curveSegments: 10,
    });
    geoCorpo.center();
    const corpo = new THREE.Mesh(geoCorpo, rosso.materiale);
    lucchetto.add(corpo);
    rosso.contorno(corpo).scale.set(1 + 2 * BORDO / LARGO, 1 + 2 * BORDO / ALTO, 1 + 2 * BORDO / FONDO);

    /* buco della chiave: un cilindro scuro e la fessura sotto, appena fuori dalla faccia */
    const geoBuco = new THREE.CylinderGeometry(0.105, 0.105, 0.04, 28);
    geoBuco.rotateX(Math.PI / 2);
    const buco = new THREE.Mesh(geoBuco, scuro.materiale);
    buco.position.set(0, 0.04, FONDO / 2);
    lucchetto.add(buco);
    const fessura = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.22, 0.04), scuro.materiale);
    fessura.position.set(0, -0.08, FONDO / 2);
    lucchetto.add(fessura);

    /* arco: mezzo toro e due gambe. Gira attorno alla gamba lunga (a sinistra), il perno */
    const perno = new THREE.Group();
    perno.position.set(-R, CIMA + FUORI, 0);
    lucchetto.add(perno);
    // il filo dei pezzi tondi è una copia rovesciata più grossa, non scalata: il bordo
    // resta costante anche dentro la curva
    const pezzo = (geo, geoFilo, x, y) => {
        const m = new THREE.Mesh(geo, grigio.materiale);
        m.position.set(x, y, 0);
        const f = grigio.contorno(m);
        f.geometry = geoFilo; f.scale.setScalar(1);
        perno.add(m);
        return m;
    };
    pezzo(new THREE.TorusGeometry(R, TUBO, 16, 56, Math.PI), new THREE.TorusGeometry(R, TUBO + BORDO, 16, 56, Math.PI), R, 0);
    const gamba = (l) => [new THREE.CylinderGeometry(TUBO, TUBO, l, 20), new THREE.CylinderGeometry(TUBO + BORDO, TUBO + BORDO, l, 20)];
    const lunga = FUORI + DENTRO_LUNGA, corta = FUORI + DENTRO_CORTA;
    pezzo(...gamba(lunga), 0, -lunga / 2);
    pezzo(...gamba(corta), 2 * R, -corta / 2);

    /* ombra a macchia sotto */
    const ombra = new THREE.Mesh(new THREE.PlaneGeometry(LARGO * 1.9, LARGO * 0.48), new THREE.MeshBasicMaterial({
        map: telaOmbra(THREE), transparent: true, depthWrite: false,
    }));
    ombra.rotation.x = -Math.PI / 2;
    ombra.position.y = -ALTO / 2 - 0.05;
    ombra.renderOrder = -1;
    scena.add(ombra);

    /* inquadratura: gli spigoli del lucchetto, aperto e chiuso, riempiono la tela. Si
       proietta, si ricentra e si regola la distanza; tre passate bastano a convergere */
    const ALTEZZA_MAX = CIMA + FUORI + ALZATA + R + TUBO + BORDO;
    const spigoli = [], asse = new THREE.Vector3(0, 1, 0), T = TUBO + BORDO;
    for (const g of [GIRATO, GIRATO + GIRO]) {
        const punto = (x, y, z) => spigoli.push(new THREE.Vector3(x, y, z).applyAxisAngle(asse, g));
        for (const x of [-LARGO / 2 - BORDO, LARGO / 2 + BORDO]) for (const y of [-ALTO / 2 - BORDO, CIMA + BORDO]) {
            for (const z of [-FONDO / 2 - BORDO, FONDO / 2 + BORDO]) punto(x, y, z);
        }
        // l'arco chiuso e quello aperto, alzato e girato verso chi guarda
        for (const [ang, alto] of [[0, 0], [K.arco(0), ALZATA]]) {
            for (const lx of [-T, 2 * R + T]) for (const z of [-T, T]) {
                punto(-R + lx * Math.cos(ang) + z * Math.sin(ang), CIMA + FUORI + alto + R + T, lx * Math.sin(ang) + z * Math.cos(ang));
                punto(-R + lx * Math.cos(ang) + z * Math.sin(ang), CIMA, lx * Math.sin(ang) + z * Math.cos(ang));
            }
        }
    }
    const dir = new THREE.Vector3(0.32, 0.26, 1).normalize();
    const centro = new THREE.Vector3(), destra = new THREE.Vector3(), su = new THREE.Vector3(), q = new THREE.Vector3();
    const inquadra = () => {
        const tv = Math.tan(camera.fov / 2 * Math.PI / 180), th = tv * camera.aspect;
        let dist = 10;
        centro.set(0, (ALTEZZA_MAX - ALTO / 2) / 2, 0);
        for (let passata = 0; passata < 3; passata++) {
            camera.position.copy(centro).addScaledVector(dir, dist);
            camera.lookAt(centro);
            camera.updateMatrixWorld();
            let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
            for (const p of spigoli) {
                q.copy(p).project(camera);
                x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
            }
            destra.setFromMatrixColumn(camera.matrixWorld, 0);
            su.setFromMatrixColumn(camera.matrixWorld, 1);
            centro.addScaledVector(destra, (x0 + x1) / 2 * th * dist).addScaledVector(su, (y0 + y1) / 2 * tv * dist);
            dist *= Math.max((x1 - x0) / 2, (y1 - y0) / 2) * 1.06;
        }
        camera.position.copy(centro).addScaledVector(dir, dist);
        camera.lookAt(centro);
    };

    /* stato: a = angolo dell'arco, v = sua velocità, scossa = colpo dello scatto */
    let a = K.arco(avanzamento()), v = 0, chiuso = a < SCATTO, scossa = 0;
    let dopo = Infinity, forza = 0; // secondi dall'ultimo scatto, e quanto è stato forte
    // chiudendosi il lucchetto si gira un poco verso chi guarda: aperto si vede meglio l'arco di lato
    const giroDa = () => GIRO * (1 - Math.max(0, a) / K.arco(0));
    let giro = giroDa();
    const meta = () => {
        const t = K.arco(avanzamento());
        if (t < SCATTO) chiuso = true;
        else if (t > SGANCIO) chiuso = false;
        return chiuso ? 0 : t;
    };
    const applica = () => {
        const aa = Math.max(0, a);
        // prima sale, poi gira: la gamba corta esce dal corpo prima di spostarsi
        perno.position.y = CIMA + FUORI + ALZATA * Math.min(1, aa / SALE) + forza * salto(dopo);
        perno.rotation.y = -aa; // verso chi guarda
        lucchetto.position.y = -0.035 * scossa;
        lucchetto.rotation.z = 0.025 * scossa;
        lucchetto.rotation.y = GIRATO + giro;
    };

    s.ciclo((dt) => {
        const m = meta();
        if (chiuso) {
            // scatto: l'arco cade sul corpo, che fa da battuta, e rimbalza un poco
            v -= CADUTA * dt;
            a += v * dt;
            if (a <= 0) {
                const urto = -v - CADUTA * dt; // senza la spinta di questo fotogramma: fermo resta fermo
                a = v = 0;
                if (urto > 0.5) { dopo = 0; forza = Math.min(1, urto / 3); scossa = Math.min(1, scossa + forza); }
            }
        } else {
            // aperto: una molla poco sotto lo smorzamento critico insegue lo scorrimento
            v += ((m - a) * 110 - v * 16) * dt;
            a += v * dt;
        }
        dopo += dt;
        scossa = C.smorza(scossa, 0, dt, 9);
        const g = giroDa();
        giro = C.smorza(giro, g, dt, 4);
        applica();
        return Math.abs(m - a) + Math.abs(v) + scossa + Math.abs(g - giro) > 1e-3 || dopo < SALTO_1 + SALTO_2;
    });
    const sveglia = () => s.risveglia();
    addEventListener('scroll', sveglia, { passive: true });
    addEventListener('nero:nastro', sveglia);

    /* calma: arco chiuso e fermo, una resa sola (davanti c'è comunque l'SVG, CSS) */
    const fermo = () => {
        a = v = scossa = 0; chiuso = true; giro = GIRO; dopo = Infinity;
        applica();
        s.ridisegna();
    };
    const mo = new MutationObserver(() => { if (calmo()) fermo(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const ro = new ResizeObserver(() => { inquadra(); s.ridisegna(); });
    ro.observe(tela);

    const smonta = () => {
        mo.disconnect(); ro.disconnect();
        removeEventListener('scroll', sveglia);
        removeEventListener('nero:nastro', sveglia);
        box.removeAttribute('data-3d');
    };
    tela.addEventListener('oakvx:scena-persa', smonta, { once: true });

    inquadra();
    applica();
    s.ridisegna();
    box.setAttribute('data-3d', '');
    return {
        distruggi() {
            if (!box.hasAttribute('data-3d')) return;
            smonta();
            s.distruggi();
        },
    };
}

if (sezione && box) {
    // il fermo a sinistra vale anche per l'SVG: parte sempre, con o senza WebGL
    addEventListener('nero:nastro', fissa);
    addEventListener('resize', fissa);
    fissa();
}

/* avvio pigro: quando la sezione è vicina e fuori dalla calma */
if (sezione && box && tela && capitoli.length && webgl()) {
    let vicina = false, avviato = null;
    const prova = () => {
        if (avviato || !vicina || calmo() || !window.OAKVX?.lucchettoCalcoli || !window.OAKVX?.calcoli) return;
        avviato = avviaLucchetto();
        // un solo tentativo: se creaScena non ce la fa (null) resta l'SVG, senza riprovare a ogni giro
        io.disconnect(); mo.disconnect();
        if (!avviato) { avviato = true; return; }
        window.OAKVX.lucchetto = avviato;
        tela.addEventListener('oakvx:scena-persa', () => { window.OAKVX.lucchetto = null; }, { once: true });
    };
    const io = new IntersectionObserver((voci) => { vicina = voci[voci.length - 1].isIntersecting; prova(); }, { rootMargin: '300px 300px' });
    io.observe(sezione);
    const mo = new MutationObserver(prova);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
