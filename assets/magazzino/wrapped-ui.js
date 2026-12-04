/* Wrapped, interfaccia: la scena three.js (onde concentriche viola/pervinca/lime su un piano deformato),
   le schede disegnate su canvas a 1080×1920 e scaricate così come si vedono.
   La logica (zip, statistiche) sta in wrapped.js. Niente rete: tutto resta nel browser. */
import * as THREE from 'three';

const radice = document.querySelector('[data-wrapped]');

const VIOLA = '#6E4BFF', PERVINCA = '#8FB0FF', LIME = '#C8F03C', BIANCO = '#F4F4F4', GRIGIO = '#B9B9E0';
const LATO = [1080, 1920];          // le schede scaricate
const VISTA = [540, 960];           // le schede a schermo (stessa grafica, metà dei pixel)

const TESTI = {
    it: {
        apro: 'Apro lo zip…', conto: 'Conto gli ascolti…', fatto: n => `Fatto: ${n} schede.`,
        vecchio: 'Questo browser non sa decomprimere gli zip da solo. Con un Chrome, Firefox o Safari recente funziona.',
        errori: {
            nonZip: 'Questo non sembra uno zip. Serve quello di Spotify, così come arriva.',
            zip64: 'Lo zip usa un formato che non so leggere. Prova a riscaricarlo da Spotify.',
            metodo: 'Lo zip usa un formato che non so leggere. Prova a riscaricarlo da Spotify.',
            rotto: 'Lo zip sembra rovinato. Prova a riscaricarlo.',
            cifrato: 'Lo zip è protetto da password, quello di Spotify non lo è. Forse è un altro file.',
            vuoto: 'Nello zip non trovo la cronologia degli ascolti (i file StreamingHistory o Streaming_History_Audio).',
            json: 'Un file della cronologia non si legge. Prova a riscaricare lo zip.',
            generico: 'Qualcosa è andato storto aprendo lo zip. Riprova, o prova un altro browser.',
        },
        scarica: 'Scarica', salvo: 'Preparo…',
        tuo: 'IL TUO', wrapped: 'WRAPPED',
        hai: 'QUEST’ANNO HAI ASCOLTATO', minuti: 'MINUTI DI MUSICA',
        giorni: g => g >= 1 ? `Circa ${g} ${g === 1 ? 'giorno intero' : 'giorni interi'}, messi in fila.` : 'Meno di un giorno intero, messo in fila.',
        artista: 'IL TUO ARTISTA N.1', statArtista: (m, a) => `${m} MINUTI · ${a} ASCOLTI`, suo: 'Il pezzo suo che hai messo di più:',
        brani: 'I TUOI CINQUE BRANI', ascolti: n => `${n} ascolti`,
        orario: 'IL TUO ORARIO DI PUNTA', fasce: { notte: 'DI NOTTE', mattina: 'DI MATTINA', pomeriggio: 'DI POMERIGGIO', sera: 'DI SERA' },
        carico: (d, m) => `Il giorno più carico: ${d}, ${m} minuti.`,
        altri: 'GLI ALTRI NUMERI', album: a => `ALBUM PIÙ ASCOLTATO · ${a}`, saltati: 'DEI BRANI SALTATI', nuovi: 'ARTISTI MAI SENTITI PRIMA',
        serie: 'GIORNI DI FILA CON LA MUSICA', attivi: 'GIORNI CON ALMENO UN ASCOLTO', diversi: 'BRANI DIVERSI',
        riepilogo: a => `IL TUO ${a}`, artistiTop: 'ARTISTI TOP', braniTop: 'BRANI TOP', artistiDiversi: 'ARTISTI DIVERSI',
        nomi: ['copertina', 'minuti', 'artista', 'brani', 'orario', 'numeri', 'riepilogo'],
        locale: 'it-IT',
    },
    en: {
        apro: 'Opening the zip…', conto: 'Counting the plays…', fatto: n => `Done: ${n} cards.`,
        vecchio: 'This browser can’t unzip files on its own. A recent Chrome, Firefox or Safari will.',
        errori: {
            nonZip: 'This doesn’t look like a zip. It needs the one Spotify sends, as it arrives.',
            zip64: 'This zip uses a format I can’t read. Try downloading it again from Spotify.',
            metodo: 'This zip uses a format I can’t read. Try downloading it again from Spotify.',
            rotto: 'The zip looks damaged. Try downloading it again.',
            cifrato: 'This zip is password-protected, Spotify’s isn’t. Maybe it’s another file.',
            vuoto: 'I can’t find the listening history in this zip (the StreamingHistory or Streaming_History_Audio files).',
            json: 'One of the history files won’t read. Try downloading the zip again.',
            generico: 'Something went wrong opening the zip. Try again, or try another browser.',
        },
        scarica: 'Download', salvo: 'Preparing…',
        tuo: 'YOUR', wrapped: 'WRAPPED',
        hai: 'THIS YEAR YOU LISTENED TO', minuti: 'MINUTES OF MUSIC',
        giorni: g => g >= 1 ? `About ${g} full ${g === 1 ? 'day' : 'days'}, back to back.` : 'Less than a full day, back to back.',
        artista: 'YOUR NO.1 ARTIST', statArtista: (m, a) => `${m} MINUTES · ${a} PLAYS`, suo: 'Their track you played the most:',
        brani: 'YOUR TOP FIVE TRACKS', ascolti: n => `${n} plays`,
        orario: 'YOUR PEAK HOUR', fasce: { notte: 'AT NIGHT', mattina: 'IN THE MORNING', pomeriggio: 'IN THE AFTERNOON', sera: 'IN THE EVENING' },
        carico: (d, m) => `Your busiest day: ${d}, ${m} minutes.`,
        altri: 'THE OTHER NUMBERS', album: a => `TOP ALBUM · ${a}`, saltati: 'OF TRACKS SKIPPED', nuovi: 'ARTISTS YOU’D NEVER HEARD BEFORE',
        serie: 'DAYS IN A ROW WITH MUSIC', attivi: 'DAYS WITH AT LEAST ONE PLAY', diversi: 'DIFFERENT TRACKS',
        riepilogo: a => `YOUR ${a}`, artistiTop: 'TOP ARTISTS', braniTop: 'TOP TRACKS', artistiDiversi: 'DIFFERENT ARTISTS',
        nomi: ['cover', 'minutes', 'artist', 'tracks', 'peak-hour', 'numbers', 'summary'],
        locale: 'en-US',
    },
};
const lingua = document.documentElement.lang === 'en' ? 'en' : 'it';
const T = TESTI[lingua];
const numero = n => new Intl.NumberFormat(T.locale, { useGrouping: 'always' }).format(n);
const calmo = () => document.documentElement.classList.contains('calm');

