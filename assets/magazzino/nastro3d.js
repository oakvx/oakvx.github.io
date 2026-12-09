/* «Scopa!» in 3D: un nastro di raso che entra di traverso ondeggiando, con le code piegate dietro,
   il titolo stampato sopra e una pioggia di coriandoli che girano su se stessi.
   Una scena three.js trasparente a tutto schermo, sopra il gioco; finita la festa si smonta da sola.
   Chi la chiama (scopa.js) tiene il nastro CSS come riserva: senza WebGL o con la modalità calma. */
import * as THREE from 'three';

const ROSSO = { alto: '#EE6B9B', medio: '#c8102e', basso: '#8f0a20', coda: '#7a0819', ombra: '#5e0614' };
const NERO = { alto: '#33373f', medio: '#22252b', basso: '#121418', coda: '#0b0c0f', ombra: '#000000' };
const ORO = '#d8b45a';

/* la faccia del nastro: raso con riflessi, doppio filo d'oro, il titolo e la riga sotto */
function telaNastro(titolo, sotto, c) {
    const W = 2048, H = 440;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const fondo = g.createLinearGradient(0, 0, 0, H);
    fondo.addColorStop(0, c.alto); fondo.addColorStop(.5, c.medio); fondo.addColorStop(1, c.basso);
    g.fillStyle = fondo; g.fillRect(0, 0, W, H);
    // riflessi del raso: bande chiare sottili
    for (let i = 0; i < 7; i++) {
        const y = H * (.12 + i * .13), r = g.createLinearGradient(0, y - 18, 0, y + 18);
        r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.5, 'rgba(255,255,255,.06)'); r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r; g.fillRect(0, y - 18, W, 36);
    }
    g.fillStyle = ORO; g.fillRect(0, 26, W, 8); g.fillRect(0, H - 34, W, 8);
    g.fillStyle = 'rgba(216,180,90,.55)'; g.fillRect(0, 44, W, 3); g.fillRect(0, H - 47, W, 3);
    // titolo
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    if ('fontStretch' in g) g.fontStretch = 'condensed';
    g.font = `800 250px "Magazzino", "Helvetica Neue", Arial, sans-serif`;
    g.fillStyle = c.ombra; g.fillText(titolo, W / 2 + 6, 290 + 12);
    g.fillStyle = '#fff8ec'; g.fillText(titolo, W / 2, 290);
    if ('fontStretch' in g) g.fontStretch = 'normal';
    g.font = `650 46px "Magazzino", "Helvetica Neue", Arial, sans-serif`;
    g.fillStyle = '#f6dd9c';
    const spazia = sotto.toUpperCase().split('').join(String.fromCharCode(8202));
    g.fillText(spazia, W / 2, 372);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
}

/* una coda a V, piegata dietro l'estremità del nastro */
function coda(c, verso) {
    const s = new THREE.Shape();
    const w = .9, h = .78, n = .32;
    if (verso < 0) { s.moveTo(0, 0); s.lineTo(-w, 0); s.lineTo(-w + n, h / 2); s.lineTo(-w, h); s.lineTo(0, h); }
    else { s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w - n, h / 2); s.lineTo(w, h); s.lineTo(0, h); }
    s.closePath();
    const geo = new THREE.ShapeGeometry(s, 4); geo.translate(0, -h / 2, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c.coda, roughness: .5, metalness: .1, side: THREE.DoubleSide }));
    return m;
}

/**
 * Mette in scena la festa e risolve quando è finita.
 * @param {{ mia: boolean, titolo?: string, sotto: string }} o
 */
