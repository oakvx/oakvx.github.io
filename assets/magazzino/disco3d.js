/* Il disco del Magazzino in three.js: un vinile a toni netti con il contorno a inchiostro,
   etichetta cremisi (con la copertina dell'ultimo ascolto, se arriva) e un braccio che si
   posa sui solchi quando ci passi sopra. Renderer, ciclo, pause, calma e pulizia stanno in
   creaScena (../nero/scena.js); le pose vengono da OAKVX.disco.poseDisco (disco.js).
   Senza WebGL non parte e resta la versione piatta in CSS. */
import { creaScena, inchiostro, webgl, calmo } from '../nero/scena.js';

const NERO = '#050505', VINILE = '#161616', CREMISI = '#EE6B9B', CREMA = '#e8e6e1', GRAFITE = '#3a3a3a';
const SPESSORE = 0.045, GIRO = 1.05, PUNTATORE = 0.12;
const LATO = 1024;

/* faccia del disco: solchi, anello liscio, etichetta, eventuale copertina */
function disegnaFaccia(g, copertina) {
    const c = LATO / 2, R = LATO / 2;
    g.setTransform(-1, 0, 0, 1, LATO, 0); // la faccia del cilindro legge la tela a specchio
    g.clearRect(0, 0, LATO, LATO);
    g.fillStyle = '#0b0b0b';
    g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.fill();
    // solchi: cerchi sottili a bassa opacità, con quattro pause tra un brano e l'altro
    const pause = [0.83, 0.7, 0.58, 0.47];
    let seme = 7;
    const caso = () => ((seme = (seme * 16807) % 2147483647) / 2147483647);
    for (let r = 0.955; r > 0.395; r -= 0.0042) {
        if (pause.some(p => Math.abs(r - p) < 0.007)) continue;
        g.strokeStyle = `rgba(255,255,255,${0.035 + caso() * 0.045})`;
        g.lineWidth = 1 + caso() * 0.8;
        g.beginPath(); g.arc(c, c, r * R, 0, Math.PI * 2); g.stroke();
    }
    for (const p of pause) {
        g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 2;
        g.beginPath(); g.arc(c, c, (p + 0.008) * R, 0, Math.PI * 2); g.stroke();
    }
    // bordo d'ingresso e anello liscio prima dell'etichetta
    g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 3;
    g.beginPath(); g.arc(c, c, 0.975 * R, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#121212';
    g.beginPath(); g.arc(c, c, 0.39 * R, 0, Math.PI * 2); g.fill();
    // etichetta cremisi con il filo d'inchiostro
    g.fillStyle = NERO;
    g.beginPath(); g.arc(c, c, 0.345 * R, 0, Math.PI * 2); g.fill();
    g.fillStyle = CREMISI;
    g.beginPath(); g.arc(c, c, 0.33 * R, 0, Math.PI * 2); g.fill();
    if (copertina) {
        g.save();
        g.beginPath(); g.arc(c, c, 0.3 * R, 0, Math.PI * 2); g.clip();
        g.drawImage(copertina, c - 0.3 * R, c - 0.3 * R, 0.6 * R, 0.6 * R);
        g.restore();
        g.strokeStyle = NERO; g.lineWidth = 6;
        g.beginPath(); g.arc(c, c, 0.3 * R, 0, Math.PI * 2); g.stroke();
    } else {
        g.fillStyle = NERO;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '700 52px "Magazzino", "Helvetica Neue", Arial, sans-serif';
        g.fillText('oakvx', c, c - 0.17 * R);
        g.font = '600 26px "Magazzino", "Helvetica Neue", Arial, sans-serif';
        g.fillText(`${document.documentElement.lang === 'en' ? 'SIDE A' : 'LATO A'}  ·  33⅓`, c, c + 0.19 * R);
        g.fillRect(c - 0.2 * R, c + 0.1 * R, 0.4 * R, 4);
    }
    // foro
    g.fillStyle = CREMA;
    g.beginPath(); g.arc(c, c, 0.035 * R, 0, Math.PI * 2); g.fill();
}

/* riflesso a toni netti: due spicchi chiari opposti, fermi rispetto alla luce */
function telaRiflesso(THREE) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const g = cv.getContext('2d'), c = 256;
    const spicchio = (a, ampio, alfa) => {
        g.fillStyle = `rgba(255,255,255,${alfa})`;
        g.beginPath(); g.moveTo(c, c); g.arc(c, c, 256, a - ampio, a + ampio); g.closePath(); g.fill();
    };
    for (const base of [0, Math.PI]) {
        spicchio(base, 0.2, 0.09);
        spicchio(base, 0.08, 0.13);
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function avviaDisco(radice) {
    const tela = radice.querySelector('[data-disco-tela]');
    const bottone = radice.querySelector('[data-disco-apri]');
    const D = window.OAKVX && window.OAKVX.disco;
    if (!tela || !bottone || !D) return;
    const s = creaScena(tela, { fov: 28, alpha: true });
    if (!s) return;
    const { THREE, renderer, scena, camera } = s;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // un po' dall'alto: a riposo il disco si legge come un piatto, sopra si gira quasi verso di te
    const DISTANZA = 5.2, ALTEZZA = 0.22;
    camera.position.set(0.14, Math.sin(ALTEZZA) * DISTANZA, Math.cos(ALTEZZA) * DISTANZA);
    camera.lookAt(0.14, 0.02, 0);

    scena.add(new THREE.AmbientLight('#ffffff', 0.55));
    const luce = new THREE.DirectionalLight('#fff4e6', 2.4);
    scena.add(luce);

    /* il disco: gruppo inclinato, piatto che gira, braccio che non gira */
    const disco = new THREE.Group();
    disco.position.set(-0.08, -0.06, 0);
    scena.add(disco);
    const piatto = new THREE.Group();
    disco.add(piatto);

    const cv = document.createElement('canvas'); cv.width = cv.height = LATO;
    const g = cv.getContext('2d');
    disegnaFaccia(g, null);
    const faccia = new THREE.CanvasTexture(cv);
    faccia.colorSpace = THREE.SRGBColorSpace;
    faccia.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const geoVinile = new THREE.CylinderGeometry(1, 1, SPESSORE, 96);
    geoVinile.rotateX(Math.PI / 2);
    const bordo = inchiostro(THREE, VINILE, { spessore: 0.03 });
    const sopra = new THREE.MeshStandardMaterial({ map: faccia, roughness: 0.38, metalness: 0.25 });
    const vinile = new THREE.Mesh(geoVinile, [bordo.materiale, sopra, bordo.materiale]);
    piatto.add(vinile);
    bordo.contorno(vinile);

    // perno centrale
    const perno = inchiostro(THREE, CREMA);
    const geoPerno = new THREE.CylinderGeometry(0.03, 0.03, 0.09, 20);
    geoPerno.rotateX(Math.PI / 2);
    const mPerno = new THREE.Mesh(geoPerno, perno.materiale);
    mPerno.position.z = 0.03;
    piatto.add(mPerno);
    perno.contorno(mPerno).scale.set(1.5, 1.5, 1.1);

    // riflesso fermo sui solchi
    const riflesso = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 0.97, 96),
        new THREE.MeshBasicMaterial({ map: telaRiflesso(THREE), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    riflesso.position.z = SPESSORE / 2 + 0.002;
    disco.add(riflesso);

    /* braccio: base, asta, contrappeso e testina, imperniato fuori dal bordo */
    const braccio = new THREE.Group();
    braccio.position.set(1.12, 0.98, SPESSORE / 2);
    disco.add(braccio);
    const grafite = inchiostro(THREE, GRAFITE), crema = inchiostro(THREE, CREMA), rosso = inchiostro(THREE, CREMISI);

    const geoBase = new THREE.CylinderGeometry(0.15, 0.17, 0.08, 32);
    geoBase.rotateX(Math.PI / 2);
    const base = new THREE.Mesh(geoBase, grafite.materiale);
    base.position.z = 0.04;
    braccio.add(base);
    grafite.contorno(base).scale.set(1.12, 1.12, 1.25);
    const geoTappo = new THREE.CylinderGeometry(0.07, 0.07, 0.06, 24);
    geoTappo.rotateX(Math.PI / 2);
    const tappo = new THREE.Mesh(geoTappo, crema.materiale);
    tappo.position.z = 0.1;
    braccio.add(tappo);
    crema.contorno(tappo).scale.set(1.2, 1.2, 1.3);

    const asta = new THREE.Group();
    asta.position.z = 0.13;
    braccio.add(asta);
    const LUNGO = 1.5;
    const geoAsta = new THREE.CylinderGeometry(0.022, 0.022, LUNGO, 12);
    geoAsta.translate(0, -LUNGO / 2 + 0.25, 0);
    const mAsta = new THREE.Mesh(geoAsta, crema.materiale);
    asta.add(mAsta);
    crema.contorno(mAsta).scale.set(2.1, 1.01, 2.1);

    const geoPeso = new THREE.CylinderGeometry(0.075, 0.075, 0.14, 24);
    const peso = new THREE.Mesh(geoPeso, grafite.materiale);
    peso.position.y = 0.3;
    asta.add(peso);
    grafite.contorno(peso).scale.set(1.2, 1.15, 1.2);

    const geoTesta = new THREE.BoxGeometry(0.15, 0.22, 0.06);
    const testa = new THREE.Mesh(geoTesta, rosso.materiale);
    testa.position.set(-0.03, -LUNGO + 0.2, -0.02);
    testa.rotation.z = -0.35;
    asta.add(testa);
    rosso.contorno(testa).scale.set(1.3, 1.22, 1.6);

    /* stato */
    let inclina = D.poseDisco({ sopra: false, calma: true }).inclina;
    let angolo = D.poseDisco({ sopra: false, calma: true }).braccio;
    let px = 0, py = 0, tx = 0, ty = 0, sopraBottone = false, giro = 0, luceA = 0.6;

    const fermo = () => radice.classList.contains('disco--fermo');
    const posa = () => D.poseDisco({ sopra: (sopraBottone || radice.classList.contains('disco--aperto')) && !fermo(), calma: calmo() });
    const applica = () => {
        disco.rotation.x = -inclina - py;
        disco.rotation.y = px;
        piatto.rotation.z = giro;
        braccio.rotation.z = -angolo;
        luce.position.set(Math.cos(luceA) * 3, 2.2, 2.6 + Math.sin(luceA) * 1.5);
        riflesso.rotation.z = luceA * 0.5 + 0.9;
    };
    const aRiposo = () => {
        const p = D.poseDisco({ sopra: false, calma: true });
        inclina = p.inclina; angolo = p.braccio; px = py = tx = ty = 0;
        applica();
    };
    aRiposo();

    s.ciclo((dt) => {
        const p = posa(), k = 1 - Math.exp(-dt * 6);
        inclina += (p.inclina - inclina) * k;
        angolo += (p.braccio - angolo) * k;
        px += ((sopraBottone ? tx : 0) - px) * k;
        py += ((sopraBottone ? ty : 0) - py) * k;
        if (!fermo()) { giro -= GIRO * dt; luceA += dt * 0.25; }
        applica();
        // fermo e assestato: ridisegnato questo fotogramma, il ciclo si ferma finché qualcosa non lo risveglia
        const assestato = Math.abs(p.inclina - inclina) + Math.abs(p.braccio - angolo) + Math.abs(px) + Math.abs(py) + Math.abs(sopraBottone ? tx - px : 0) + Math.abs(sopraBottone ? ty - py : 0) < 0.002;
        return !(fermo() && assestato);
    });
    const risveglia = () => s.risveglia();
    new MutationObserver(risveglia).observe(radice, { attributes: true, attributeFilter: ['class'] });

    /* puntatore: piccola inclinazione verso il cursore */
    const muovi = (e) => {
        risveglia();
        const r = bottone.getBoundingClientRect();
        tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)) * PUNTATORE;
        ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)) * PUNTATORE;
    };
    const entra = (e) => { if (e.pointerType !== 'touch') { sopraBottone = true; muovi(e); } };
    const esce = () => { sopraBottone = false; risveglia(); };
    bottone.addEventListener('pointerenter', entra);
    bottone.addEventListener('pointermove', muovi);
    bottone.addEventListener('pointerleave', esce);

    /* copertina: se il server non dà il permesso (CORS) resta l'etichetta cremisi */
    const caricatore = new THREE.TextureLoader();
    caricatore.setCrossOrigin('anonymous');
    let attesa = null;
    const copertina = (url) => {
        // stesso indirizzo di prima (anche se non si è caricato): niente nuova richiesta né nuovo disegno
        if ((url || null) === attesa) return;
        attesa = url || null;
        if (!url) { disegnaFaccia(g, null); faccia.needsUpdate = true; s.ridisegna(); return; }
        caricatore.load(url, (t) => {
            if (attesa !== url) { t.dispose(); return; }
            disegnaFaccia(g, t.image);
            t.dispose();
            faccia.needsUpdate = true;
            s.ridisegna();
        }, undefined, () => { if (attesa === url) { disegnaFaccia(g, null); faccia.needsUpdate = true; s.ridisegna(); } });
    };
    const suDisco = (e) => copertina(e.detail && e.detail.copertina);
    radice.addEventListener('oakvx:disco', suDisco);
    if (radice.dataset.copertina) copertina(radice.dataset.copertina);
    // il carattere dell'etichetta può arrivare dopo la prima resa
    if (document.fonts && document.fonts.load) document.fonts.load('700 52px "Magazzino"').then(() => { if (!attesa) { disegnaFaccia(g, null); faccia.needsUpdate = true; s.ridisegna(); } }, () => {});

    /* calma a pagina aperta: posa a riposo, una resa ferma (il ciclo lo spegne creaScena) */
    const mo = new MutationObserver(() => { if (calmo()) { aRiposo(); s.ridisegna(); } });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const smonta = () => {
        mo.disconnect();
        radice.removeEventListener('oakvx:disco', suDisco);
        bottone.removeEventListener('pointerenter', entra);
        bottone.removeEventListener('pointermove', muovi);
        bottone.removeEventListener('pointerleave', esce);
        radice.removeAttribute('data-3d');
    };
    tela.addEventListener('oakvx:scena-persa', smonta, { once: true });

    s.ridisegna();
    radice.setAttribute('data-3d', '');
}

const radice = document.querySelector('[data-disco]');
if (radice && webgl()) avviaDisco(radice);
