/* Il garage di Spinotto Felice: un'auto elettrica senza marchio su una pedana che gira, sotto una luce sola.
   Si vede quando nella pagina si spegne la luce: la serranda sale (casi.css) e l'auto accende i fari.
   Renderer, pause, calma e pulizia stanno in creaScena (assets/nero/scena.js). Senza WebGL resta il disegno piatto. */
import { creaScena, inquadra } from '../nero/scena.js';
import { tra } from './conti.js';

const VERDE = '#12a06a', GIRO = 0.28, INCLINA = 0.05, LARGA = 1.7, CINTURA = 0.96, RUOTA = 0.33;
const ASSI = [-1.27, 1.3];

export function avviaGarage(box, tela, { acceso }) {
    const s = creaScena(tela, { fov: 26, alpha: true });
    if (!s) return null;
    const { THREE, renderer, scena, camera } = s;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    /* quello che si specchia nella vernice: un capannone buio con tre neon */
    const intorno = new THREE.Scene();
    intorno.add(new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), new THREE.MeshBasicMaterial({ color: '#10201b', side: THREE.BackSide })));
    for (const [x, y, z, lx, lz, k] of [[0, 2.8, 0, 8, 0.7, 9], [0, 2.8, 2.6, 8, 0.35, 5], [-5.8, 0.4, 0, 0.1, 5, 1.6], [4, 1, -5.8, 2.4, 0.1, 2.2]]) {
        const neon = new THREE.Mesh(new THREE.BoxGeometry(lx, 0.12 + (lz < 0.2 ? 2 : 0), lz), new THREE.MeshBasicMaterial());
        neon.material.color.setRGB(k, k * 0.98, k * 0.9); neon.position.set(x, y, z); intorno.add(neon);
    }
    const prem = new THREE.PMREMGenerator(renderer), ambiente = prem.fromScene(intorno, 0.03);
    scena.environment = ambiente.texture;
    scena.environmentIntensity = 0.75;
    intorno.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });

    const lampada = new THREE.SpotLight('#fff3df', 60, 14, 0.62, 0.8, 1.6);
    lampada.position.set(-0.6, 5, 1.6); lampada.castShadow = true;
    lampada.shadow.mapSize.set(1024, 1024); lampada.shadow.bias = -0.0006; lampada.shadow.radius = 5;
    scena.add(lampada, lampada.target);

    const vernice = new THREE.MeshPhysicalMaterial({ color: VERDE, metalness: 0.35, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.06 });
    const vetro = new THREE.MeshPhysicalMaterial({ color: '#0a1114', metalness: 0.1, roughness: 0.06, clearcoat: 1 });
    const gomma = new THREE.MeshStandardMaterial({ color: '#131414', roughness: 0.86 });
    const lega = new THREE.MeshStandardMaterial({ color: '#c9ced0', metalness: 0.95, roughness: 0.28 });
    const nero = new THREE.MeshStandardMaterial({ color: '#0d0f10', roughness: 0.55 });
    const led = new THREE.MeshStandardMaterial({ color: '#dfe6e8', emissive: '#fff4d8', emissiveIntensity: 0, roughness: 0.2 });
    const rosso = new THREE.MeshStandardMaterial({ color: '#5b0b14', emissive: '#ff1e30', emissiveIntensity: 0, roughness: 0.25 });

    const inclina = new THREE.Group(), pedana = new THREE.Group(), auto = new THREE.Group();
    scena.add(inclina); inclina.add(pedana); pedana.add(auto);

    /* pavimento e pedana */
    const cemento = document.createElement('canvas'); cemento.width = cemento.height = 512;
    { const g = cemento.getContext('2d'); g.fillStyle = '#5d625f'; g.fillRect(0, 0, 512, 512);
        let n = 7; const caso = () => (n = n * 16807 % 2147483647) / 2147483647;
        for (let i = 0; i < 5200; i++) { const v = 70 + caso() * 60 | 0; g.fillStyle = `rgb(${v} ${v + 3} ${v} / ${0.05 + caso() * 0.12})`; g.beginPath(); g.arc(caso() * 512, caso() * 512, caso() * 9, 0, 7); g.fill(); } }
    const trama = new THREE.CanvasTexture(cemento); trama.colorSpace = THREE.SRGBColorSpace; trama.wrapS = trama.wrapT = THREE.RepeatWrapping; trama.repeat.set(3, 3);
    const terra = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ map: trama, roughness: 0.7, envMapIntensity: 0.25 }));
    terra.rotation.x = -Math.PI / 2; terra.position.y = -0.14; terra.receiveShadow = true; scena.add(terra);
    /* la parete in fondo: lamiera ondulata, con la luce dell'auto addosso */
    const onde = document.createElement('canvas'); onde.width = 64; onde.height = 4;
    { const g = onde.getContext('2d'), v = g.createLinearGradient(0, 0, 64, 0); for (const [q, c] of [[0, '#9fb0aa'], [0.35, '#6c7b76'], [0.5, '#33403c'], [0.65, '#6c7b76'], [1, '#9fb0aa']]) v.addColorStop(q, c); g.fillStyle = v; g.fillRect(0, 0, 64, 4); }
    const lamiera = new THREE.CanvasTexture(onde); lamiera.colorSpace = THREE.SRGBColorSpace; lamiera.wrapS = THREE.RepeatWrapping; lamiera.repeat.set(70, 1);
    const parete = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), new THREE.MeshStandardMaterial({ map: lamiera, metalness: 0.4, roughness: 0.6, envMapIntensity: 0.35 }));
    parete.position.set(0, 4.36, -4.6); parete.receiveShadow = true; scena.add(parete);
    const disco = new THREE.Mesh(new THREE.CylinderGeometry(2.62, 2.66, 0.12, 96), new THREE.MeshStandardMaterial({ color: '#2b3130', metalness: 0.7, roughness: 0.48 }));
    disco.position.y = -0.06; disco.receiveShadow = true; pedana.add(disco);

    /* un profilo di lato, estruso nella larghezza; in alto e in punta si stringe come le auto vere */
    function corpo(forma, larga, smusso, materiale, stringi) {
        const g = new THREE.ExtrudeGeometry(forma, { depth: larga - 2 * smusso, bevelEnabled: true, bevelThickness: smusso, bevelSize: smusso, bevelOffset: -smusso, bevelSegments: 5, curveSegments: 28 });
        g.translate(0, 0, -(larga - 2 * smusso) / 2);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * stringi(p.getX(i), p.getY(i)));
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, materiale); m.castShadow = true; auto.add(m);
        return m;
    }
    const punta = x => 1 - 0.13 * Math.pow(Math.min(1, Math.abs(x) / 2.06), 5);
    const spalle = y => 1 - 0.2 * tra((y - CINTURA) / 0.54, 0, 1);

    const scocca = new THREE.Shape();
    scocca.moveTo(-1.98, 0.24);
    for (const x of ASSI) { scocca.lineTo(x - 0.4, 0.24); scocca.absarc(x, RUOTA, 0.4, Math.PI, 0, true); scocca.lineTo(x + 0.4, 0.24); }
    scocca.lineTo(1.96, 0.24);
    scocca.quadraticCurveTo(2.09, 0.3, 2.08, 0.5);
    scocca.quadraticCurveTo(2.06, 0.74, 1.84, 0.82);
    scocca.quadraticCurveTo(1.45, 0.94, 1.02, 0.99);
    scocca.lineTo(-1.62, 1.03);
    scocca.quadraticCurveTo(-1.98, 1.02, -2.04, 0.84);
    scocca.quadraticCurveTo(-2.1, 0.5, -1.98, 0.24);
    corpo(scocca, LARGA, 0.09, vernice, x => punta(x));

    const cabina = new THREE.Shape();
    cabina.moveTo(1.12, 0.93);
    cabina.quadraticCurveTo(0.62, 1.3, 0.24, 1.42);
    cabina.quadraticCurveTo(-0.35, 1.53, -1.02, 1.45);
    cabina.quadraticCurveTo(-1.6, 1.32, -1.86, 0.96);
    cabina.lineTo(1.12, 0.93);
    corpo(cabina, LARGA * 0.9, 0.05, vetro, (x, y) => spalle(y));

    const tetto = new THREE.Shape();
    tetto.moveTo(0.3, 1.405);
    tetto.quadraticCurveTo(-0.35, 1.545, -1.05, 1.465);
    tetto.quadraticCurveTo(-1.42, 1.41, -1.7, 1.24);
    tetto.lineTo(-1.62, 1.22);
    tetto.quadraticCurveTo(-1.35, 1.36, -1.0, 1.415);
    tetto.quadraticCurveTo(-0.35, 1.48, 0.3, 1.36);
    corpo(tetto, LARGA * 0.91, 0.018, vernice, (x, y) => spalle(y));

    /* un pezzo dritto fra due punti: montanti, tagli delle porte, maniglie */
    function asta(a, b, sp, alto, materiale) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(sp, a.distanceTo(b), alto), materiale);
        m.position.copy(a).add(b).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
        auto.add(m); return m;
    }
    for (const z of [-1, 1]) {
        const fianco = (x, y) => V(x, y, z * (LARGA * 0.45 * spalle(y) + 0.004));
        asta(fianco(1.05, 0.97), fianco(0.26, 1.41), 0.06, 0.05, vernice);
        asta(fianco(-0.36, 0.98), fianco(-0.42, 1.46), 0.07, 0.02, nero);
        asta(fianco(-1.32, 1.0), fianco(-1.22, 1.4), 0.17, 0.04, vernice);
        const lato = z * (LARGA / 2 + 0.001);
        for (const x of [0.62, -0.36]) asta(V(x, 0.36, lato), V(x, 0.95, lato), 0.012, 0.006, nero);
        asta(V(-0.84, 0.52, lato), V(-1.0, 0.95, lato), 0.012, 0.006, nero);
        for (const x of [-0.2, -0.78]) { const m = asta(V(x - 0.1, 0.84, lato), V(x + 0.1, 0.84, lato), 0.03, 0.03, vernice); m.castShadow = false; }
        asta(V(-0.82, 0.27, lato * 0.985), V(0.85, 0.27, lato * 0.985), 0.08, 0.05, nero);
        const specchio = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), vernice);
        specchio.scale.set(0.75, 0.7, 1.05); specchio.position.set(0.72, 1.06, z * 0.92); specchio.castShadow = true; auto.add(specchio);
    }

    /* ruote: gomma bombata, cerchio a cinque razze, disco */
    const profilo = [[0.2, -0.1], [0.3, -0.115], [0.328, -0.085], [0.332, 0], [0.328, 0.085], [0.3, 0.115], [0.2, 0.1]].map(([r, y]) => new THREE.Vector2(r, y));
    const geoGomma = new THREE.LatheGeometry(new THREE.SplineCurve(profilo).getPoints(30), 56).rotateX(Math.PI / 2);
    const geoBordo = new THREE.TorusGeometry(0.212, 0.018, 12, 56), geoFondo = new THREE.CylinderGeometry(0.21, 0.21, 0.04, 40).rotateX(Math.PI / 2);
    const razza = new THREE.Shape(); razza.moveTo(-0.03, 0.03); razza.lineTo(-0.05, 0.205); razza.lineTo(0.05, 0.205); razza.lineTo(0.03, 0.03);
    const geoRazza = new THREE.ExtrudeGeometry(razza, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    const geoMozzo = new THREE.CylinderGeometry(0.045, 0.05, 0.04, 24).rotateX(Math.PI / 2);
    for (const x of ASSI) for (const z of [-1, 1]) {
        const r = new THREE.Group(); r.position.set(x, RUOTA, z * 0.76); r.scale.z = z;
        const g = new THREE.Mesh(geoGomma, gomma); g.castShadow = true;
        const f = new THREE.Mesh(geoFondo, nero); f.position.z = 0.05;
        const b = new THREE.Mesh(geoBordo, lega); b.position.z = 0.1;
        const m = new THREE.Mesh(geoMozzo, lega); m.position.z = 0.1;
        r.add(g, f, b, m);
        for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(geoRazza, lega); a.rotation.z = i / 5 * Math.PI * 2; a.position.z = 0.085; r.add(a); }
        auto.add(r);
    }
    const sotto = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.22, 1.3), nero); sotto.position.y = 0.36; auto.add(sotto);

    /* davanti e dietro: una striscia di luce e due gruppi ottici */
    const fascia = (x, y, larga, alta, mat, spesso = 0.05) => { const m = new THREE.Mesh(new THREE.BoxGeometry(spesso, alta, larga), mat); m.position.set(x, y, 0); auto.add(m); return m; };
    fascia(2.055, 0.4, 1.02, 0.15, nero);
    fascia(2.063, 0.66, 1.06, 0.022, led);
    fascia(-2.045, 0.86, 1.3, 0.05, rosso);
    fascia(-2.05, 0.4, 0.98, 0.16, nero);
    const geoFaro = new THREE.SphereGeometry(0.1, 24, 16), fari = [];
    for (const z of [-0.58, 0.58]) {
        const f = new THREE.Mesh(geoFaro, led); f.scale.set(0.5, 0.42, 1.35); f.position.set(2.0, 0.665, z); f.rotation.y = -Math.sign(z) * 0.3; auto.add(f);
        const l = new THREE.SpotLight('#fff1cf', 0, 9, 0.42, 0.7, 1.3); l.position.set(2.1, 0.66, z);
        l.target.position.set(6, -0.2, z * 1.3); auto.add(l, l.target); fari.push(l);
    }

    /* sempre tutta dentro, a qualunque punto del giro */
    const punti = [];
    for (let i = 0; i < 24; i++) { const a = i / 12 * Math.PI, x = Math.cos(a), z = Math.sin(a); punti.push(V(x * 2.5, -0.1, z * 2.5), V(x * 1.5, 1.5, z * 1.5)); }
    const dir = V(0, 0.3, 1).normalize(), misura = () => { inquadra(camera, punti, dir, V(0, 0.6, 0), 1.02, 12); s.ridisegna(); };

    let luce = 0, rx = 0, ry = 0, mira = [0, 0], buio = 0;
    pedana.rotation.y = -0.75;
    const applica = () => {
        fari.forEach(l => { l.intensity = 26 * luce; });
        led.emissiveIntensity = 0.15 + 3.4 * luce; rosso.emissiveIntensity = 2.6 * luce;
        inclina.rotation.set(rx, 0, ry);
    };
    s.ciclo(dt => {
        const su = acceso(), k = 1 - Math.exp(-dt * 6);
        luce += ((su ? 1 : 0) - luce) * k; rx += (mira[0] - rx) * k; ry += (mira[1] - ry) * k;
        pedana.rotation.y += GIRO * dt;
        applica();
        // a serranda chiusa non si vede niente: ci si ferma fino al prossimo scatto
        buio = su ? 0 : buio + dt;
        return su || buio < 1.3;
    });
    const muovi = e => {
        if (e.pointerType === 'touch') return;
        const r = box.getBoundingClientRect();
        mira = [((e.clientY - r.top) / r.height - 0.5) * 2 * INCLINA, -((e.clientX - r.left) / r.width - 0.5) * 2 * INCLINA];
    };
    const esce = () => { mira = [0, 0]; };
    box.addEventListener('pointermove', muovi); box.addEventListener('pointerleave', esce);
    const ro = new ResizeObserver(misura); ro.observe(tela);
    misura(); applica(); s.ridisegna();
    box.classList.add('viva3d');
    tela.addEventListener('oakvx:scena-persa', () => box.classList.remove('viva3d'), { once: true });
    return {
        sveglia() { if (document.documentElement.classList.contains('calm')) { luce = acceso() ? 1 : 0; applica(); s.ridisegna(); } else s.risveglia(); },
        distruggi() { ro.disconnect(); box.removeEventListener('pointermove', muovi); box.removeEventListener('pointerleave', esce); box.classList.remove('viva3d'); ambiente.dispose(); prem.dispose(); s.distruggi(); }
    };
}