/* ------------------------------------------------------------ la scena: onde su un piano */

const CAMPO = /* glsl */`
uniform float uTime, uFreq, uSeed, uAsp, uCentro;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed * 17.0) * 43758.5453); }
float rumore(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float distanza(vec2 p){
    vec2 q = p - vec2(0.0, uCentro);
    float d = length(vec2(q.x * 0.8 / sqrt(max(uAsp, 1.0)), q.y));
    return d + (rumore(p * 1.4 + vec2(uTime * 0.1, -uTime * 0.07)) - 0.5) * 0.16;
}
float onda(vec2 p){ return sin(distanza(p) * uFreq - uTime * 1.1); }
vec2 punto(vec2 xy){ return xy * vec2(uAsp, 1.0) * 2.4; }
`;

const VERTICE = /* glsl */`
${CAMPO}
uniform float uAmp;
varying vec2 vXY;
void main(){
    vXY = position.xy;
    vec3 pos = position;
    vec2 p = punto(position.xy);
    pos.z += onda(p) * uAmp * smoothstep(0.1, 0.8, abs(p.y - uCentro));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}`;

const FRAMMENTO = /* glsl */`
${CAMPO}
uniform vec3 uA, uB, uC;
uniform float uBuio;
varying vec2 vXY;
void main(){
    vec2 p = punto(vXY);
    float w = onda(p);
    float cresta = smoothstep(0.45, 1.0, w);
    float alone = smoothstep(0.0, 1.0, w) * 0.18;
    vec3 col = mix(uA, uB, smoothstep(0.15, 0.6, cresta));
    col = mix(col, uC, smoothstep(0.82, 1.0, cresta));
    float d = length(p - vec2(0.0, uCentro));
    float buio = smoothstep(uBuio, uBuio + 0.22, abs(p.y - uCentro)) * smoothstep(uBuio * 0.8, uBuio * 1.6, d);
    float lati = exp(-pow(p.x / max(uAsp * 1.6, 0.9), 2.0) * 1.2);
    float lontano = 1.0 - smoothstep(1.0, 1.6, d) * 0.6;
    col *= (cresta * 1.3 + alone) * buio * lati * lontano;
    col += (h(gl_FragCoord.xy * 0.37 + fract(uTime)) - 0.5) * 0.035;
    gl_FragColor = vec4(max(col, 0.0), 1.0);
}`;

