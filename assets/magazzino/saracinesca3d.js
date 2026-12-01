/* Saracinesca 3D del Magazzino (computer). Lamiera ondulata cremisi a 14 stecche che salgono insieme
   e si arrotolano una alla volta sul rullo in alto; una luce radente scorre sulle onde.
   La grafica (stencil, adesivo, etichetta, maniglia) è arte/saracinesca.svg, la stessa della versione CSS. */
import * as THREE from 'three';

const N = 14, DURATA = 2520;
const facile = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function grafica(url, w, h) {
    return new Promise(ok => {
        const img = new Image();
        img.onload = () => {
            const c = document.createElement('canvas');
            c.width = w; c.height = h;
            const g = c.getContext('2d');
            // "slice": riempie tutto, come nella versione CSS
            const s = Math.max(w / 1600, h / 1000), dw = 1600 * s, dh = 1000 * s;
            g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
            ok(c);
        };
        img.onerror = () => ok(null);
        img.src = url;
    });
}

/** Una stecca: piano curvo con il profilo a onda (bombata al centro, scanalatura in basso). */
function geometriaStecca(larghezza, altezza, i) {
    const geo = new THREE.PlaneGeometry(larghezza, altezza, 1, 16);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let k = 0; k < pos.count; k++) {
        const y = pos.getY(k) / altezza + .5;                 // 0 in basso, 1 in alto
        const bomba = Math.sin(y * Math.PI) * altezza * .09;
        const scanalatura = y < .12 ? -(1 - y / .12) * altezza * .07 : 0;
        pos.setZ(k, bomba + scanalatura);
        // ogni stecca prende la sua fetta della grafica
        uv.setY(k, 1 - (i + 1 - y) / N);
    }
    geo.computeVertexNormals();
    return geo;
}

