/* Scena three.js condivisa: renderer, ciclo, pause fuori vista, calma, pulizia. */
import * as THREE from 'three';

let webglOk = null;
export const webgl = () => {
    if (webglOk !== null) return webglOk;
    try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        webglOk = !!gl;
        // il contesto di prova non serve più: lo si rilascia per non consumare il limite del browser
        if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch { webglOk = false; }
    return webglOk;
};

export const calmo = () => document.documentElement.classList.contains('calm');

export function creaScena(contenitore, opz = {}) {
    if (!webgl()) return null;
    const { fov = 45, alpha = true } = opz;

    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha }); } catch { return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    contenitore.appendChild(canvas);

    const scena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);

    let funzione = null, raf = 0, ultimo = 0, t = 0;
    let visibile = true, distrutta = false;

    const disegna = () => {
        renderer.render(scena, camera);
        contenitore.dataset.frames = String((Number(contenitore.dataset.frames) || 0) + 1);
    };
    const attivo = () => !distrutta && visibile && !document.hidden && !calmo();
    const fotogramma = (ora) => {
        raf = 0;
        if (!attivo() || !funzione) return;
        const dt = Math.min((ora - ultimo) / 1000, 0.05);
        ultimo = ora;
        t += dt;
        const quieta = funzione(dt, t) === false;
        disegna();
        // la funzione restituisce false quando la scena è ferma: si smette di ridisegnare finché non si chiama risveglia()
        if (!quieta) raf = requestAnimationFrame(fotogramma);
    };
    const avvia = () => {
        if (raf || !funzione || !attivo()) return;
        ultimo = performance.now();
        raf = requestAnimationFrame(fotogramma);
    };
    const ferma = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const aggiorna = () => { if (attivo()) avvia(); else ferma(); };

    const misura = () => {
        const w = Math.max(contenitore.clientWidth, 1), h = Math.max(contenitore.clientHeight, 1);
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (!raf && !distrutta) disegna();
    };

    const ro = new ResizeObserver(misura);
    ro.observe(contenitore);
    const io = new IntersectionObserver(voci => {
        visibile = voci[voci.length - 1].isIntersecting;
        aggiorna();
    });
    io.observe(contenitore);
    const mo = new MutationObserver(() => {
        if (calmo()) { ferma(); if (!distrutta) disegna(); } else aggiorna();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', aggiorna);

    const persa = (e) => {
        e.preventDefault();
        distruggi();
        contenitore.dispatchEvent(new CustomEvent('oakvx:scena-persa'));
    };
    canvas.addEventListener('webglcontextlost', persa);

    function ciclo(fn) {
        funzione = fn;
        if (calmo()) return;
        avvia();
    }
    function ridisegna() { if (!distrutta) disegna(); }

    function distruggi() {
        if (distrutta) return;
        distrutta = true;
        ferma();
        ro.disconnect(); io.disconnect(); mo.disconnect();
        document.removeEventListener('visibilitychange', aggiorna);
        canvas.removeEventListener('webglcontextlost', persa);
        scena.traverse(o => {
            o.geometry?.dispose();
            for (const m of [].concat(o.material || [])) {
                for (const v of Object.values(m)) if (v && v.isTexture) v.dispose();
                m.dispose();
            }
        });
        renderer.dispose();
        canvas.remove();
    }

    return { THREE, renderer, scena, camera, ciclo, ridisegna, risveglia: aggiorna, distruggi };
}

/* Materiale a toni netti con contorno a copia rovesciata. */
export function inchiostro(THREE, colore, opz = {}) {
    const { contorno = '#050505', spessore = 0.035 } = opz;
    const toni = new THREE.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, THREE.RedFormat);
    toni.minFilter = toni.magFilter = THREE.NearestFilter;
    toni.needsUpdate = true;
    const materiale = new THREE.MeshToonMaterial({ color: colore, gradientMap: toni });
    const matContorno = new THREE.MeshBasicMaterial({ color: contorno, side: THREE.BackSide });
    return {
        materiale,
        contorno(mesh) {
            const c = new THREE.Mesh(mesh.geometry, matContorno);
            c.scale.setScalar(1 + spessore);
            mesh.add(c);
            return c;
        },
    };
}

