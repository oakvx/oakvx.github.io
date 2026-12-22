/* Tessera in 3D: un cartoncino con il suo spessore e il foro, appeso a un anello di metallo
   e a un cordino di stoffa che oscilla. Tutto è costruito nel codice, niente modelli esterni:
   il fronte e il retro si disegnano su canvas con gli stessi caratteri della versione in HTML,
   che resta al suo posto se manca WebGL. Si prende e si tira; un clic la gira; sul retro della
   tessera di oakvx i link si toccano direttamente. */
import * as THREE from 'three';
import { RoomEnvironment } from '/gioco/vendor/three/addons/environments/RoomEnvironment.js';

const T = window.TESSERA;
const banco = document.querySelector('.banco');
const calmo = T?.calmo;

function webgl() {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
if (T && banco && webgl()) avvia();

function avvia() {
    /* ---------------------------------------------------------------- misure (1 = altezza della tessera) */
    const L = 1.58, A = 1, S = .018, R = .07;          // larghezza, altezza, spessore, raggio degli angoli
    const FORO = { y: A / 2 - .085, l: .2, a: .05 };      // asola per l'anello
    const PX = 900;                                     // pixel per unità nelle texture

    /* ---------------------------------------------------------------- scena */
    /* La scena copre tutta la finestra, così la tessera non viene mai tagliata: nella pagina resta
       solo un posto vuoto che dice dove deve stare appesa. Il mondo è misurato sulla pagina:
       x verso destra e y verso l'alto a partire dall'angolo in alto a sinistra, K unità per pixel. */
    const posto = document.createElement('div');
    posto.className = 'posto3d';
    banco.prepend(posto);
    const tela = document.createElement('canvas');
    tela.className = 'tessera3d';
    tela.setAttribute('role', 'img');
    document.body.append(tela);
    document.body.classList.add('con-3d');

    const motore = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
    motore.setPixelRatio(Math.min(devicePixelRatio, 2));
    motore.outputColorSpace = THREE.SRGBColorSpace;
    motore.toneMapping = THREE.NeutralToneMapping;
    motore.shadowMap.enabled = true;
    motore.shadowMap.type = THREE.PCFSoftShadowMap;

    const scena = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(motore);
    scena.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
    scena.environmentIntensity = .55;
    const camera = new THREE.PerspectiveCamera(28, 1, .1, 50);
    let K = .003;

    const sole = new THREE.DirectionalLight(0xfff1dc, 2.2);
    const LUCE = new THREE.Vector3(-1.6, 2.8, 4);   // la luce segue la tessera, da in alto a sinistra
    sole.castShadow = true;
    sole.shadow.mapSize.set(1024, 1024);
    sole.shadow.radius = 6;
    sole.shadow.bias = -.0004;
    Object.assign(sole.shadow.camera, { left: -2.5, right: 2.5, top: 3, bottom: -2.5, near: .5, far: 12 });
    scena.add(sole, sole.target);

    // la parete di maioliche è il fondo della pagina: qui riceve solo l'ombra
    const parete = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: .28 }));
    parete.position.z = -.55;
    parete.receiveShadow = true;
    scena.add(parete);

    /* ---------------------------------------------------------------- materiali */
    // grana del cartoncino: fibre corte e puntini, usata come rilievo
    function grana() {
        const c = document.createElement('canvas'); c.width = c.height = 512;
        const g = c.getContext('2d');
        g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 9000; i++) {
            const x = Math.random() * 512, y = Math.random() * 512, l = 2 + Math.random() * 7, a = Math.random() * Math.PI;
            g.strokeStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${.05 + Math.random() * .12})`;
            g.lineWidth = .6 + Math.random();
            g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 2);
        return tex;
    }
    const rilievo = grana();
    const cartaBordo = new THREE.MeshStandardMaterial({ color: 0xe6dcc5, roughness: .95, bumpMap: rilievo, bumpScale: 1.2 });
    const metallo = new THREE.MeshStandardMaterial({ color: 0xd9d6d0, metalness: 1, roughness: .22 });

    /* ---------------------------------------------------------------- geometria della tessera */
    function sagoma() {
        const s = new THREE.Shape(), l = L / 2, a = A / 2;
        s.moveTo(-l + R, -a); s.lineTo(l - R, -a); s.quadraticCurveTo(l, -a, l, -a + R);
        s.lineTo(l, a - R); s.quadraticCurveTo(l, a, l - R, a); s.lineTo(-l + R, a);
        s.quadraticCurveTo(-l, a, -l, a - R); s.lineTo(-l, -a + R); s.quadraticCurveTo(-l, -a, -l + R, -a);
        const f = new THREE.Path(), fl = FORO.l / 2, fa = FORO.a / 2, r = fa;
        f.moveTo(-fl + r, FORO.y - fa); f.lineTo(fl - r, FORO.y - fa); f.absarc(fl - r, FORO.y, r, -Math.PI / 2, Math.PI / 2, false);
        f.lineTo(-fl + r, FORO.y + fa); f.absarc(-fl + r, FORO.y, r, Math.PI / 2, Math.PI * 1.5, false);
        s.holes.push(f);
        return s;
    }
    const forma = sagoma();
    const corpo = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: S, bevelEnabled: false, curveSegments: 10 }), cartaBordo);
    corpo.position.z = -S / 2;
    function faccia(dietro) {
        const geo = new THREE.ShapeGeometry(forma, 10);
        const p = geo.attributes.position, uv = geo.attributes.uv;
        for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + L / 2) / L, (p.getY(i) + A / 2) / A);
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: .88, bumpMap: rilievo, bumpScale: 1.2 }));
        m.position.z = dietro ? -S / 2 - .0005 : S / 2 + .0005;
        if (dietro) m.rotation.y = Math.PI;
        return m;
    }
    const fronte = faccia(false), retro = faccia(true);
    const tessera = new THREE.Group();
    tessera.add(corpo, fronte, retro);
    for (const m of [corpo, fronte, retro]) { m.castShadow = true; m.receiveShadow = true; }

    // anello: passa nell'asola, perpendicolare alla tessera
    const anello = new THREE.Mesh(new THREE.TorusGeometry(.06, .009, 16, 48), metallo);
    anello.rotation.y = Math.PI / 2;
    anello.position.y = FORO.y + .035;
    anello.castShadow = true;
    // morsetto che chiude il cordino sopra l'anello
    const morsetto = new THREE.Mesh(new THREE.CylinderGeometry(.024, .02, .075, 24), metallo);
    morsetto.position.y = FORO.y + .13;
    morsetto.castShadow = true;
    const appeso = new THREE.Group();      // perno: il punto dove il cordino tiene la tessera
    appeso.add(tessera, anello, morsetto);
    const PERNO = FORO.y + .165;
    for (const o of [tessera, anello, morsetto]) o.position.y -= PERNO;
    scena.add(appeso);

    /* ---------------------------------------------------------------- cordino: punti con Verlet */
    const N = 18, LARGO = .11;
    const AGGANCIO = new THREE.Vector3();   // sopra il bordo alto della pagina: non si vede mai
    let SEG = .1;
    const punti = Array.from({ length: N }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3() }));
    function nastroTex() {
        const c = document.createElement('canvas'); c.width = 128; c.height = 1024;
        const g = c.getContext('2d');
        g.fillStyle = '#9e1b2c'; g.fillRect(0, 0, 128, 1024);
        for (let y = 0; y < 1024; y += 3) { g.fillStyle = y % 6 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.06)'; g.fillRect(0, y, 128, 1); }
        for (let x = 0; x < 128; x += 4) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(x, 0, 1, 1024); }
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 6, 1024); g.fillRect(122, 0, 6, 1024);
        g.save(); g.translate(64, 0); g.rotate(Math.PI / 2);
        g.fillStyle = '#f4ead2'; g.font = '46px Macchina, monospace'; g.textBaseline = 'middle';
        for (let y = 20; y < 1024; y += 330) g.fillText('oakvx · MAGAZZINO', y, 0);
        g.restore();
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
        return t;
    }
    const nastroGeo = new THREE.BufferGeometry();
    const vert = new Float32Array(N * 2 * 3), uvN = new Float32Array(N * 2 * 2), idx = [];
    for (let i = 0; i < N; i++) {
        uvN.set([0, i / (N - 1) * 3.2, 1, i / (N - 1) * 3.2], i * 4);
        if (i < N - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    nastroGeo.setAttribute('position', new THREE.BufferAttribute(vert, 3));
    nastroGeo.setAttribute('uv', new THREE.BufferAttribute(uvN, 2));
    nastroGeo.setIndex(idx);
    const nastro = new THREE.Mesh(nastroGeo, new THREE.MeshStandardMaterial({ map: nastroTex(), roughness: .82, side: THREE.DoubleSide }));
    nastro.castShadow = true;
    nastro.frustumCulled = false;
    scena.add(nastro);

    /* ---------------------------------------------------------------- disegno delle facce */
    const W = Math.round(L * PX), H = Math.round(A * PX);
    let linkRetro = [];
    const carica = src => new Promise(ok => {
        const img = new Image(); img.crossOrigin = 'anonymous';
        img.onload = () => ok(img); img.onerror = () => ok(null); img.src = src;
    });
    function base(g) {
        g.fillStyle = '#efe6d2'; g.fillRect(0, 0, W, H);
        const luce = g.createRadialGradient(W * .2, 0, 10, W * .2, 0, W * .9);
        luce.addColorStop(0, 'rgba(255,255,255,.35)'); luce.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = luce; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(90,70,40,${Math.random() * .07})`; g.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); }
    }
    function timbro(g, testo, colore, x, y) {
        g.save(); g.translate(x, y); g.rotate(-.16);
        g.font = `${H * .052}px Macchina, monospace`;
        const w = g.measureText(testo.toUpperCase()).width + H * .06, h = H * .1;
        g.globalAlpha = .82; g.strokeStyle = g.fillStyle = colore; g.lineWidth = H * .007;
        g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, H * .012); g.stroke();
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(testo.toUpperCase(), 0, H * .004);
        // l'inchiostro non prende dappertutto
        g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1;
        for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .8})`; g.fillRect(-w / 2 + Math.random() * w, -h / 2 + Math.random() * h, 2 + Math.random() * 3, 1 + Math.random() * 2); }
        g.restore();
    }
    async function disegnaFronte(v) {
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d');
        base(g);
        const m = W * .055;
        g.fillStyle = '#16120e'; g.textBaseline = 'alphabetic';
        g.font = `800 ${H * .11}px Magazzino, sans-serif`; g.fillText('Magazzino', m, H * .2);
        g.font = `${H * .036}px Macchina, monospace`; g.textAlign = 'right';
        g.fillText(`${v.etichette.numero} ${v.numero}`, W - m, H * .2); g.textAlign = 'left';
        g.setLineDash([H * .018, H * .012]); g.strokeStyle = 'rgba(22,18,14,.35)'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(m, H * .255); g.lineTo(W - m, H * .255); g.stroke(); g.setLineDash([]);
        // foto istantanea con lo scotch
        const fw = W * .31, fh = fw * 1.2, fx = m + fw / 2, fy = H * .3 + fh / 2;
        g.save(); g.translate(fx, fy); g.rotate(-.05);
        g.shadowColor = 'rgba(40,22,6,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 6;
        g.fillStyle = '#fbfaf6'; g.fillRect(-fw / 2, -fh / 2, fw, fh); g.shadowColor = 'transparent';
        const lato = fw * .86, ix = -lato / 2, iy = -fh / 2 + fw * .07;
        g.fillStyle = '#d9d2c3'; g.fillRect(ix, iy, lato, lato);
        const img = await carica(v.foto);
        if (img) {
            const s = Math.min(img.width, img.height);
            try { g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, ix, iy, lato, lato); } catch {}
        }
        g.fillStyle = 'rgba(242,194,48,.55)'; g.rotate(.08); g.fillRect(-fw * .24, -fh / 2 - H * .02, fw * .48, H * .05);
        g.restore();
        // dati scritti a penna
        const x0 = m + fw + W * .06, righe = [['nome', v.nome], ['gioco', v.gioco], ['motto', v.motto]];
        righe.forEach(([k, testo], i) => {
            const y = H * (.37 + i * .17);
            g.fillStyle = 'rgba(22,18,14,.6)'; g.font = `${H * .03}px Macchina, monospace`;
            g.fillText(v.etichette[k].toUpperCase(), x0, y);
            g.fillStyle = '#1f3a8a'; g.font = `700 ${H * .085}px Mano, cursive`;
            let t = testo; while (g.measureText(t).width > W - m - x0 && t.length > 1) t = t.slice(0, -1);
            g.fillText(t === testo ? t : t.slice(0, -1) + '…', x0, y + H * .085);
            g.strokeStyle = 'rgba(22,18,14,.25)'; g.lineWidth = 2;
            g.beginPath(); g.moveTo(x0, y + H * .105); g.lineTo(W - m, y + H * .105); g.stroke();
        });
        timbro(g, v.timbro, v.inchiostro, m + fw * .55, H * .86);
        return c;
    }
    function disegnaRetro(v) {
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d');
        base(g);
        g.strokeStyle = 'rgba(31,58,138,.22)'; g.lineWidth = 2;
        for (let y = H * .2; y < H * .95; y += H * .085) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
        g.strokeStyle = 'rgba(200,16,53,.35)'; g.beginPath(); g.moveTo(W * .1, 0); g.lineTo(W * .1, H); g.stroke();
        const m = W * .14;
        g.save(); g.translate(m, H * .44); g.rotate(-.03);
        g.fillStyle = '#1f3a8a'; g.font = `700 ${H * .1}px Mano, cursive`; g.fillText(v.retro, 0, 0);
        g.restore();
        linkRetro = [];
        if (v.link) {
            let x = m;
            for (const [nome, href] of [['GitHub', 'https://github.com/oakvx'], ['Discord', 'https://discord.com/users/731520125093543998'], ['Instagram', 'https://www.instagram.com/oakvx.dev/']]) {
                g.font = `700 ${H * .05}px Magazzino, sans-serif`;
                const w = g.measureText(nome).width + H * .07, h = H * .1, y = H * .6;
                g.fillStyle = '#f4f1ea'; g.strokeStyle = '#16120e'; g.lineWidth = 4;
                g.beginPath(); g.roundRect(x, y, w, h, H * .02); g.fill(); g.stroke();
                g.fillStyle = '#16120e'; g.textBaseline = 'middle'; g.fillText(nome, x + H * .035, y + h / 2 + 2); g.textBaseline = 'alphabetic';
                linkRetro.push({ href, x0: x / W, x1: (x + w) / W, y0: 1 - (y + h) / H, y1: 1 - y / H });
                x += w + H * .03;
            }
        }
        g.fillStyle = 'rgba(22,18,14,.6)'; g.font = `${H * .032}px Macchina, monospace`;
        g.fillText(`oakvx.github.io/magazzino · ${v.numero}`, m, H * .9);
        return c;
    }
    function texture(c) {
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = motore.capabilities.getMaxAnisotropy();
        return t;
    }
    let giro = 0;
    async function aggiorna(v) {
        if (!v) return;
        const [f, r] = [await disegnaFronte(v), disegnaRetro(v)];
        for (const [mesh, c] of [[fronte, f], [retro, r]]) { mesh.material.map?.dispose(); mesh.material.map = texture(c); mesh.material.needsUpdate = true; }
        tela.setAttribute('aria-label', `${v.etichette.nome}: ${v.nome}. ${v.etichette.gioco}: ${v.gioco}. ${v.etichette.motto}: ${v.motto}.`);
        sveglia();
    }
    document.addEventListener('tessera:vista', e => aggiorna(e.detail));
    document.addEventListener('tessera:gira', e => { giro = e.detail ? Math.PI : 0; if (calmo) imbardata = giro; sveglia(); });
    document.fonts.ready.then(() => aggiorna(T.vista()));
    if (T.girata()) giro = Math.PI;

    /* ---------------------------------------------------------------- fisica */
    let imbardata = giro, velImb = 0;
    const g = new THREE.Vector3(0, -9.8, 0), tmp = new THREE.Vector3();
    let presa = null;            // { x, y, mossa, inizio }
    const bersaglio = new THREE.Vector3();
    function passo(dt) {
        const fine = punti[N - 1];
        for (let i = 1; i < N; i++) {
            const q = punti[i];
            tmp.copy(q.p).sub(q.v).multiplyScalar(.965);      // smorzamento dell'aria
            q.v.copy(q.p);
            q.p.add(tmp).addScaledVector(g, dt * dt * (i === N - 1 ? 1.6 : 1));
        }
        if (presa) {
            // in mano la tessera segue il dito e basta: niente velocità che si somma a ogni passo
            if (presa.mossa) fine.p.lerp(bersaglio, .16); else fine.p.copy(fine.v);
            fine.v.copy(fine.p);
        } else {
            // lasciata andare non schizza via: la velocità della tessera ha un tetto
            tmp.copy(fine.p).sub(fine.v);
            const v = tmp.length(), max = .012;
            if (v > max) fine.v.copy(fine.p).addScaledVector(tmp, -max / v);
        }
        for (let k = 0; k < 18; k++) {
            punti[0].p.copy(AGGANCIO);
            for (let i = 0; i < N - 1; i++) {
                const a = punti[i].p, b = punti[i + 1].p;
                tmp.copy(b).sub(a);
                const d = tmp.length() || 1e-6, corr = (d - SEG) / d;
                if (i === 0) b.addScaledVector(tmp, -corr);
                else { a.addScaledVector(tmp, corr * .5); b.addScaledVector(tmp, -corr * .5); }
            }
        }
        // l'imbardata torna verso il lato scelto senza rimbalzare
        velImb += ((giro - imbardata) * 42 - velImb * 12) * dt;
        imbardata += velImb * dt;
    }
    function posa() {
        const fine = punti[N - 1].p, prima = punti[N - 3].p;
        appeso.position.copy(fine);
        sole.target.position.copy(fine);
        sole.position.copy(fine).add(LUCE);
        tmp.copy(fine).sub(prima);
        // con il cordino molle (tessera alzata) la direzione non vuol dire più niente: si guarda solo quanto pende, con un limite
        const giu = Math.max(Math.abs(tmp.y), SEG * 1.2);
        const pende = (v, max) => THREE.MathUtils.clamp(Math.atan2(v, giu), -max, max);
        const verso = Math.cos(imbardata);                   // girata sul retro, la stessa pendenza si vede al contrario
        appeso.rotation.set(-pende(tmp.z, .3) * .6 * verso, imbardata, pende(tmp.x, .32) * verso, 'YXZ');
        // nastro: due bordi lungo i punti, che si attorcigliano verso il basso seguendo la tessera
        for (let i = 0; i < N; i++) {
            const q = punti[i].p, f = i / (N - 1), a = imbardata * f;
            const dx = Math.cos(a) * LARGO / 2, dz = -Math.sin(a) * LARGO / 2;
            vert.set([q.x - dx, q.y, q.z - dz, q.x + dx, q.y, q.z + dz], i * 6);
        }
        nastroGeo.attributes.position.needsUpdate = true;
        nastroGeo.computeVertexNormals();
    }

    /* ---------------------------------------------------------------- inquadratura */
    const metaFov = THREE.MathUtils.degToRad(camera.fov / 2);
    // la camera guarda la parte di pagina visibile e segue lo scorrimento
    function inquadra() {
        camera.position.x = innerWidth / 2 * K;
        camera.position.y = -(scrollY + innerHeight / 2) * K;
        parete.position.x = camera.position.x;
        parete.position.y = camera.position.y;
    }
    function visibile() {
        const mw = innerWidth / 2 * K, mh = innerHeight / 2 * K;
        return { x0: camera.position.x - mw, x1: camera.position.x + mw, y0: camera.position.y - mh, y1: camera.position.y + mh };
    }
    let misura = '';
    function sistema() {
        const w = innerWidth, h = innerHeight;
        if (!w || !h) return;
        motore.setSize(w, h, false);
        const r = posto.getBoundingClientRect();
        const largo = Math.min(r.width * .86, 560);
        K = L / largo;
        camera.aspect = w / h;
        camera.position.z = h * K / 2 / Math.tan(metaFov);
        camera.far = camera.position.z + 20;
        camera.updateProjectionMatrix();
        inquadra();
        // il cordino si ricalcola solo se cambia davvero il posto della tessera
        const cx = r.left + scrollX + r.width / 2, cy = r.top + scrollY + r.height / 2;
        const chiave = [Math.round(cx), Math.round(cy), Math.round(largo)].join();
        if (chiave !== misura) {
            misura = chiave;
            // l'aggancio sta 120 px sopra l'inizio della pagina, quindi sempre fuori dallo schermo
            AGGANCIO.set(cx * K, 120 * K, 0);
            const perno = -cy * K + PERNO;
            SEG = (AGGANCIO.y - perno) / (N - 1);
            punti.forEach((q, i) => { q.p.set(AGGANCIO.x, AGGANCIO.y - i * SEG, 0); q.v.copy(q.p); });
            if (!calmo) for (let i = 0; i < 480; i++) passo(PASSO);
        }
        sveglia();
    }

    /* ---------------------------------------------------------------- interazione */
    // la tela non riceve eventi (sotto c'è il modulo): si ascolta la pagina e si chiede alla scena se si è presa la tessera
    const raggio = new THREE.Raycaster(), mouse = new THREE.Vector2();
    function colpo(e) {
        const r = tela.getBoundingClientRect();
        mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raggio.setFromCamera(mouse, camera);
        return raggio.intersectObjects([fronte, retro, corpo], false)[0];
    }
    function suPiano(e) {
        const r = tela.getBoundingClientRect();
        mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raggio.setFromCamera(mouse, camera);
        const t = -raggio.ray.origin.z / raggio.ray.direction.z;
        return raggio.ray.at(t, new THREE.Vector3());
    }
    const radice = document.documentElement;
    addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0) return;
        const c = colpo(e);
        if (!c) return;
        e.preventDefault();
        const p = suPiano(e);
        bersaglio.copy(punti[N - 1].p);                      // finché non si trascina, resta dov'è
        presa = { x: e.clientX, y: e.clientY, mossa: false, dy: punti[N - 1].p.y - p.y, dx: punti[N - 1].p.x - p.x, colpo: c };
        radice.style.cursor = 'grabbing';
        sveglia();
    });
    // su telefono un dito sulla tessera la tira invece di scorrere la pagina
    addEventListener('touchstart', e => {
        const t = e.touches[0];
        if (e.touches.length === 1 && colpo(t)) e.preventDefault();
    }, { passive: false });
    addEventListener('pointermove', e => {
        if (!presa) { if (e.pointerType === 'mouse') radice.style.cursor = colpo(e) ? 'grab' : ''; return; }
        if (Math.hypot(e.clientX - presa.x, e.clientY - presa.y) > 6) presa.mossa = true;
        if (calmo || !presa.mossa) return;
        const p = suPiano(e), v = visibile();
        // la tessera resta dentro lo schermo: il perno non sale oltre il bordo e non scende troppo
        bersaglio.set(
            THREE.MathUtils.clamp(p.x + presa.dx, v.x0 + L * .55, v.x1 - L * .55),
            THREE.MathUtils.clamp(p.y + presa.dy, v.y0 + A * 1.05, v.y1 - .12),
            .06);
        velImb = THREE.MathUtils.clamp(velImb + (e.movementX || 0) * .004, -1.2, 1.2);
        sveglia();
    });
    const lascia = () => {
        if (!presa) return;
        const { mossa, colpo: c } = presa;
        presa = null; radice.style.cursor = '';
        if (mossa) return;
        if (c.object === retro && c.uv) {
            const l = linkRetro.find(r => c.uv.x >= r.x0 && c.uv.x <= r.x1 && c.uv.y >= r.y0 && c.uv.y <= r.y1);
            if (l) { window.open(l.href, '_blank', 'noopener'); return; }
        }
        T.gira();
    };
    addEventListener('pointerup', lascia);
    addEventListener('pointercancel', () => { presa = null; radice.style.cursor = ''; });

    /* ---------------------------------------------------------------- ciclo */
    addEventListener('resize', sistema);
    new ResizeObserver(sistema).observe(document.body);
    addEventListener('scroll', () => { inquadra(); sveglia(); }, { passive: true });

    const PASSO = 1 / 120;       // passo fisso: la tessera si muove uguale a 60 e a 240 Hz
    let attivo = false, prima = 0, quieto = 0, resto = 0;
    function sveglia() { if (!attivo) { attivo = true; prima = performance.now(); quieto = 0; requestAnimationFrame(ciclo); } }
    function ciclo(ora) {
        const dt = Math.min(.033, (ora - prima) / 1000 || .016);
        prima = ora;
        if (calmo) imbardata = giro;
        else {
            // un filo d'aria, appena percettibile
            punti[N - 1].p.x += Math.sin(ora / 1700) * .00012;
            for (resto += dt; resto >= PASSO; resto -= PASSO) passo(PASSO);
        }
        posa();
        motore.render(scena, camera);
        const fermo = !presa && Math.abs(velImb) < .002 && Math.abs(giro - imbardata) < .002;
        quieto = fermo ? quieto + dt : 0;
        if (document.hidden || (calmo && !presa) || quieto > 6) { attivo = false; return; }
        requestAnimationFrame(ciclo);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sveglia(); });
    // la tessera parte già appesa e ferma: sistema() fa qualche passo di fisica prima del primo disegno
    sistema();
}