export async function creaSaracinesca(contenitore, { lingua = 'it', corsa = null, durata = DURATA } = {}) {
    // corsa(t): quanto è salita la tenda al tempo t (ms), la stessa curva della versione CSS e del suono
    const curva = corsa || (t => facile(Math.min(1, t / durata)));
    const w = innerWidth, h = innerHeight;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.4;
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const scena = new THREE.Scene();
    const fov = 28, distanza = 10;
    const camera = new THREE.PerspectiveCamera(fov, w / h, .1, 100);
    camera.position.set(0, 0, distanza);
    const H = 2 * distanza * Math.tan(THREE.MathUtils.degToRad(fov / 2)), W = H * w / h;
    const hs = H / N, alto = H / 2, raggio = hs * .55;

    scena.add(new THREE.HemisphereLight('#ffe9e0', '#3a0610', .9));
    const sole = new THREE.DirectionalLight('#fff4ea', 1.7);
    sole.position.set(-W * .4, H * .9, 4);
    scena.add(sole);
    // la luce radente che scorre sulle onde mentre la saracinesca sale
    const lampo = new THREE.PointLight('#ffffff', 0, W * 1.2, 1.6);
    lampo.position.set(-W * .6, 0, 1.4);
    scena.add(lampo);

    const tela = await grafica(new URL('arte/saracinesca.svg', import.meta.url).href, Math.min(2048, Math.round(w * 1.4)), Math.min(1400, Math.round(h * 1.4)));
    const mappa = tela ? new THREE.CanvasTexture(tela) : null;
    if (mappa) { mappa.colorSpace = THREE.SRGBColorSpace; mappa.anisotropy = 4; }

    // la vernice: il cremisi sotto, la grafica sopra (la grafica ha lo sfondo trasparente)
    // lamiera vera (Poly Haven, Painted Metal Shutter, CC0): colore, rilievo e ruvidezza/metallo; il cremisi la tinge
    const caricatore = new THREE.TextureLoader();
    const tex = (nome, srgb) => new Promise(ok => caricatore.load(new URL(`arte/${nome}`, import.meta.url).href, t => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / H, 1); t.anisotropy = 4;
        if (srgb) t.colorSpace = THREE.SRGBColorSpace; ok(t);
    }, undefined, () => ok(null)));
    const [lamiera, rilievo, arm] = await Promise.all([tex('lamiera.webp', true), tex('lamiera-rilievo.webp'), tex('lamiera-arm.webp')]);
    const materiale = new THREE.MeshStandardMaterial({
        color: '#ff4466', map: lamiera, normalMap: rilievo, normalScale: new THREE.Vector2(1.2, 1.2),
        roughnessMap: arm, metalnessMap: arm, roughness: 1, metalness: .55
    });
    const materialeArte = mappa ? new THREE.MeshStandardMaterial({ map: mappa, transparent: true, metalness: .2, roughness: .6, polygonOffset: true, polygonOffsetFactor: -1 }) : null;

    const stecche = [];
    for (let i = 0; i < N; i++) {
        const geo = geometriaStecca(W * 1.02, hs * 1.01, i);
        const perno = new THREE.Group();
        const m = new THREE.Mesh(geo, materiale);
        perno.add(m);
        if (materialeArte) perno.add(new THREE.Mesh(geo, materialeArte));
        scena.add(perno);
        stecche.push({ perno, y0: alto - hs * (i + .5) });
    }

    // il rullo: un cilindro scuro dentro la sua cassetta, appena sotto il bordo superiore
    const rullo = new THREE.Mesh(new THREE.CylinderGeometry(raggio, raggio, W * 1.05, 32), new THREE.MeshStandardMaterial({ color: '#3a0712', metalness: .7, roughness: .35 }));
    rullo.rotation.z = Math.PI / 2;
    rullo.position.set(0, alto + raggio * .2, -raggio * .2);
    scena.add(rullo);
    const cassetta = new THREE.Mesh(new THREE.BoxGeometry(W * 1.05, raggio * 2.6, raggio * 3), new THREE.MeshStandardMaterial({ color: '#16030a', metalness: .4, roughness: .6 }));
    cassetta.position.set(0, alto + raggio * 1.1, .2);
    scena.add(cassetta);

    contenitore.appendChild(renderer.domElement);

    function posa(p) {
        // p: quanto è salita la tenda, da 0 a 1 (in altezze dello schermo, più il giro sul rullo)
        const sali = p * (H + Math.PI * raggio);
        for (const s of stecche) {
            const yc = s.y0 + sali;                       // centro della stecca se non ci fosse il rullo
            const oltre = yc + hs / 2 - alto;             // quanto è entrata nel rullo
            if (oltre <= 0) {
                s.perno.visible = true;
                s.perno.position.set(0, yc, 0);
                s.perno.rotation.x = 0;
            } else {
                const a = Math.min(Math.PI, oltre / raggio);
                s.perno.visible = a < Math.PI * .98;
                // gira attorno all'asse del rullo, verso l'interno
                s.perno.position.set(0, rullo.position.y + Math.sin(a) * raggio - hs / 2 * Math.cos(a), rullo.position.z - (1 - Math.cos(a)) * raggio);
                s.perno.rotation.x = -a;
            }
        }
        lampo.intensity = Math.sin(Math.min(1, p * 1.4) * Math.PI) * 18;
        lampo.position.x = -W * .6 + p * W * 1.4;
    }
    posa(0);
    renderer.render(scena, camera);

    let raf = 0, fatto = null, inizio = 0, salto = null;
    function ciclo(ora) {
        if (!inizio) inizio = ora;
        let t = ora - inizio;
        // il salto accelera il tempo: quello che manca passa in 260 ms
        if (salto) { if (salto.da === null) { salto.da = ora; salto.t0 = t; } t = salto.t0 + (ora - salto.da) * Math.max(1, (durata - salto.t0) / 260); }
        posa(Math.max(0, curva(Math.min(t, durata))));
        renderer.render(scena, camera);
        if (t < durata) raf = requestAnimationFrame(ciclo);
        else if (fatto) fatto();
    }

    return {
        apri() {
            return new Promise(ok => { fatto = ok; inizio = 0; raf = requestAnimationFrame(ciclo); });
        },
        completa() {
            if (!salto) salto = { da: null, t0: 0 };
        },
        distruggi() {
            cancelAnimationFrame(raf);
            scena.traverse(o => { if (o.geometry) o.geometry.dispose(); });
            materiale.dispose(); materialeArte?.dispose(); mappa?.dispose(); lamiera?.dispose(); rilievo?.dispose(); arm?.dispose();
            renderer.dispose();
            renderer.domElement.remove();
        }
    };
}
