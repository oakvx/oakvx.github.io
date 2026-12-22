/* Il laghetto si scarica una volta sola: immagini, modelli e Three.js restano in questo browser e alla visita dopo
   ci sono subito. Si risponde con la copia e intanto si controlla se ne è uscita una nuova, che varrà dalla volta dopo.
   Pagine, stili e script del sito NON passano di qui: arrivano sempre freschi dalla rete.
   Cambiando versione di Three.js si alza il numero nel nome. */
const DEPOSITO = 'oakvx-lago-1';
const NOSTRE = /^\/(assets\/lago\/.+\.(webp|jpg|bin|gltf)|gioco\/vendor\/three\/.+)$/;
const nostra = u => { const x = new URL(u); return x.origin === location.origin && NOSTRE.test(x.pathname); };

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('oakvx-lago-') && k !== DEPOSITO) await caches.delete(k);
    await self.clients.claim();
})()));

async function aggiorna(richiesta, modo) {
    const r = await fetch(richiesta, { cache: modo });
    if (r.status === 200) await (await caches.open(DEPOSITO)).put(richiesta, r.clone());
    return r;
}
self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET' || e.request.headers.has('range') || !nostra(e.request.url)) return;
    e.respondWith((async () => {
        const copia = await (await caches.open(DEPOSITO)).match(e.request.url);
        const nuova = aggiorna(e.request.url, copia ? 'no-cache' : 'default');
        if (!copia) return nuova;
        e.waitUntil(nuova.catch(() => {}));
        return copia;
    })());
});
// alla prima visita il laghetto è già sceso prima che questo file partisse: la pagina manda l'elenco
self.addEventListener('message', e => {
    if (!Array.isArray(e.data)) return;
    e.waitUntil(Promise.all(e.data.filter(nostra).map(async u => {
        if (!await (await caches.open(DEPOSITO)).match(u)) await aggiorna(u, 'force-cache').catch(() => {});
    })));
});
