/* Toglie lo sfondo a una foto e tiene la persona, tutto in questo browser: la foto non parte.
   Il lavoro lo fa il modello selfie_segmenter di Google (assets/vendor/mediapipe, 14 MB), scaricato solo alla prima foto.
   La maschera del modello è morbida e un po' larga: rifinisci() la appoggia ai contorni veri della foto (filtro guidato).
   rifinisci e riquadro sono pure (test in test/sito/magazzino-foto.test.mjs). */

/** Media in un quadrato di raggio r, col bordo ripetuto dentro l'immagine. */
function media(a, w, h, r) {
    const t = new Float32Array(a.length), o = new Float32Array(a.length);
    for (let y = 0; y < h; y++) {
        let s = 0, n = 0; const i = y * w;
        for (let x = 0; x <= Math.min(r, w - 1); x++) { s += a[i + x]; n++; }
        for (let x = 0; x < w; x++) {
            t[i + x] = s / n;
            if (x + r + 1 < w) { s += a[i + x + r + 1]; n++; }
            if (x - r >= 0) { s -= a[i + x - r]; n--; }
        }
    }
    for (let x = 0; x < w; x++) {
        let s = 0, n = 0;
        for (let y = 0; y <= Math.min(r, h - 1); y++) { s += t[y * w + x]; n++; }
        for (let y = 0; y < h; y++) {
            o[y * w + x] = s / n;
            if (y + r + 1 < h) { s += t[(y + r + 1) * w + x]; n++; }
            if (y - r >= 0) { s -= t[(y - r) * w + x]; n--; }
        }
    }
    return o;
}

/** maschera e luce (0–1, w×h) → opacità 0–1. Dove il modello è sicuro resta la sua risposta. */
export function rifinisci(maschera, luce, w, h) {
    const r = Math.max(2, Math.round(Math.max(w, h) / 90)), per = (a, b) => a.map((v, i) => v * b[i]);
    const mI = media(luce, w, h, r), mP = media(maschera, w, h, r);
    const mII = media(per(luce, luce), w, h, r), mIP = media(per(luce, maschera), w, h, r);
    const a = new Float32Array(w * h), b = new Float32Array(w * h);
    for (let i = 0; i < a.length; i++) {
        a[i] = (mIP[i] - mI[i] * mP[i]) / (mII[i] - mI[i] * mI[i] + 1e-3);
        b[i] = mP[i] - a[i] * mI[i];
    }
    const mA = media(a, w, h, r), mB = media(b, w, h, r);
    return maschera.map((p, i) => {
        if (mP[i] > .985) return 1;
        if (mP[i] < .015) return 0;
        const t = Math.min(1, Math.max(0, (mA[i] * luce[i] + mB[i] - .3) / .5));
        return t * t * (3 - 2 * t);
    });
}

/** Il rettangolo che contiene la persona, o null se nella foto non c'è nessuno. */
export function riquadro(opaco, w, h) {
    let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (opaco[y * w + x] < .5) continue;
        n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return n < w * h * .02 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

const CASA = new URL('../vendor/mediapipe/', import.meta.url).href;
let modello = null;
function prepara() {
    modello ||= import(CASA + 'vision_bundle.mjs').then(({ ImageSegmenter }) => ImageSegmenter.createFromOptions(
        { wasmLoaderPath: CASA + 'vision_wasm_internal.js', wasmBinaryPath: CASA + 'vision_wasm_internal.wasm' },
        { baseOptions: { modelAssetPath: CASA + 'selfie_segmenter.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false }
    )).catch(e => { modello = null; throw e; });
    return modello;
}

/** Un canvas con una foto → un canvas con la sola persona, tagliato intorno a lei; null se non c'è nessuno. */
export async function ritaglia(foto) {
    const m = await prepara();
    const s = Math.min(1, 720 / Math.max(foto.width, foto.height)), w = Math.round(foto.width * s), h = Math.round(foto.height * s);
    const nuova = (l, a) => { const c = document.createElement('canvas'); c.width = l; c.height = a; return c; };
    const piccola = nuova(w, h), g = piccola.getContext('2d', { willReadFrequently: true });
    g.drawImage(foto, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h), esito = m.segment(piccola);
    const maschera = Float32Array.from(esito.confidenceMasks.at(-1).getAsFloat32Array());
    esito.close();
    const luce = new Float32Array(w * h);
    for (let i = 0; i < luce.length; i++) luce[i] = (px.data[i * 4] * .299 + px.data[i * 4 + 1] * .587 + px.data[i * 4 + 2] * .114) / 255;
    const opaco = rifinisci(maschera, luce, w, h), q = riquadro(opaco, w, h);
    if (!q) return null;
    for (let i = 0; i < opaco.length; i++) px.data[i * 4 + 3] = Math.round(opaco[i] * 255);
    // chi esce dal lato della foto sfuma, invece di finire con un taglio dritto
    const orlo = Math.round(w * .05), aSin = q.x < 3, aDes = q.x + q.w > w - 3;
    for (let y = 0; y < h; y++) for (let k = 0; k < orlo; k++) {
        const f = (k / orlo) ** 1.5;
        if (aSin) px.data[(y * w + k) * 4 + 3] *= f;
        if (aDes) px.data[(y * w + w - 1 - k) * 4 + 3] *= f;
    }
    g.putImageData(px, 0, 0);
    const o = nuova(Math.round(q.w / s), Math.round(q.h / s)), k = o.getContext('2d');
    k.drawImage(foto, q.x / s, q.y / s, o.width, o.height, 0, 0, o.width, o.height);
    k.globalCompositeOperation = 'destination-in';
    k.drawImage(piccola, q.x, q.y, q.w, q.h, 0, 0, o.width, o.height);
    return o;
}
