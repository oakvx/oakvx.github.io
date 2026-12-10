/* Giochi del cuore in three.js: cinque carte a ventaglio, spesse un filo, con il contorno a
   inchiostro, l'ombra a macchia sulla carta di sotto e un riflesso che segue il puntatore.
   Le pose vengono da OAKVX.ventaglio (ventaglio.js), che tiene anche la scelta e la nota:
   qui si leggono i <button> e si chiama .click(). Renderer, ciclo, pause, calma e pulizia
   stanno in creaScena (scena.js). In calma il ventaglio si disegna aperto, una volta sola.
   Senza WebGL non parte e resta il ventaglio piatto in CSS. */
import { creaScena, inchiostro, webgl, calmo, avvioPigro } from './scena.js';

const W = 512, H = 720;                  // tela di ogni carta, in px
const LARGO = 1, ALTO = H / W;           // carta, in unità di scena
const SPIGOLO = 0.075, SPESSORE = 0.01;  // spigoli arrotondati, spessore della carta
const RAGGIO = 1.3;                     // dal perno in basso al bordo inferiore della carta
const BORDO = 0.016;                     // filo d'inchiostro attorno alla carta
const ALZATA = 0.26, INCLINA = 8, APRI = 0.9;
const DEG = Math.PI / 180;
const NERO = '#050505', CREMISI = '#EE6B9B';
const SFONDI = [
    { sfondo: '#A3325F', testo: '#E8E6E1', segno: '#E8E6E1', pannello: '#0c0c0c' },
    { sfondo: '#E8E6E1', testo: '#0c0c0c', segno: '#A3325F', pannello: '#0c0c0c' },
    { sfondo: '#292929', testo: '#E8E6E1', segno: CREMISI, pannello: '#0c0c0c' },
    { sfondo: '#0c0c0c', testo: '#E8E6E1', segno: CREMISI, pannello: '#A3325F' },
];
const SANS = '"Nero Sans", "Helvetica Neue", Arial, sans-serif';
const MONO = '"Nero Mono", ui-monospace, Menlo, monospace';

const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));

function rettangoloTondo(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
}

/* il titolo su una o due righe, al corpo più grande che ci sta in larghezza */
function righe(g, testo, larghezza, massimo, minimo) {
    const parole = testo.split(/\s+/);
    for (let corpo = massimo; corpo >= minimo; corpo -= 2) {
        g.font = `900 ${corpo}px ${SANS}`;
        if (g.measureText(testo).width <= larghezza) return { corpo, righe: [testo] };
        for (let k = parole.length - 1; k > 0; k--) {
            const a = parole.slice(0, k).join(' '), b = parole.slice(k).join(' ');
            if (g.measureText(a).width <= larghezza && g.measureText(b).width <= larghezza) return { corpo, righe: [a, b] };
        }
    }
    g.font = `900 ${minimo}px ${SANS}`;
    return { corpo: minimo, righe: [testo] };
}

/* copertina tipografica: retino a punti e il titolo in grande, una parola per riga */
function copertinaTesto(g, x, y, w, h, titolo, c) {
    g.fillStyle = c.pannello;
    g.fillRect(x, y, w, h);
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    // retino: punti che crescono verso l'angolo in basso a destra
    g.fillStyle = 'rgba(232,230,225,.13)';
    for (let py = y + 9; py < y + h; py += 18) {
        for (let px = x + 9 + ((py - y) / 18 % 2) * 9; px < x + w; px += 18) {
            const t = ((px - x) / w + (py - y) / h) / 2;
            g.beginPath(); g.arc(px, py, 1 + t * 5.2, 0, Math.PI * 2); g.fill();
        }
    }
    const parole = titolo.toUpperCase().split(/\s+/);
    g.textBaseline = 'alphabetic';
    let corpo = 160;
    g.font = `900 ${corpo}px ${SANS}`;
    const piu = Math.max(...parole.map(p => g.measureText(p).width));
    corpo = Math.min(170, Math.floor(corpo * (w - 44) / piu));
    g.font = `900 ${corpo}px ${SANS}`;
    const passo = corpo * 0.86, altezza = passo * parole.length;
    let by = y + (h - altezza) / 2 + corpo * 0.74;
    parole.forEach((p, i) => {
        g.fillStyle = i === parole.length - 1 ? (c.pannello === '#A3325F' ? '#0c0c0c' : CREMISI) : '#E8E6E1';
        g.fillText(p, x + 22, by);
        by += passo;
    });
    g.restore();
}