/** Un motore three.js: un piano suddiviso, deformato e colorato dallo shader. */
function motore(canvas, { ratio = 1 } = {}) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(ratio);
    renderer.setClearColor(0x000000, 1);
    const scena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
    camera.position.set(0, 0, 4);
    const uniforms = {
        uTime: { value: 0 }, uFreq: { value: 30 }, uSeed: { value: 0 }, uAsp: { value: 1 }, uCentro: { value: 0 },
        uAmp: { value: 0.12 }, uBuio: { value: 0.32 },
        uA: { value: new THREE.Color(VIOLA) }, uB: { value: new THREE.Color(PERVINCA) }, uC: { value: new THREE.Color(LIME) },
    };
    const piano = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 220, 220), new THREE.ShaderMaterial({ uniforms, vertexShader: VERTICE, fragmentShader: FRAMMENTO }));
    scena.add(piano);
    let lw = 0, lh = 0;
    return {
        canvas: renderer.domElement,
        disegna(w, h, t, v = {}, inclina = [0, 0]) {
            if (w !== lw || h !== lh) { renderer.setSize(w, h, false); lw = w; lh = h; }
            const asp = w / h;
            camera.aspect = asp; camera.updateProjectionMatrix();
            // il piano copre l'inquadratura anche inclinato
            const alto = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.35;
            piano.scale.set(alto * asp, alto, 1);
            piano.rotation.set(-0.18 + inclina[1] * 0.12, inclina[0] * 0.16, 0);
            uniforms.uTime.value = t;
            uniforms.uAsp.value = asp;
            uniforms.uFreq.value = v.freq ?? 30;
            uniforms.uSeed.value = v.seme ?? 0;
            uniforms.uCentro.value = v.centro ?? 0;
            uniforms.uBuio.value = v.buio ?? 0.32;
            uniforms.uAmp.value = v.amp ?? 0.12;
            renderer.render(scena, camera);
            return renderer.domElement;
        },
    };
}

/** Senza WebGL: ellissi ferme, stessi colori. */
function sfondoPiano(ctx, w, h, v = {}) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    const cy = h / 2 - (v.centro ?? 0) * h / 2.4;
    ctx.lineWidth = w * 0.012;
    for (let i = 1; i < 9; i++) {
        const r = i * h * 0.075;
        ctx.strokeStyle = [VIOLA, PERVINCA, LIME][i % 3];
        ctx.globalAlpha = 0.55;
        ctx.beginPath(); ctx.ellipse(w / 2, cy, r * 1.4, r, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const g = ctx.createLinearGradient(0, cy - h * 0.25, 0, cy + h * 0.25);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, '#000'); g.addColorStop(0.7, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, cy - h * 0.25, w, h * 0.5);
}

/* ------------------------------------------------------------ testo sulle schede */

const FONT = (peso, px, larg = 'extra-condensed') => `${peso} ${larg} ${px}px "Nero Sans", "Arial Narrow", sans-serif`;
/** Il font sul canvas: `ctx.font` da solo ignora la larghezza, la si dà con fontStretch. */
function imposta(ctx, peso, px, larg = 'extra-condensed') {
    ctx.font = `${peso} ${px}px "Nero Sans", "Arial Narrow", sans-serif`;
    if ('fontStretch' in ctx) ctx.fontStretch = larg;
}