export async function festa3d({ mia, titolo = 'Scopa!', sotto }) {
    try { await document.fonts.load('800 250px "Magazzino"'); } catch {}
    const C = mia ? ROSSO : NERO;
    const box = document.createElement('div');
    box.className = 'festa-scopa festa-scopa--3d' + (mia ? '' : ' festa-scopa--loro');
    box.setAttribute('role', 'status');
    box.innerHTML = '<div class="festa-scopa__lampo"></div>';
    const voce = document.createElement('p'); voce.className = 'festa-scopa__voce'; voce.textContent = `${titolo} ${sotto}`; box.append(voce);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
    renderer.domElement.className = 'festa-scopa__tela';
    box.append(renderer.domElement);
    document.body.append(box);

    const scena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .1, 50);
    camera.position.set(0, 0, 7);
    scena.add(new THREE.HemisphereLight('#fff4e0', '#3a1a10', 1.1));
    const sole = new THREE.DirectionalLight('#ffffff', 2.4); sole.position.set(-2, 3, 5); scena.add(sole);
    const controluce = new THREE.DirectionalLight('#ffd27a', 1.2); controluce.position.set(3, -2, 2); scena.add(controluce);

    // il nastro: un piano fitto, i vertici ondeggiano a ogni fotogramma
    const LUNGO = 5.2, ALTO = 1.12, SX = 140, SY = 10;
    const geo = new THREE.PlaneGeometry(LUNGO, ALTO, SX, SY);
    const base = geo.attributes.position.array.slice();
    const tex = telaNastro(titolo, sotto, C);
    const nastro = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: .38, metalness: .12, side: THREE.DoubleSide }));
    const gruppo = new THREE.Group(); gruppo.add(nastro);
    const codaS = coda(C, -1), codaD = coda(C, 1);
    codaS.position.set(-LUNGO / 2 + .25, -.3, -.22); codaS.rotation.set(0, .5, -.12);
    codaD.position.set(LUNGO / 2 - .25, -.3, -.22); codaD.rotation.set(0, -.5, .12);
    gruppo.add(codaS, codaD);
    scena.add(gruppo);

    // sta tutto nello schermo anche in verticale
    const visibile = () => { const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z; return { w: h * camera.aspect, h }; };
    const misura = () => Math.min(1.3, visibile().w * .94 / (LUNGO + 1.2));

    // coriandoli: quadratini e listelle che esplodono dal centro e poi cadono girando
    const N = 180, colori = mia ? ['#c8102e', '#d8b45a', '#f4f1ea', '#1f6f3f', '#EE6B9B'] : ['#d8b45a', '#f4f1ea', '#5a5f69', '#2b2f36', '#c8102e'];
    const cori = new THREE.InstancedMesh(new THREE.PlaneGeometry(.09, .15), new THREE.MeshStandardMaterial({ roughness: .5, metalness: .25, side: THREE.DoubleSide }), N);
    const P = Array.from({ length: N }, (_, i) => {
        const ang = Math.random() * Math.PI * 2, forza = 2.5 + Math.random() * 4.5;
        cori.setColorAt(i, new THREE.Color(colori[i % colori.length]));
        return { p: new THREE.Vector3((Math.random() - .5) * 1.5, (Math.random() - .5) * .6, (Math.random() - .5)),
                 v: new THREE.Vector3(Math.cos(ang) * forza, Math.sin(ang) * forza * .8 + 2.5, (Math.random() - .5) * 2.5),
                 r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
                 w: new THREE.Vector3((Math.random() - .5) * 14, (Math.random() - .5) * 14, (Math.random() - .5) * 8),
                 s: .6 + Math.random() * .9, ritardo: Math.random() * .25 };
    });
    cori.instanceColor.needsUpdate = true;
    scena.add(cori);
    const finto = new THREE.Object3D();

    const DURATA = 2.9;
    let inizio = 0, raf = 0, prima = 0;
    const molla = t => 1 - Math.exp(-6 * t) * Math.cos(9 * t);           // arriva, supera un po', si assesta
    const esce = t => 1 - Math.pow(1 - t, 3);

    function fotogramma(ora) {
        if (!inizio) { inizio = ora; prima = ora; }
        const t = (ora - inizio) / 1000, dt = Math.min(.05, (ora - prima) / 1000); prima = ora;
        const k = misura();
        // entrata: da sinistra, inclinato, che si srotola; uscita: si alza e svanisce
        const e = Math.min(1, t / .75), m = molla(e);
        const via = Math.max(0, (t - (DURATA - .55)) / .55);
        gruppo.position.set(-9 * (1 - m), .35 * via + .15, 0);
        gruppo.rotation.set(.12 * Math.sin(t * 1.3), -.35 * (1 - m), (mia ? -.11 : .09) + .25 * (1 - m));
        gruppo.scale.setScalar(k * (.6 + .4 * esce(e)) * (1 + .06 * via));
        // onde del raso: forti all'arrivo, poi un respiro lento
        const amp = .1 + .35 * Math.max(0, 1 - t / 1.2);
        const pos = geo.attributes.position.array;
        for (let i = 0; i < pos.length; i += 3) {
            const x = base[i], y = base[i + 1], u = x / (LUNGO / 2);
            const onda = Math.sin(x * 1.7 - t * 5.5) * amp + Math.sin(x * .8 + t * 2.1) * .06;
            pos[i] = x;
            pos[i + 1] = y + Math.sin(x * 1.1 - t * 3.2) * amp * .25;
            pos[i + 2] = onda - u * u * .35 + Math.sin(y * 2 + x) * .015;       // le estremità curvano indietro, verso le code
        }
        geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
        codaS.position.z = -.22 - .1 * Math.sin(t * 4); codaD.position.z = -.22 - .1 * Math.sin(t * 4 + 1);
        // coriandoli
        for (let i = 0; i < N; i++) {
            const c = P[i];
            if (t > c.ritardo + .15) {
                c.v.y -= 6.5 * dt; c.v.multiplyScalar(1 - 1.4 * dt);
                c.p.addScaledVector(c.v, dt);
                c.r.x += c.w.x * dt; c.r.y += c.w.y * dt; c.r.z += c.w.z * dt;
            }
            finto.position.copy(c.p); finto.rotation.copy(c.r);
            finto.scale.setScalar(t > c.ritardo + .15 ? c.s * k : 0);
            finto.updateMatrix(); cori.setMatrixAt(i, finto.matrix);
        }
        cori.instanceMatrix.needsUpdate = true;
        renderer.domElement.style.opacity = String(1 - via);
        renderer.render(scena, camera);
        if (t < DURATA) raf = requestAnimationFrame(fotogramma);
        else smonta();
    }
    function ridimensiona() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
    addEventListener('resize', ridimensiona);
    let fine;
    const finita = new Promise(r => { fine = r; });
    function smonta() {
        cancelAnimationFrame(raf); removeEventListener('resize', ridimensiona);
        box.classList.add('via');
        setTimeout(() => {
            geo.dispose(); tex.dispose(); nastro.material.dispose(); cori.geometry.dispose(); cori.material.dispose();
            [codaS, codaD].forEach(x => { x.geometry.dispose(); x.material.dispose(); });
            renderer.dispose(); box.remove(); fine();
        }, 450);
    }
    raf = requestAnimationFrame(fotogramma);
    return finita;
}