/* faccia di una carta: numero, copertina (immagine o tipografica), titolo */
function disegnaCarta(g, i, n, titolo, immagine) {
    const c = SFONDI[i % SFONDI.length];
    const M = 34;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = c.sfondo;
    g.fillRect(0, 0, W, H);
    g.fontStretch = 'expanded';
    g.letterSpacing = '0px';
    // filo stampato all'interno del bordo
    g.strokeStyle = c.testo === '#0c0c0c' ? 'rgba(12,12,12,.22)' : 'rgba(232,230,225,.2)';
    g.lineWidth = 2;
    rettangoloTondo(g, 16, 16, W - 32, H - 32, 22);
    g.stroke();
    // numero e totale, in mono
    g.font = `500 34px ${MONO}`;
    g.textBaseline = 'alphabetic';
    g.fillStyle = c.segno;
    g.textAlign = 'left';
    g.fillText(String(i + 1).padStart(2, '0'), M, 70);
    g.textAlign = 'right';
    g.globalAlpha = 0.55;
    g.fillStyle = c.testo;
    g.fillText(`/${String(n).padStart(2, '0')}`, W - M, 70);
    g.globalAlpha = 1;
    g.textAlign = 'left';
    // copertina, con il filo d'inchiostro
    const cx = M, cy = 94, cw = W - 2 * M, ch = 462;
    g.save();
    rettangoloTondo(g, cx, cy, cw, ch, 12);
    g.clip();
    if (immagine) {
        g.fillStyle = NERO;
        g.fillRect(cx, cy, cw, ch);
        const s = Math.max(cw / immagine.width, ch / immagine.height);
        const iw = immagine.width * s, ih = immagine.height * s;
        // le copertine hanno il logo in alto: si taglia il fondo, non la testa
        g.drawImage(immagine, cx + (cw - iw) / 2, cy + Math.min(0, (ch - ih) * 0.2), iw, ih);
    } else {
        copertinaTesto(g, cx, cy, cw, ch, titolo, c);
    }
    g.restore();
    g.strokeStyle = NERO;
    g.lineWidth = 6;
    rettangoloTondo(g, cx, cy, cw, ch, 12);
    g.stroke();
    // titolo in Archivo 900, largo, allineato in basso
    g.letterSpacing = '-2px';
    const t = righe(g, titolo, cw, 54, 32);
    g.fillStyle = c.testo;
    const passo = t.corpo * 0.96;
    let y = H - 42 - (t.righe.length - 1) * passo;
    for (const r of t.righe) { g.fillText(r, M - 2, y); y += passo; }
    g.letterSpacing = '0px';
}

/* forma a spigoli arrotondati, centrata */
function forma(THREE, w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
}

/* uv da 0 a 1 sulla faccia, dalle coordinate x/y della forma */
function uvPiane(geo, w, h) {
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / w + 0.5, p.getY(k) / h + 0.5);
    uv.needsUpdate = true;
}

function telaOmbra(THREE) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 320;
    const g = cv.getContext('2d');
    g.filter = 'blur(16px)';
    g.fillStyle = 'rgba(0,0,0,.9)';
    rettangoloTondo(g, 44, 44, 168, 232, 18);
    g.fill();
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

/* riflesso a due toni: un disco morbido dentro un alone più largo */
function telaRiflesso(THREE) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const g = cv.getContext('2d'), c = 128;
    const r = g.createRadialGradient(c, c, 0, c, c, 128);
    r.addColorStop(0, 'rgba(255,255,255,.34)');
    r.addColorStop(0.3, 'rgba(255,255,255,.26)');
    r.addColorStop(0.36, 'rgba(255,255,255,.1)');
    r.addColorStop(0.7, 'rgba(255,255,255,.05)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
}

const carica = (src) => new Promise((ok) => {
    if (!src) { ok(null); return; }
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => ok(im);
    im.onerror = () => ok(null);
    im.src = src;
});

