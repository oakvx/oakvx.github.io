/* Contatti: il messaggio compare a spray su un muro di mattoni accanto al modulo.
   Il vero campo resta il <textarea>; il canvas è decorazione (aria-hidden). */
(function () {
    'use strict';

    const { rumore } = window.OAKVX.calcoli;

    /* n puntini deterministici attorno a (0, 0): dx² + dy² <= raggio², r in [0.4, 1.6] */
    function punti(seme, n, raggio) {
        const out = [];
        for (let i = 0; i < n; i++) {
            // rumore su un intero dà il valore grezzo del seme, senza interpolazione
            const a = (rumore(seme, 3 * i) + 1) / 2;
            const d = (rumore(seme, 3 * i + 1) + 1) / 2;
            const s = (rumore(seme, 3 * i + 2) + 1) / 2;
            const ang = a * Math.PI * 2;
            const dist = raggio * Math.sqrt(d) * 0.999;   // uniforme sul disco, con margine per gli arrotondamenti
            out.push({ dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist, r: 0.4 + 1.2 * s });
        }
        return out;
    }

    function avvia() {
        const box = document.querySelector('[data-spray]');
        const campo = document.querySelector('[data-spray-campo]');
        const form = campo && campo.form;
        if (!box || !campo) return;
        const canvas = box.querySelector('canvas');
        const ctx = canvas && canvas.getContext && canvas.getContext('2d');
        if (!ctx) return;
        const radice = document.documentElement;
        let attesa = 0;

        function disegna() {
            attesa = 0;
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            const w = Math.max(1, Math.round(box.clientWidth)), h = Math.max(1, Math.round(box.clientHeight));
            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
                canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
            } else ctx.clearRect(0, 0, canvas.width, canvas.height);
            const testo = campo.value.replace(/\s+/g, ' ').trim().slice(-160);
            if (!testo) return;
            const corpo = Math.max(22, Math.min(40, w / 9));
            const font = `${corpo}px "Muro Marker", "Permanent Marker", cursive`;
            // la maschera: il testo pieno su un canvas a parte, poi si campiona
            const m = document.createElement('canvas');
            m.width = w; m.height = h;
            const mc = m.getContext('2d');
            mc.font = font; mc.fillStyle = '#000';
            const righe = [];
            let riga = '';
            testo.split(' ').forEach(p => {
                const prova = riga ? riga + ' ' + p : p;
                if (riga && mc.measureText(prova).width > w - 32) { righe.push(riga); riga = p; } else riga = prova;
            });
            righe.push(riga);
            const alt = corpo * 1.25;
            const visibili = righe.slice(-Math.max(1, Math.floor((h - 24) / alt)));
            visibili.forEach((r, k) => mc.fillText(r, 16, 24 + corpo + k * alt));
            const px = mc.getImageData(0, 0, w, h).data;
            const colore = getComputedStyle(radice).getPropertyValue('--cremisi').trim() || '#E5243B';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.fillStyle = colore;
            const passo = 3;
            let k = 0;
            for (let y = 0; y < h; y += passo) for (let x = 0; x < w; x += passo) {
                if (px[(y * w + x) * 4 + 3] < 128) continue;
                punti(++k, 2, 2.4).forEach(p => {
                    ctx.globalAlpha = 0.55;
                    ctx.beginPath(); ctx.arc(x + p.dx, y + p.dy, p.r, 0, Math.PI * 2); ctx.fill();
                });
            }
            ctx.globalAlpha = 1;
        }
        const pianifica = () => { if (!attesa) attesa = requestAnimationFrame(disegna); };
        campo.addEventListener('input', pianifica);
        window.addEventListener('resize', pianifica);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(pianifica);

        // l'aeroplanino parte all'invio senza fermarlo: il modulo si spedisce come sempre
        if (form) form.addEventListener('submit', () => {
            const aereo = form.querySelector('[data-aereo]');
            if (!aereo || radice.classList.contains('calm')) return;
            aereo.classList.remove('parte');
            void aereo.offsetWidth;
            aereo.classList.add('parte');
        });
    }

    window.OAKVX = window.OAKVX || {};
    window.OAKVX.spray = { punti, avvia };
    if (typeof document !== 'undefined' && document.querySelector) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia);
        else avvia();
    }
})();
