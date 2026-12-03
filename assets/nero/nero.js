/* ==========================================================================
   oakvx — sistema "Nero": comportamento condiviso da tutte le pagine.
   Niente librerie. Ogni modulo parte solo se trova il proprio markup.
   L'italiano sta nell'HTML; le pagine inglesi sono generate in /en/ da
   scripts/build_static.py, quindi qui servono solo i testi dinamici (DYN).
   ========================================================================== */
(() => {
    'use strict';

    const root = document.documentElement;
    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => [...c.querySelectorAll(s)];
    const EMAIL = 'gabrielelucia07@gmail.com';
    const lang = (root.lang || 'it').toLowerCase().startsWith('en') ? 'en' : 'it';

    const DYN = {
        it: {
            pause: 'Ferma animazioni',
            resume: 'Riprendi animazioni',
            menuOpen: 'Indice',
            menuClose: 'Chiudi',
            copied: 'Indirizzo copiato',
            copyFail: 'Copia non riuscita: gabrielelucia07@gmail.com',
            open: 'Apri',
            hold: 'Tieni',
            help: 'help     tutti i comandi\nwhoami   chi sono\nls       progetti\nskills   tecnologie e competenze\nlingue   lingue che parlo\nemail    il mio indirizzo\ngithub   il mio profilo GitHub\nclear    pulisci il terminale',
            identity: 'Junior developer & graphic designer.\nSassuolo, Italia.\nIngegneria Informatica @ UNIMORE.',
            skills: 'Web          HTML / CSS / JavaScript\nBackend      Node.js / PHP\nDati         PostgreSQL / MySQL / T-SQL\nGrafica      social / interfacce\nAutomazione  PLC / SQL Server',
            languages: 'italiano     madrelingua\ninglese      C1\nspagnolo     B1\ngreco        B1\ncinese       A2',
            unknown: 'Comando non trovato. Digita help, non ti giudico.',
            projects: 'Progetti:',
            coffee: '418 Sono una teiera. Chiedilo a oakvx di persona.',
            slotFree: n => n === 1 ? '<em>1</em> orario libero' : `<em>${n}</em> orari liberi`,
            slotNone: 'Nessun orario libero',
            slotPick: (h, d) => `Prenotato alle ${h}, per ${d} minuti. (Simulazione: nulla viene salvato.)`,
            lightOn: 'Spegni la luce',
            lightOff: 'Accendi la luce',
            locale: 'it-IT',
            commitDay: (n, d) => `${n} commit · ${d}`,
            commitChart: (n, g) => `${n} commit in ${g} giorni di lavoro`,
            commitLive: 'aggiornato da GitHub, adesso',
            lastPush: 'ultimo push',
            commitOffline: 'GitHub non risponde: dati dell’ultima pubblicazione',
            following: 'seguiti',
            posts: 'post',
            likes: 'mi piace',
            videos: 'video',
            private: 'profilo privato',
            waiting: 'in attesa del primo controllo',
            changed: t => `ultimo cambiamento ${t}`,
            ago: (n, u) => `${n} ${u} fa`,
            units: { m: ['minuto', 'minuti'], h: ['ora', 'ore'], d: ['giorno', 'giorni'] },
            now: 'adesso'
        },
        en: {
            pause: 'Pause animations',
            resume: 'Resume animations',
            menuOpen: 'Index',
            menuClose: 'Close',
            copied: 'Address copied',
            copyFail: 'Copy failed: gabrielelucia07@gmail.com',
            open: 'Open',
            hold: 'Hold',
            help: 'help     all commands\nwhoami   about me\nls       projects\nskills   technologies and skills\nlingue   languages I speak\nemail    my address\ngithub   my GitHub profile\nclear    clear the terminal',
            identity: 'Junior developer & graphic designer.\nSassuolo, Italy.\nComputer Engineering @ UNIMORE.',
            skills: 'Web          HTML / CSS / JavaScript\nBackend      Node.js / PHP\nData         PostgreSQL / MySQL / T-SQL\nDesign       social / interfaces\nAutomation   PLC / SQL Server',
            languages: 'Italian      native\nEnglish      C1\nSpanish      B1\nGreek        B1\nChinese      A2',
            unknown: 'Command not found. Type help, I won’t judge.',
            projects: 'Projects:',
            coffee: '418 I’m a teapot. Ask oakvx in person.',
            slotFree: n => n === 1 ? '<em>1</em> free slot' : `<em>${n}</em> free slots`,
            slotNone: 'No free slots',
            slotPick: (h, d) => `Booked at ${h}, for ${d} minutes. (Simulation: nothing is saved.)`,
            lightOn: 'Turn the light off',
            lightOff: 'Turn the light on',
            locale: 'en-GB',
            commitDay: (n, d) => `${n} commit${n === 1 ? '' : 's'} · ${d}`,
            commitChart: (n, g) => `${n} commits over ${g} working days`,
            commitLive: 'updated from GitHub, just now',
            lastPush: 'last push',
            commitOffline: 'GitHub is not answering: data from the last publish',
            following: 'following',
            posts: 'posts',
            likes: 'likes',
            videos: 'videos',
            private: 'private profile',
            waiting: 'waiting for the first check',
            changed: t => `last change ${t}`,
            ago: (n, u) => `${n} ${u} ago`,
            units: { m: ['minute', 'minutes'], h: ['hour', 'hours'], d: ['day', 'days'] },
            now: 'just now'
        }
    };
    const t = key => DYN[lang][key];

    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const calm = () => reduce.matches || root.classList.contains('paused');
    // Nastro orizzontale attivo: le posizioni "in vista" si leggono in larghezza invece che in altezza.
    let nastroOrizz = false;
    const inVista = r => nastroOrizz
        ? { top: r.left, bottom: r.right, size: r.width, H: innerWidth }
        : { top: r.top, bottom: r.bottom, size: r.height, H: innerHeight };
    const finePointer = matchMedia('(pointer: fine) and (hover: hover)');

    /* ----------------------------------------------------------------------
       Lingua: i link IT/EN puntano alle pagine reali e ricordano la scelta.
       ---------------------------------------------------------------------- */
    function initLingue() {
        const itUrl = root.dataset.langItUrl || location.pathname;
        const enUrl = root.dataset.langEnUrl;
        $$('[data-lang-switch]').forEach(a => {
            const target = a.dataset.langSwitch;
            if (target === 'it') a.href = itUrl + location.hash;
            if (target === 'en' && enUrl) a.href = enUrl + location.hash;
            if (target === lang) a.setAttribute('aria-current', 'true');
            a.addEventListener('click', () => { try { localStorage.setItem('lang', target); } catch {} });
        });
    }

    /* ----------------------------------------------------------------------
       Ora locale di Sassuolo
       ---------------------------------------------------------------------- */
    function initOra() {
        const nodes = $$('[data-ora]');
        if (!nodes.length) return;
        const fmt = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
        const tick = () => {
            const now = fmt.format(new Date());
            nodes.forEach(n => { n.textContent = now; });
        };
        tick();
        setInterval(tick, 15000);
    }

    /* ----------------------------------------------------------------------
       Testata che si ritira scorrendo.
       ---------------------------------------------------------------------- */
    function initScorrimento() {
        const testata = $('[data-testata]');
        let last = scrollY, ticking = false;
        const update = () => {
            ticking = false;
            const y = scrollY;
            if (testata && !root.classList.contains('indice-aperto')) {
                testata.classList.toggle('sopra', y > 40);
                testata.classList.toggle('nascosta', y > 280 && y > last + 4);
                if (y < last - 4 || y < 280) testata.classList.remove('nascosta');
            }
            last = y;
        };
        addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
        update();
        testata?.addEventListener('focusin', () => testata.classList.remove('nascosta'));
    }

    /* ----------------------------------------------------------------------
       Indice a tutto schermo: focus intrappolato, Esc per chiudere.
       ---------------------------------------------------------------------- */
    function initIndice() {
        const button = $('[data-apri-indice]');
        const panel = $('[data-indice]');
        if (!button || !panel) return;
        const label = $('[data-burger-label]', button);
        const outside = $$('body > *:not([data-indice]):not([data-testata]):not(.sparo):not(.cursore)');
        let open = false;

        const here = location.pathname.replace(/index\.html$/, '');
        $$('a', panel).forEach(a => {
            const url = new URL(a.href, location.href);
            if (url.origin === location.origin && url.pathname.replace(/index\.html$/, '') === here && !url.hash) a.setAttribute('aria-current', 'page');
        });

        const set = value => {
            open = value;
            root.classList.toggle('indice-aperto', open);
            button.setAttribute('aria-expanded', String(open));
            if (label) label.textContent = open ? t('menuClose') : t('menuOpen');
            panel.toggleAttribute('inert', !open);
            panel.setAttribute('aria-hidden', String(!open));
            outside.forEach(el => el.toggleAttribute('inert', open));
            if (open) {
                $('[data-testata]')?.classList.remove('nascosta');
                document.body.style.overflow = 'hidden';
                setTimeout(() => $('a', panel)?.focus({ preventScroll: true }), calm() ? 0 : 350);
            } else {
                document.body.style.overflow = '';
            }
        };
        panel.hidden = false;
        set(false);
        button.addEventListener('click', () => {
            set(!open);
            if (!open) button.focus();
        });
        panel.addEventListener('click', e => {
            const a = e.target.closest('a');
            if (a && a.hash && new URL(a.href, location.href).pathname === location.pathname) set(false);
        });
        addEventListener('keydown', e => {
            if (!open) return;
            if (e.key === 'Escape') { set(false); button.focus(); }
            if (e.key === 'Tab') {
                const items = [button, ...$$('a, button', panel)].filter(el => el.offsetParent !== null);
                const first = items[0], lastEl = items[items.length - 1];
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
                else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
            }
        });
    }

    /* ----------------------------------------------------------------------
       Animazioni: comando per fermarle (ricordato), oltre a prefers-reduced-motion.
       ---------------------------------------------------------------------- */
    function initMovimento() {
        const buttons = $$('[data-motion-toggle]');
        const sync = () => {
            const paused = root.classList.contains('paused');
            buttons.forEach(b => {
                b.setAttribute('aria-pressed', String(paused));
                const l = $('[data-motion-label]', b) || b;
                l.textContent = paused ? t('resume') : t('pause');
            });
        };
        buttons.forEach(b => b.addEventListener('click', () => {
            const paused = !root.classList.contains('paused');
            root.classList.toggle('paused', paused);
            root.classList.toggle('calm', paused || reduce.matches);
            try { localStorage.setItem('motion', paused ? 'paused' : 'on'); } catch {}
            dispatchEvent(new CustomEvent('nero:movimento', { detail: { paused } }));
            sync();
        }));
        reduce.addEventListener?.('change', () => {
            root.classList.toggle('calm', reduce.matches || root.classList.contains('paused'));
            dispatchEvent(new CustomEvent('nero:movimento', { detail: { paused: calm() } }));
        });
        sync();
    }

    /* ----------------------------------------------------------------------
       Cursore: punto + anello, con etichette contestuali.
       ---------------------------------------------------------------------- */
    function initCursore() {
        if (!finePointer.matches) return;
        const c = document.createElement('div');
        c.className = 'cursore';
        c.setAttribute('aria-hidden', 'true');
        c.innerHTML = '<span class="cursore__anello"><span class="cursore__etichetta"></span></span><span class="cursore__punto"></span>';
        document.body.append(c);
        root.classList.add('cursore-attivo');
        const ring = $('.cursore__anello', c), dot = $('.cursore__punto', c), label = $('.cursore__etichetta', c);
        let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, raf = 0, prima = 0;
        // l'anello insegue il punto a tempo, non a fotogrammi: con una scena 3D pesante non resta indietro
        const loop = ora => {
            const dt = prima ? Math.min(.1, (ora - prima) / 1000) : 1 / 60;
            prima = ora;
            const k = calm() ? 1 : 1 - Math.exp(-dt * 12);
            rx += (x - rx) * k; ry += (y - ry) * k;
            if (Math.abs(x - rx) + Math.abs(y - ry) < .3) { rx = x; ry = y; }
            ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
            raf = rx !== x || ry !== y ? requestAnimationFrame(loop) : (prima = 0);
        };
        addEventListener('pointermove', e => {
            if (e.pointerType !== 'mouse') return;
            x = e.clientX; y = e.clientY;
            dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
            c.classList.add('visibile');
            if (!raf) raf = requestAnimationFrame(loop);
        }, { passive: true });
        document.addEventListener('pointerleave', () => c.classList.remove('visibile'));
        document.addEventListener('pointerover', e => {
            const el = e.target.closest?.('a, button, [data-cursore], input, label');
            const text = el?.closest('[data-cursore]')?.dataset.cursore;
            c.classList.toggle('su-link', !!el);
            c.classList.toggle('con-etichetta', !!text);
            if (text) label.textContent = lang === 'en' ? ({ Apri: 'Open', Avanti: 'Next', Luce: 'Light' }[text] || text) : text;
        });
        addEventListener('nero:tieni', e => {
            c.classList.toggle('tiene', e.detail.attivo);
            if (e.detail.attivo) label.textContent = t('hold');
        });
    }

    /* ----------------------------------------------------------------------
       Rivelazioni: parole mascherate e blocchi che salgono.
       ---------------------------------------------------------------------- */
    function splitWords(el) {
        if (el.dataset.splitFatto) return;
        el.dataset.splitFatto = '1';
        let i = 0;
        const walk = node => {
            [...node.childNodes].forEach(child => {
                if (child.nodeType === 3) {
                    const parts = child.textContent.split(/(\s+)/);
                    const frag = document.createDocumentFragment();
                    parts.forEach(part => {
                        if (!part) return;
                        if (/^\s+$/.test(part)) { frag.append(document.createTextNode(part)); return; }
                        const w = document.createElement('span');
                        w.className = 'parola';
                        const inner = document.createElement('span');
                        inner.textContent = part;
                        inner.style.setProperty('--i', i++);
                        w.append(inner);
                        frag.append(w);
                    });
                    child.replaceWith(frag);
                } else if (child.nodeType === 1 && !child.matches('br')) {
                    walk(child);
                }
            });
        };
        walk(el);
    }

    /* Nastro orizzontale continuo, su tutte le pagine tranne giochi, archivio e testi legali.
       La pagina scorre in verticale come sempre (rotella, tastiera, barra, scroll morbido),
       una pista ferma sullo schermo traduce quello scorrimento in movimento laterale.
       Una sezione più alta dello schermo dispone il contenuto in colonne affiancate.
       Sotto gli 821px resta tutto verticale. */
    function initPannelli() {
        const main = $('main.pagina');
        const pagina = document.body.dataset.pagina || '';
        if (!main || /^(magazzino|com-era|classic|crediti|privacy|404)/.test(pagina)) return;
        const largo = matchMedia('(min-width: 821px)');
        const pista = document.createElement('div');
        const nastro = document.createElement('div');
        pista.className = 'oriz-pista';
        nastro.className = 'oriz-nastro';
        while (main.firstChild) nastro.append(main.firstChild);
        pista.append(nastro);
        main.append(pista);

        const sezioni = Array.from(nastro.children);
        const n = sezioni.length;
        const contatore = document.createElement('div');
        contatore.className = 'pannelli-indice t-meta';
        contatore.setAttribute('aria-hidden', 'true');
        contatore.innerHTML = '<span data-n>01</span><i><b></b></i><span>' + String(n).padStart(2, '0') + '</span>';
        document.body.append(contatore);
        const numero = $('[data-n]', contatore), barra = $('b', contatore);

        let maxX = 0, x = 0, inizio = 0, pezzi = [], centri = [], ultimaMisura = 0;
        let fermate = [];
        const obiettivo = () => Math.max(0, Math.min(maxX, scrollY - inizio));

        function azzera() {
            sezioni.forEach(s => { s.classList.remove('nastro-colonne', 'nastro-blocco', 'nastro-riga', 'nastro-libera', 'nastro-lato'); s.style.width = ''; });
            $$('.nastro-una, .nastro-fila', nastro).forEach(el => el.classList.remove('nastro-una', 'nastro-fila'));
            pezzi.forEach(p => p.el.style.setProperty('--off', '0'));
            pezzi = [];
        }

        function misura() {
            azzera();
            nastroOrizz = largo.matches;
            main.classList.remove('orizzontale');
            if (nastroOrizz) {
                // solo le sezioni nate come blocchi semplici si centrano in verticale; le griglie restano griglie
                const blocchi = sezioni.filter(s => getComputedStyle(s).display === 'block');
                blocchi.forEach(s => s.classList.add('nastro-blocco'));
            }
            main.classList.toggle('orizzontale', nastroOrizz);
            if (!nastroOrizz) {
                main.style.height = ''; nastro.style.transform = ''; window.__chiX = null;
                return;
            }
            main.classList.add('misura');
            nastro.style.transform = 'none';
            // sezioni troppo alte: prima più larghe, mantenendo il loro disegno; se non basta, colonne affiancate
            const sta = s => s.scrollHeight <= s.clientHeight + 2;
            const unaColonna = radice => [radice, ...radice.querySelectorAll('*')].forEach(el => {
                const cs = getComputedStyle(el);
                if (cs.display.endsWith('grid') && cs.gridTemplateColumns.split(' ').length > 2) el.classList.add('nastro-una');
            });
            sezioni.forEach(s => {
                if (sta(s)) return;
                // l'apertura dei casi ha già il suo disegno orizzontale (nero.css): niente rimedi
                if (s.classList.contains('caso-apertura')) { s.classList.add('nastro-lato'); return; }
                // anche i capitoli di "Chi sono" sono già in fila: le colonne li spezzerebbero a metà
                if (s.querySelector(':scope > .capitoli, :scope > .capitolo, :scope > .giochi, :scope > .social__griglia')) return;
                for (const f of [1.35, 1.7, 2.1]) {
                    s.style.width = Math.round(innerWidth * f) + 'px';
                    if (sta(s)) return;
                }
                s.style.width = '';
                if (s.tagName === 'FIGURE') return; // le figure si adattano all'altezza via CSS, non si spezzano
                // intestazione a sinistra e schede in fila, come i capitoli di "Chi sono"
                const fila = Array.from(s.children)
                    .filter(c => !c.matches('.sezione-testa') && c.children.length >= 3)
                    .sort((a, b) => b.offsetHeight - a.offsetHeight)[0];
                if (fila) {
                    s.classList.add('nastro-riga');
                    fila.classList.add('nastro-fila');
                    Array.from(s.children).forEach(c => { if (c !== fila) unaColonna(c); });
                    Array.from(fila.children).forEach(unaColonna);
                    if (sta(s)) return;
                    s.classList.toggle('nastro-riga', false);
                    fila.classList.toggle('nastro-fila', false);
                    $$('.nastro-una', s).forEach(el => el.classList.toggle('nastro-una', false));
                }
                // intestazione a sinistra e il resto intero a destra (una scheda grande, non una serie)
                if (s.querySelector(':scope > .sezione-testa')) {
                    s.classList.add('nastro-riga', 'nastro-libera');
                    unaColonna(s.querySelector(':scope > .sezione-testa'));
                    if (sta(s)) return;
                    s.classList.toggle('nastro-riga', false);
                    s.classList.toggle('nastro-libera', false);
                    $$('.nastro-una', s).forEach(el => el.classList.toggle('nastro-una', false));
                }
                s.classList.add('nastro-colonne');
                unaColonna(s);
                const bordo = parseFloat(getComputedStyle(s).paddingLeft) || 0;
                const sx = s.getBoundingClientRect().left;
                let destra = 0;
                s.querySelectorAll('*').forEach(el => {
                    const r = el.getBoundingClientRect();
                    if (r.width && r.height && r.right > destra) destra = r.right;
                });
                s.style.width = Math.ceil(Math.max(innerWidth, destra - sx + bordo)) + 'px';
            });
            maxX = Math.max(0, nastro.scrollWidth - innerWidth);
            main.style.height = (maxX + innerHeight) + 'px';
            inizio = main.getBoundingClientRect().top + scrollY;
            // parallasse: ogni blocco interno scorre a una velocità un po' diversa
            pezzi = $$(':scope > :not(.nastro-colonne) > *:not(.capitoli), .capitolo', nastro).map((el, i) => {
                const r = el.getBoundingClientRect();
                // i capitoli si muovono insieme: con velocità diverse finirebbero uno sopra l'altro
                return { el, c: r.left + r.width / 2, k: el.classList.contains('capitolo') ? .035 : [.015, .035, .06][i % 3] };
            });
            centri = sezioni.map(s => { const r = s.getBoundingClientRect(); return r.left + r.width / 2; });
            // punti di sosta: l'inizio di ogni sezione e, nelle sezioni più larghe dello schermo,
            // l'inizio di ogni blocco o colonna. Quando ci si ferma lì, niente resta tagliato a metà.
            const xs = [0, maxX];
            sezioni.forEach(s => {
                const r = s.getBoundingClientRect();
                xs.push(r.left);
                if (r.width <= innerWidth * 1.05) return;
                const bordo = parseFloat(getComputedStyle(s).paddingLeft) || 0;
                s.querySelectorAll(':scope > *, :scope > * > *').forEach(el => {
                    const b = el.getBoundingClientRect();
                    if (b.width > 40 && b.height > 20 && b.left > r.left + innerWidth * .3) xs.push(b.left - bordo);
                });
            });
            fermate = xs.map(v => Math.round(Math.max(0, Math.min(maxX, v)))).sort((a, b) => a - b)
                .filter((v, i, arr) => i === 0 || v - arr[i - 1] > 80);
            window.__fermate = fermate.map(f => Math.round(inizio + f));
            main.classList.remove('misura');
            ultimaMisura = performance.now();
            x = obiettivo();
            disegna();
        }

        function disegna() {
            nastro.style.transform = 'translate3d(' + (-x).toFixed(2) + 'px,0,0)';
            window.__chiX = x;
            const fermo = calm(), w = innerWidth;
            for (const p of pezzi) {
                const off = Math.max(-1.5, Math.min(1.5, (p.c - x - w / 2) / w));
                p.el.style.setProperty('--off', fermo ? '0' : (off * p.k).toFixed(4));
            }
            let vicino = 0, d = Infinity;
            centri.forEach((c, i) => { const dd = Math.abs(c - x - w / 2); if (dd < d) { d = dd; vicino = i; } });
            numero.textContent = String(vicino + 1).padStart(2, '0');
            barra.style.transform = 'scaleX(' + (maxX ? x / maxX : 0).toFixed(4) + ')';
            const fine = main.getBoundingClientRect().bottom;
            contatore.classList.toggle('nascosto', fine < innerHeight * .9);
            // gli effetti legati alla posizione (parole, figure, condensa) si ricalcolano col nastro
            dispatchEvent(new CustomEvent('nero:nastro'));
        }

        let ultimo = performance.now();
        function passo(ora) {
            requestAnimationFrame(passo);
            const dt = Math.min(.05, (ora - ultimo) / 1000); ultimo = ora;
            if (!nastroOrizz) return;
            const meta = obiettivo();
            if (Math.abs(meta - x) < .1) { if (x !== meta) { x = meta; disegna(); } return; }
            x += (meta - x) * (calm() ? 1 : 1 - Math.exp(-dt * 9));
            disegna();
        }

        // ancore e focus da tastiera: si scorre la pagina fino al punto giusto del nastro
        function portaA(el, liscio) {
            if (!nastroOrizz || !el || !nastro.contains(el)) return false;
            pista.scrollLeft = 0;
            const r = el.getBoundingClientRect();
            const sx = Math.max(0, Math.min(maxX, x + r.left - innerWidth * .12));
            scrollTo({ top: inizio + sx, behavior: liscio && !calm() ? 'smooth' : 'instant' });
            return true;
        }
        const daHash = liscio => { try { portaA(document.getElementById(decodeURIComponent(location.hash.slice(1))), liscio); } catch {} };
        document.addEventListener('click', e => {
            const a = e.target.closest('a[href*="#"]');
            if (!a || a.pathname !== location.pathname || !a.hash) return;
            const el = document.getElementById(decodeURIComponent(a.hash.slice(1)));
            if (portaA(el, true)) { e.preventDefault(); history.pushState(null, '', a.hash); }
        });
        addEventListener('hashchange', () => daHash(true));
        nastro.addEventListener('focusin', e => {
            pista.scrollLeft = 0;
            const r = e.target.getBoundingClientRect();
            if (r.left < 0 || r.right > innerWidth) portaA(e.target, false);
        });
        pista.addEventListener('scroll', () => { pista.scrollLeft = 0; });

        // sosta: finita una spinta di rotella o un tocco, il nastro si assesta sul blocco più vicino.
        // Con la tastiera, la barra o «riduci movimento» non si tocca niente.
        let gesto = false, sostaT = 0;
        addEventListener('wheel', () => { gesto = true; }, { passive: true });
        addEventListener('touchend', () => { gesto = true; }, { passive: true });
        addEventListener('keydown', () => { gesto = false; });
        addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') gesto = false; });
        addEventListener('scroll', () => {
            clearTimeout(sostaT);
            if (!nastroOrizz || !gesto || calm()) return;
            sostaT = setTimeout(() => {
                if (!gesto || root.classList.contains('indice-aperto')) return;
                const qui = scrollY - inizio;
                if (qui < 0 || qui > maxX) return;
                let meglio = null, d = Infinity;
                fermate.forEach(f => { const dd = Math.abs(f - qui); if (dd < d) { d = dd; meglio = f; } });
                gesto = false;
                if (meglio === null || d < 4 || d > innerWidth * .2) return;
                scrollTo({ top: inizio + meglio, behavior: 'smooth' });
            }, 220);
        }, { passive: true });

        let rt = 0;
        addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(misura, 120); });
        // contenuti che arrivano dopo (statistiche di GitHub, immagini): si rimisura se una sezione non ci sta più
        if ('ResizeObserver' in window) {
            // le modifiche fatte da misura() stessa si ignorano; al massimo 8 nuove misure, per non entrare in un ciclo
            let ro = 0, volte = 0;
            const osserva = new ResizeObserver(() => {
                if (!nastroOrizz || volte >= 8 || performance.now() - ultimaMisura < 450) return;
                clearTimeout(ro);
                ro = setTimeout(() => { volte++; misura(); }, 300);
            });
            sezioni.forEach(s => Array.from(s.children).forEach(c => osserva.observe(c)));
        }
        largo.addEventListener('change', misura);
        document.fonts?.ready.then(misura);
        addEventListener('load', () => { misura(); if (location.hash) daHash(false); });
        misura();
        requestAnimationFrame(passo);
    }

    function initRivela() {
        $$('[data-split]').forEach(splitWords);
        const targets = $$('[data-split], .rivela, .rivela-maschera, .linea-entra');
        if (!('IntersectionObserver' in window)) { targets.forEach(el => el.classList.add('visto')); return; }
        // Un elemento ritagliato del tutto (clip-path) non risulta mai visibile all'observer:
        // per le maschere si osserva il genitore.
        const owners = new Map();
        const io = new IntersectionObserver(entries => entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            (owners.get(entry.target) || [entry.target]).forEach(el => el.classList.add('visto'));
            io.unobserve(entry.target);
        }), { rootMargin: '0px 0px -8% 0px', threshold: 0 });
        targets.forEach(el => {
            const watch = el.matches('.rivela-maschera, .linea-entra') ? el.parentElement : el;
            if (!owners.has(watch)) owners.set(watch, []);
            owners.get(watch).push(el);
            io.observe(watch);
        });
    }

    /* Manifesto: ogni parola si accende quando attraversa il centro dello schermo. */
    function initParoleScorrevoli() {
        const blocks = $$('[data-scorri-parole]');
        if (!blocks.length) return;
        const words = [];
        blocks.forEach(block => {
            const walk = node => [...node.childNodes].forEach(child => {
                if (child.nodeType === 3) {
                    const frag = document.createDocumentFragment();
                    child.textContent.split(/(\s+)/).forEach(part => {
                        if (!part) return;
                        if (/^\s+$/.test(part)) return frag.append(document.createTextNode(part));
                        const s = document.createElement('span');
                        s.className = 'p-scorri';
                        s.textContent = part;
                        words.push(s);
                        frag.append(s);
                    });
                    child.replaceWith(frag);
                } else if (child.nodeType === 1) walk(child);
            });
            walk(block);
        });
        let ticking = false;
        const update = () => {
            ticking = false;
            words.forEach(w => {
                const v = inVista(w.getBoundingClientRect());
                const d = (v.H * .62 - v.top) / (v.H * .35);
                w.style.setProperty('--luce', Math.max(.16, Math.min(1, d)).toFixed(3));
            });
        };
        addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
        addEventListener('nero:nastro', update);
        addEventListener('resize', update);
        update();
    }

    /* Lettere del titolo d'apertura: entrano, poi reagiscono al cursore. */
    function initApertura() {
        const sec = $('.apertura');
        if (!sec) return;
        const word = $('[data-lettere]', sec);
        if (word && !word.dataset.fatto) {
            word.dataset.fatto = '1';
            const text = word.textContent.trim();
            word.textContent = '';
            [...text].forEach((ch, i) => {
                const s = document.createElement('span');
                s.className = 'apertura__lettera';
                s.textContent = ch;
                s.style.setProperty('--i', i);
                word.append(s);
            });
        }
        const via = () => requestAnimationFrame(() => requestAnimationFrame(() => sec.classList.add('pronta')));
        // con il menu d'ingresso aperto le lettere aspettano: salgono mentre il menu si alza
        if (root.classList.contains('ingresso-attivo')) {
            let partito = false;
            const parti = () => { if (!partito) { partito = true; setTimeout(via, calm() ? 0 : 420); } };
            addEventListener('ingresso:esce', parti, { once: true });
            addEventListener('ingresso:chiuso', parti, { once: true });
        } else via();
        if (!finePointer.matches) return;
        const letters = $$('.apertura__lettera', sec);
        let raf = 0, mx = 0, my = 0;
        sec.addEventListener('pointermove', e => {
            mx = e.clientX; my = e.clientY;
            if (raf || calm()) return;
            raf = requestAnimationFrame(() => {
                raf = 0;
                letters.forEach(l => {
                    const r = l.getBoundingClientRect();
                    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
                    const dx = mx - cx, dy = my - cy;
                    const dist = Math.hypot(dx, dy);
                    const f = Math.max(0, 1 - dist / 520);
                    l.style.transform = `translate(${(-dx * f * .05).toFixed(1)}px, ${(-dy * f * .04).toFixed(1)}px) skewX(${(dx * f * -.012).toFixed(2)}deg)`;
                    l.style.transition = 'transform .9s cubic-bezier(.16,1,.3,1)';
                });
            });
        });
        sec.addEventListener('pointerleave', () => letters.forEach(l => { l.style.transform = ''; }));
    }

    /* ----------------------------------------------------------------------
       Copia dell'indirizzo email
       ---------------------------------------------------------------------- */
    let avvisoTimer;
    function avviso(msg) {
        let el = $('.avviso');
        if (!el) {
            el = document.createElement('p');
            el.className = 'avviso';
            el.setAttribute('role', 'status');
            el.setAttribute('aria-live', 'polite');
            document.body.append(el);
        }
        el.textContent = msg;
        requestAnimationFrame(() => el.classList.add('visibile'));
        clearTimeout(avvisoTimer);
        avvisoTimer = setTimeout(() => el.classList.remove('visibile'), 2600);
    }
    function initCopia() {
        $$('[data-copia-email]').forEach(b => b.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(EMAIL);
                avviso(t('copied'));
            } catch {
                avviso(t('copyFail'));
            }
        }));
    }

    /* ----------------------------------------------------------------------
       Metadati che si "decifrano" al passaggio del mouse.
       ---------------------------------------------------------------------- */
    function initDecifra() {
        const glyphs = '01<>/_-+=*#%&§$';
        $$('[data-decifra]').forEach(el => {
            const original = el.textContent;
            let raf = 0;
            const run = () => {
                if (calm()) return;
                cancelAnimationFrame(raf);
                const start = performance.now();
                const step = now => {
                    const p = Math.min(1, (now - start) / 520);
                    const shown = Math.floor(p * original.length);
                    el.textContent = original.split('').map((ch, i) => i < shown || ch === ' ' ? ch : glyphs[(Math.random() * glyphs.length) | 0]).join('');
                    if (p < 1) raf = requestAnimationFrame(step); else el.textContent = original;
                };
                raf = requestAnimationFrame(step);
            };
            (el.closest('a, button') || el).addEventListener('pointerenter', run);
        });
    }

    /* ----------------------------------------------------------------------
       Immagini dei casi studio: leggero zoom legato allo scorrimento.
       ---------------------------------------------------------------------- */
    function initParallasse() {
        const figs = $$('.caso-figura');
        if (!figs.length) return;
        let ticking = false;
        const update = () => {
            ticking = false;
            if (calm()) { figs.forEach(f => f.style.setProperty('--scala', 1)); return; }
            figs.forEach(f => {
                const v = inVista(f.getBoundingClientRect());
                const p = Math.max(0, Math.min(1, 1 - (v.top + v.size) / (v.H + v.size)));
                f.style.setProperty('--scala', (1.12 - p * .12).toFixed(4));
            });
        };
        addEventListener('nero:nastro', update);
        addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
        update();
    }

    /* ----------------------------------------------------------------------
       Terminale portfolio.sh
       ---------------------------------------------------------------------- */
    function initTerminale() {
        const out = $('[data-term-out]');
        const form = $('[data-term-form]');
        if (!out || !form) return;
        const input = $('input', form);
        const base = form.dataset.base || '../';
        const history = [];
        let h = 0;
        const line = text => { const p = document.createElement('p'); p.textContent = text; out.append(p); };
        const link = (label, href) => {
            const p = document.createElement('p');
            const a = document.createElement('a');
            a.textContent = label; a.href = href;
            if (href.startsWith('https:')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
            p.append(a); out.append(p);
        };
        const run = raw => {
            const cmd = raw.trim().toLowerCase();
            if (!cmd) return;
            if (cmd === 'clear') { out.replaceChildren(); return; }
            const p = document.createElement('p');
            p.innerHTML = '<b>oakvx@portfolio:~$</b> ';
            p.append(document.createTextNode(raw.trim()));
            out.append(p);
            switch (cmd) {
                case 'help': line(t('help')); break;
                case 'whoami': line('Gabriele Lucia — oakvx'); line(t('identity')); break;
                case 'skills': line(t('skills')); break;
                case 'lingue': case 'languages': line(t('languages')); break;
                case 'email': link(EMAIL, 'mailto:' + EMAIL); break;
                case 'github': link('github.com/oakvx', 'https://github.com/oakvx'); break;
                case 'ls':
                    line(t('projects'));
                    link('01  Brat Animator', base + 'projects/brat-animator/');
                    link('02  Synk', base + 'projects/synk/');
                    link('03  Beautify', base + 'projects/beautify/');
                    link('04  Spinotto Felice', base + 'projects/autoofficina/');
                    break;
                case 'coffee': case 'caffe': case 'caffè': case 'sudo make coffee': line(t('coffee')); break;
                default: line(t('unknown'));
            }
            while (out.children.length > 80) out.firstElementChild.remove();
            out.scrollTop = out.scrollHeight;
        };
        form.addEventListener('submit', e => {
            e.preventDefault();
            if (input.value.trim()) { history.push(input.value); h = history.length; }
            run(input.value);
            input.value = '';
        });
        input.addEventListener('keydown', e => {
            if (e.key === 'ArrowUp' && history.length) { h = Math.max(0, h - 1); input.value = history[h]; e.preventDefault(); }
            if (e.key === 'ArrowDown' && history.length) { h = Math.min(history.length, h + 1); input.value = history[h] ?? ''; e.preventDefault(); }
        });
        $$('[data-cmd]').forEach(b => b.addEventListener('click', () => { run(b.dataset.cmd); input.focus({ preventScroll: true }); }));
    }

    /* Solo quando un elemento è visibile, e solo se l'utente non ha chiesto calma. */
    function quandoVisibile(el, onShow, onHide) {
        if (!('IntersectionObserver' in window)) { onShow(); return; }
        new IntersectionObserver(([entry]) => (entry.isIntersecting ? onShow : onHide)()).observe(el);
    }

    /* ----------------------------------------------------------------------
       Brat Animator: righe LRC che diventano fotogrammi, parola per parola.
       ---------------------------------------------------------------------- */
    function initLyric() {
        const box = $('[data-lyric]');
        if (!box) return;
        const lines = $$('.lyric__lrc li', box);
        const stage = $('.lyric__riga', box);
        const clock = $('[data-lyric-tempo]', box);
        const track = $('.lyric__traccia', box);
        const data = lines.map(li => ({ at: parseFloat(li.dataset.t), words: li.dataset.parole.split(' ') }));
        const total = 6;
        let start = 0, raf = 0, current = -1;
        const render = time => {
            let idx = data.length - 1;
            for (let i = 0; i < data.length; i++) if (time < data[i].at) { idx = i - 1; break; }
            idx = Math.max(0, idx);
            if (idx !== current) {
                current = idx;
                lines.forEach((li, i) => li.classList.toggle('attiva', i === idx));
                stage.replaceChildren(...data[idx].words.map(w => { const s = document.createElement('span'); s.textContent = w; return s; }));
            }
            const next = data[idx + 1]?.at ?? total;
            const span = (next - data[idx].at) / (data[idx].words.length + 1);
            [...stage.children].forEach((s, i) => s.classList.toggle('on', time >= data[idx].at + span * i));
            track.style.setProperty('--t', (time / total).toFixed(4));
            const sec = Math.floor(time), cs = Math.floor((time - sec) * 100);
            clock.textContent = `00:${String(sec).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
        };
        const loop = now => {
            const time = ((now - start) / 1000) % total;
            render(time);
            raf = requestAnimationFrame(loop);
        };
        const play = () => { if (calm() || raf) return; start = performance.now(); raf = requestAnimationFrame(loop); };
        const stop = () => { cancelAnimationFrame(raf); raf = 0; };
        data.forEach(d => {
            const b = document.createElement('b');
            b.style.left = (d.at / total * 100) + '%';
            track.append(b);
        });
        render(calm() ? 5.9 : 0);
        quandoVisibile(box, play, stop);
        addEventListener('nero:movimento', () => { if (calm()) { stop(); render(5.9); } else play(); });
    }

    /* ----------------------------------------------------------------------
       Synk: l'intent picker sceglie una strada diversa a ogni messaggio.
       ---------------------------------------------------------------------- */
    function initFlusso() {
        const box = $('[data-flusso]');
        if (!box) return;
        const vie = $$('.flusso__vie li', box);
        const bolle = $$('[data-bolla]', box);
        let i = 0, timer = 0;
        const show = n => {
            vie.forEach((v, j) => v.classList.toggle('scelta', j === n));
            bolle.forEach((b, j) => { b.hidden = j !== n; });
        };
        const step = () => { i = (i + 1) % vie.length; show(i); };
        show(0);
        quandoVisibile(box, () => { if (!calm() && !timer) timer = setInterval(step, 2600); }, () => { clearInterval(timer); timer = 0; });
        vie.forEach((v, j) => {
            v.tabIndex = 0;
            const pick = () => { clearInterval(timer); timer = 0; i = j; show(j); };
            v.addEventListener('pointerenter', pick);
            v.addEventListener('focus', pick);
        });
        addEventListener('nero:movimento', () => { if (calm()) { clearInterval(timer); timer = 0; } });
    }

    /* ----------------------------------------------------------------------
       Beautify: calcolo degli orari liberi, come nella prenotazione pubblica
       (slot ogni 30 minuti, intervalli occupati, durata del servizio).
       ---------------------------------------------------------------------- */
    function initOrari() {
        const box = $('[data-orari]');
        if (!box) return;
        const grid = $('.orari__griglia', box);
        const esito = $('.orari__esito', box);
        const nota = $('[data-orari-nota]', box);
        const open = 9 * 60, close = 19 * 60, step = 30;
        const busy = [[9 * 60 + 30, 10 * 60 + 30], [12 * 60, 13 * 60 + 30], [15 * 60, 15 * 60 + 30], [16 * 60 + 30, 18 * 60]];
        const fmt = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
        let duration = 60;
        const render = () => {
            grid.replaceChildren();
            let free = 0;
            for (let m = open; m < close; m += step) {
                const end = m + duration;
                const occupied = busy.some(([a, b]) => m >= a && m < b);
                const fits = !occupied && end <= close && !busy.some(([a, b]) => m < b && end > a);
                const el = document.createElement(fits ? 'button' : 'span');
                el.className = 'orario ' + (occupied ? 'occupato' : fits ? 'libero' : 'passato');
                el.textContent = fmt(m);
                if (fits) {
                    free++;
                    el.type = 'button';
                    el.addEventListener('click', () => { nota.textContent = t('slotPick')(fmt(m), duration); });
                } else el.setAttribute('aria-disabled', 'true');
                grid.append(el);
            }
            esito.innerHTML = free ? t('slotFree')(free) : t('slotNone');
        };
        $$('[data-durata]', box).forEach(b => b.addEventListener('click', () => {
            duration = Number(b.dataset.durata);
            $$('[data-durata]', box).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            nota.textContent = '';
            render();
        }));
        render();
    }

    /* ----------------------------------------------------------------------
       Spinotto Felice: una luce segue il puntatore; l'interruttore la accende.
       ---------------------------------------------------------------------- */
    function initLuce() {
        const box = $('[data-luce]');
        if (!box) return;
        const sw = $('[data-interruttore]');
        const label = sw && $('[data-interruttore-testo]', sw);
        let tx = 50, ty = 45, x = 50, y = 45, raf = 0;
        const loop = () => {
            x += (tx - x) * .12; y += (ty - y) * .12;
            box.style.setProperty('--x', x.toFixed(2) + '%');
            box.style.setProperty('--y', y.toFixed(2) + '%');
            raf = Math.abs(tx - x) + Math.abs(ty - y) > .05 ? requestAnimationFrame(loop) : 0;
        };
        box.addEventListener('pointermove', e => {
            const r = box.getBoundingClientRect();
            tx = (e.clientX - r.left) / r.width * 100;
            ty = (e.clientY - r.top) / r.height * 100;
            if (calm()) { x = tx; y = ty; }
            if (!raf) raf = requestAnimationFrame(loop);
        });
        const set = on => {
            box.classList.toggle('accesa', on);
            sw?.setAttribute('aria-pressed', String(on));
            if (label) label.textContent = on ? t('lightOn') : t('lightOff');
        };
        sw?.addEventListener('click', () => set(!box.classList.contains('accesa')));
        box.addEventListener('click', () => { if (!finePointer.matches) set(!box.classList.contains('accesa')); });
        set(calm());
    }


    /* ----------------------------------------------------------------------
       Commit di questo sito: totale e istogramma per giorno, in diretta da GitHub
       (API pubblica, risultato in cache per un'ora). Senza rete restano i dati
       incisi nella pagina al momento della pubblicazione.
       ---------------------------------------------------------------------- */
    const dataBreve = d => new Date(d + 'T12:00:00').toLocaleDateString(t('locale'), { day: 'numeric', month: 'short', year: 'numeric' });

    function initCommitSito() {
        const box = $('[data-commit-sito]');
        if (!box) return;
        const grafico = $('[data-commit-grafico]', box);
        const stato = $('[data-commit-stato]', box);
        const CACHE = 'oakvx-commit-sito-v1';
        let statici = null;
        try { statici = JSON.parse($('#commit-sito-dati')?.textContent || 'null'); } catch {}

        const disegna = (dati, live) => {
            const giorni = dati.giorni || {};
            const date = Object.keys(giorni).sort();
            if (!date.length) return;
            const primo = new Date(date[0] + 'T12:00:00');
            const oggi = new Date(); oggi.setHours(12, 0, 0, 0);
            const max = Math.max(...Object.values(giorni));
            const frag = document.createDocumentFragment();
            let n = 0;
            for (const d = new Date(primo); d <= oggi; d.setDate(d.getDate() + 1)) {
                const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                const c = giorni[k] || 0;
                const bar = document.createElement('span');
                bar.className = 'cantiere__barra' + (c ? '' : ' vuota');
                bar.style.setProperty('--h', c ? Math.max(.04, c / max).toFixed(3) : 0);
                bar.style.setProperty('--i', n++);
                if (c) bar.title = t('commitDay')(c, dataBreve(k));
                frag.append(bar);
            }
            grafico.replaceChildren(frag);
            const record = Object.entries(giorni).sort((a, b) => b[1] - a[1])[0];
            const set = (sel, v) => { const el = $(sel, box); if (el) el.textContent = v; };
            set('[data-commit-totale]', dati.totale.toLocaleString(t('locale')));
            set('[data-commit-primo]', dataBreve(date[0]));
            set('[data-commit-da]', dataBreve(date[0]));
            set('[data-commit-giorni]', String(date.length));
            set('[data-commit-record]', `${record[1]} · ${dataBreve(record[0])}`);
            if (dati.ultimo) set('[data-commit-ultimo]', dati.ultimo);
            grafico.setAttribute('aria-label', t('commitChart')(dati.totale, date.length));
            if (stato) stato.textContent = live === true ? t('commitLive') : live === false ? t('commitOffline') : '';
            dispatchEvent(new CustomEvent('nero:commit', { detail: dati }));
        };

        const leggi = async () => {
            const giorni = {};
            let totale = 0, ultimo = '';
            for (let page = 1; page <= 10; page++) {
                const res = await fetch(`https://api.github.com/repos/oakvx/oakvx.github.io/commits?per_page=100&page=${page}`, { headers: { Accept: 'application/vnd.github+json' } });
                if (!res.ok) throw new Error('GitHub ' + res.status);
                const lista = await res.json();
                if (page === 1 && lista[0]) ultimo = lista[0].commit.message.split('\n')[0];
                for (const c of lista) {
                    const quando = new Date(c.commit.author?.date || c.commit.committer?.date);
                    const k = `${quando.getFullYear()}-${String(quando.getMonth() + 1).padStart(2, '0')}-${String(quando.getDate()).padStart(2, '0')}`;
                    giorni[k] = (giorni[k] || 0) + 1;
                }
                totale += lista.length;
                if (lista.length < 100) break;
            }
            return { totale, giorni, ultimo };
        };

        if (statici) disegna(statici);
        if ('IntersectionObserver' in window) {
            const vis = new IntersectionObserver(([e]) => { if (e.isIntersecting) { box.classList.add('visto-grafico'); vis.disconnect(); } }, { threshold: .2 });
            vis.observe(grafico);
        } else box.classList.add('visto-grafico');
        let cache = null;
        try { cache = JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch {}
        if (cache && Date.now() - cache.quando < 3600e3) { disegna(cache.dati, true); return; }
        const parti = () => leggi()
            .then(dati => {
                disegna(dati, true);
                try { localStorage.setItem(CACHE, JSON.stringify({ quando: Date.now(), dati })); } catch {}
            })
            .catch(() => { if (cache) disegna(cache.dati, false); else if (stato) stato.textContent = t('commitOffline'); });
        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); parti(); } }, { rootMargin: '600px' });
            io.observe(box);
        } else parti();
    }

    /* ----------------------------------------------------------------------
       Profili social: conteggi da assets/social/social.json (scritto ogni ora
       dalla GitHub Action) e contenuti scelti in assets/social/scelte.json.
       ---------------------------------------------------------------------- */
    function fa(iso) {
        const min = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
        if (min < 1) return t('now');
        const [n, u] = min < 60 ? [min, 'm'] : min < 2880 ? [Math.round(min / 60), 'h'] : [Math.round(min / 1440), 'd'];
        return t('ago')(n, t('units')[u][n === 1 ? 0 : 1]);
    }

    function contaFino(el, valore) {
        const fmt = v => Math.round(v).toLocaleString(t('locale'));
        if (calm() || !('IntersectionObserver' in window)) { el.textContent = fmt(valore); return; }
        const io = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return;
            io.disconnect();
            const start = performance.now();
            const step = now => {
                const p = Math.min(1, (now - start) / 1400);
                el.textContent = fmt(valore * (1 - Math.pow(1 - p, 4)));
                if (p < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        });
        io.observe(el);
    }

    async function initSocial() {
        const box = $('[data-social]');
        if (!box) return;
        const base = new URL('assets/social/', new URL($('script[src*="nero/nero.js"]').src, location.href).href.replace(/assets\/nero\/nero\.js.*$/, ''));
        let dati = {}, scelte = {};
        try { dati = (await (await fetch(new URL('social.json', base), { cache: 'no-cache' })).json()).account || {}; } catch {}
        try { scelte = await (await fetch(new URL('scelte.json', base), { cache: 'no-cache' })).json(); } catch {}
        // conteggi scritti a mano (Instagram): valgono solo se c'è il numero di follower
        try {
            const manuale = await (await fetch(new URL('manuale.json', base), { cache: 'no-cache' })).json();
            for (const [chiave, v] of Object.entries(manuale)) {
                if (!v || typeof v !== 'object' || v.follower == null) continue;
                const [piattaforma, handle] = chiave.split(':');
                dati[chiave] = { piattaforma, handle, ...(dati[chiave] || {}), ...v, aggiornato: v.aggiornato ? v.aggiornato + 'T12:00:00' : null, storia: dati[chiave]?.storia || [] };
            }
        } catch {}
        const asset = p => new URL(p.replace(/^assets\/social\//, ''), base).href;

        $$('.profilo', box).forEach(card => {
            // una card senza nessun conteggio disponibile resta nascosta
            if (!$$('[data-scegli]', card).some(b => dati[b.dataset.scegli]?.follower != null)) { card.hidden = true; return; }
            const campo = k => $(`[data-campo-profilo="${k}"]`, card);
            const mostra = chiave => {
                const [piattaforma, handle] = chiave.split(':');
                const a = dati[chiave] || {};
                card.dataset.account = chiave;
                $$('[data-scegli]', card).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.scegli === chiave)));
                campo('nome').textContent = a.nome || handle;
                campo('handle').textContent = '@' + handle;
                campo('link').href = piattaforma === 'instagram' ? `https://www.instagram.com/${handle}/` : `https://www.tiktok.com/@${handle}`;
                if (a.follower != null) contaFino(campo('follower'), a.follower); else campo('follower').textContent = '—';
                const pezzi = piattaforma === 'instagram'
                    ? [[a.seguiti, t('following')], [a.post, t('posts')]]
                    : [[a.seguiti, t('following')], [a.miPiace, t('likes')], [a.video, t('videos')]];
                campo('dati').replaceChildren(...pezzi.filter(([v]) => v != null).map(([v, l]) => {
                    const s = document.createElement('span');
                    const b = document.createElement('b');
                    b.textContent = v.toLocaleString(t('locale'));
                    s.append(b, ' ' + l);
                    return s;
                }));
                if (a.privato) { const s = document.createElement('span'); s.textContent = t('private'); campo('dati').append(s); }
                campo('stato').textContent = a.aggiornato ? t('changed')(fa(a.aggiornato)) : t('waiting');
                // andamento dei follower
                const storia = (a.storia || []).map(([q, v]) => [new Date(q).getTime(), v]);
                const path = $('.profilo__storia path', card);
                if (storia.length > 1) {
                    const t0 = storia[0][0], t1 = Math.max(Date.now(), storia.at(-1)[0]);
                    const vs = storia.map(p => p[1]), lo = Math.min(...vs), hi = Math.max(...vs);
                    const x = q => ((q - t0) / (t1 - t0 || 1)) * 100;
                    const y = v => 38 - ((v - lo) / (hi - lo || 1)) * 30;
                    let d = `M0 ${y(storia[0][1]).toFixed(2)}`;
                    storia.forEach(([q, v], i) => { if (i) d += ` H${x(q).toFixed(2)} V${y(v).toFixed(2)}`; });
                    d += ` H100`;
                    path.setAttribute('d', d);
                } else path.setAttribute('d', '');
                // contenuti scelti
                const lista = scelte[chiave] || [];
                const sc = campo('scelte');
                sc.hidden = !lista.length;
                sc.replaceChildren(...lista.map(it => {
                    const el = document.createElement(it.link ? 'a' : 'figure');
                    el.className = 'profilo__scelta-contenuto';
                    if (it.link) { el.href = it.link; el.target = '_blank'; el.rel = 'noopener noreferrer'; }
                    const img = new Image();
                    img.src = asset(it.immagine); img.alt = it.titolo || ''; img.loading = 'lazy';
                    const cap = document.createElement('span');
                    cap.className = 't-meta';
                    cap.textContent = [it.tipo, it.titolo].filter(Boolean).join(' · ');
                    el.append(img, cap);
                    return el;
                }));
            };
            $$('[data-scegli]', card).forEach(b => {
                const a = dati[b.dataset.scegli];
                const av = $('.profilo__avatar', b);
                if (a?.avatar) { av.textContent = ''; av.style.backgroundImage = `url("${asset(a.avatar)}")`; }
                b.addEventListener('click', () => mostra(b.dataset.scegli));
            });
            mostra(card.dataset.account);
        });
    }


    /* ----------------------------------------------------------------------
       Scroll morbido con inerzia (solo rotella, solo puntatore fine).
       Lo scroll resta quello nativo: tastiera, barra e ancore funzionano come sempre.
       ---------------------------------------------------------------------- */
    function initScorriMorbido() {
        if (!finePointer.matches) return;
        let target = scrollY, current = scrollY, raf = 0, attivo = false;
        const max = () => document.documentElement.scrollHeight - innerHeight;
        const loop = () => {
            current += (target - current) * .1;
            if (Math.abs(target - current) < .4) { current = target; raf = 0; attivo = false; }
            else raf = requestAnimationFrame(loop);
            window.scrollTo({ top: current, behavior: 'instant' });
        };
        addEventListener('wheel', e => {
            if (calm() || e.ctrlKey || e.defaultPrevented) return;
            if (root.classList.contains('indice-aperto') || root.classList.contains('ingresso-attivo')) return;
            if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
            if (e.target.closest?.('.term__out, .profilo__scelte, dialog, textarea, select')) return;
            e.preventDefault();
            if (!attivo) current = target = scrollY;
            const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
            target = Math.max(0, Math.min(max(), target + d));
            attivo = true;
            if (!raf) raf = requestAnimationFrame(loop);
        }, { passive: false });
        // tastiera, barra di scorrimento, ancore: si riparte da dove si trova davvero la pagina
        addEventListener('scroll', () => { if (!attivo) current = target = scrollY; }, { passive: true });
        addEventListener('keydown', () => { if (attivo) { cancelAnimationFrame(raf); raf = 0; attivo = false; } });
    }

    /* ----------------------------------------------------------------------
       Uscita dall'apertura: scorrendo, le lettere si separano a velocità diverse
       e la scultura arretra nel buio.
       ---------------------------------------------------------------------- */
    function initUscita() {
        const sec = $('.apertura');
        if (!sec) return;
        let ticking = false;
        const update = () => {
            ticking = false;
            const p = calm() ? 0 : Math.min(1, Math.max(0, scrollY / (sec.offsetHeight * .85)));
            sec.style.setProperty('--uscita', p.toFixed(4));
        };
        addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
        addEventListener('nero:movimento', update);
        update();
    }

    /* ----------------------------------------------------------------------
       Nastro: una riga di testo che scorre e si inclina con la velocità dello scroll.
       ---------------------------------------------------------------------- */
    function initNastro() {
        $$('[data-nastro]').forEach(box => {
            const riga = $('.nastro__riga', box);
            const pezzo = $('.nastro__pezzo', riga);
            if (!riga || !pezzo) return;
            // abbastanza copie da coprire due schermi
            const copie = Math.max(2, Math.ceil((innerWidth * 2) / Math.max(1, pezzo.offsetWidth)));
            for (let i = 1; i < copie; i++) riga.append(pezzo.cloneNode(true));
            let x = 0, v = 0, lastY = scrollY, raf = 0, visibile = false;
            const w = () => pezzo.offsetWidth;
            const loop = () => {
                const dy = scrollY - lastY;
                lastY = scrollY;
                v += (dy - v) * .12;
                x -= .45 + Math.abs(v) * .35;
                if (-x >= w()) x += w();
                const skew = Math.max(-14, Math.min(14, v * -.5));
                riga.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
                raf = visibile && !calm() && !document.hidden ? requestAnimationFrame(loop) : 0;
            };
            const kick = () => { if (!raf && visibile && !calm()) raf = requestAnimationFrame(loop); };
            quandoVisibile(box, () => { visibile = true; kick(); }, () => { visibile = false; });
            document.addEventListener('visibilitychange', kick);
            addEventListener('nero:movimento', () => { if (calm()) riga.style.transform = ''; else kick(); });
        });
    }


    /* ----------------------------------------------------------------------
       Follower TikTok nella sezione "Questo sito" (da social.json).
       ---------------------------------------------------------------------- */
    function initVivi() {
        const box = $('#commit-sito');
        if (!box || !$('[data-vivo="tiktok"]', box)) return;
        const set = (k, v) => { const el = $(`[data-vivo="${k}"]`, box); if (el && v != null) el.textContent = v; };
        const base = new URL('assets/social/', new URL($('script[src*="nero/nero.js"]').src, location.href).href.replace(/assets\/nero\/nero\.js.*$/, ''));
        fetch(new URL('social.json', base), { cache: 'no-cache' })
            .then(r => r.json())
            .then(d => { const n = d.account?.['tiktok:oakvx.sh']?.follower; if (n != null) set('tiktok', n.toLocaleString(t('locale'))); })
            .catch(() => {});
    }

    /* ----------------------------------------------------------------------
       API pubbliche senza chiavi: meteo di Sassuolo (Open-Meteo), profilo e
       attività GitHub, linguaggi e stelle dei repository. Cache di un'ora.
       ---------------------------------------------------------------------- */
    async function apiCache(url, chiave) {
        const k = 'oakvx-api-' + chiave;
        try { const c = JSON.parse(localStorage.getItem(k) || 'null'); if (c && Date.now() - c.quando < 3600e3) return c.dati; } catch {}
        const r = await fetch(url, url.includes('api.github.com') ? { headers: { Accept: 'application/vnd.github+json' } } : {});
        if (!r.ok) throw new Error(r.status);
        const dati = await r.json();
        try { localStorage.setItem(k, JSON.stringify({ quando: Date.now(), dati })); } catch {}
        return dati;
    }

    const METEO = {
        it: [[0, 'sereno'], [2, 'poco nuvoloso'], [3, 'coperto'], [48, 'nebbia'], [57, 'pioviggine'], [67, 'pioggia'], [77, 'neve'], [82, 'rovesci'], [86, 'neve'], [99, 'temporale']],
        en: [[0, 'clear'], [2, 'partly cloudy'], [3, 'overcast'], [48, 'fog'], [57, 'drizzle'], [67, 'rain'], [77, 'snow'], [82, 'showers'], [86, 'snow'], [99, 'thunderstorm']],
    };

    function initApi() {
        const meteo = $$('[data-meteo]');
        if (meteo.length) apiCache('https://api.open-meteo.com/v1/forecast?latitude=44.54&longitude=10.78&current=temperature_2m,weather_code&timezone=Europe%2FRome', 'meteo')
            .then(d => {
                const c = d.current; if (!c) return;
                const desc = (METEO[lang] || METEO.it).find(([max]) => c.weather_code <= max)?.[1] || '';
                meteo.forEach(n => { n.textContent = `· ${Math.round(c.temperature_2m)}° ${desc}`; });
            }).catch(() => {});

        const set = (k, v) => $$(`[data-api="${k}"]`).forEach(el => { el.textContent = v; });
        if ($('[data-api="repo"]')) apiCache('https://api.github.com/users/oakvx', 'utente')
            .then(u => { set('repo', String(u.public_repos)); }).catch(() => {});
        if ($('[data-api="attivita"]')) apiCache('https://api.github.com/users/oakvx/events/public?per_page=10', 'eventi')
            .then(ev => {
                const e = ev.find(x => x.type === 'PushEvent') || ev[0]; if (!e) return;
                set('attivita', `${e.repo.name.replace(/^oakvx\//, '')} · ${fa(e.created_at)}`);
            }).catch(() => {});

        $$('[data-repo]').forEach(box => {
            const repo = box.dataset.repo, id = repo.replace(/\W/g, '_');
            apiCache(`https://api.github.com/repos/${repo}/languages`, 'lingue-' + id).then(l => {
                const tot = Object.values(l).reduce((a, b) => a + b, 0); if (!tot) return;
                const barra = $('[data-repo-barra]', box), elenco = $('[data-repo-lingue]', box);
                const voci = Object.entries(l).sort((a, b) => b[1] - a[1]).slice(0, 5);
                barra.replaceChildren(...voci.map(([, n], i) => { const el = document.createElement('i'); el.style.flexGrow = n; el.style.setProperty('--i', i); return el; }));
                elenco.textContent = voci.map(([n, v]) => `${n} ${(v / tot * 100).toFixed(v / tot < .1 ? 1 : 0)}%`).join(' · ');
                box.hidden = false;
            }).catch(() => {});
            apiCache(`https://api.github.com/repos/${repo}`, 'repo-' + id).then(r => {
                $('[data-repo-info]', box).textContent = `★ ${r.stargazers_count} · ${t('lastPush')} ${fa(r.pushed_at)}`;
            }).catch(() => {});
        });
    }

    /* ----------------------------------------------------------------------
       Tecnologie: il quadratino si aggancia al cursore, lo segue un poco e,
       lasciato, torna a casa rimbalzando. Fisica in gelatina.js.
       ---------------------------------------------------------------------- */
    function initGelatina() {
        const G = window.OAKVX?.gelatina;
        const voci = $$('[data-gelatine] > li');
        if (!G || !voci.length) return;
        const MAX = 18, PRESA = .35;
        const vive = new Set();
        let raf = 0, prima = 0;
        const stati = new Map(voci.map(li => [li, { s: { x: 0, y: 0, vx: 0, vy: 0 }, b: { x: 0, y: 0 }, corpo: $('.gelatina__corpo', li) }]));
        const lim = v => Math.max(-MAX, Math.min(MAX, v));
        const scrivi = st => {
            const f = G.forma(st.s), c = st.corpo.style;
            c.setProperty('--gx', st.s.x.toFixed(2) + 'px'); c.setProperty('--gy', st.s.y.toFixed(2) + 'px');
            c.setProperty('--gr', f.rot.toFixed(1) + 'deg');
            c.setProperty('--gsx', f.sx.toFixed(3)); c.setProperty('--gsy', f.sy.toFixed(3));
        };
        const giro = t => {
            const dt = Math.min(1 / 30, ((t - prima) / 1000) || 1 / 60); prima = t;
            for (const li of [...vive]) {
                const st = stati.get(li);
                st.s = G.passo(st.s, st.b, dt);
                scrivi(st);
                const fermo = Math.hypot(st.s.x - st.b.x, st.s.y - st.b.y) < .05 && Math.hypot(st.s.vx, st.s.vy) < .5;
                if (fermo && !st.b.x && !st.b.y) { st.s = { x: 0, y: 0, vx: 0, vy: 0 }; scrivi(st); vive['delete'](li); }
            }
            raf = vive.size ? requestAnimationFrame(giro) : 0;
        };
        const sveglia = li => { vive.add(li); if (!raf) { prima = performance.now(); raf = requestAnimationFrame(giro); } };
        const mostra = li => { li.classList.add('mostra'); clearTimeout(li._nota); li._nota = setTimeout(() => li.classList.remove('mostra'), 1500); };
        for (const li of voci) {
            const st = stati.get(li), q = $('.gelatina', li);
            li.addEventListener('pointermove', e => {
                if (e.pointerType === 'touch' || calm()) return;
                const r = q.getBoundingClientRect();
                st.b = { x: lim((e.clientX - r.left - r.width / 2) * PRESA), y: lim((e.clientY - r.top - r.height / 2) * PRESA) };
                sveglia(li);
            });
            li.addEventListener('pointerleave', () => { st.b = { x: 0, y: 0 }; if (!calm()) sveglia(li); });
            li.addEventListener('pointerdown', e => {
                if (e.pointerType !== 'touch') return;
                mostra(li);
                if (calm()) return;
                st.s = { ...st.s, vx: (Math.random() - .5) * 500, vy: -650 };
                sveglia(li);
            });
        }
    }

    /* ----------------------------------------------------------------------
       Titoli in Fraunces che respirano vicino al cursore: peso e morbidezza
       crescono lettera per lettera, come sotto una lente. Le larghezze delle
       lettere vengono bloccate prima, così le righe non si spostano.
       ---------------------------------------------------------------------- */
    function initRespiro() {
        if (!finePointer.matches) return;
        $$('.sezione-titolo[data-split], .colophon__titolo[data-split]').forEach(h => {
            let lettere = null, centri = [], raf = 0, mx = 0, my = 0, attivo = false, timer = 0;
            const prepara = () => {
                if (lettere) return;
                lettere = [];
                $$('.parola > span', h).forEach(sp => {
                    const testo = sp.textContent;
                    sp.textContent = '';
                    [...testo].forEach(ch => {
                        const l = document.createElement('span');
                        l.className = 'respiro__l';
                        l.textContent = ch;
                        sp.append(l);
                        lettere.push(l);
                    });
                });
            };
            const misura = () => { centri = lettere.map(l => { const r = l.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); };
            const disegna = () => {
                raf = 0;
                if (!attivo) return;
                const raggio = parseFloat(getComputedStyle(h).fontSize) * 1.6;
                lettere.forEach((l, i) => {
                    const f = Math.max(0, 1 - Math.hypot(mx - centri[i][0], my - centri[i][1]) / raggio);
                    const e = f * f * (3 - 2 * f);
                    l.style.fontVariationSettings = e > .01 ? `"opsz" 144, "SOFT" ${(50 + e * 50).toFixed(0)}, "WONK" ${e > .55 ? 1 : 0}, "wght" ${(400 + e * 260).toFixed(0)}` : '';
                });
            };
            const entra = () => {
                if (calm() || !h.classList.contains('visto')) return;
                clearTimeout(timer);
                prepara();
                if (!attivo) {
                    // larghezze a riposo, prima di toccare qualsiasi asse
                    lettere.forEach(l => { l.style.width = ''; });
                    const larghe = lettere.map(l => l.getBoundingClientRect().width);
                    lettere.forEach((l, i) => { l.style.width = larghe[i] + 'px'; });
                    h.classList.add('respira');
                    attivo = true;
                }
                misura();
            };
            const spegni = () => {
                attivo = false;
                if (!lettere) return;
                lettere.forEach(l => { l.style.fontVariationSettings = ''; });
                timer = setTimeout(() => { if (attivo) return; h.classList.remove('respira'); lettere.forEach(l => { l.style.width = ''; }); }, 700);
            };
            h.addEventListener('pointerenter', entra);
            h.addEventListener('pointermove', e => {
                mx = e.clientX; my = e.clientY;
                if (!attivo) entra();
                if (attivo && !raf) raf = requestAnimationFrame(disegna);
            });
            h.addEventListener('pointerleave', spegni);
            addEventListener('scroll', () => { if (attivo) misura(); }, { passive: true });
            addEventListener('resize', () => { if (attivo) spegni(); });
            addEventListener('nero:movimento', () => { if (calm()) spegni(); });
        });
    }

    /* ----------------------------------------------------------------------
       Archivo che si stira con la velocità di scorrimento (asse wdth).
       Il titolo d'apertura compensa con scaleX: cambia il disegno, non l'ingombro.
       ---------------------------------------------------------------------- */
    function initStira() {
        const voci = [
            ...$$('.apertura__titolo').map(el => ({ el, da: 62, a: 100, compensa: true })),
            ...$$('.strumenti__elenco').map(el => ({ el, da: 62, a: 78 })),
        ];
        if (!voci.length) return;
        const visibili = new Set();
        let v = 0, lastY = scrollY, raf = 0;
        // larghezza dell'Archivo bold al variare di wdth, per la compensazione
        const larghezza = s => 216 + (s - 62) * (101 / 38);
        const applica = (voce, k) => {
            const s = voce.da + (voce.a - voce.da) * k;
            if (k < .002) {
                voce.el.style.removeProperty('--stira');
                if (voce.compensa) voce.el.style.removeProperty('--stira-x');
                return;
            }
            voce.el.style.setProperty('--stira', s.toFixed(1) + '%');
            if (voce.compensa) voce.el.style.setProperty('--stira-x', (larghezza(voce.da) / larghezza(s)).toFixed(4));
        };
        const loop = () => {
            const dy = scrollY - lastY;
            lastY = scrollY;
            v += (dy - v) * .14;
            const k = Math.min(1, Math.abs(v) / 38);
            visibili.forEach(voce => applica(voce, k));
            if (Math.abs(v) < .05 && Math.abs(dy) < .5) { v = 0; visibili.forEach(voce => applica(voce, 0)); raf = 0; return; }
            raf = visibili.size && !calm() && !document.hidden ? requestAnimationFrame(loop) : 0;
        };
        addEventListener('scroll', () => {
            if (raf) return;
            if (visibili.size && !calm()) raf = requestAnimationFrame(loop);
            else lastY = scrollY;
        }, { passive: true });
        voci.forEach(voce => quandoVisibile(voce.el, () => visibili.add(voce), () => { visibili.delete(voce); applica(voce, 0); }));
        addEventListener('nero:movimento', () => { if (calm()) voci.forEach(voce => applica(voce, 0)); });
    }

    /* ----------------------------------------------------------------------
       Immagini dei lavori che si sciolgono in particelle al passaggio:
       il grigio si sfalda e si ricompone a colori. Solo puntatore fine.
       ---------------------------------------------------------------------- */
    function initSciogli() {
        if (!finePointer.matches) return;
        const ampio = matchMedia('(min-width: 901px)');
        $$('.lavoro__link').forEach(link => {
            const img = $('.lavoro__img:not(.contiene)', link);
            if (!img) return;
            let canvas = null, g = null, celle = null, raf = 0, dati = null;
            const PASSO = 5;
            const prepara = () => {
                const w = img.clientWidth, h = img.clientHeight;
                if (!w || !h || !img.complete || !img.naturalWidth) return false;
                if (dati && dati.w === w && dati.h === h) return true;
                // campionamento con lo stesso ritaglio di object-fit: cover
                const sc = Math.max(w / img.naturalWidth, h / img.naturalHeight);
                const sw = w / sc, sh = h / sc;
                const sx = (img.naturalWidth - sw) / 2, sy = (img.naturalHeight - sh) / 2;
                const cols = Math.ceil(w / PASSO), rows = Math.ceil(h / PASSO);
                const off = document.createElement('canvas');
                off.width = cols; off.height = rows;
                const og = off.getContext('2d', { willReadFrequently: true });
                if (!og) return false;
                og.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
                let px;
                try { px = og.getImageData(0, 0, cols, rows).data; } catch { return false; }
                celle = [];
                for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
                    const i = (y * cols + x) * 4;
                    const r = px[i], gg = px[i + 1], b = px[i + 2];
                    // stesso grigio del filtro a riposo: grayscale(1) brightness(.75) contrast(1.1)
                    const l = Math.max(0, Math.min(255, ((.2126 * r + .7152 * gg + .0722 * b) * .75 - 128) * 1.1 + 128));
                    celle.push({ x: x * PASSO, y: y * PASSO, r, g: gg, b, l, a: Math.random() * Math.PI * 2, s: .35 + Math.random() * .9, d: Math.random() * .35 });
                }
                dati = { w, h };
                if (!canvas) {
                    canvas = document.createElement('canvas');
                    canvas.className = 'sciogli';
                    canvas.setAttribute('aria-hidden', 'true');
                    link.append(canvas);
                    g = canvas.getContext('2d');
                }
                const dpr = Math.min(2, devicePixelRatio || 1);
                canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
                canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
                g.setTransform(dpr, 0, 0, dpr, 0, 0);
                return true;
            };
            const posiziona = () => {
                canvas.style.left = img.offsetLeft + 'px';
                canvas.style.top = img.offsetTop + 'px';
            };
            const corri = (verso, ox, oy) => {
                cancelAnimationFrame(raf);
                if (calm() || !ampio.matches || !prepara()) return;
                posiziona();
                link.classList.add('sciogli-attivo');
                const t0 = performance.now(), durata = verso > 0 ? 1100 : 700;
                const step = now => {
                    const p = Math.min(1, (now - t0) / durata);
                    g.clearRect(0, 0, dati.w, dati.h);
                    for (const c of celle) {
                        // ogni cella parte con un piccolo ritardo, si allontana dal cursore e torna
                        const q = Math.max(0, Math.min(1, (p - c.d * .6) / (1 - c.d * .6)));
                        const onda = Math.sin(Math.PI * q);
                        const dx = c.x - ox, dy = c.y - oy, dist = Math.hypot(dx, dy) || 1;
                        const spinta = onda * (14 + 26 * c.s);
                        const x = c.x + (dx / dist) * spinta + Math.cos(c.a + q * 3) * onda * 9;
                        const y = c.y + (dy / dist) * spinta + Math.sin(c.a + q * 3) * onda * 9 - onda * 6;
                        const m = verso > 0 ? q * q * (3 - 2 * q) : 1 - q * q * (3 - 2 * q);
                        const r = c.l + (c.r - c.l) * m, gg = c.l + (c.g - c.l) * m, b = c.l + (c.b - c.l) * m;
                        const lato = PASSO * (1 - onda * .55);
                        g.fillStyle = `rgb(${r | 0},${gg | 0},${b | 0})`;
                        g.fillRect(x + (PASSO - lato) / 2, y + (PASSO - lato) / 2, lato, lato);
                    }
                    if (p < 1) raf = requestAnimationFrame(step);
                    else { raf = 0; link.classList.remove('sciogli-attivo'); g.clearRect(0, 0, dati.w, dati.h); }
                };
                raf = requestAnimationFrame(step);
            };
            const punto = e => {
                const r = img.getBoundingClientRect();
                return [Math.max(0, Math.min(r.width, e.clientX - r.left)), Math.max(0, Math.min(r.height, e.clientY - r.top))];
            };
            link.addEventListener('pointerenter', e => corri(1, ...punto(e)));
            link.addEventListener('pointerleave', e => corri(-1, ...punto(e)));
            addEventListener('resize', () => { dati = null; });
            addEventListener('nero:movimento', () => { if (calm()) { cancelAnimationFrame(raf); raf = 0; link.classList.remove('sciogli-attivo'); } });
        });
    }

    /* ----------------------------------------------------------------------
       Etichette in Cascadia che si decodificano quando entrano in vista,
       come l'uscita di un terminale. Si toccano solo i nodi di testo, e mai
       quelli che altri script aggiornano dal vivo.
       ---------------------------------------------------------------------- */
    function initDecodifica() {
        if (!('IntersectionObserver' in window)) return;
        const glifi = '01<>/_-+=*#%&$';
        const vivo = el => [el, ...el.querySelectorAll('*')].some(n => n.matches('button, [aria-live], [role="status"], time') ||
            [...n.attributes].some(a => a.name.startsWith('data-') && !a.name.startsWith('data-i18n') && a.name !== 'data-split'));
        const voci = $$('main .t-meta, .colophon .t-meta').filter(el => {
            if (el.closest('.testata, .indice, .ingresso, [aria-hidden="true"]')) return false;
            const testo = el.textContent.trim();
            return testo.length > 1 && testo.length <= 72 && !vivo(el);
        });
        const corri = (el, ritardo) => {
            const nodi = [];
            const walk = n => n.childNodes.forEach(c => { if (c.nodeType === 3 && c.data.trim()) nodi.push([c, c.data]); else if (c.nodeType === 1) walk(c); });
            walk(el);
            if (!nodi.length) return;
            const durata = 380 + Math.min(420, el.textContent.length * 12);
            const t0 = performance.now() + ritardo;
            const step = now => {
                const p = Math.max(0, Math.min(1, (now - t0) / durata));
                if (calm()) { nodi.forEach(([n, o]) => { n.data = o; }); return; }
                nodi.forEach(([n, o]) => {
                    const fatto = Math.floor(p * o.length);
                    let s = '';
                    for (let i = 0; i < o.length; i++) s += i < fatto || /\s/.test(o[i]) ? o[i] : glifi[(Math.random() * glifi.length) | 0];
                    n.data = s;
                });
                if (p < 1) requestAnimationFrame(step); else nodi.forEach(([n, o]) => { n.data = o; });
            };
            requestAnimationFrame(step);
        };
        let lotto = 0, lottoT = 0;
        const io = new IntersectionObserver(entries => entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            io.unobserve(entry.target);
            if (calm()) return;
            const ora = performance.now();
            if (ora - lottoT > 120) { lotto = 0; lottoT = ora; }
            corri(entry.target, Math.min(6, lotto++) * 70);
        }), { rootMargin: '0px 0px -6% 0px' });
        voci.forEach(el => io.observe(el));
    }

    /* ----------------------------------------------------------------------
       La firma "oakvx" del piede si riempie di cremisi dal basso
       mentre si arriva in fondo alla pagina.
       ---------------------------------------------------------------------- */
    function initRiempi() {
        const firma = $('.colophon__firma');
        if (!firma) return;
        let raf = 0;
        const aggiorna = () => {
            raf = 0;
            if (calm()) { firma.style.removeProperty('--riempi'); return; }
            const r = firma.getBoundingClientRect();
            // la parte bassa delle lettere esce dal piede (overflow: hidden): si parte da lì
            const fondo = Math.min(r.bottom, firma.parentElement.getBoundingClientRect().bottom);
            const resto = Math.max(0, document.documentElement.scrollHeight - innerHeight - scrollY);
            // 0 quando la firma spunta dal basso, 1 a fine pagina
            const prima = innerHeight - r.top;
            const p = prima + resto <= 0 ? 1 : Math.max(0, Math.min(1, prima / (prima + resto)));
            const riempi = (r.bottom - fondo + p * (fondo - r.top)) / r.height;
            firma.style.setProperty('--riempi', (Math.min(1, riempi) * 100).toFixed(2) + '%');
        };
        const chiedi = () => { if (!raf) raf = requestAnimationFrame(aggiorna); };
        quandoVisibile(firma, () => { addEventListener('scroll', chiedi, { passive: true }); chiedi(); }, () => removeEventListener('scroll', chiedi));
        addEventListener('resize', chiedi);
        addEventListener('nero:movimento', chiedi);
    }

    /* ----------------------------------------------------------------------
       La scultura che diventa testo: scorrendo verso i lavori, una pioggia di
       punti (gli stessi della scultura: bianco caldo, qualche cremisi) cade
       dall'alto e si posa sulle lettere di "Quattro progetti.". Legato allo
       scorrimento, quindi reversibile.
       ---------------------------------------------------------------------- */
    function initCondensa() {
        const h = $('.lavori #lavori-titolo, #lavori > header #lavori-titolo') || $('#lavori-titolo');
        if (!h || !h.matches('[data-split]')) return;
        const canvas = document.createElement('canvas');
        canvas.className = 'condensa';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.append(canvas);
        const g = canvas.getContext('2d');
        if (!g) { canvas.remove(); return; }
        let punti = null, campW = 0, raf = 0, visibile = false, t = 0, ultimo = 0, dpr = 1;

        const campiona = () => {
            const rh = h.getBoundingClientRect();
            if (!rh.width) return false;
            const W = Math.ceil(rh.width), H = Math.ceil(rh.height);
            const off = document.createElement('canvas');
            off.width = W; off.height = H;
            const og = off.getContext('2d', { willReadFrequently: true });
            og.fillStyle = '#fff';
            og.textBaseline = 'alphabetic';
            $$('.parola > span', h).forEach(sp => {
                const cs = getComputedStyle(sp);
                const size = parseFloat(cs.fontSize);
                og.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
                const r = sp.getBoundingClientRect();
                const m = og.measureText(sp.textContent);
                const asc = m.fontBoundingBoxAscent ?? size * .95, desc = m.fontBoundingBoxDescent ?? size * .25;
                const lh = parseFloat(cs.lineHeight) || size;
                // la riga di base, come la mette il browser: mezza interlinea sopra
                const base = r.top - rh.top + (lh - (asc + desc)) / 2 + asc;
                og.fillText(sp.textContent, r.left - rh.left, base);
            });
            const px = og.getImageData(0, 0, W, H).data;
            const pieni = [];
            const passo = innerWidth < 700 ? 2 : 3;
            for (let y = 0; y < H; y += passo) for (let x = 0; x < W; x += passo) if (px[(y * W + x) * 4 + 3] > 120) pieni.push([x, y]);
            const quanti = Math.min(pieni.length, innerWidth < 700 ? 1600 : 3200);
            const r = rng(31);
            punti = [];
            for (let i = 0; i < quanti; i++) {
                const p = pieni[(r() * pieni.length) | 0];
                punti.push({
                    tx: p[0] + r() * passo, ty: p[1] + r() * passo,
                    // partenza: in alto, sparsi, come pulviscolo che si stacca dalla scultura
                    sx: (r() - .5) * innerWidth * 1.1 + innerWidth / 2, sy: -innerHeight * (.05 + r() * .7),
                    d: r(), a: r() * Math.PI * 2, rosso: r() > .962, l: .55 + r() * .45, z: .7 + r() * .9,
                });
            }
            campW = innerWidth;
            return true;
        };
        // stesso generatore deterministico della scultura: ogni visita, la stessa pioggia
        function rng(seme) {
            let s = seme >>> 0;
            return () => { s = (s + 0x6D2B79F5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
        }
        const misura = () => {
            dpr = Math.min(2, devicePixelRatio || 1);
            canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        const avanzamento = () => {
            const v = inVista(h.getBoundingClientRect());
            return Math.max(0, Math.min(1, (v.H * 1.02 - v.top) / (v.H * .62)));
        };
        const spento = () => {
            canvas.style.opacity = '0';
            h.classList.remove('condensa-attivo');
            h.style.removeProperty('--condensa');
        };
        const disegna = now => {
            raf = 0;
            if (calm() || !visibile) { spento(); return; }
            t += Math.min(.05, (now - (ultimo || now)) / 1000); ultimo = now;
            if (!punti || campW !== innerWidth) { if (!campiona()) return; }
            const p = avanzamento();
            const rh = h.getBoundingClientRect();
            g.clearRect(0, 0, innerWidth, innerHeight);
            if (p <= 0 || p >= 1) {
                // a fine corsa resta il testo vero; prima di cominciare, niente
                canvas.style.opacity = '0';
                h.classList.toggle('condensa-attivo', p <= 0);
                h.style.setProperty('--condensa', p >= 1 ? '1' : '0');
                return;
            }
            h.classList.add('condensa-attivo');
            // il testo vero compare solo negli ultimi istanti, sotto ai punti che si posano
            const vero = Math.max(0, Math.min(1, (p - .86) / .14));
            h.style.setProperty('--condensa', (vero * vero).toFixed(3));
            canvas.style.opacity = '1';
            const sbiadisci = 1 - vero;
            for (const q of punti) {
                const k0 = Math.max(0, Math.min(1, (p - q.d * .35) / .65));
                const k = 1 - Math.pow(1 - k0, 3);
                const arco = Math.sin(Math.PI * k);
                const x = q.sx + (rh.left + q.tx - q.sx) * k + Math.sin(t * .9 + q.a) * arco * 26 * q.z;
                const y = q.sy + (rh.top + q.ty - q.sy) * k + Math.cos(t * .7 + q.a * 1.3) * arco * 18 * q.z;
                const al = Math.min(1, k0 * 6) * sbiadisci * q.l;
                if (al < .02) continue;
                g.fillStyle = q.rosso ? `rgba(200,16,53,${al})` : `rgba(232,230,225,${al})`;
                const lato = (1.1 + arco * 1.2) * q.z;
                g.fillRect(x - lato / 2, y - lato / 2, lato, lato);
            }
            raf = requestAnimationFrame(disegna);
        };
        const chiedi = () => { if (!raf && visibile && !calm()) raf = requestAnimationFrame(disegna); };
        misura();
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(([en]) => { visibile = en.isIntersecting; if (visibile) chiedi(); else if (!calm()) { const fatto = avanzamento() >= 1; h.classList.toggle('condensa-attivo', !fatto); h.style.setProperty('--condensa', fatto ? '1' : '0'); canvas.style.opacity = '0'; } },
                { rootMargin: '0px 0px 25% 0px' }).observe(h);
        } else return;
        addEventListener('scroll', chiedi, { passive: true });
        addEventListener('resize', () => { misura(); punti = null; chiedi(); });
        document.fonts?.ready.then(() => { punti = null; chiedi(); });
        addEventListener('nero:movimento', () => { if (calm()) spento(); else chiedi(); });
    }

    /* ----------------------------------------------------------------------
       Inchiostro cremisi al clic: una goccia si allarga e per un attimo
       deforma quello che c'è sotto (backdrop-filter con una mappa di
       spostamento ad anello), poi si richiude.
       ---------------------------------------------------------------------- */
    function initInchiostro() {
        if (document.querySelector('.pagina--magazzino')) return;
        const deforma = CSS.supports?.('backdrop-filter', 'url(#x)');
        let mappa = '';
        const creaMappa = () => {
            const N = 128, c = document.createElement('canvas');
            c.width = c.height = N;
            const g = c.getContext('2d');
            if (!g) return '';
            const img = g.createImageData(N, N);
            for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
                const dx = (x + .5) / N * 2 - 1, dy = (y + .5) / N * 2 - 1, r = Math.hypot(dx, dy);
                // un anello: spinge verso fuori sul bordo esterno, verso dentro su quello interno
                const a = r >= 1 ? 0 : Math.sin(Math.PI * r) * Math.pow(r, 1.5);
                const i = (y * N + x) * 4;
                img.data[i] = 128 + 127 * a * (dx / (r || 1));
                img.data[i + 1] = 128 + 127 * a * (dy / (r || 1));
                img.data[i + 2] = 128; img.data[i + 3] = 255;
            }
            g.putImageData(img, 0, 0);
            return c.toDataURL();
        };
        const NS = 'http://www.w3.org/2000/svg';
        let svg = null, n = 0;
        const filtro = () => {
            if (!svg) {
                svg = document.createElementNS(NS, 'svg');
                svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
                svg.style.position = 'absolute';
                document.body.append(svg);
            }
            const id = 'inchiostro-' + (++n);
            const f = document.createElementNS(NS, 'filter');
            f.id = id;
            ['x', 'y'].forEach(k => f.setAttribute(k, '0'));
            ['width', 'height'].forEach(k => f.setAttribute(k, '1'));
            f.setAttribute('color-interpolation-filters', 'sRGB');
            f.setAttribute('primitiveUnits', 'objectBoundingBox');
            const im = document.createElementNS(NS, 'feImage');
            im.setAttribute('href', mappa);
            im.setAttribute('preserveAspectRatio', 'none');
            ['x', 'y'].forEach(k => im.setAttribute(k, '0'));
            ['width', 'height'].forEach(k => im.setAttribute(k, '1'));
            im.setAttribute('result', 'm');
            const d = document.createElementNS(NS, 'feDisplacementMap');
            d.setAttribute('in', 'SourceGraphic'); d.setAttribute('in2', 'm');
            d.setAttribute('xChannelSelector', 'R'); d.setAttribute('yChannelSelector', 'G');
            d.setAttribute('scale', '0');
            f.append(im, d);
            svg.append(f);
            return { id, f, d };
        };
        addEventListener('pointerdown', e => {
            if (calm() || e.button !== 0 || !e.isPrimary) return;
            if (e.target.closest('input, textarea, select, [contenteditable], .sparo, .ingresso, [data-tieni], .apertura')) return;
            const goccia = document.createElement('div');
            goccia.className = 'inchiostro';
            goccia.setAttribute('aria-hidden', 'true');
            goccia.style.left = e.clientX + 'px';
            goccia.style.top = e.clientY + 'px';
            let fx = null;
            if (deforma) {
                if (!mappa) mappa = creaMappa();
                if (mappa) { fx = filtro(); goccia.style.backdropFilter = `url(#${fx.id})`; goccia.style.webkitBackdropFilter = `url(#${fx.id})`; }
            }
            document.body.append(goccia);
            const t0 = performance.now(), durata = 900;
            const step = now => {
                const p = Math.min(1, (now - t0) / durata);
                const k = 1 - Math.pow(1 - p, 3);
                goccia.style.setProperty('--k', k.toFixed(4));
                // forza dello spostamento, in frazione del riquadro (primitiveUnits = objectBoundingBox)
                if (fx) fx.d.setAttribute('scale', (Math.sin(Math.PI * Math.min(1, p * 1.15)) * .09 * (1 - p * .6)).toFixed(4));
                if (p < 1) requestAnimationFrame(step);
                else { goccia.remove(); fx?.f.remove(); }
            };
            requestAnimationFrame(step);
        }, { passive: true });
    }

    /* ----------------------------------------------------------------------
       Torcia segreta: tenendo premuto Alt il cursore diventa una torcia che
       mostra cosa c'è dietro la pagina: la griglia, le misure vere degli
       elementi e qualche nota a margine. Non è movimento, quindi resta
       disponibile anche con le animazioni ferme.
       ---------------------------------------------------------------------- */
    function initTorcia() {
        if (!finePointer.matches) return;
        const NOTE = {
            it: [
                ['.apertura__titolo', 'Archivo al 62% di larghezza. Al 125% non ci stava.'],
                ['[data-campo]', 'Punti in WebGL, senza librerie. Tienila premuta.'],
                ['.nastro', 'Si inclina con la velocità di scorrimento.'],
                ['.sezione-titolo', 'Fraunces, asse SOFT a 50: morbido, ma non troppo.'],
                ['.lavori__elenco', 'Un solo colore d’accento. Questo.'],
                ['main .t-meta', 'Cascadia Code: il font del terminale, qui solo per date e numeri.'],
                ['.colophon__firma', 'Il nero non è #000. È #050505.'],
            ],
            en: [
                ['.apertura__titolo', 'Archivo at 62% width. At 125% it didn’t fit.'],
                ['[data-campo]', 'WebGL points, no libraries. Press and hold it.'],
                ['.nastro', 'It leans with your scrolling speed.'],
                ['.sezione-titolo', 'Fraunces, SOFT axis at 50: soft, but not too soft.'],
                ['.lavori__elenco', 'One accent colour. This one.'],
                ['main .t-meta', 'Cascadia Code: the terminal font, here only for dates and numbers.'],
                ['.colophon__firma', 'The black isn’t #000. It’s #050505.'],
            ],
        }[lang];
        const strato = document.createElement('div');
        strato.className = 'torcia';
        strato.setAttribute('aria-hidden', 'true');
        strato.innerHTML = '<div class="torcia__griglia">' + '<i></i>'.repeat(12) + '</div><div class="torcia__segni"></div>';
        document.body.append(strato);
        const segni = $('.torcia__segni', strato);
        let attiva = false, raf = 0, mx = innerWidth / 2, my = innerHeight / 2;

        const px = v => Math.round(parseFloat(v));
        const etichetta = el => {
            const cs = getComputedStyle(el);
            const nome = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList[0] ? '.' + el.classList[0] : '');
            if (el.tagName === 'IMG') return `${nome} · ${el.naturalWidth}×${el.naturalHeight} · ${(el.currentSrc || el.src).split('.').pop().split('?')[0]}`;
            if (el.matches('section, footer')) return `${nome} · padding ${px(cs.paddingTop)}px`;
            const fam = cs.fontFamily.split(',')[0].replace(/"/g, '').replace('Nero ', '');
            const lh = cs.lineHeight === 'normal' ? 'normal' : (parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)).toFixed(2);
            return `${nome} · ${fam} ${cs.fontWeight}${cs.fontStyle === 'italic' ? ' it' : ''} · ${px(cs.fontSize)}px/${lh}`;
        };
        const disegna = () => {
            raf = 0;
            if (!attiva) return;
            strato.style.setProperty('--tx', mx + 'px');
            strato.style.setProperty('--ty', my + 'px');
            const H = innerHeight;
            let html = '';
            $$('main h1, main h2, main h3, main img, main p, main section, .colophon h2, .colophon__firma, .apertura__titolo').forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.bottom < -40 || r.top > H + 40 || r.width < 8 || r.height < 8) return;
                // solo quello che sta vicino alla torcia, così le etichette non si accavallano
                const vicino = mx > r.left - 260 && mx < r.right + 260 && my > r.top - 260 && my < r.bottom + 260;
                if (!vicino) return;
                html += `<div class="torcia__box${el.matches('section, footer') ? ' torcia__box--sezione' : ''}" style="left:${r.left.toFixed(0)}px;top:${r.top.toFixed(0)}px;width:${r.width.toFixed(0)}px;height:${r.height.toFixed(0)}px"><span>${etichetta(el).replace(/</g, '&lt;')}</span></div>`;
            });
            const usate = new Set();
            NOTE.forEach(([sel, testo], i) => {
                const el = $$(sel).find(x => { const r = x.getBoundingClientRect(); return r.bottom > 0 && r.top < H && r.width > 0; });
                if (!el || usate.has(el)) return;
                usate.add(el);
                const r = el.getBoundingClientRect();
                const x = Math.min(innerWidth - 300, Math.max(16, r.left + Math.min(r.width * .55, 420)));
                const y = Math.max(16, Math.min(H - 60, r.top - 14));
                html += `<p class="torcia__nota" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--g:${(i % 2 ? 1.5 : -2)}deg">${testo}</p>`;
            });
            segni.innerHTML = html;
        };
        const chiedi = () => { if (!raf) raf = requestAnimationFrame(disegna); };
        const accendi = on => {
            if (attiva === on) return;
            attiva = on;
            strato.classList.toggle('accesa', on);
            root.classList.toggle('torcia-accesa', on);
            if (on) chiedi(); else segni.innerHTML = '';
        };
        addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; if (attiva) chiedi(); }, { passive: true });
        addEventListener('scroll', () => { if (attiva) chiedi(); }, { passive: true });
        addEventListener('keydown', e => {
            if (e.key !== 'Alt' || e.repeat) return;
            // Alt da solo: niente menu del browser, si accende la torcia
            e.preventDefault();
            accendi(true);
        });
        addEventListener('keyup', e => { if (e.key === 'Alt') { e.preventDefault(); accendi(false); } });
        addEventListener('blur', () => accendi(false));
        document.addEventListener('visibilitychange', () => { if (document.hidden) accendi(false); });
        // con Alt premuto, un clic non deve aprire il link (Alt+clic scarica i file)
        addEventListener('pointerdown', e => { if (attiva && !e.altKey) accendi(false); }, true);
    }

    /* ----------------------------------------------------------------------
       Bottoni magnetici: l'email e i comandi principali si lasciano tirare
       dal cursore quando gli passa vicino, poi tornano a posto con un rimbalzo.
       ---------------------------------------------------------------------- */
    function initMagneti() {
        if (!finePointer.matches) return;
        const voci = $$('.colophon__email, .colophon__azioni > a, .colophon__azioni > button, .testata__magazzino, .scrivimi__elenco a, .lingue a');
        if (!voci.length) return;
        const stato = new Map(voci.map(el => [el, { x: 0, y: 0 }]));
        let raf = 0, mx = -1e4, my = -1e4;
        const aggiorna = () => {
            raf = 0;
            stato.forEach((s, el) => {
                const r = el.getBoundingClientRect();
                const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
                const campo = Math.max(r.width, r.height) * .5 + 46;
                const dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy);
                // la forza cresce avvicinandosi, ma non oltre una dozzina di pixel
                const f = calm() || d > campo ? 0 : (1 - d / campo) * .38;
                const x = Math.max(-14, Math.min(14, dx * f)), y = Math.max(-10, Math.min(10, dy * f));
                if (Math.abs(x - s.x) + Math.abs(y - s.y) < .2) return;
                s.x = x; s.y = y;
                el.classList.toggle('magnete', f > 0);
                el.style.translate = f > 0 ? `${x.toFixed(1)}px ${y.toFixed(1)}px` : '';
            });
        };
        addEventListener('pointermove', e => {
            if (e.pointerType !== 'mouse') return;
            mx = e.clientX; my = e.clientY;
            if (!raf) raf = requestAnimationFrame(aggiorna);
        }, { passive: true });
        document.addEventListener('pointerleave', () => { mx = my = -1e4; if (!raf) raf = requestAnimationFrame(aggiorna); });
        addEventListener('nero:movimento', () => { if (calm()) stato.forEach((s, el) => { s.x = s.y = 0; el.style.translate = ''; el.classList.remove('magnete'); }); });
    }

    /* ----------------------------------------------------------------------
       Mascotte del piede: un gatto nero, un corvo e una paperella di gomma,
       disegnati a tratto come la firma. Sono fatti di pezzi montati su perni:
       gli occhi seguono il cursore, la testa si gira, coda e testa si possono
       trascinare e tornano a posto a molla. Con le animazioni ferme restano
       disegni fermi.
       ---------------------------------------------------------------------- */
    const MASCOTTE = {
        gatto: {
            box: '0 0 150 160',
            svg: `
<defs>
  <radialGradient id="mg-g-corpo" cx="52%" cy="35%" r="70%"><stop offset="0" stop-color="#2f2a33"/><stop offset=".55" stop-color="#141216"/><stop offset="1" stop-color="#060507"/></radialGradient>
  <radialGradient id="mg-g-testa" cx="45%" cy="30%" r="75%"><stop offset="0" stop-color="#34303a"/><stop offset=".6" stop-color="#151317"/><stop offset="1" stop-color="#070608"/></radialGradient>
  <linearGradient id="mg-g-coda" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#0a090b"/><stop offset=".7" stop-color="#1d1a20"/><stop offset="1" stop-color="#2b2730"/></linearGradient>
  <linearGradient id="mg-g-orecchio" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7a4450"/><stop offset="1" stop-color="#2a1519"/></linearGradient>
  <radialGradient id="mg-g-iride" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#fbe27a"/><stop offset=".55" stop-color="#d9ad2b"/><stop offset="1" stop-color="#6e8a1c"/></radialGradient>
  <filter id="mg-g-ombra" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>
</defs>
<ellipse cx="80" cy="153" rx="42" ry="5" fill="#000" opacity=".7" filter="url(#mg-g-ombra)"/>
<g data-parte="coda" data-perno="104 146" data-molla="38 .18" data-limiti="-28 36" data-trascina>
  <path d="M100 150c18 4 34-4 36-20 2-12-4-20 2-32 3-6 9-8 12-6-2 4-6 6-8 12-4 10 4 20-2 34-6 12-22 18-40 14z" fill="url(#mg-g-coda)" stroke="#5a5363" stroke-width=".7" stroke-opacity=".7"/>
  <path d="M136 112c-2 6 0 12-1 18M141 98c-2 4-3 8-3 12" fill="none" stroke="#3d3844" stroke-width=".6" stroke-linecap="round"/>
</g>
<path d="M44 152c-6-22-4-46 8-60 6-7 14-10 24-10h4c10 0 18 3 24 10 12 14 14 38 8 60z" fill="url(#mg-g-corpo)" stroke="#5a5363" stroke-width=".8" stroke-opacity=".75"/>
<path d="M66 98c4 10 4 22 12 32 8-10 8-22 12-32-6 4-18 4-24 0z" fill="#25212a" opacity=".85"/>
<path d="M70 104l2 6M76 106l1 7M82 106l-1 7M88 104l-2 6M73 116l2 5M83 116l-2 5" fill="none" stroke="#3f3a47" stroke-width=".6" stroke-linecap="round"/>
<path d="M56 151c0-14 2-26 7-35h11c2 10 2 24 0 35z" fill="#121014" stroke="#4a4452" stroke-width=".6" stroke-opacity=".6"/>
<path d="M85 151c-2-11-2-25 0-35h11c5 9 7 21 7 35z" fill="#121014" stroke="#4a4452" stroke-width=".6" stroke-opacity=".6"/>
<ellipse cx="65" cy="150" rx="10" ry="4" fill="#19161b"/><ellipse cx="94" cy="150" rx="10" ry="4" fill="#19161b"/>
<path d="M60 150v-2M65 151v-2M70 150v-2M89 150v-2M94 151v-2M99 150v-2" stroke="#3a3540" stroke-width=".6" stroke-linecap="round"/>
<g data-parte="testa" data-perno="77 90" data-molla="60 .2" data-limiti="-20 20" data-guarda="1 0" data-trascina>
  <path d="M53 62c-1-12 0-24 3-32 6 4 13 10 18 16z" fill="url(#mg-g-testa)" stroke="#5a5363" stroke-width=".7" stroke-opacity=".7"/>
  <path d="M101 62c1-12 0-24-3-32-6 4-13 10-18 16z" fill="url(#mg-g-testa)" stroke="#5a5363" stroke-width=".7" stroke-opacity=".7"/>
  <path d="M57.5 55c0-7 1-14 2-19 4 3 8 7 11 11z" fill="url(#mg-g-orecchio)"/>
  <path d="M96.5 55c0-7-1-14-2-19-4 3-8 7-11 11z" fill="url(#mg-g-orecchio)"/>
  <path d="M60 40l3 6M94 40l-3 6" stroke="#b9a7ad" stroke-width=".4" stroke-opacity=".6"/>
  <path d="M50 72c0-16 12-28 27-28s27 12 27 28c0 13-11 24-27 24S50 85 50 72z" fill="url(#mg-g-testa)" stroke="#5a5363" stroke-width=".8" stroke-opacity=".75"/>
  <path d="M51 74l-5 4 6 .5M51.5 79l-4 3.5 5.5-.5M103 74l5 4-6 .5M102.5 79l4 3.5-5.5-.5" fill="#100e12"/>
  <ellipse cx="72" cy="53" rx="12" ry="4.5" fill="#fff" opacity=".05"/>
  <ellipse cx="77" cy="83" rx="10.5" ry="7" fill="#1e1b21"/>
  <g data-occhio="66 70 1.8"><ellipse cx="66" cy="70" rx="6.2" ry="5.6" fill="url(#mg-g-iride)" stroke="#000" stroke-width=".7"/><g class="m-pupilla"><ellipse cx="66" cy="70" rx="1.4" ry="4.6" fill="#050505"/><circle cx="67.8" cy="67.9" r="1.1" fill="#fff" opacity=".9"/></g></g>
  <g data-occhio="88 70 1.8"><ellipse cx="88" cy="70" rx="6.2" ry="5.6" fill="url(#mg-g-iride)" stroke="#000" stroke-width=".7"/><g class="m-pupilla"><ellipse cx="88" cy="70" rx="1.4" ry="4.6" fill="#050505"/><circle cx="89.8" cy="67.9" r="1.1" fill="#fff" opacity=".9"/></g></g>
  <g class="m-palpebre"><ellipse cx="66" cy="70" rx="7.2" ry="6.6" fill="#18151b"/><ellipse cx="88" cy="70" rx="7.2" ry="6.6" fill="#18151b"/><path d="M59 71c3 3 11 3 14 0M81 71c3 3 11 3 14 0" fill="none" stroke="#6a6274" stroke-width=".9" stroke-linecap="round"/></g>
  <path d="M73.6 79h6.8c0 1.6-1.8 3.4-3.4 3.4s-3.4-1.8-3.4-3.4z" fill="#8c4b58"/>
  <path d="M75.3 79.6h1.6" stroke="#c98a95" stroke-width=".5" stroke-linecap="round"/>
  <path d="M77 82.5v1.2M77 83.7c-1 2.6-4.6 3.4-6.6 1.8M77 83.7c1 2.6 4.6 3.4 6.6 1.8" fill="none" stroke="#5a5363" stroke-width=".8" stroke-linecap="round"/>
  <path d="M67 82l-23-4M67 85l-22 1.5M67 88l-19 6M87 82l23-4M87 85l22 1.5M87 88l19 6" fill="none" stroke="#e8e2dc" stroke-width=".5" stroke-opacity=".6" stroke-linecap="round"/>
</g>
<g class="m-zeta" aria-hidden="true"><text x="104" y="40">z</text><text x="114" y="26">z</text><text x="124" y="12">z</text></g>`,
        },
        corvo: {
            box: '0 0 150 140',
            svg: `
<defs>
  <radialGradient id="mg-c-corpo" cx="40%" cy="25%" r="80%"><stop offset="0" stop-color="#2a3354"/><stop offset=".45" stop-color="#10131f"/><stop offset="1" stop-color="#040405"/></radialGradient>
  <linearGradient id="mg-c-ala" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#232a48"/><stop offset=".5" stop-color="#0e1019"/><stop offset="1" stop-color="#050507"/></linearGradient>
  <radialGradient id="mg-c-testa" cx="45%" cy="30%" r="70%"><stop offset="0" stop-color="#303a60"/><stop offset=".55" stop-color="#11141f"/><stop offset="1" stop-color="#050506"/></radialGradient>
  <linearGradient id="mg-c-piume" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a1f33"/><stop offset="1" stop-color="#050608"/></linearGradient>
  <linearGradient id="mg-c-becco" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4a52"/><stop offset=".6" stop-color="#1f1f24"/><stop offset="1" stop-color="#0d0d10"/></linearGradient>
  <filter id="mg-c-ombra" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="2"/></filter>
</defs>
<ellipse cx="82" cy="124" rx="30" ry="3.5" fill="#000" opacity=".7" filter="url(#mg-c-ombra)"/>
<g data-parte="coda" data-perno="118 90" data-molla="45 .16" data-limiti="-18 26" data-trascina>
  <path d="M110 80c14 4 26 11 38 20-3 1-5 2-6 4 2 2 2 4 1 6-13-4-25-10-35-19z" fill="url(#mg-c-piume)" stroke="#3a4570" stroke-width=".6" stroke-opacity=".7"/>
  <path d="M116 86l27 15M114 90l25 15M120 84l24 12" fill="none" stroke="#2c3556" stroke-width=".6" stroke-linecap="round"/>
</g>
<path d="M74 98l-2 24M90 98l2 24" stroke="#2c2c31" stroke-width="2.4" stroke-linecap="round"/>
<path d="M74 104l-.4 3M73.4 110l-.3 3M90.2 104l.4 3M90.7 110l.3 3" stroke="#45454c" stroke-width=".6" stroke-linecap="round"/>
<path d="M65 122h13M67 122l-4-2.5M78 122l3-2M86 122h13M97 122l4-2.5M86 122l-3-2" fill="none" stroke="#2c2c31" stroke-width="1.6" stroke-linecap="round"/>
<path d="M40 72c0-18 18-28 40-24 22 4 36 18 38 36-10 12-38 18-58 10-13-5-20-12-20-22z" fill="url(#mg-c-corpo)" stroke="#3a4570" stroke-width=".8" stroke-opacity=".8"/>
<path d="M58 55c14-6 31-4 43 4-13-2-27-2-43-4z" fill="#5b6cb8" opacity=".35"/>
<path d="M57 66c18-8 42-2 57 18-8 6-22 10-36 8-14-2-23-12-21-26z" fill="url(#mg-c-ala)" stroke="#3a4570" stroke-width=".7" stroke-opacity=".8"/>
<path d="M68 72c11 2 23 8 31 14M64 78c10 4 21 8 29 10M76 68c10 2 21 6 29 12M86 92l6-4M80 93l5-4M92 90l6-4" fill="none" stroke="#3b4672" stroke-width=".65" stroke-linecap="round" stroke-opacity=".85"/>
<path d="M62 64c12-5 26-4 38 3" fill="none" stroke="#7d8fd8" stroke-width=".6" stroke-opacity=".35" stroke-linecap="round"/>
<g data-parte="testa" data-perno="56 62" data-molla="70 .22" data-limiti="-24 24" data-guarda=".25 -1.2" data-trascina>
  <path d="M34 50c0-12 10-21 22-20 12 1 18 11 16 22-2 9-10 15-20 15-11 0-18-7-18-17z" fill="url(#mg-c-testa)" stroke="#3a4570" stroke-width=".8" stroke-opacity=".8"/>
  <path d="M40 60c4 6 10 9 18 8l-3 4 6-1-2 4c-8 1-16-4-19-11z" fill="#161b2d" opacity=".55"/>
  <path d="M38 43c-11 0-23 3-31 9 9 1 21 1 31-1z" fill="url(#mg-c-becco)"/>
  <path d="M38 51c-10 1-21 1-31 1 8 3 19 5 30 4z" fill="#1c1c21"/>
  <path d="M11 50.5c8-3 17-4.5 26-4.5" fill="none" stroke="#fff" stroke-width=".6" stroke-opacity=".28" stroke-linecap="round"/>
  <path d="M37 42c3-2.6 7-3 10-1" fill="none" stroke="#2c3556" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M52 34c6-1 11 2 14 6" fill="none" stroke="#7d8fd8" stroke-width=".6" stroke-opacity=".4" stroke-linecap="round"/>
  <g data-occhio="49 45 1.4"><circle cx="49" cy="45" r="4" fill="#1a110c" stroke="#2c3556" stroke-width=".8"/><g class="m-pupilla"><circle cx="49" cy="45" r="2.4" fill="#000"/><circle cx="50.3" cy="43.8" r=".95" fill="#fff"/></g></g>
  <g class="m-palpebre"><circle cx="49" cy="45" r="4.8" fill="#151826"/><path d="M44.5 45.5c3 2 6 2 9 0" fill="none" stroke="#3a4570" stroke-width=".9" stroke-linecap="round"/></g>
</g>`,
        },
        paperella: {
            box: '0 0 140 130',
            svg: `
<defs>
  <radialGradient id="mg-p-corpo" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#fff1a0"/><stop offset=".45" stop-color="#ffd12e"/><stop offset="1" stop-color="#df9300"/></radialGradient>
  <radialGradient id="mg-p-testa" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff6c4"/><stop offset=".45" stop-color="#ffd431"/><stop offset="1" stop-color="#e09a00"/></radialGradient>
  <linearGradient id="mg-p-ala" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset="1" stop-color="#e3a000"/></linearGradient>
  <linearGradient id="mg-p-becco" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffa64a"/><stop offset="1" stop-color="#e8590c"/></linearGradient>
  <radialGradient id="mg-p-acqua" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7fb3d9" stop-opacity=".5"/><stop offset="1" stop-color="#7fb3d9" stop-opacity="0"/></radialGradient>
  <linearGradient id="mg-p-riflesso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf2a" stop-opacity=".35"/><stop offset="1" stop-color="#ffcf2a" stop-opacity="0"/></linearGradient>
</defs>
<ellipse cx="72" cy="117" rx="58" ry="7" fill="url(#mg-p-acqua)"/>
<path d="M36 116c10 8 60 8 74 0" fill="none" stroke="url(#mg-p-riflesso)" stroke-width="5" stroke-linecap="round"/>
<g class="m-galleggia">
  <path d="M110 80c4-6 10-12 18-16-1 8-3 15-6 20z" fill="url(#mg-p-corpo)"/>
  <path d="M30 88c0-14 16-18 34-14l32-6c14-2 22 8 20 22-2 18-22 26-46 26-24 0-40-10-40-28z" fill="url(#mg-p-corpo)"/>
  <path d="M32 96c6 14 22 20 40 20 22 0 40-8 44-24-6 14-24 20-44 20-18 0-32-6-40-16z" fill="#b86f00" opacity=".35"/>
  <path d="M62 90c8-9 26-9 32 4-9 8-24 8-32-4z" fill="url(#mg-p-ala)" stroke="#c98600" stroke-width=".6" stroke-opacity=".6"/>
  <path d="M66 90c6-4 16-4 22 1" fill="none" stroke="#fff" stroke-width=".8" stroke-opacity=".35" stroke-linecap="round"/>
  <ellipse cx="48" cy="84" rx="10" ry="3.6" fill="#fff" opacity=".45" transform="rotate(-12 48 84)"/>
  <ellipse cx="100" cy="80" rx="5" ry="2" fill="#fff" opacity=".3" transform="rotate(-20 100 80)"/>
  <g data-parte="testa" data-perno="56 76" data-molla="55 .18" data-limiti="-18 18" data-guarda=".2 -1" data-trascina>
    <circle cx="52" cy="52" r="21" fill="url(#mg-p-testa)"/>
    <ellipse cx="44" cy="40" rx="6.5" ry="3.6" fill="#fff" opacity=".7" transform="rotate(-25 44 40)"/>
    <ellipse cx="59" cy="60" rx="5" ry="3" fill="#ff8a3d" opacity=".3"/>
    <path d="M34 51c-9-2-16 0-17 5 5 2 13 1 19-1z" fill="url(#mg-p-becco)"/>
    <path d="M34 57c-6 1-12 2-15 1 3 4 10 5 16 2z" fill="#d24a0f"/>
    <path d="M21 54.5c4-1.6 8-1.8 11-1.2" fill="none" stroke="#fff" stroke-width=".7" stroke-opacity=".45" stroke-linecap="round"/>
    <g data-occhio="47 46 1.4"><ellipse cx="47" cy="46" rx="4.4" ry="5" fill="#fff"/><g class="m-pupilla"><circle cx="47" cy="46.4" r="3" fill="#111"/><circle cx="48.1" cy="45.2" r="1" fill="#fff"/></g></g>
    <g class="m-palpebre"><ellipse cx="47" cy="46" rx="5.2" ry="5.8" fill="#ffd22e"/><path d="M42.4 46.8c3 2 6.2 2 9.2 0" fill="none" stroke="#b97a00" stroke-width=".9" stroke-linecap="round"/></g>
  </g>
</g>
<path d="M14 122c10-4 20 4 30 0s20 4 30 0 20 4 30 0 20 4 30 0" fill="none" stroke="#9cc3e0" stroke-opacity=".35" stroke-width="1.2" stroke-linecap="round"/>`,
        },
    };
    const VERSI = {
        it: { gatto: ['Mrrr.', 'Non ora.', 'Miao. Basta così.'], corvo: ['Cra!', 'Cra. Cra.', 'Questo luccica?'], paperella: ['Squeak!', 'Spiegami il bug.', 'Riga per riga.', 'Hai provato a riavviare?'] },
        en: { gatto: ['Mrrr.', 'Not now.', 'Meow. That’s enough.'], corvo: ['Caw!', 'Caw. Caw.', 'Is that shiny?'], paperella: ['Squeak!', 'Explain the bug to me.', 'Line by line.', 'Have you tried restarting?'] },
    }[lang];

    function initMascotte() {
        const firma = $('.colophon__firma');
        if (!firma) return;
        const piede = firma.parentElement;
        const banda = document.createElement('div');
        banda.className = 'mascotte';
        banda.setAttribute('aria-hidden', 'true');
        piede.append(banda);
        const tutte = [];
        let mx = innerWidth / 2, my = innerHeight / 2, fermo = performance.now(), raf = 0, visibile = false;

        Object.entries(MASCOTTE).forEach(([nome, m]) => {
            const box = document.createElement('div');
            box.className = 'mascotta mascotta--' + nome;
            box.innerHTML = `<svg viewBox="${m.box}" xmlns="http://www.w3.org/2000/svg">${m.svg}</svg><span class="mascotta__fumetto"></span>`;
            banda.append(box);
            const svg = $('svg', box);
            const parti = $$('[data-parte]', svg).map(g => {
                const [px, py] = g.dataset.perno.split(' ').map(Number);
                const [k, smorza] = g.dataset.molla.split(' ').map(Number);
                const [min, max] = g.dataset.limiti.split(' ').map(Number);
                g.style.transformOrigin = `${px}px ${py}px`;
                return { g, px, py, k, smorza, min, max, guarda: (g.dataset.guarda || '').split(' ').map(Number), a: 0, v: 0, presa: null };
            });
            const occhi = $$('[data-occhio]', svg).map(g => {
                const [cx, cy, r] = g.dataset.occhio.split(' ').map(Number);
                return { p: $('.m-pupilla', g), cx, cy, r };
            });
            const mascotta = { nome, box, svg, parti, occhi, battito: performance.now() + 1500 + Math.random() * 3000, verso: 0 };
            tutte.push(mascotta);

            // trascinare un pezzo: l'angolo segue il puntatore intorno al perno
            parti.forEach(pt => {
                if (!pt.g.hasAttribute('data-trascina')) return;
                pt.g.addEventListener('pointerdown', e => {
                    if (calm()) return;
                    e.preventDefault(); e.stopPropagation();
                    pt.g.setPointerCapture(e.pointerId);
                    const c = perno(svg, pt);
                    pt.presa = { a0: Math.atan2(e.clientY - c.y, e.clientX - c.x), da: pt.a, mosso: false };
                    box.classList.add('presa');
                    sveglia();
                });
                pt.g.addEventListener('pointermove', e => {
                    if (!pt.presa) return;
                    const c = perno(svg, pt);
                    const d = (Math.atan2(e.clientY - c.y, e.clientX - c.x) - pt.presa.a0) * 180 / Math.PI;
                    const ang = pt.presa.da + ((d + 540) % 360 - 180);
                    if (Math.abs(ang - pt.presa.da) > 2) pt.presa.mosso = true;
                    pt.a = Math.max(pt.min * 1.6, Math.min(pt.max * 1.6, ang));
                    pt.v = 0;
                });
                const lascia = () => { if (!pt.presa) return; const mosso = pt.presa.mosso; pt.presa = null; box.classList.remove('presa'); if (!mosso) parla(mascotta); sveglia(); };
                pt.g.addEventListener('pointerup', lascia);
                pt.g.addEventListener('pointercancel', lascia);
            });
            // un clic sul corpo: la mascotte reagisce e dice qualcosa
            svg.addEventListener('click', e => { if (!e.target.closest('[data-trascina]')) parla(mascotta); });
        });

        function perno(svg, pt) {
            const m = svg.getScreenCTM();
            return m ? { x: m.a * pt.px + m.c * pt.py + m.e, y: m.b * pt.px + m.d * pt.py + m.f } : { x: 0, y: 0 };
        }
        let timerFumetto = 0;
        function parla(m) {
            const frasi = VERSI[m.nome];
            const f = $('.mascotta__fumetto', m.box);
            f.textContent = frasi[m.verso++ % frasi.length];
            m.box.classList.remove('parla', 'scatta'); void m.box.offsetWidth;
            m.box.classList.add('parla', 'scatta');
            clearTimeout(m.timer);
            m.timer = setTimeout(() => m.box.classList.remove('parla'), 1900);
            // un colpo alla testa e alla coda, come uno scatto
            m.parti.forEach(pt => { pt.v += (Math.random() > .5 ? 1 : -1) * (pt.max - pt.min) * 3; });
            fermo = performance.now();
            banda.classList.remove('dorme');
            sveglia();
        }

        let ultimo = performance.now();
        const passo = now => {
            raf = 0;
            const dt = Math.min(.04, (now - ultimo) / 1000); ultimo = now;
            const quiete = calm();
            const dorme = !quiete && now - fermo > 6000;
            banda.classList.toggle('dorme', dorme);
            let attivo = false;
            tutte.forEach(m => {
                // battito di ciglia
                if (!quiete && now > m.battito) { m.box.classList.add('batte'); setTimeout(() => m.box.classList.remove('batte'), 140); m.battito = now + 2200 + Math.random() * 4200; }
                const mat = m.svg.getScreenCTM();
                m.parti.forEach(pt => {
                    if (pt.presa) { attivo = true; return; }
                    let bersaglio = 0;
                    if (!quiete && pt.guarda.length === 2 && mat && !(dorme && m.nome === 'gatto')) {
                        const c = perno(m.svg, pt);
                        // la testa si inclina verso il cursore: [orizzontale, verticale] per ogni mascotte
                        const [gh, gv] = pt.guarda;
                        bersaglio = Math.max(pt.min, Math.min(pt.max, ((mx - c.x) / innerWidth * gh + (my - c.y) / innerHeight * gv) * 40));
                    }
                    if (!quiete && pt.g.dataset.parte === 'coda') bersaglio += Math.sin(now / (dorme ? 1400 : 700) + m.nome.length) * (dorme ? 4 : 9);
                    if (quiete) { pt.a = 0; pt.v = 0; }
                    else {
                        pt.v += ((bersaglio - pt.a) * pt.k - pt.v * pt.k * pt.smorza) * dt;
                        pt.a += pt.v * dt;
                        if (Math.abs(pt.v) > .05 || Math.abs(bersaglio - pt.a) > .05) attivo = true;
                    }
                    pt.g.style.transform = pt.a ? `rotate(${pt.a.toFixed(2)}deg)` : '';
                });
                if (mat) {
                    const inv = mat.inverse();
                    const lx = inv.a * mx + inv.c * my + inv.e, ly = inv.b * mx + inv.d * my + inv.f;
                    m.occhi.forEach(o => {
                        if (quiete) { o.p.removeAttribute('transform'); return; }
                        const dx = lx - o.cx, dy = ly - o.cy, d = Math.hypot(dx, dy) || 1, s = Math.min(1, d / 60) * o.r;
                        o.p.setAttribute('transform', `translate(${(dx / d * s).toFixed(2)} ${(dy / d * s).toFixed(2)})`);
                    });
                }
            });
            // finché sono visibili si continua: la coda ondeggia sempre un po'
            if (visibile && !quiete && !document.hidden) raf = requestAnimationFrame(passo);
            else if (attivo && !quiete) raf = requestAnimationFrame(passo);
        };
        const sveglia = () => { if (!raf) { ultimo = performance.now(); raf = requestAnimationFrame(passo); } };

        // posizione: sedute sulle lettere della firma
        const posa = () => {
            const rp = piede.getBoundingClientRect(), rf = firma.getBoundingClientRect();
            const fs = parseFloat(getComputedStyle(firma).fontSize);
            banda.style.setProperty('--firma-x', (rf.left - rp.left).toFixed(0) + 'px');
            banda.style.setProperty('--firma-y', (rf.top - rp.top).toFixed(0) + 'px');
            banda.style.setProperty('--firma-w', rf.width.toFixed(0) + 'px');
            banda.style.setProperty('--firma-fs', fs.toFixed(1) + 'px');
        };
        posa();
        addEventListener('resize', posa);
        document.fonts?.ready.then(posa);
        addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; fermo = performance.now(); if (visibile) sveglia(); }, { passive: true });
        addEventListener('scroll', () => { fermo = performance.now(); }, { passive: true });
        quandoVisibile(banda, () => { visibile = true; posa(); sveglia(); }, () => { visibile = false; });
        document.addEventListener('visibilitychange', sveglia);
        addEventListener('nero:movimento', () => { banda.classList.remove('dorme'); sveglia(); });
    }

    /* ----------------------------------------------------------------------
       Tavola da disegno (Com'era): il vecchio sito fotografato, da spostare
       trascinando e da ingrandire con ctrl + rotella o con i comandi.
       Tasti: 1 e 2 cambiano tavola, f adatta, 0 scala 1:1, + e − ingrandiscono.
       ---------------------------------------------------------------------- */
    function initTavola() {
        $$('[data-tavola]').forEach(box => {
            const vista = $('[data-tavola-vista]', box), foglio = $('[data-tavola-foglio]', box);
            const tavole = $$('img', foglio), scelte = $$('[data-tavola-n]', box);
            const scalaOut = $('[data-tavola-scala]', box), titolo = $('[data-tavola-titolo]', box), misure = $('[data-tavola-misure]', box);
            let n = 0, s = 1, x = 0, y = 0, presa = null;
            const img = () => tavole[n];
            const dim = () => ({ w: Number(img().getAttribute('width')), h: Number(img().getAttribute('height')) });
            const limita = () => {
                // il foglio non scappa mai del tutto dalla vista
                const { w, h } = dim(), vw = vista.clientWidth, vh = vista.clientHeight, m = 60;
                const fw = w * s, fh = h * s;
                x = fw < vw ? (vw - fw) / 2 : Math.min(m, Math.max(vw - fw - m, x));
                y = fh < vh ? (vh - fh) / 2 : Math.min(m, Math.max(vh - fh - m, y));
            };
            const disegna = () => {
                limita();
                foglio.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${s.toFixed(4)})`;
                scalaOut.value = Math.round(s * 100) + '%';
            };
            const zoom = (k, cx = vista.clientWidth / 2, cy = vista.clientHeight / 2) => {
                const nuova = Math.max(.08, Math.min(3, s * k));
                x = cx - (cx - x) * (nuova / s);
                y = cy - (cy - y) * (nuova / s);
                s = nuova;
                disegna();
            };
            const adatta = () => {
                const { w, h } = dim(), vw = vista.clientWidth, vh = vista.clientHeight;
                // la tavola lunga si adatta in larghezza e parte dall'alto
                s = h / w > 2 ? Math.min(1, (vw - 48) / w) : Math.min((vw - 48) / w, (vh - 48) / h);
                x = (vw - w * s) / 2; y = h / w > 2 ? 24 : (vh - h * s) / 2;
                disegna();
            };
            const unoAUno = () => { const { w } = dim(); s = 1; x = (vista.clientWidth - w) / 2; y = 24; disegna(); };
            const scegli = i => {
                n = Math.max(0, Math.min(tavole.length - 1, i));
                tavole.forEach((t, j) => { t.hidden = j !== n; });
                scelte.forEach((b, j) => b.setAttribute('aria-pressed', String(j === n)));
                const t = img();
                if (titolo) titolo.textContent = (lang === 'en' && t.dataset.titoloEn) || t.dataset.titolo || '';
                if (misure) misure.textContent = `${t.getAttribute('width')} × ${t.getAttribute('height')} px`;
                adatta();
            };
            scelte.forEach((b, i) => b.addEventListener('click', () => scegli(i)));
            $$('[data-zoom]', box).forEach(b => b.addEventListener('click', () => {
                const z = b.dataset.zoom;
                if (z === 'in') zoom(1.25); else if (z === 'out') zoom(1 / 1.25); else if (z === 'fit') adatta(); else unoAUno();
            }));
            vista.addEventListener('pointerdown', e => {
                if (e.button !== 0) return;
                presa = { px: e.clientX, py: e.clientY, x, y };
                vista.setPointerCapture(e.pointerId);
                vista.classList.add('presa');
            });
            vista.addEventListener('pointermove', e => {
                if (!presa) return;
                x = presa.x + e.clientX - presa.px; y = presa.y + e.clientY - presa.py;
                disegna();
            });
            const lascia = () => { presa = null; vista.classList.remove('presa'); };
            vista.addEventListener('pointerup', lascia);
            vista.addEventListener('pointercancel', lascia);
            vista.addEventListener('wheel', e => {
                const r = vista.getBoundingClientRect();
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    zoom(Math.exp(-e.deltaY * .0025), e.clientX - r.left, e.clientY - r.top);
                    return;
                }
                // la rotella sposta il foglio finché c'è strada; poi lascia scorrere la pagina
                const prima = y;
                x -= e.deltaX; y -= e.deltaY;
                disegna();
                if (Math.abs(y - prima) > .5 || e.deltaX) e.preventDefault();
            }, { passive: false });
            vista.addEventListener('keydown', e => {
                const k = e.key.toLowerCase();
                const passo = 60;
                if (k === '1' || k === '2') scegli(Number(k) - 1);
                else if (k === 'f') adatta();
                else if (k === '0') unoAUno();
                else if (k === '+' || k === '=') zoom(1.25);
                else if (k === '-') zoom(1 / 1.25);
                else if (k === 'arrowleft') { x += passo; disegna(); }
                else if (k === 'arrowright') { x -= passo; disegna(); }
                else if (k === 'arrowup') { y += passo; disegna(); }
                else if (k === 'arrowdown') { y -= passo; disegna(); }
                else return;
                e.preventDefault();
            });
            addEventListener('resize', adatta);
            tavole.forEach(t => t.addEventListener('load', () => { if (t === img()) adatta(); }));
            scegli(0);
        });
    }

    function init() {
        initLingue();
        initOra();
        initScorrimento();
        initIndice();
        initMovimento();
        window.OAKVX?.proiettile?.avvia?.();
        initCursore();
        initApertura();
        initRivela();
        initPannelli();
        initParoleScorrevoli();
        initCopia();
        initDecifra();
        initParallasse();
        initTerminale();
        initLyric();
        initFlusso();
        initOrari();
        initLuce();
        initCommitSito();
        initVivi();
        initApi();
        initGelatina();
        initSocial();
        initScorriMorbido();
        initUscita();
        initNastro();
        initRespiro();
        initStira();
        initSciogli();
        initDecodifica();
        initRiempi();
        initCondensa();
        initInchiostro();
        initTorcia();
        initMagneti();
        initMascotte();
        initTavola();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