async function avviaVentaglio(radice) {
    const V = window.OAKVX && window.OAKVX.ventaglio;
    const tela = radice.querySelector('[data-ventaglio-tela]');
    const bottoni = Array.from(radice.querySelectorAll('[data-gioco]'));
    if (!V || !tela || !bottoni.length) return;
    const n = bottoni.length;

    // caratteri e copertine prima di disegnare le facce
    const immagini = await Promise.all([
        // l'<img> del bottone ha il percorso già sistemato anche nelle pagine /en/
        ...bottoni.map(b => carica(b.getAttribute('data-copertina') ? (b.querySelector('img') || {}).src || b.getAttribute('data-copertina') : '')),
        document.fonts && document.fonts.load ? Promise.all([
            document.fonts.load(`900 60px ${SANS}`), document.fonts.load(`500 34px ${MONO}`),
        ]).catch(() => {}) : null,
    ]);

    const s = creaScena(tela, { fov: 32, alpha: true });
    if (!s) return;
    const { THREE, renderer, scena, camera } = s;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement;

    // luce frontale: le facce restano nel tono pieno, i bordi spessi nel nero
    scena.add(new THREE.AmbientLight('#ffffff', 1.05));
    const luce = new THREE.DirectionalLight('#fff6ec', 2.1);
    luce.position.set(-1.5, 2.5, 4);
    scena.add(luce);

    const geoCarta = new THREE.ExtrudeGeometry(forma(THREE, LARGO, ALTO, SPIGOLO), { depth: SPESSORE, bevelEnabled: false, curveSegments: 8 });
    geoCarta.translate(0, 0, -SPESSORE / 2);
    uvPiane(geoCarta, LARGO, ALTO);
    const geoFaccia = new THREE.ShapeGeometry(forma(THREE, LARGO, ALTO, SPIGOLO), 8);
    uvPiane(geoFaccia, LARGO, ALTO);
    const geoOmbra = new THREE.PlaneGeometry(LARGO * 1.52, ALTO * 1.4);
    const texOmbra = telaOmbra(THREE);
    const anisotropia = renderer.capabilities.getMaxAnisotropy();
    const fianco = new THREE.MeshBasicMaterial({ color: NERO });

    const carte = bottoni.map((b, i) => {
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        disegnaCarta(cv.getContext('2d'), i, n, b.getAttribute('data-titolo') || b.textContent.trim(), immagini[i]);
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = anisotropia;
        const ink = inchiostro(THREE, '#ffffff');
        ink.materiale.map = tex;
        const perno = new THREE.Group();
        const mesh = new THREE.Mesh(geoCarta, [ink.materiale, fianco]);
        mesh.position.y = RAGGIO + ALTO / 2;
        perno.add(mesh);
        // filo d'inchiostro: copia rovesciata un filo più larga, a spessore costante sui quattro lati
        const filo = ink.contorno(mesh);
        filo.scale.set(1 + 2 * BORDO / LARGO, 1 + 2 * BORDO / ALTO, 1.4);
        const ombra = new THREE.Mesh(geoOmbra, new THREE.MeshBasicMaterial({ map: texOmbra, transparent: true, opacity: 0.6, depthWrite: false }));
        ombra.position.set(0.04, RAGGIO + ALTO / 2 - 0.06, -SPESSORE / 2 - 0.004);
        ombra.renderOrder = -1;
        perno.add(ombra);
        scena.add(perno);
        return { perno, mesh, filo, ombra, ang: 0, su: 0, z: i * 0.02, rx: 0, ry: 0 };
    });

    const texRiflesso = telaRiflesso(THREE);
    const riflesso = new THREE.Mesh(geoFaccia, new THREE.MeshBasicMaterial({
        map: texRiflesso, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    riflesso.position.z = SPESSORE / 2 + 0.002;
    const DIAMETRO = 1.5;
    texRiflesso.repeat.set(LARGO / DIAMETRO, ALTO / DIAMETRO);

    /* stato */
    const indice = () => Math.max(0, bottoni.findIndex(b => b.getAttribute('aria-pressed') === 'true'));
    let scelta = indice();
    let focus = -1, sopra = -1, puntatore = null;
    let apertura = calmo() ? 1 : 0, inizio = -1;
    let ru = 0.3, rv = 0.78, rLuce = 0;
    const passo = () => (window.innerWidth < 820 ? 9 : 14);

    const rifletti = () => { carte[scelta].mesh.add(riflesso); };
    rifletti();

    /* inquadratura: il ventaglio aperto, alzata compresa, riempie la tela */
    const inquadra = () => {
        const p = passo(), a = (n - 1) / 2 * p * DEG;
        const R2 = RAGGIO + ALTO + ALZATA;
        const meta = Math.sin(a) * R2 + Math.cos(a) * LARGO / 2;
        const alto = R2, basso = Math.cos(a) * RAGGIO - Math.sin(a) * LARGO / 2;
        const w = meta * 2 + 0.12, h = alto - basso + 0.12;
        const t = Math.tan(camera.fov / 2 * DEG);
        const d = Math.max(h / 2 / t, w / 2 / (t * camera.aspect));
        const cy = (alto + basso) / 2;
        camera.position.set(0, cy - 0.12, d + 0.3);
        camera.lookAt(0, cy, 0);
    };

    const applica = (k) => {
        const p = passo();
        carte.forEach((c, i) => {
            const posa = V.posaCarta(i, n, scelta, apertura, { passo: p, alzata: ALZATA });
            const su = Math.max(posa.su, i === focus ? ALZATA * apertura : 0);
            c.ang += (posa.angolo - c.ang) * k;
            c.su += (su - c.su) * k;
            c.z += (posa.z - c.z) * k;
            let tx = 0, ty = 0;
            if (i === scelta && sopra === scelta && puntatore && !calmo()) {
                const r = rettangolo(c);
                const t = V.inclinazione(puntatore.x, puntatore.y, r, INCLINA);
                tx = t.rx; ty = t.ry;
            }
            c.rx += (tx - c.rx) * k;
            c.ry += (ty - c.ry) * k;
            c.perno.rotation.z = -c.ang * DEG;
            c.perno.position.z = c.z;
            c.mesh.position.y = RAGGIO + ALTO / 2 + c.su;
            c.mesh.rotation.x = -c.rx * DEG;
            c.mesh.rotation.y = c.ry * DEG;
            // l'ombra si allarga e si allontana quando la carta si alza
            const q = c.su / ALZATA;
            c.ombra.position.set(0.04 + q * 0.05, RAGGIO + ALTO / 2 - 0.06 + c.su * 0.55, c.ombra.position.z);
            c.ombra.scale.setScalar(1 + q * 0.08);
            c.ombra.material.opacity = 0.6 - q * 0.15;
        });
        const vivo = sopra === scelta && !calmo();
        if (vivo && puntatore && puntatore.uv) { ru += (puntatore.uv.x - ru) * k; rv += (puntatore.uv.y - rv) * k; }
        rLuce += ((vivo ? 1 : 0.45) - rLuce) * k;
        riflesso.material.opacity = rLuce;
        texRiflesso.offset.set(0.5 - ru * texRiflesso.repeat.x, 0.5 - rv * texRiflesso.repeat.y);
    };

    /* rettangolo a schermo della carta, dai quattro angoli proiettati */
    const v3 = new THREE.Vector3();
    const rettangolo = (c) => {
        const b = canvas.getBoundingClientRect();
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
            v3.set(x * LARGO / 2, y * ALTO / 2 + RAGGIO + ALTO / 2 + c.su, 0);
            c.perno.localToWorld(v3).project(camera);
            const sx = b.left + (v3.x + 1) / 2 * b.width, sy = b.top + (1 - v3.y) / 2 * b.height;
            x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
        }
        return { left: x0, top: y0, width: x1 - x0, height: y1 - y0 };
    };

    /* quale carta sta sotto il puntatore */
    const raggio = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const meshes = carte.map(c => c.mesh);
    const colpisci = (e) => {
        const b = canvas.getBoundingClientRect();
        ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
        raggio.setFromCamera(ndc, camera);
        const hit = raggio.intersectObjects(meshes, false)[0];
        return hit ? { i: meshes.indexOf(hit.object), uv: hit.uv } : null;
    };

    /* il passaggio del mouse sceglie la carta ma non la annuncia: la nota si legge a voce solo con clic o tastiera */
    const nota = radice.querySelector('[data-ventaglio-nota]');
    const segna = (i, annuncia = true) => {
        if (i < 0) return;
        if (annuncia || !nota) { bottoni[i].click(); return; } // un clic su una carta già scelta dal passaggio rilegge la nota
        if (i === scelta) return;
        const vivo = nota.getAttribute('aria-live');
        nota.setAttribute('aria-live', 'off');
        bottoni[i].click();
        setTimeout(() => nota.setAttribute('aria-live', vivo || 'polite'), 0);
    };
    const muovi = (e) => {
        if (e.pointerType !== 'mouse') return;
        const h = colpisci(e);
        sopra = h ? h.i : -1;
        puntatore = { x: e.clientX, y: e.clientY, uv: h && h.uv };
        canvas.style.cursor = h ? 'pointer' : '';
        if (h) segna(h.i, false);
    };
    const esce = () => { sopra = -1; puntatore = null; canvas.style.cursor = ''; };
    const tocca = (e) => { const h = colpisci(e); if (h) segna(h.i); };
    canvas.addEventListener('pointermove', muovi);
    canvas.addEventListener('pointerleave', esce);
    canvas.addEventListener('click', tocca);

    /* scelta, focus e frecce */
    const suGioco = (e) => {
        scelta = e.detail && typeof e.detail.indice === 'number' ? e.detail.indice : indice();
        rifletti();
        if (calmo()) { applica(1); s.ridisegna(); }
    };
    radice.addEventListener('oakvx:gioco', suGioco);
    const tasti = (e) => {
        const i = bottoni.indexOf(e.target);
        if (i < 0 || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
        e.preventDefault();
        const j = Math.max(0, Math.min(n - 1, i + (e.key === 'ArrowRight' ? 1 : -1)));
        if (j === i) return;
        bottoni[j].click();
        bottoni[j].focus();
    };
    const fuoco = () => {
        const i = bottoni.indexOf(document.activeElement);
        focus = i >= 0 && bottoni[i].matches(':focus-visible') ? i : -1;
        carte.forEach((c, k) => c.filo.material.color.set(k === focus ? '#F7A1C2' : NERO));
        if (calmo()) { applica(1); s.ridisegna(); }
    };
    radice.addEventListener('keydown', tasti);
    radice.addEventListener('focusin', fuoco);
    const via = () => requestAnimationFrame(fuoco);
    radice.addEventListener('focusout', via);

    /* apertura quando il ventaglio entra in vista al 40% */
    const io = new IntersectionObserver((voci) => {
        if (voci.some(v => v.isIntersecting) && inizio < 0) { inizio = performance.now(); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(radice);

    s.ciclo((dt) => {
        if (calmo()) apertura = 1;
        else if (inizio >= 0 && apertura < 1) apertura = easeOutExpo((performance.now() - inizio) / 1000 / APRI);
        applica(1 - Math.exp(-dt * 12));
    });

    /* calma: ventaglio aperto e fermo, una resa sola (il ciclo lo spegne creaScena) */
    const fermo = () => {
        apertura = 1; sopra = -1; puntatore = null;
        carte.forEach(c => { c.rx = c.ry = 0; });
        applica(1);
        s.ridisegna();
    };
    const mo = new MutationObserver(() => { if (calmo()) fermo(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    // ridimensionamento: creaScena aggiorna renderer e aspetto, qui si rifà l'inquadratura
    const ro = new ResizeObserver(() => { inquadra(); if (calmo()) applica(1); s.ridisegna(); });
    ro.observe(tela);

    const smonta = () => {
        mo.disconnect(); ro.disconnect(); io.disconnect();
        radice.removeEventListener('oakvx:gioco', suGioco);
        radice.removeEventListener('keydown', tasti);
        radice.removeEventListener('focusin', fuoco);
        radice.removeEventListener('focusout', via);
        canvas.removeEventListener('pointermove', muovi);
        canvas.removeEventListener('pointerleave', esce);
        canvas.removeEventListener('click', tocca);
        geoFaccia.dispose(); texRiflesso.dispose(); riflesso.material.dispose();
        radice.removeAttribute('data-3d');
    };
    tela.addEventListener('oakvx:scena-persa', smonta, { once: true });

    inquadra();
    applica(1);
    s.ridisegna();
    radice.setAttribute('data-3d', '');

    return {
        distruggi() {
            if (!radice.hasAttribute('data-3d')) return;
            const tolto = riflesso.parent;
            if (tolto) tolto.remove(riflesso);
            smonta();
            s.distruggi();
        },
    };
}

/* parte solo quando il ventaglio si avvicina: al caricamento la pagina ha già il laghetto da
   preparare, e tre scene WebGL che partono insieme la tengono ferma per secondi */
const radice = document.querySelector('[data-ventaglio]');
if (radice && webgl()) {
    avvioPigro(radice, () => {
        avviaVentaglio(radice).then((v) => {
            if (v) { window.OAKVX = window.OAKVX || {}; window.OAKVX.ventaglio3d = v; }
        });
        return true;
    }, { rootMargin: '500px 900px' });
}
