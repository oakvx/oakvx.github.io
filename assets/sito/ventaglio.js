/* Le cinque carte di Fuori orario: geometria del ventaglio, scelta e nota. Il disegno in 3D sta in ventaglio3d.js;
   senza WebGL restano i <button> ad arco (io.css). Solo avvia tocca il documento. */
const PASSO = 14, PASSO_STRETTO = 9, STRETTO = 820;
export const passoDi = largo => largo < STRETTO ? PASSO_STRETTO : PASSO;

/** n angoli in gradi, simmetrici attorno a 0, a passo costante */
export const angoli = (n, passo) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * passo);

/** posa di una carta: angolo, sollevamento e profondità */
export function posaCarta(i, n, scelta, apertura, { passo = PASSO, alzata = 0.28 } = {}) {
    const su = i === scelta;
    return { angolo: angoli(n, passo)[i] * apertura + 0, su: su ? alzata * apertura : 0, z: i * 0.02 + (su ? 0.3 : 0) };
}

/** la nota di una carta è il suo <template data-gioco-nota>: può avere uno spoiler da aprire */
function scriviNota(nota, carta) {
    const modello = carta.querySelector('template[data-gioco-nota]');
    nota?.replaceChildren(...(modello ? [modello.content.cloneNode(true)] : []));
}

export function avvia(radice) {
    const carte = [...radice.querySelectorAll('[data-gioco]')], nota = radice.querySelector('[data-ventaglio-nota]');
    const gradi = angoli(carte.length, passoDi(innerWidth));
    const scegli = quale => {
        carte.forEach((c, i) => c.setAttribute('aria-pressed', String(i === quale)));
        scriviNota(nota, carte[quale]);
    };
    carte.forEach((c, i) => {
        c.style.setProperty('--a', String(gradi[i]));
        c.addEventListener('click', () => { scegli(i); radice.dispatchEvent(new CustomEvent('oakvx:gioco', { detail: { indice: i } })); });
    });
    if (carte.length) scegli(Math.floor(carte.length / 2));
}
