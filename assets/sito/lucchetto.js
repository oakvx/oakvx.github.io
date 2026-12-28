/* Il lucchetto di Sicurezza: corpo d'ottone spazzolato, arco d'acciaio. Aperto prima della prima scelta,
   si chiude man mano che le scelte passano e all'ultima scatta giù, con un rimbalzo.
   Renderer, pause, calma e pulizia stanno in creaScena (assets/nero/scena.js). Senza WebGL resta il disegno. */
import { creaScena, inquadra } from '../nero/scena.js';
import { APERTO, arco } from './pagine/sicurezza.js';

const LARGO = 1.5, ALTO = 1.2, FONDO = 0.56, SMUSSO = 0.07, R = 0.47, TUBO = 0.115, FUORI = 0.44, ALZATA = 0.3, CIMA = ALTO / 2;
const SCATTO = 0.06, SGANCIO = 0.12, SALE = 0.12, CADUTA = 40, GIRATO = -0.42, GIRO = 0.3;
const SALTO = 0.07, SALTO_1 = 0.14, SALTO_2 = 0.09;
const salto = t => {
    if (t < SALTO_1) { const u = t / SALTO_1; return SALTO * 4 * u * (1 - u); }
    if (t < SALTO_1 + SALTO_2) { const u = (t - SALTO_1) / SALTO_2; return SALTO * 1.2 * u * (1 - u); }
    return 0;
};