/** Va a capo per parole e rimpicciolisce finché il testo entra in `maxRighe` righe larghe `maxW`. */
function blocco(ctx, testo, { peso = 800, px, min = px * 0.4, maxW, maxRighe = 1, larg }) {
    for (let p = px; ; p = Math.max(min, p - 4)) {
        imposta(ctx, peso, p, larg);
        const righe = [];
        let riga = '';
        for (const parola of String(testo).split(/\s+/)) {
            const prova = riga ? riga + ' ' + parola : parola;
            if (ctx.measureText(prova).width <= maxW || !riga) riga = prova; else { righe.push(riga); riga = parola; }
        }
        if (riga) righe.push(riga);
        const entra = righe.length <= maxRighe && righe.every(r => ctx.measureText(r).width <= maxW);
        if (entra || p === min) {
            const fuori = righe.slice(0, maxRighe);
            if (!entra) {
                let u = fuori[fuori.length - 1];
                if (righe.length > maxRighe) u += '…';
                while (u.length > 1 && ctx.measureText(u).width > maxW) u = u.slice(0, -2) + '…';
                fuori[fuori.length - 1] = u;
            }
            return { righe: fuori, px: p, peso, larg };
        }
    }
}

const usa = (ctx, b) => imposta(ctx, b.peso, b.px, b.larg);
/** Testo bianco con le due copie spostate, viola e lime. */
function cromo(ctx, testo, x, y, px, { colore = BIANCO, spost = 0.035 } = {}) {
    const o = px * spost;
    ctx.fillStyle = VIOLA; ctx.fillText(testo, x - o, y + o * 0.65);
    ctx.fillStyle = LIME; ctx.fillText(testo, x + o, y - o * 0.65);
    ctx.fillStyle = colore; ctx.fillText(testo, x, y);
}
/** Solo contorno lime, con l'ombra viola: per gli anni e i numeri d'ordine. */
function contorno(ctx, testo, x, y, px) {
    const o = px * 0.04;
    ctx.fillStyle = VIOLA; ctx.fillText(testo, x - o, y + o * 0.7);
    ctx.fillStyle = '#000'; ctx.fillText(testo, x, y);
    ctx.lineWidth = Math.max(2, px * 0.028); ctx.strokeStyle = LIME; ctx.lineJoin = 'round'; ctx.strokeText(testo, x, y);
}
function scritta(ctx, testo, x, y, { peso = 700, px = 44, colore = BIANCO, larg = 'normal', allinea } = {}) {
    imposta(ctx, peso, px, larg); ctx.fillStyle = colore;
    if (allinea) ctx.textAlign = allinea;
    ctx.fillText(testo, x, y);
}
function occhiello(ctx, testo, y) {
    ctx.textAlign = 'center';
    const b = blocco(ctx, testo, { peso: 800, px: 64, maxW: 900, maxRighe: 1, larg: 'condensed' });
    usa(ctx, b); cromo(ctx, b.righe[0], 540, y, b.px, { spost: 0.03 });
}
/** Righe centrate a partire dalla prima linea di base `y`; restituisce la y dopo l'ultima. */
function righeCentrate(ctx, b, y, stile = cromo, passo = 0.92) {
    usa(ctx, b); ctx.textAlign = 'center';
    b.righe.forEach((r, i) => stile(ctx, r, 540, y + i * b.px * passo, b.px));
    return y + (b.righe.length - 1) * b.px * passo;
}

/* ------------------------------------------------------------ le schede */