/* Inquadratura: proietta i punti, ricentra la camera e ne regola la distanza; tre passate
   bastano a convergere. `punti` sono Vector3 o [x, y, z]; `dir` è la direzione (unitaria) dal
   centro alla camera. Il margine è la scala del riquadro (1.08 = otto per cento d'aria). */
export function inquadra(camera, punti, dir, centroIniziale, margine = 1.08, distanzaIniziale = 10) {
    const V = camera.position.constructor;
    const centro = new V().copy(centroIniziale), destra = new V(), su = new V(), q = new V();
    const tv = Math.tan(camera.fov / 2 * Math.PI / 180), th = tv * camera.aspect;
    let dist = distanzaIniziale;
    for (let passata = 0; passata < 3; passata++) {
        camera.position.copy(centro).addScaledVector(dir, dist);
        camera.lookAt(centro);
        camera.updateMatrixWorld();
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const p of punti) {
            if (Array.isArray(p)) q.set(p[0], p[1], p[2]); else q.copy(p);
            q.project(camera);
            x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
        }
        destra.setFromMatrixColumn(camera.matrixWorld, 0);
        su.setFromMatrixColumn(camera.matrixWorld, 1);
        centro.addScaledVector(destra, (x0 + x1) / 2 * th * dist).addScaledVector(su, (y0 + y1) / 2 * tv * dist);
        dist *= Math.max((x1 - x0) / 2, (y1 - y0) / 2) * margine;
    }
    camera.position.copy(centro).addScaledVector(dir, dist);
    camera.lookAt(centro);
    return { centro, dist };
}

/* Avvio pigro di una scena: `avvia()` parte quando l'elemento è vicino (rootMargin), fuori dalla
   calma e `pronto()` è vero. Un solo tentativo: riuscisse o meno (avvia restituisce null se
   creaScena non ce la fa, e resta la versione piatta) gli osservatori si staccano.
   `registra`: nome sotto cui l'esito vive in window.OAKVX, azzerato se la scena si perde.
   `osserva`: altri elementi di cui riprovare al cambio di classe. */
export function avvioPigro(elemento, avvia, opz = {}) {
    const { rootMargin = '300px 300px', pronto = () => true, registra = null, osserva = [], tela = null } = opz;
    let vicino = false, fatto = false;
    const prova = () => {
        if (fatto || !vicino || calmo() || !pronto()) return;
        fatto = true;
        io.disconnect(); mo.disconnect();
        const esito = avvia();
        if (!esito || !registra) return;
        window.OAKVX = window.OAKVX || {};
        window.OAKVX[registra] = esito;
        (tela || elemento).addEventListener('oakvx:scena-persa', () => { window.OAKVX[registra] = null; }, { once: true });
    };
    const io = new IntersectionObserver((voci) => { vicino = voci[voci.length - 1].isIntersecting; prova(); }, { rootMargin });
    io.observe(elemento);
    const mo = new MutationObserver(prova);
    for (const el of [document.documentElement, ...osserva]) mo.observe(el, { attributes: true, attributeFilter: ['class'] });
    return { prova, annulla() { fatto = true; io.disconnect(); mo.disconnect(); } };
}

/* Chiusura di una scena montata: `smonta` stacca i propri ascoltatori; parte da solo se il
   contesto WebGL va perso, o da distruggi(). Segna `data-3d` sul riquadro (il CSS nasconde
   la versione piatta) e restituisce l'oggetto da esporre. `dopo` libera altro prima di s.distruggi(). */
export function collega(box, tela, s, smonta, dopo) {
    tela.addEventListener('oakvx:scena-persa', smonta, { once: true });
    box.setAttribute('data-3d', '');
    return {
        distruggi() {
            if (!box.hasAttribute('data-3d')) return;
            smonta();
            if (dopo) dopo();
            s.distruggi();
        },
    };
}