export function avviaLucchetto(box, tela, { passate }) {
    const s = creaScena(tela, { fov: 26, alpha: true });
    if (!s) return null;
    const { THREE, renderer, scena, camera } = s;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    /* quello che si specchia nel metallo: un cielo, l'acqua sotto, due finestre lunghe */
    const intorno = new THREE.Scene(), stanza = new THREE.Mesh(new THREE.SphereGeometry(8, 32, 20), new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }));
    { const p = stanza.geometry.attributes.position, c = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 8, a = h > 0 ? [0.46 + h * 0.5, 0.48 + h * 0.5, 0.5 + h * 0.5] : [0.13 + (1 + h) * 0.12, 0.12 + (1 + h) * 0.12, 0.1 + (1 + h) * 0.12]; c.set(a, i * 3); }
        stanza.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    intorno.add(stanza);
    for (const [x, y, z, lx, ly, lz, k] of [[-4, 3, 3, 0.1, 5, 2, 7], [4.5, 1, 2, 0.1, 6, 0.6, 5], [0, 6, 1, 5, 0.1, 1.4, 6]]) {
        const luce = new THREE.Mesh(new THREE.BoxGeometry(lx, ly, lz), new THREE.MeshBasicMaterial());
        luce.material.color.setRGB(k, k * 0.96, k * 0.88); luce.position.set(x, y, z); intorno.add(luce);
    }
    const prem = new THREE.PMREMGenerator(renderer), ambiente = prem.fromScene(intorno, 0.02);
    scena.environment = ambiente.texture;
    intorno.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    const sole = new THREE.DirectionalLight('#fff1d8', 1.6); sole.position.set(-2.2, 3, 3.6); scena.add(sole);

    /* i segni della spazzola nell'ottone, e il nome inciso */
    const pelle = (disegna, w = 1024, h = 820) => { const t = document.createElement('canvas'); t.width = w; t.height = h; disegna(t.getContext('2d'), w, h); return t; };
    let n = 11; const caso = () => (n = n * 16807 % 2147483647) / 2147483647;
    const righe = (g, w, h, base, forza) => {
        g.fillStyle = base; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 2600; i++) { const v = caso() > 0.5 ? 255 : 0; g.fillStyle = `rgb(${v} ${v} ${v} / ${caso() * forza})`; g.fillRect(caso() * w - 200, caso() * h, 200 + caso() * w, 0.6 + caso() * 1.4); }
    };
    const incisa = (g, w, h, colore) => { g.fillStyle = colore; g.font = '900 118px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.letterSpacing = '-3px'; g.fillText('oakvx', w / 2, h * 0.9); };
    const rilievo = new THREE.CanvasTexture(pelle((g, w, h) => { righe(g, w, h, '#808080', 0.09); incisa(g, w, h, '#101010'); }));
    const ruvida = new THREE.CanvasTexture(pelle((g, w, h) => { righe(g, w, h, '#6a6a6a', 0.12); incisa(g, w, h, '#d0d0d0'); }));
    for (const t of [rilievo, ruvida]) t.anisotropy = 4;
    const ottone = new THREE.MeshPhysicalMaterial({ color: '#eab25a', metalness: 1, roughness: 0.56, roughnessMap: ruvida, bumpMap: rilievo, bumpScale: 1.2, clearcoat: 0.25, clearcoatRoughness: 0.3 });
    const acciaio = new THREE.MeshStandardMaterial({ color: '#dfe5e8', metalness: 1, roughness: 0.16 });
    const cromo = new THREE.MeshStandardMaterial({ color: '#b9c0c3', metalness: 1, roughness: 0.32 });
    const buio = new THREE.MeshStandardMaterial({ color: '#0a0806', roughness: 0.9 });

    const lucchetto = new THREE.Group(); scena.add(lucchetto);
    const forma = new THREE.Shape();
    { const w = LARGO - 2 * SMUSSO, h = ALTO - 2 * SMUSSO, r = 0.13, x = -w / 2, y = -h / 2;
        forma.moveTo(x + r, y); forma.lineTo(x + w - r, y); forma.quadraticCurveTo(x + w, y, x + w, y + r);
        forma.lineTo(x + w, y + h - r); forma.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        forma.lineTo(x + r, y + h); forma.quadraticCurveTo(x, y + h, x, y + h - r); forma.lineTo(x, y + r); forma.quadraticCurveTo(x, y, x + r, y); }
    const geo = new THREE.ExtrudeGeometry(forma, { depth: FONDO - 2 * SMUSSO, bevelEnabled: true, bevelThickness: SMUSSO, bevelSize: SMUSSO, bevelSegments: 6, curveSegments: 14 });
    geo.center();
    { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / LARGO + 0.5, p.getY(i) / ALTO + 0.5); }
    lucchetto.add(new THREE.Mesh(geo, ottone));
    // il cilindro della serratura
    const tondo = (r, l, m, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 48).rotateX(Math.PI / 2), m); o.position.set(0, 0.1, z); lucchetto.add(o); return o; };
    tondo(0.215, 0.03, cromo, FONDO / 2 + 0.004); tondo(0.165, 0.03, ottone, FONDO / 2 + 0.012);
    for (const [w, h, y] of [[0.05, 0.19, 0.1], [0.095, 0.055, 0.155]]) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), buio); o.position.set(0, y, FONDO / 2 + 0.016); lucchetto.add(o); }
    // i due fori dove entra l'arco
    for (const x of [-R, R]) { const o = new THREE.Mesh(new THREE.TorusGeometry(TUBO + 0.022, 0.018, 10, 40).rotateX(Math.PI / 2), cromo); o.position.set(x, CIMA, 0); lucchetto.add(o); const f = new THREE.Mesh(new THREE.CircleGeometry(TUBO + 0.02, 32).rotateX(-Math.PI / 2), buio); f.position.set(x, CIMA + 0.002, 0); lucchetto.add(f); }

    const perno = new THREE.Group(); lucchetto.add(perno); perno.position.set(-R, CIMA + FUORI, 0);
    const curva = new THREE.Mesh(new THREE.TorusGeometry(R, TUBO, 28, 72, Math.PI), acciaio); curva.position.x = R; perno.add(curva);
    for (const [x, l] of [[0, FUORI + 0.5], [2 * R, FUORI + 0.2]]) {
        const g = new THREE.Mesh(new THREE.CylinderGeometry(TUBO, TUBO, l, 32), acciaio); g.position.set(x, -l / 2, 0); perno.add(g);
        const punta = new THREE.Mesh(new THREE.SphereGeometry(TUBO, 24, 12), acciaio); punta.position.set(x, -l, 0); perno.add(punta);
    }
    // la tacca dove il chiavistello lo tiene
    const tacca = new THREE.Mesh(new THREE.TorusGeometry(TUBO, 0.022, 8, 32).rotateX(Math.PI / 2), buio); tacca.position.set(2 * R, -(FUORI + 0.08), 0); perno.add(tacca);

    /* sempre tutto dentro, aperto e chiuso */
    const punti = [], asse = new THREE.Vector3(0, 1, 0), T = TUBO + 0.03;
    for (const g of [GIRATO, GIRATO + GIRO]) {
        const p = (x, y, z) => punti.push(new THREE.Vector3(x, y, z).applyAxisAngle(asse, g));
        for (const x of [-LARGO / 2, LARGO / 2]) for (const z of [-FONDO / 2, FONDO / 2]) { p(x, -ALTO / 2, z); p(x, CIMA, z); }
        for (const [a, su] of [[0, 0], [-APERTO, ALZATA]]) for (const lx of [-T, 2 * R + T]) for (const z of [-T, T]) p(-R + lx * Math.cos(a) + z * Math.sin(a), CIMA + FUORI + su + R + T, lx * Math.sin(a) + z * Math.cos(a));
    }
    const dir = new THREE.Vector3(0.24, 0.24, 1).normalize(), misura = () => { inquadra(camera, punti, dir, new THREE.Vector3(0, 0.4, 0), 1.06); s.ridisegna(); };

    let a = arco(passate()), v = 0, chiuso = a < SCATTO, scossa = 0, dopo = Infinity, forza = 0, giro = 0;
    const giroDa = () => GIRO * (1 - Math.max(0, a) / APERTO);
    giro = giroDa();
    const applica = () => {
        const su = Math.max(0, a);
        // prima sale, poi gira: la gamba corta esce dal corpo prima di spostarsi
        perno.position.y = CIMA + FUORI + ALZATA * Math.min(1, su / SALE) + forza * salto(dopo);
        perno.rotation.y = su;
        lucchetto.position.y = -0.035 * scossa; lucchetto.rotation.z = 0.025 * scossa; lucchetto.rotation.y = GIRATO + giro;
    };
    s.ciclo(dt => {
        const m = arco(passate());
        if (m < SCATTO) chiuso = true; else if (m > SGANCIO) chiuso = false;
        if (chiuso) {
            v -= CADUTA * dt; a += v * dt;
            if (a <= 0) { const urto = -v - CADUTA * dt; a = v = 0; if (urto > 0.5) { dopo = 0; forza = Math.min(1, urto / 3); scossa = Math.min(1, scossa + forza); } }
        } else { v += ((m - a) * 110 - v * 16) * dt; a += v * dt; }
        dopo += dt; scossa *= Math.exp(-dt * 9);
        const g = giroDa(); giro += (g - giro) * (1 - Math.exp(-dt * 4));
        applica();
        return (chiuso ? a : Math.abs(m - a)) + Math.abs(v) + scossa + Math.abs(g - giro) > 1e-3 || dopo < SALTO_1 + SALTO_2;
    });
    const sveglia = () => {
        if (!document.documentElement.classList.contains('calm')) return s.risveglia();
        a = v = scossa = 0; chiuso = true; giro = GIRO; dopo = Infinity; applica(); s.ridisegna();
    };
    const ro = new ResizeObserver(misura); ro.observe(tela);
    misura(); sveglia(); applica(); s.ridisegna();
    box.classList.add('viva3d');
    tela.addEventListener('oakvx:scena-persa', () => box.classList.remove('viva3d'), { once: true });
    return { sveglia, distruggi() { ro.disconnect(); box.classList.remove('viva3d'); ambiente.dispose(); prem.dispose(); rilievo.dispose(); ruvida.dispose(); s.distruggi(); } };
}