/** Le schede da disegnare per un anno: ognuna sa disegnarsi su 1080×1920 e descriversi. */
function schede(s, nome) {
    const anno = String(s.anno);
    const lista = [];
    lista.push({
        v: { freq: 26, seme: 1, buio: 0.42 },
        testo: `${nome || T.tuo} ${anno} ${T.wrapped}`,
        disegna(ctx) {
            const a = blocco(ctx, (nome || T.tuo).toUpperCase(), { px: 300, min: 120, maxW: 940, maxRighe: 2 });
            const passo = a.px * 0.9;
            const totale = a.righe.length * passo + 2 * 290;
            let y = 960 - totale / 2 + a.px * 0.78;
            y = righeCentrate(ctx, a, y, cromo, 0.9) + 290 * 0.98;
            imposta(ctx, 800, 290); contorno(ctx, anno, 540, y, 290);
            imposta(ctx, 800, 290); cromo(ctx, T.wrapped, 540, y + 290 * 0.92, 290);
        },
    });
    lista.push({
        v: { freq: 32, seme: 2, buio: 0.34, centro: 0.05 },
        testo: `${T.hai} ${numero(s.minuti)} ${T.minuti}`,
        disegna(ctx) {
            occhiello(ctx, T.hai, 640);
            const n = blocco(ctx, numero(s.minuti), { px: 380, min: 160, maxW: 960 });
            righeCentrate(ctx, n, 1040);
            const m = blocco(ctx, T.minuti, { px: 120, maxW: 900 });
            righeCentrate(ctx, m, 1190, (c, r, x, y) => { c.fillStyle = LIME; c.fillText(r, x, y); });
            const giorni = Math.round(s.minuti / 1440);
            scritta(ctx, T.giorni(giorni), 540, 1330, { peso: 500, px: 44, colore: GRIGIO, allinea: 'center' });
        },
    });
    const top = s.topArtisti[0];
    lista.push({
        v: { freq: 24, seme: 3, buio: 0.38, centro: -0.05 },
        testo: `${T.artista}: ${top.nome}`,
        disegna(ctx) {
            occhiello(ctx, T.artista, 560);
            const a = blocco(ctx, top.nome.toUpperCase(), { px: 260, min: 100, maxW: 960, maxRighe: 2 });
            const y = righeCentrate(ctx, a, a.righe.length > 1 ? 850 : 960, cromo, 0.9);
            scritta(ctx, T.statArtista(numero(top.minuti), numero(top.ascolti)), 540, y + 150, { peso: 800, px: 60, colore: LIME, larg: 'condensed', allinea: 'center' });
            if (s.branoDelPrimo) {
                scritta(ctx, T.suo, 540, y + 260, { peso: 500, px: 42, colore: GRIGIO, allinea: 'center' });
                const b = blocco(ctx, s.branoDelPrimo, { peso: 700, px: 56, maxW: 900, larg: 'semi-condensed' });
                usa(ctx, b); ctx.fillStyle = BIANCO; ctx.fillText(b.righe[0], 540, y + 330);
            }
        },
    });
    lista.push({
        v: { freq: 36, seme: 4, buio: 0.62, centro: 0 },
        testo: `${T.brani}: ${s.topBrani.map((b, i) => `${i + 1}. ${b.nome} (${b.artista})`).join(', ')}`,
        disegna(ctx) {
            occhiello(ctx, T.brani, 430);
            s.topBrani.forEach((b, i) => {
                const y = 640 + i * 235;
                ctx.textAlign = 'center'; imposta(ctx, 800, 170); contorno(ctx, String(i + 1), 180, y + 30, 170);
                ctx.textAlign = 'left';
                const t = blocco(ctx, b.nome.toUpperCase(), { px: 92, min: 50, maxW: 700 });
                usa(ctx, t); cromo(ctx, t.righe[0], 290, y - 10, t.px, { spost: 0.025 });
                const a = blocco(ctx, `${b.artista} · ${T.ascolti(numero(b.ascolti))}`, { peso: 500, px: 40, min: 28, maxW: 700, larg: 'normal' });
                usa(ctx, a); ctx.fillStyle = GRIGIO; ctx.fillText(a.righe[0], 290, y + 50);
            });
        },
    });
    lista.push({
        v: { freq: 28, seme: 5, buio: 0.5, centro: 0.15 },
        testo: `${T.orario}: ${String(s.oraTop).padStart(2, '0')}:00, ${T.fasce[s.fascia]}`,
        disegna(ctx) {
            occhiello(ctx, T.orario, 520);
            ctx.textAlign = 'center'; imposta(ctx, 800, 320); cromo(ctx, `${String(s.oraTop).padStart(2, '0')}:00`, 540, 840, 320);
            scritta(ctx, T.fasce[s.fascia], 540, 960, { peso: 800, px: 96, colore: LIME, larg: 'extra-condensed', allinea: 'center' });
            // le 24 ore: barre al neon
            const x0 = 130, larg = 820, base = 1420, alto = 300, max = Math.max(1, ...s.ore), passo = larg / 24;
            s.ore.forEach((m, i) => {
                const hh = Math.max(6, m / max * alto);
                ctx.shadowColor = i === s.oraTop ? LIME : VIOLA; ctx.shadowBlur = 24;
                ctx.fillStyle = i === s.oraTop ? LIME : PERVINCA; ctx.globalAlpha = i === s.oraTop ? 1 : 0.7;
                ctx.fillRect(x0 + i * passo + 4, base - hh, passo - 8, hh);
            });
            ctx.shadowBlur = 0; ctx.globalAlpha = 1;
            [0, 6, 12, 18, 24].forEach(o => scritta(ctx, String(o), x0 + o * passo, base + 50, { peso: 600, px: 32, colore: GRIGIO, allinea: 'center' }));
            const giorno = new Date(s.giornoTop.data + 'T12:00:00Z').toLocaleDateString(T.locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
            scritta(ctx, T.carico(giorno, numero(s.giornoTop.minuti)), 540, 1580, { peso: 500, px: 42, colore: GRIGIO, allinea: 'center' });
        },
    });
    const righe = [];
    if (s.topAlbum) righe.push([s.topAlbum.nome.toUpperCase(), T.album(s.topAlbum.artista), true]);
    if (s.saltati !== null) righe.push([`${s.saltati}%`, T.saltati]);
    if (s.nuovi !== null) righe.push([numero(s.nuovi), T.nuovi]);
    righe.push([numero(s.serie), T.serie]);
    righe.push([numero(s.giorniAttivi), T.attivi]);
    righe.push([numero(s.braniDiversi), T.diversi]);
    const quattro = righe.slice(0, 4);
    lista.push({
        v: { freq: 34, seme: 6, buio: 0.7 },
        testo: `${T.altri}: ${quattro.map(r => `${r[0]} ${r[1]}`).join(', ')}`,
        disegna(ctx) {
            occhiello(ctx, T.altri, 420);
            quattro.forEach(([valore, etichetta, lungo], i) => {
                const y = 690 + i * 290;
                const b = blocco(ctx, valore, { px: lungo ? 120 : 190, min: 60, maxW: 920 });
                usa(ctx, b); ctx.textAlign = 'center'; cromo(ctx, b.righe[0], 540, y, b.px);
                const e = blocco(ctx, etichetta, { peso: 700, px: 40, min: 28, maxW: 900, larg: 'semi-condensed' });
                usa(ctx, e); ctx.fillStyle = LIME; ctx.fillText(e.righe[0], 540, y + 70);
            });
        },
    });
    lista.push({
        v: { freq: 22, seme: 7, buio: 0.62, centro: -0.1 },
        testo: `${T.riepilogo(anno)}: ${numero(s.minuti)} ${T.minuti}`,
        disegna(ctx) {
            ctx.textAlign = 'center'; imposta(ctx, 800, 170); cromo(ctx, T.riepilogo(anno), 540, 400, 170);
            const colonna = (x, titolo, voci) => {
                ctx.textAlign = 'left';
                scritta(ctx, titolo, x, 560, { peso: 800, px: 52, colore: LIME, larg: 'condensed' });
                voci.forEach((v, i) => {
                    const b = blocco(ctx, `${i + 1} ${v}`, { peso: 700, px: 52, min: 34, maxW: 420, larg: 'condensed' });
                    usa(ctx, b); ctx.fillStyle = BIANCO; ctx.fillText(b.righe[0], x, 650 + i * 82);
                });
            };
            colonna(110, T.artistiTop, s.topArtisti.map(a => a.nome));
            colonna(570, T.braniTop, s.topBrani.map(b => b.nome));
            ctx.textAlign = 'left';
            scritta(ctx, T.minuti, 110, 1180, { peso: 800, px: 44, colore: LIME, larg: 'condensed' });
            scritta(ctx, T.artistiDiversi, 570, 1180, { peso: 800, px: 44, colore: LIME, larg: 'condensed' });
            imposta(ctx, 800, 150); cromo(ctx, numero(s.minuti), 110, 1330, 150);
            imposta(ctx, 800, 150); cromo(ctx, numero(s.artistiDiversi), 570, 1330, 150);
        },
    });
    return lista;
}

/** Sfondo + velo per leggere + scheda + firma, su un canvas 2D di lato w×h. */
function componi(ctx, w, h, scheda, sfondo) {
    ctx.save();
    if (sfondo) ctx.drawImage(sfondo, 0, 0, w, h); else sfondoPiano(ctx, w, h, scheda.v);
    ctx.scale(w / LATO[0], h / LATO[1]);
    const velo = ctx.createRadialGradient(540, 960, 100, 540, 960, 900);
    velo.addColorStop(0, 'rgba(0,0,0,.55)'); velo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = velo; ctx.fillRect(0, 0, LATO[0], LATO[1]);
    ctx.textBaseline = 'alphabetic';
    scheda.disegna(ctx);
    ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.textAlign = 'center';
    scritta(ctx, 'OAKVX.GITHUB.IO/MAGAZZINO/WRAPPED', 540, 1840, { peso: 700, px: 28, colore: '#8a89b0', larg: 'semi-condensed' });
    ctx.restore();
}

/* ------------------------------------------------------------ la pagina */

function avvia() {
    const W = window.OAKVX && window.OAKVX.wrapped;
    const $ = s => radice.querySelector(s);
    const carica = $('[data-wr-carica]'), zona = $('[data-wr-zona]'), file = $('[data-wr-file]'), stato = $('[data-wr-stato]');
    const risultato = $('[data-wr-risultato]'), anniEl = $('[data-wr-anni]'), lista = $('[data-wr-schede]');
    const tutte = $('[data-wr-tutte]'), altro = $('[data-wr-altro]'), scenaEl = $('[data-wr-scena]');

    // due motori: uno per l'apertura (nel DOM), uno fuori schermo per le schede
    let eroe = null, carte = null;
    try {
        eroe = motore(scenaEl, { ratio: Math.min(devicePixelRatio || 1, 2) });
        carte = motore(document.createElement('canvas'));
    } catch (e) { console.warn('Wrapped: la scena 3D non parte, uso il ripiego.', e); eroe = carte = null; }

    const puntatore = [0, 0], inclinaVera = [0, 0];
    addEventListener('pointermove', e => { puntatore[0] = e.clientX / innerWidth * 2 - 1; puntatore[1] = e.clientY / innerHeight * 2 - 1; }, { passive: true });

    let eroeVisibile = true;
    new IntersectionObserver(([e]) => { eroeVisibile = e.isIntersecting; }).observe(scenaEl);

    function disegnaEroe(t) {
        if (!eroe) return;
        const r = scenaEl.getBoundingClientRect();
        if (!r.width || !r.height) return;
        inclinaVera[0] += (puntatore[0] - inclinaVera[0]) * 0.05;
        inclinaVera[1] += (puntatore[1] - inclinaVera[1]) * 0.05;
        eroe.disegna(Math.round(r.width), Math.round(r.height), t, { freq: 30, seme: 0, buio: 0.34, amp: 0.16 }, inclinaVera);
    }

    // schede: una sola ridisegnata per fotogramma, a giro tra quelle in vista
    let correnti = [], visibili = new Set(), turno = 0;
    const osservaSchede = new IntersectionObserver(es => {
        for (const e of es) { const i = +e.target.dataset.i; if (e.isIntersecting) visibili.add(i); else visibili.delete(i); }
    }, { root: lista, threshold: 0.2 });

    function disegnaScheda(i, t) {
        const c = correnti[i];
        const ctx = c.canvas.getContext('2d');
        const sfondo = carte ? carte.disegna(VISTA[0], VISTA[1], t, c.scheda.v, c.inclina) : null;
        componi(ctx, VISTA[0], VISTA[1], c.scheda, sfondo);
    }

    const t0 = performance.now();
    let ultimo = 0;
    function ciclo(ora) {
        requestAnimationFrame(ciclo);
        if (calmo() || ora - ultimo < 1000 / 40) return;
        ultimo = ora;
        const t = (ora - t0) / 1000;
        if (eroeVisibile) disegnaEroe(t);
        const vis = [...visibili];
        if (vis.length) disegnaScheda(vis[turno++ % vis.length], t);
    }
    disegnaEroe(2.5);
    requestAnimationFrame(ciclo);
    addEventListener('resize', () => { if (calmo()) disegnaEroe(2.5); });

    /* caricamento */
    const dici = (testo, errore = false) => { stato.textContent = testo; stato.classList.toggle('is-errore', errore); };
    let dati = null;

    async function apri(f) {
        if (!f) return;
        if (typeof DecompressionStream === 'undefined') return dici(T.vecchio, true);
        zona.classList.add('is-occupata'); dici(T.apro);
        try {
            const byte = new Uint8Array(await f.arrayBuffer());
            dici(T.conto);
            dati = await W.leggiZip(byte);
            const anni = W.anni(dati.righe);
            if (!anni.length) throw new W.ErroreWrapped('vuoto');
            anniEl.replaceChildren(...anni.map(a => {
                const b = document.createElement('button');
                b.type = 'button'; b.className = 'wr__bottone'; b.textContent = a; b.dataset.anno = a;
                b.addEventListener('click', () => mostra(a));
                return b;
            }));
            await document.fonts.load(FONT(800, 100)).catch(() => {});
            mostra(anni[anni.length - 1]);
            carica.hidden = true; risultato.hidden = false;
            dici('');
            risultato.scrollIntoView({ behavior: calmo() ? 'auto' : 'smooth', block: 'start' });
        } catch (e) {
            const codice = e && e.codice in T.errori ? e.codice : 'generico';
            dici(T.errori[codice], true);
        } finally {
            zona.classList.remove('is-occupata'); file.value = '';
        }
    }

    function mostra(anno) {
        for (const b of anniEl.children) b.setAttribute('aria-pressed', String(+b.dataset.anno === anno));
        const s = W.calcola(dati.righe, anno, { fuso: -new Date().getTimezoneOffset(), tipo: dati.tipo });
        if (!s) return;
        osservaSchede.disconnect(); visibili = new Set();
        correnti = schede(s, dati.nome).map((scheda, i) => {
            const li = document.createElement('li');
            li.className = 'wr__scheda'; li.dataset.i = i;
            const canvas = document.createElement('canvas');
            canvas.width = VISTA[0]; canvas.height = VISTA[1];
            canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', scheda.testo);
            const bottone = document.createElement('button');
            bottone.type = 'button'; bottone.className = 'wr__bottone wr__bottone--piccolo'; bottone.textContent = T.scarica;
            li.append(canvas, bottone);
            const c = { li, canvas, scheda, inclina: [0, 0], nome: `wrapped-${anno}-${i + 1}-${T.nomi[i]}.png` };
            bottone.addEventListener('click', () => scarica(c, bottone));
            li.addEventListener('pointermove', e => {
                if (calmo()) return;
                const r = canvas.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
                canvas.style.setProperty('--ry', `${x * 8}deg`); canvas.style.setProperty('--rx', `${-y * 8}deg`);
                c.inclina = [x, y];
            });
            li.addEventListener('pointerleave', () => { canvas.style.removeProperty('--rx'); canvas.style.removeProperty('--ry'); c.inclina = [0, 0]; });
            return c;
        });
        lista.replaceChildren(...correnti.map(c => c.li));
        lista.scrollLeft = 0;
        correnti.forEach((c, i) => { disegnaScheda(i, 2.5 + i); osservaSchede.observe(c.li); });
        dici(T.fatto(correnti.length));
    }

    /** La scheda a 1080×1920, nello stesso istante dell'animazione. */
    function png(c) {
        const out = document.createElement('canvas');
        out.width = LATO[0]; out.height = LATO[1];
        const t = (performance.now() - t0) / 1000;
        const sfondo = carte ? carte.disegna(LATO[0], LATO[1], calmo() ? 2.5 : t, c.scheda.v) : null;
        componi(out.getContext('2d'), LATO[0], LATO[1], c.scheda, sfondo);
        return new Promise(r => out.toBlob(r, 'image/png'));
    }
    async function scarica(c, bottone) {
        if (bottone) { bottone.disabled = true; bottone.textContent = T.salvo; }
        try {
            const blob = await png(c);
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob); a.download = c.nome;
            document.body.append(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        } finally {
            if (bottone) { bottone.disabled = false; bottone.textContent = T.scarica; }
        }
    }

    file.addEventListener('change', () => apri(file.files[0]));
    zona.addEventListener('dragover', e => { e.preventDefault(); zona.classList.add('is-sopra'); });
    zona.addEventListener('dragleave', () => zona.classList.remove('is-sopra'));
    zona.addEventListener('drop', e => { e.preventDefault(); zona.classList.remove('is-sopra'); apri(e.dataTransfer.files[0]); });
    tutte.addEventListener('click', async () => {
        tutte.disabled = true;
        try { for (const c of correnti) { await scarica(c); await new Promise(r => setTimeout(r, 350)); } }
        finally { tutte.disabled = false; }
    });
    altro.addEventListener('click', () => {
        risultato.hidden = true; carica.hidden = false; dati = null; correnti = []; lista.replaceChildren();
        osservaSchede.disconnect(); visibili = new Set(); dici('');
        file.focus();
    });
    // per le prove automatiche: stessa strada di un file scelto a mano
    radice.wrApri = apri;
}

if (radice) avvia();
