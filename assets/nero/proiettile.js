/* Dissolvenza fotografica. Conserviamo il nome del modulo, gli eventi del lago
   e i calcoli della vecchia scena per gli strumenti di anteprima. */
(function () {
    'use strict';
    const USCITA_MS = 900;
    const ARRIVO_MS = 600;

    // avanzamento 0..1 di un intervallo [da, a]
    const tratto = (ms, da, a) => Math.min(1, Math.max(0, (ms - da) / (a - da)));

    // ease in-out cubica
    const cubica = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    /** Animare il cambio di pagina? */
    function vaFatta(evento, link, pagina, calmo) {
        if (calmo || evento.defaultPrevented) return false;
        if (evento.button !== 0 || evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return false;
        if (link.target && link.target !== '_self') return false;
        if (link.download) return false;
        let dest, qui;
        try { dest = new URL(link.href); qui = new URL(pagina.href); } catch { return false; }
        if (!/^https?:$/.test(dest.protocol) || dest.origin !== qui.origin) return false;
        // stessa pagina (magari con un'ancora): si scorre e basta
        if (dest.pathname === qui.pathname && dest.search === qui.search) return false;
        return true;
    }

    /** La pistola 3D parte ovunque ci sia WebGL, telefoni compresi, salvo movimento ridotto. */
    function usaPistola(ambiente) {
        return !!(ambiente.webgl && !ambiente.calmo);
    }

    /** Stato della sequenza d'uscita al tempo ms (ogni valore 0..1). */
    function fase(ms) {
        return {
            pistola: Math.min(tratto(ms, 0, 180), 1 - tratto(ms, 600, USCITA_MS)),
            sparo: tratto(ms, 150, 260),
            // il lampo: acceso di colpo a 150 ms, spento in una manciata di fotogrammi
            lampo: ms < 150 || ms > 260 ? 0 : Math.exp(-(ms - 150) / 47),
            // il proiettile è quasi istantaneo: la scia lo insegue
            proiettile: cubica(tratto(ms, 170, 450)),
            fumo: tratto(ms, 170, USCITA_MS),
            fascio: tratto(ms, 180, 520),
            copertura: tratto(ms, 480, USCITA_MS)
        };
    }

    /** Con la pistola 3D: il proiettile inciso esce dalla canna e vola verso chi guarda,
        sempre più grande, finché copre lo schermo.

        Ordine del ciclo di una semiautomatica a corto rinculo (canna basculante, come la Browning):
        accensione → il proiettile lascia la canna (frazioni di millisecondo) con la vampa, che dura
        meno di un millisecondo → solo dopo l'uscita la canna si sblocca e il carrello arretra fino in
        fondo (pochi ms) → a fine corsa l'estrattore lancia il bossolo di lato → il carrello torna in
        batteria → la mano assorbe il colpo e la canna si alza, con il picco del rilevamento ben dopo
        che il carrello è arrivato in fondo. Qui i tempi sono rallentati ma l'ordine e le proporzioni
        restano quelli; i test in test/sito/proiettile.test.mjs li fissano. */
    const VOLO_MS = 1400;
    const SPARO_MS = 300;                       // la pistola entra con calma, poi spara
    const SBLOCCO_MS = 2;                       // il carrello parte appena dopo l'uscita del proiettile
    const CORSA_MS = 15;                        // arretramento del carrello
    const RITORNO_MS = 45;                      // ritorno in batteria
    const STACCO_MS = 40, STACCO = .08;         // in 40 ms fa l'8% della strada: si separa dalla canna prima che si alzi
    function voloA(ms) {
        if (ms <= SPARO_MS) return 0;
        if (ms < SPARO_MS + STACCO_MS) { const u = (ms - SPARO_MS) / STACCO_MS; return STACCO * (1 - (1 - u) * (1 - u)); }
        const t = tratto(ms, SPARO_MS + STACCO_MS, 1300);
        return STACCO + (1 - STACCO) * t * t * t;   // poi cubica: rallenta, e cresce addosso a chi guarda
    }
    function faseVolo(ms) {
        return {
            pistola: Math.min(tratto(ms, 0, 280), 1 - tratto(ms, 850, 1200)),
            sparo: tratto(ms, SPARO_MS, SPARO_MS + 120),
            // la vampa: piena all'istante dello sparo, sparita in due fotogrammi
            lampo: ms < SPARO_MS || ms > SPARO_MS + 34 ? 0 : Math.exp(-(ms - SPARO_MS) / 8),
            volo: voloA(ms),
            fumo: tratto(ms, SPARO_MS + 20, VOLO_MS),
            copertura: tratto(ms, 1300, VOLO_MS)
        };
    }

    /** Rinculo: molla sotto-smorzata (polso che assorbe il colpo). Picco 1 a ~30 ms, rimbalzo ~-0,2. */
    const ZETA = .45, OMEGA = 41.2, OMEGA_D = OMEGA * Math.sqrt(1 - ZETA * ZETA);
    const molla = t => Math.exp(-ZETA * OMEGA * t) * Math.sin(OMEGA_D * t);
    const PICCO = molla(Math.atan(OMEGA_D / (ZETA * OMEGA)) / OMEGA_D);
    function rinculo(ms) {
        const t = (ms - SPARO_MS) / 1000;
        return t < 0 ? 0 : molla(t) / PICCO;
    }

    /** Carrello 0..1: parte dopo l'uscita del proiettile, arretra in CORSA_MS, torna in RITORNO_MS. */
    function carrello(ms) {
        const t = ms - SPARO_MS - SBLOCCO_MS;
        if (t <= 0 || t >= CORSA_MS + RITORNO_MS) return 0;
        if (t <= CORSA_MS) return 1 - Math.pow(1 - t / CORSA_MS, 2);
        return 1 - cubica((t - CORSA_MS) / RITORNO_MS);
    }

    /** Bossolo 0..1 lungo i suoi 700 ms di volo: esce quando il carrello ha fatto l'80% della corsa. */
    const BOSSOLO_MS = SPARO_MS + SBLOCCO_MS + CORSA_MS * (1 - Math.sqrt(.2));
    function bossolo(ms) {
        return ms <= BOSSOLO_MS || ms >= BOSSOLO_MS + 700 ? 0 : (ms - BOSSOLO_MS) / 700;
    }

    /** Punto del volo a v (0..1): Bézier quadratica che esce lungo l'asse della canna
        (controllo = partenza + asse · 0,35 · distanza) e finisce davanti alla camera. */
    function traiettoria(v, partenza, asse, arrivo) {
        const d = Math.hypot(arrivo[0] - partenza[0], arrivo[1] - partenza[1], arrivo[2] - partenza[2]);
        const c = partenza.map((x, i) => x + asse[i] * .35 * d);
        const u = 1 - v;
        return partenza.map((x, i) => u * u * x + 2 * u * v * c[i] + v * v * arrivo[i]);
    }

    /** Volata ricavata dal modello: tra i punti più avanti (x ≥ maxX − tolleranza) prende la mediana
        di y e z. Gli anelli della canna sono simmetrici, il mirino sono pochi punti: la mediana non lo sente.
        Restituisce [maxX, y, z]. */
    function centroCanna(punti, tolleranza = .002) {
        let maxX = -Infinity;
        for (const q of punti) if (q[0] > maxX) maxX = q[0];
        const fronte = punti.filter(q => q[0] >= maxX - tolleranza);
        const mediana = k => {
            const v = fronte.map(q => q[k]).sort((a, b) => a - b), m = v.length >> 1;
            return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
        };
        return [maxX, mediana(1), mediana(2)];
    }

    /** Il segnale lasciato dall'uscita vale solo se è appena stato scritto (ms dell'orologio). */
    const VALIDITA_MS = 3000;
    function arrivoValido(valore, adesso) {
        const t = Number(valore);
        if (!valore || !Number.isFinite(t)) return false;
        const eta = adesso - t;
        return eta >= 0 && eta < VALIDITA_MS;
    }

    const OAKVX = window.OAKVX || (window.OAKVX = {});
    OAKVX.proiettile = Object.assign(OAKVX.proiettile || {}, { vaFatta, usaPistola, fase, faseVolo, rinculo, carrello, cubica, arrivoValido, traiettoria, centroCanna, bossolo, USCITA_MS, VOLO_MS, SPARO_MS, ARRIVO_MS });

    /* ---------------------------------------------------------------- DOM */
    let livello = null;

    function creaLivello() {
        if (livello) return livello;
        livello = document.createElement('div');
        livello.className = 'sparo';
        livello.setAttribute('aria-hidden', 'true');
        document.body.append(livello);
        return livello;
    }

    const CHIAVE = 'nero-sparo';
    const ESPOSIZIONE_MS = 240;
    let inCorso = false;

    function calmo() {
        return matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('paused');
    }

    function ripristina() {
        inCorso = false;
        livello?.classList.remove('attivo', 'arrivo');
    }

    function spara(href) {
        if (inCorso) return;
        inCorso = true;
        const el = creaLivello();
        el.classList.remove('arrivo');
        el.style.setProperty('--esposizione', ESPOSIZIONE_MS + 'ms');
        el.classList.add('attivo');
        window.dispatchEvent(new CustomEvent('nero:sparo'));
        setTimeout(() => {
            try { sessionStorage.setItem(CHIAVE, String(Date.now())); } catch {}
            location.href = href;
            // Download o navigazione interrotta: non lasciare il velo sul sito.
            setTimeout(() => { if (document.visibilityState !== 'hidden') ripristina(); }, 4000);
        }, ESPOSIZIONE_MS);
    }

    function apri() {
        const root = document.documentElement;
        let arrivato = false;
        try {
            arrivato = arrivoValido(sessionStorage.getItem(CHIAVE), Date.now());
            sessionStorage.removeItem(CHIAVE);
        } catch {}
        if (!root.classList.contains('sparo-arrivo')) return;
        root.classList.remove('sparo-arrivo');
        if (arrivato && !calmo()) creaLivello().classList.add('arrivo');
    }

    function avvia() {
        apri();
        addEventListener('pageshow', e => { if (e.persisted) ripristina(); });
        document.addEventListener('click', e => {
            const a = e.target.closest && e.target.closest('a[href]');
            if (!a || a.hasAttribute('data-no-velo')) return;
            const link = { href: a.href, target: a.getAttribute('target') || '', download: a.hasAttribute('download') };
            if (!vaFatta(e, link, { href: location.href }, calmo())) return;
            e.preventDefault();
            spara(a.href);
        });
    }

    Object.assign(OAKVX.proiettile, { avvia, spara, creaLivello, ESPOSIZIONE_MS });
})();
