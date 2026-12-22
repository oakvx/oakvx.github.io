/* Il laghetto della home: acqua vista dall'alto che si increspa sotto il cursore,
   koi che nuotano sul fondo di sassi, papere di gomma che galleggiano, ninfee,
   petali e arbusti fioriti sui bordi, mossi dal vento.

   Come si disegna, a ogni fotogramma:
   1. una simulazione d'onda (altezza e velocità in una texture, due che si alternano)
      riceve le gocce del cursore, delle papere e dei pesci;
   2. il fondo (sassi, koi, ombre) si disegna in una texture a parte;
   3. papere, ninfee e fiori si disegnano capovolti in un'altra texture: il loro riflesso;
   4. per ogni punto dell'acqua lo shader segue due raggi: quello rifratto (Snell) scende
      fino al fondo, che è più basso al centro, e prende colore, caustiche e assorbimento;
      quello riflesso sale verso cielo, stelle, lampada e chiome degli alberi, o incontra
      il riflesso di papere e fiori. Fresnel decide quanto pesa ciascuno.

   5. sopra l'acqua: un velo di nebbia che scorre, pollini controluce e lucciole che si
      accendono e si specchiano sulla superficie.

   La luce segue l'ora di Sassuolo (giorno.js): alba da sinistra, giorno dall'alto,
   tramonto da destra, di notte la luna dietro al laghetto. Cielo, nebbia, quante lucciole
   e quanti pollini cambiano con lei. Sopra ci va il tempo che fa (meteo.js): nuvole, nebbia,
   pioggia che batte sull'acqua, neve che ci si scioglie.

   Un tocco breve spaventa i koi; tenendo premuto cadono briciole e i koi vengono a mangiarle.

   Asset Poly Haven (CC0), ridotti per il web: papera.gltf (Rubber Duck Toy),
   arbusto.gltf (Shrub 01, diviso nelle singole piante e alleggerito), sassi.jpg (River Small Rocks).
   Tutto il resto è codice. */
import * as THREE from 'three';
import { GLTFLoader } from '../../gioco/vendor/three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from '../../gioco/vendor/three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from '../../gioco/vendor/three/addons/utils/BufferGeometryUtils.js';
import { luceDelGiorno, minutiASassuolo } from './giorno.js';
import { SERENO, conMeteo, mescolaTempo } from './meteo.js';
import { KOI as CARATTERI, battuta, oggettiPer, postiPortali, toccato } from './abitanti.js';
import { CON_FOTO, modello as modelloOggetto, portale } from './oggetti.js';

const FOV = 40;
const INCLINA = THREE.MathUtils.degToRad(15);   // la camera guarda un po' in avanti: i riflessi si vedono
const FONDO = -1.35;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const angolo = a => Math.atan2(Math.sin(a), Math.cos(a));

/* le varietà di koi: base, macchie, terzo colore */
const KOI = [
    ['#f4efe6', '#e2401c', '#e2401c'],   // kohaku
    ['#f4efe6', '#e5481f', '#151515'],   // sanke
    ['#ec8a1c', '#f6b23a', '#f6b23a'],   // ogon arancio
    ['#1a1a1a', '#e24a1e', '#f4efe6'],   // showa
    ['#f6efe0', '#f2c14a', '#f2c14a'],   // yamabuki chiaro
    ['#e86a1a', '#f4efe6', '#e86a1a'],   // arancio e bianco
];

const GLSL_RUMORE = /* glsl */`
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec2 hash2(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
    float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
    }
    float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
`;

/* ----------------------------------------------------------- simulazione */
const SIM_VERT = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const SIM_FRAG = /* glsl */`
    precision highp float;
    uniform sampler2D stato;
    uniform vec2 px;
    uniform vec2 rett;        // misure del rettangolo simulato, in unità del mondo
    uniform vec4 gocce[8];    // u, v, raggio (mondo), forza
    uniform int quante;
    varying vec2 vUv;
    void main() {
        vec4 c = texture2D(stato, vUv);
        float e = texture2D(stato, vUv + vec2(px.x, 0.0)).r, o = texture2D(stato, vUv - vec2(px.x, 0.0)).r;
        float n = texture2D(stato, vUv + vec2(0.0, px.y)).r, s = texture2D(stato, vUv - vec2(0.0, px.y)).r;
        // dove l'acqua è già mossa (alta o ripida) una goccia aggiunge sempre meno: girando a lungo col
        // cursore le onde restano onde, con pendenze da acqua vera, invece di sommarsi fino a rompere
        // riflesso e rifrazione. La pendenza è in unità del mondo: vale uguale con ogni griglia.
        float ripida = length(vec2(e - o, n - s) / (2.0 * rett * px));
        float spazio = (1.0 - smoothstep(0.04, 0.16, abs(c.r))) * (1.0 - smoothstep(0.12, 0.3, ripida));
        for (int i = 0; i < 8; i++) {
            if (i >= quante) break;
            float d = length((vUv - gocce[i].xy) * rett) / gocce[i].z;
            if (d < 1.0) c.r += (cos(d * 3.14159) * 0.5 + 0.5) * gocce[i].w * spazio;
        }
        float media = (e + o + n + s) * 0.25;
        c.g += (media - c.r) * 2.0;
        c.g *= 0.991;
        c.r += c.g;
        c.r *= 0.999;
        // i bordi assorbono: niente onde che rimbalzano contro lo schermo
        vec2 b = smoothstep(0.0, 0.04, vUv) * smoothstep(0.0, 0.04, 1.0 - vUv);
        c.rg *= mix(0.9, 1.0, b.x * b.y);
        gl_FragColor = c;
    }
`;

/* ----------------------------------------------------------- superficie */
const ACQUA_VERT = /* glsl */`
    varying vec3 vW;
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const ACQUA_FRAG = /* glsl */`
    uniform sampler2D sotto, sim, riflessi;
    uniform vec2 ris, simPx;
    uniform vec4 rett;        // x0, z0, larghezza, profondità del rettangolo simulato
    uniform float t, haSim, haRiflessi, fondoY, cella, foglie;
    uniform vec3 lampada;     // verso la luce (sole o luna) che si specchia nell'acqua
    uniform vec3 lampadaCol;
    uniform float lampadaForza;
    uniform vec3 cieloOr, cieloZen, nuvoleCol, diffusione;
    uniform float stelle, forzaBagliore;
    uniform vec4 lucci[12];   // lucciole sopra l'acqua: x, y, z, intensità
    uniform vec3 lucciCol;
    uniform vec3 bagliore;
    uniform float raggioBagliore;
    uniform vec2 vasca;       // mezze misure del laghetto: più basso sui bordi
    uniform mat4 vp;
    varying vec3 vW;
    ${GLSL_RUMORE}

    float cellaW(vec2 p, float t) {
        vec2 i = floor(p), f = fract(p);
        float d1 = 8.0, d2 = 8.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 o = 0.5 + 0.42 * sin(t * 0.8 + 6.2831 * hash2(i + g));
            float d = length(g + o - f);
            if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        return d2 - d1;
    }
    float caustiche(vec2 p, float t) {
        p += 0.35 * vec2(vnoise(p * 0.6 + t * 0.07), vnoise(p * 0.6 - t * 0.06 + 5.0));
        float a = 1.0 - smoothstep(0.0, 0.2, cellaW(p * 0.85, t));
        float b = 1.0 - smoothstep(0.0, 0.24, cellaW(p * 1.3 + vec2(3.1, 1.7), t * 1.25));
        float chiazze = smoothstep(0.25, 0.75, vnoise(p * 0.22 + t * 0.02));
        return (a * a * 0.8 + b * b * 0.5) * (0.35 + 0.65 * chiazze);
    }
    vec2 onda(vec2 p, vec2 d, float k, float s, float a) { return d * k * a * cos(dot(p, d) * k + t * s); }
    vec2 suv(vec2 p) { return (p - rett.xy) / rett.zw; }
    float h(vec2 u) { return texture2D(sim, u).r; }

    /* profondità del laghetto: sui bordi è basso e si vedono i sassi, al centro è scuro */
    float profondita(vec2 p) {
        vec2 q = abs(p) / vasca;
        float bordo = max(q.x, q.y);
        return mix(1.6, 0.5, smoothstep(0.55, 1.05, bordo)) + (fbm(p * 0.5) - 0.5) * 0.4;
    }

    /* quello che sta sopra il laghetto, visto riflesso: cielo, stelle, lampada, chiome */
    vec3 cielo(vec3 R) {
        float e = clamp(R.y, 0.0, 1.0);
        vec3 c = mix(cieloOr, cieloZen, pow(e, 0.7));
        vec2 q = R.xz / (R.y + 0.3);
        float nub = smoothstep(0.5, 0.85, fbm(q * 1.4 + vec2(t * 0.012, 0.0)));
        c = mix(c, nuvoleCol, nub * 0.45);
        vec2 sq = floor(q * 70.0);
        float st = step(0.996, hash(sq)) * (0.55 + 0.45 * sin(t * 1.7 + hash(sq + 3.0) * 40.0));
        c += st * 0.9 * (1.0 - nub) * stelle;
        float l = max(dot(R, lampada), 0.0);
        c += lampadaCol * lampadaForza * (pow(l, 3000.0) * 1.5 + pow(l, 60.0) * 0.1);
        // rami e foglie che si sporgono sull'acqua, scuri contro il cielo
        float lato = smoothstep(0.18, 0.7, length(R.xz));
        float fo = fbm(q * 2.4 + 3.0) + fbm(q * 7.0) * 0.25;
        float chioma = smoothstep(0.5, 0.56, fo + lato * 0.45 - 0.18) * lato * foglie;
        c = mix(c, vec3(0.008, 0.025, 0.018) + vec3(0.02, 0.05, 0.025) * vnoise(q * 30.0), chioma);
        return c;
    }

    void main() {
        vec2 p = vW.xz;
        vec2 g = vec2(0.0);
        g += onda(p, vec2(0.8, 0.6), 2.1, 1.0, 0.008);
        g += onda(p, vec2(-0.5, 0.86), 3.3, 1.5, 0.005);
        g += onda(p, vec2(0.95, -0.3), 6.1, 2.3, 0.0025);
        // increspature piccole in tante direzioni: spezzano il riflesso della luna in luccichii
        for (int i = 0; i < 7; i++) {
            float a = float(i) * 2.399 + 0.4;
            vec2 d = vec2(cos(a), sin(a));
            float k = 7.0 + float(i) * 2.3;
            g += onda(p, d, k, 2.2 + float(i) * 0.37, 0.0022 / (1.0 + float(i) * 0.25));
        }
        if (haSim > 0.5) {
            vec2 u = suv(p);
            g += vec2(h(u + vec2(simPx.x, 0.0)) - h(u - vec2(simPx.x, 0.0)), h(u + vec2(0.0, simPx.y)) - h(u - vec2(0.0, simPx.y))) / (2.0 * cella) * 2.6;
        }
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
        vec3 V = normalize(cameraPosition - vW);

        /* rifrazione: il raggio entra in acqua (Snell), scende fino al fondo */
        vec3 T = refract(-V, n, 0.75);
        float ty = max(-T.y, 0.25);
        vec3 B = vW + T * (profondita(p) / ty);
        B = vW + T * (profondita(B.xz) / ty);
        vec3 Pf = vW + T * (-fondoY / ty);
        vec4 c4 = vp * vec4(Pf, 1.0);
        vec2 uv = clamp(c4.xy / c4.w * 0.5 + 0.5, 0.001, 0.999);
        vec3 fondo = texture2D(sotto, uv).rgb;

        /* caustiche: la luce che le onde concentrano sul fondo */
        float ca = caustiche(B.xz * 0.9, t);
        float cs = 0.0;
        if (haSim > 0.5) {
            vec2 b = suv(B.xz);
            float lap = h(b + vec2(simPx.x, 0.0)) + h(b - vec2(simPx.x, 0.0)) + h(b + vec2(0.0, simPx.y)) + h(b - vec2(0.0, simPx.y)) - 4.0 * h(b);
            cs = clamp(-lap / (cella * cella) * 0.06, -0.45, 2.4);
        }
        vec2 dg = (B.xz - bagliore.xz) / raggioBagliore;
        float bg = exp(-dot(dg, dg));
        fondo *= 0.6 + ca * (0.55 + bg * 0.7 * forzaBagliore) + cs;
        fondo += mix(vec3(1.0, 0.5, 0.16), lampadaCol, 0.4) * bg * forzaBagliore * (0.05 + ca * 0.12 + max(cs, 0.0) * 0.15);

        /* l'acqua assorbe: il rosso sparisce per primo, il fondo diventa blu e verde */
        float L = length(B - vW);
        vec3 assorbe = exp(-vec3(0.5, 0.21, 0.07) * L);
        vec3 sottoCol = fondo * assorbe + diffusione * (1.0 - assorbe);

        /* riflessione: il raggio rimbalza verso il cielo, o verso papere e fiori */
        vec3 R = reflect(-V, n);
        vec3 rif = cielo(R);
        if (haRiflessi > 0.5) {
            vec4 o = texture2D(riflessi, clamp(gl_FragCoord.xy / ris + n.xz * vec2(0.08, -0.08), 0.001, 0.999));
            rif = mix(rif, o.rgb * 0.7, o.a * 0.85);
        }
        float fr = 0.02 + 0.98 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
        fr = clamp(fr * 1.6 + 0.03, 0.0, 1.0);
        vec3 col = mix(sottoCol, rif, fr);

        float sp = max(dot(R, lampada), 0.0);
        col += lampadaCol * lampadaForza * pow(sp, 6000.0) * 1.4;

        /* le lucciole accendono l'acqua sotto di sé: un punto vivo e un alone largo */
        for (int i = 0; i < 12; i++) {
            vec4 lu = lucci[i];
            if (lu.w > 0.001) {
                vec2 d = p - lu.xz;
                float r2 = dot(d, d);
                float alto = 0.1 + lu.y;
                col += lucciCol * lu.w * (exp(-r2 / (0.0025 + alto * 0.006)) * 0.55 + exp(-r2 / (0.06 + alto * 0.16)) * 0.16);
            }
        }

        vec2 vg = gl_FragCoord.xy / ris - 0.5;
        col *= 1.0 - dot(vg, vg) * 0.8;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }
`;

/* ----------------------------------------------------------------- koi */
const KOI_VERT = /* glsl */`
    uniform float fase, ampiezza, curva;
    varying vec3 vP;
    varying vec3 vN;
    void main() {
        vec3 p = position;
        float w = clamp(0.45 - p.x, 0.0, 2.0);
        p.z += sin(p.x * 7.0 + fase) * ampiezza * w * w + curva * w * w * 0.35;
        vP = position;
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
`;
const KOI_FRAG = /* glsl */`
    uniform vec3 cA, cB, cC;
    uniform float seme, pinna;
    varying vec3 vP;
    varying vec3 vN;
    ${GLSL_RUMORE}
    void main() {
        vec3 col = cA;
        float m = fbm(vP.xz * vec2(5.0, 8.0) + seme);
        col = mix(col, cB, smoothstep(0.47, 0.53, m));
        float s = fbm(vP.xz * vec2(9.0, 12.0) + seme * 3.7);
        col = mix(col, cC, smoothstep(0.62, 0.66, s));
        float l = 0.5 + 0.6 * clamp(dot(vN, normalize(vec3(0.3, 0.6, 1.0))), 0.0, 1.0);
        col *= l;
        if (pinna > 0.5) col = mix(cB, cA, 0.45) * 1.08;
        gl_FragColor = vec4(col, pinna > 0.5 ? 0.62 : 1.0);
        #include <colorspace_fragment>
    }
`;

/* --------------------------------------------- nebbia, pollini, lucciole */
const NEBBIA_VERT = /* glsl */`
    varying vec3 vW;
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const NEBBIA_FRAG = /* glsl */`
    uniform float t, nebbia;
    uniform vec3 nebbiaCol;
    uniform vec2 ris;
    varying vec3 vW;
    ${GLSL_RUMORE}
    void main() {
        vec2 p = vW.xz;
        // due strati che scorrono in direzioni diverse: la nebbia si apre e si richiude
        float a = fbm(p * 0.28 + vec2(t * 0.022, -t * 0.009));
        float b = fbm(p * 0.6 - vec2(t * 0.014, t * 0.019) + 11.0);
        float f = smoothstep(0.3, 0.82, a * 0.65 + b * 0.45);
        // più fitta verso i bordi dello schermo, più rada al centro dove si legge
        vec2 s = gl_FragCoord.xy / ris - 0.5;
        float bordo = 0.55 + 0.45 * smoothstep(0.05, 0.5, length(s * vec2(1.0, 1.3)));
        gl_FragColor = vec4(nebbiaCol, nebbia * (0.25 + 0.75 * f) * bordo);
    }
`;
/* pioggia e neve: ogni goccia sa da sola dove si trova, dal tempo e dal suo seme. A ogni giro
   cade in un punto nuovo. Più è forte, più gocce passano la soglia. */
const CADUTA = /* glsl */`
    attribute vec4 aSeme;     // x, z, fase, soglia (0..1)
    uniform float t, forza, quota, giri;
    uniform vec2 area;
    varying float vA;
    float caso(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 dove(out float k) {
        float g = t * giri * (0.85 + aSeme.w * 0.3) + aSeme.z * 20.0;
        k = fract(g);
        float n = mod(floor(g), 97.0);
        return vec3((fract(aSeme.x + caso(vec2(n, aSeme.z))) * 2.0 - 1.0) * area.x, (1.0 - k) * quota,
            (fract(aSeme.y + caso(vec2(aSeme.z, n))) * 2.0 - 1.0) * area.y);
    }
`;
const PIOGGIA_VERT = /* glsl */`
    attribute float aCoda;    // 0 = testa della goccia, 1 = coda più in alto
    ${CADUTA}
    void main() {
        float k;
        vec3 p = dove(k);
        p.y += aCoda * 0.45;
        p.x += p.y * 0.06;    // un filo di vento
        vA = step(aSeme.w, forza) * (1.0 - aCoda) * smoothstep(0.0, 0.25, k);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
`;
const NEVE_VERT = /* glsl */`
    uniform float scala;
    ${CADUTA}
    void main() {
        float k;
        vec3 p = dove(k);
        p.x += sin(t * 0.9 + aSeme.z * 40.0) * 0.18;
        p.z += cos(t * 0.7 + aSeme.z * 31.0) * 0.14;
        // appare in alto, tocca l'acqua e si scioglie
        vA = step(aSeme.w, forza) * smoothstep(0.0, 0.15, k) * (1.0 - smoothstep(0.93, 1.0, k));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (9.0 + aSeme.x * 9.0) * scala / -mv.z;
    }
`;
const PIOGGIA_FRAG = /* glsl */`
    uniform vec3 colore; uniform float alfa; varying float vA;
    void main() { if (vA < 0.01) discard; gl_FragColor = vec4(colore, vA * alfa); }
`;
const NEVE_FRAG = /* glsl */`
    uniform vec3 colore; uniform float alfa; varying float vA;
    void main() {
        vec2 q = gl_PointCoord - 0.5;
        float a = (1.0 - smoothstep(0.12, 0.5, length(q))) * vA * alfa;
        if (a < 0.01) discard;
        gl_FragColor = vec4(colore, a);
    }
`;

/* punti luminosi morbidi: un nucleo e un alone, sommati alla luce che c'è già */
const LUCI_VERT = /* glsl */`
    attribute float aLuce;
    attribute float aTaglia;
    uniform float scala;
    varying float vL;
    void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aTaglia * scala / -mv.z;
        vL = aLuce;
    }
`;
const LUCI_FRAG = /* glsl */`
    uniform vec3 colore;
    uniform float nucleo, alone;
    varying float vL;
    void main() {
        vec2 q = gl_PointCoord - 0.5;
        float r2 = dot(q, q) * 4.0;
        float c = exp(-r2 * nucleo);
        float h = exp(-r2 * 3.2) * alone;
        float a = (c + h) * vL;
        if (a < 0.004) discard;
        gl_FragColor = vec4(colore * (c * 1.3 + h) * vL, 1.0);
    }
`;

function geometriaKoi() {
    const g = new THREE.SphereGeometry(1, 28, 14);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const t = (x + 1) / 2;                       // 0 coda, 1 testa
        const w = 0.16 * Math.pow(Math.sin(Math.PI * (0.06 + 0.9 * t)), 0.75) * (0.3 + 0.7 * t);
        p.setXYZ(i, x * 0.5, y * w * 0.75, z * w);
    }
    g.computeVertexNormals();
    return g;
}

function geometriaPinne() {
    const coda = new THREE.Shape();
    coda.moveTo(0, 0);
    coda.quadraticCurveTo(-0.14, 0.2, -0.3, 0.19);
    coda.quadraticCurveTo(-0.2, 0.0, -0.3, -0.19);
    coda.quadraticCurveTo(-0.14, -0.2, 0, 0);
    const pinna = (lato) => {
        const s = new THREE.Shape();
        s.moveTo(0, 0);
        s.quadraticCurveTo(-0.02, 0.13 * lato, -0.12, 0.15 * lato);
        s.quadraticCurveTo(-0.1, 0.04 * lato, 0, 0);
        return s;
    };
    const geo = [new THREE.ShapeGeometry(coda, 8), new THREE.ShapeGeometry(pinna(1), 6), new THREE.ShapeGeometry(pinna(-1), 6)];
    geo[0].translate(-0.47, 0, 0);
    geo[1].translate(0.17, 0.06, 0);
    geo[2].translate(0.17, -0.06, 0);
    // le forme stanno su XY: si stendono sul piano orizzontale
    geo.forEach(g => g.rotateX(-Math.PI / 2));
    const tutte = new THREE.BufferGeometry();
    const pos = [], nor = [], idx = [];
    let base = 0;
    for (const g of geo) {
        const pp = g.attributes.position, nn = g.attributes.normal, ii = g.index;
        for (let i = 0; i < pp.count; i++) { pos.push(pp.getX(i), pp.getY(i), pp.getZ(i)); nor.push(nn.getX(i), nn.getY(i), nn.getZ(i)); }
        for (let i = 0; i < ii.count; i++) idx.push(ii.getX(i) + base);
        base += pp.count;
    }
    tutte.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    tutte.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    tutte.setIndex(idx);
    return tutte;
}

/* --------------------------------------------------------- piccole texture */
function texturaOmbra() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.5, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
}

/* ------------------------------------------------------- ninfee vere
   Una foglia di ninfea vista dall'alto: verde cerato e a chiazze, venature che partono dal
   picciolo al centro e si biforcano verso il bordo, un margine rossiccio sulle foglie più
   vecchie, qualche morso e qualche goccia d'acqua. Dalle venature viene anche il rilievo. */
function rumore2D(seme) {
    // valore pseudo-casuale liscio su una griglia, abbastanza per macchie e rilievi
    const P = new Uint8Array(512);
    for (let i = 0; i < 256; i++) P[i] = i;
    let s = seme * 9301 + 49297;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [P[i], P[j]] = [P[j], P[i]]; }
    for (let i = 0; i < 256; i++) P[i + 256] = P[i];
    const f = t => t * t * (3 - 2 * t);
    return (x, y) => {
        const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, fx = x - Math.floor(x), fy = y - Math.floor(y);
        const a = P[P[X] + Y] / 255, b = P[P[X + 1] + Y] / 255, c = P[P[X] + Y + 1] / 255, d = P[P[X + 1] + Y + 1] / 255;
        const u = f(fx), v = f(fy);
        return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
}

export const TIPI_NINFEA = [
    { base: [30, 78, 26], scuro: [14, 44, 16], chiaro: [62, 112, 36], margine: [96, 34, 30], rosso: 0.3, vecchia: 0.1 },
    { base: [26, 70, 30], scuro: [12, 38, 18], chiaro: [56, 102, 40], margine: [92, 30, 30], rosso: 0.75, vecchia: 0.15 },
    { base: [52, 88, 28], scuro: [30, 58, 18], chiaro: [98, 124, 46], margine: [120, 80, 30], rosso: 0.45, vecchia: 0.6 },
];

/* la foglia disegnata pixel per pixel: costa centinaia di millisecondi, quindi si fa una volta sola,
   con scripts/prepara_ninfee.cjs, e il sito carica le immagini pronte (ninfea-N.webp, ninfea-N-nor.webp) */
export function disegnaFogliaNinfea(tipo, seme) {
    const S = 512, C = S / 2, R = S / 2 - 2;
    const n = rumore2D(seme), n2 = rumore2D(seme + 17);
    const colore = new Uint8ClampedArray(S * S * 4);
    const alto = new Float32Array(S * S);
    // venature: raggi dal centro che curvano un poco e si biforcano due volte
    const vene = document.createElement('canvas'); vene.width = vene.height = S;
    const vx = vene.getContext('2d');
    vx.lineCap = 'round';
    const nVene = 26 + (seme % 6);
    const ramo = (x, y, a, lung, largo, passi, liv) => {
        vx.lineWidth = largo;
        vx.beginPath(); vx.moveTo(x, y);
        for (let i = 0; i < passi; i++) {
            a += (n(x * 0.015 + liv * 9, y * 0.015) - 0.5) * 0.05;
            x += Math.cos(a) * lung / passi; y += Math.sin(a) * lung / passi;
            vx.lineTo(x, y);
            if (Math.hypot(x - C, y - C) > R * 0.97) break;
        }
        vx.stroke();
        if (liv < 2 && Math.hypot(x - C, y - C) < R * 0.9) {
            const resto = R - Math.hypot(x - C, y - C);
            ramo(x, y, a - 0.11, resto * 1.05, largo * 0.75, 10, liv + 1);
            ramo(x, y, a + 0.11, resto * 1.05, largo * 0.75, 10, liv + 1);
        }
    };
    vx.strokeStyle = '#fff';
    vx.filter = 'blur(1.3px)';
    for (let i = 0; i < nVene; i++) {
        const a = (i / nVene) * Math.PI * 2 + (n(i, 3) - 0.5) * 0.15;
        ramo(C, C, a, R * (0.5 + n(i, 7) * 0.25), 1.7, 14, 0);
    }
    const vd = vx.getImageData(0, 0, S, S).data;
    // morsi sul bordo e qualche buco
    const morsi = [];
    for (let i = 0; i < 2 + (seme % 3); i++) morsi.push([rand(0, Math.PI * 2), rand(0.03, 0.07) * R]);
    const buchi = [];
    for (let i = 0; i < (seme % 4 === 0 ? 2 : 0); i++) { const a = rand(0, 6.28), d = rand(0.3, 0.75) * R; buchi.push([C + Math.cos(a) * d, C + Math.sin(a) * d, rand(3, 7)]); }
    const gocce = [];
    for (let i = 0; i < 3 + (seme % 4); i++) { const a = rand(0, 6.28), d = rand(0.15, 0.8) * R; gocce.push([C + Math.cos(a) * d, C + Math.sin(a) * d, rand(2.5, 6)]); }

    const mix = (a, b, t) => a + (b - a) * t;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const i = y * S + x, dx = x - C, dy = y - C, d = Math.hypot(dx, dy) / R, ang = Math.atan2(dy, dx);
        let r = R * (1 + (n(ang * 3 + 10, 1.5) - 0.5) * 0.025);
        for (const [ma, mr] of morsi) {
            const da = Math.atan2(Math.sin(ang - ma), Math.cos(ang - ma)) * R;
            const dentro = mr * mr - da * da;
            if (dentro > 0) r = Math.min(r, R - Math.sqrt(dentro) * 1.1);
        }
        let a = Math.hypot(dx, dy) < r ? 255 : 0;
        for (const [bx, by, br] of buchi) {
            const q = Math.hypot(x - bx, y - by) / (br * (1 + (n(x * 0.3, y * 0.3) - 0.5) * 0.6));
            if (q < 1) a = 0;
        }
        // macchie: grandi chiazze di verde chiaro e scuro, più una grana fine
        const m = n(x * 0.012, y * 0.012) * 0.6 + n(x * 0.04, y * 0.04) * 0.3 + n2(x * 0.15, y * 0.15) * 0.1;
        const vena = vd[i * 4] / 255;
        let cr = mix(tipo.scuro[0], tipo.chiaro[0], m), cg = mix(tipo.scuro[1], tipo.chiaro[1], m), cb = mix(tipo.scuro[2], tipo.chiaro[2], m);
        cr = mix(cr, tipo.base[0], 0.45); cg = mix(cg, tipo.base[1], 0.45); cb = mix(cb, tipo.base[2], 0.45);
        // il bordo si scurisce e, sulle foglie più vecchie, arrossa o ingiallisce
        const bordo = Math.max(0, Math.min(1, (d - 0.88) / 0.11)) * (0.5 + n2(ang * 4, 2) * 0.8);
        const rossore = Math.min(1, bordo * tipo.rosso);
        cr = mix(cr, tipo.margine[0], rossore); cg = mix(cg, tipo.margine[1], rossore); cb = mix(cb, tipo.margine[2], rossore);
        // chiazze marroni sparse sulle vecchie
        const marrone = Math.max(0, n(x * 0.05 + 40, y * 0.05) - 0.82) * 5 * tipo.vecchia;
        cr = mix(cr, 96, marrone); cg = mix(cg, 70, marrone); cb = mix(cb, 34, marrone);
        // venature più chiare
        cr = mix(cr, tipo.chiaro[0] * 1.2, vena * 0.22); cg = mix(cg, tipo.chiaro[1] * 1.15, vena * 0.22); cb = mix(cb, tipo.chiaro[2] * 1.05, vena * 0.16);
        // il punto del picciolo
        const centro = Math.max(0, 1 - Math.hypot(dx, dy) / 7);
        cr = mix(cr, 160, centro * 0.6); cg = mix(cg, 170, centro * 0.6); cb = mix(cb, 90, centro * 0.6);
        // gocce d'acqua: bordo scuro, centro chiaro, un punto di luce
        let h = -vena * 0.12 + (m - 0.5) * 0.35 + Math.pow(d, 10) * 1.2;
        for (const [gx, gy, gr] of gocce) {
            const q = Math.hypot(x - gx, y - gy) / gr;
            if (q < 1) {
                const anello = Math.pow(q, 6);
                cr = mix(cr, cr * 0.55, anello); cg = mix(cg, cg * 0.6, anello); cb = mix(cb, cb * 0.65, anello);
                const luce = Math.max(0, 1 - Math.hypot(x - gx + gr * 0.35, y - gy + gr * 0.35) / (gr * 0.32));
                cr = mix(cr, 255, luce); cg = mix(cg, 255, luce); cb = mix(cb, 250, luce);
                h += Math.sqrt(1 - q * q) * 2;
            }
        }
        colore[i * 4] = cr; colore[i * 4 + 1] = cg; colore[i * 4 + 2] = cb; colore[i * 4 + 3] = a;
        alto[i] = h;
    }
    const tela = document.createElement('canvas'); tela.width = tela.height = S;
    tela.getContext('2d').putImageData(new ImageData(colore, S, S), 0, 0);
    // rilievo: normali dalle differenze di altezza
    const nor = new Uint8ClampedArray(S * S * 4);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const i = y * S + x;
        const sx = alto[y * S + Math.min(S - 1, x + 1)] - alto[y * S + Math.max(0, x - 1)];
        const sy = alto[Math.min(S - 1, y + 1) * S + x] - alto[Math.max(0, y - 1) * S + x];
        const k = 1.6, l = Math.hypot(sx * k, sy * k, 1);
        nor[i * 4] = (-sx * k / l * 0.5 + 0.5) * 255;
        nor[i * 4 + 1] = (sy * k / l * 0.5 + 0.5) * 255;
        nor[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255;
        nor[i * 4 + 3] = 255;
    }
    const telaN = document.createElement('canvas'); telaN.width = telaN.height = S;
    telaN.getContext('2d').putImageData(new ImageData(nor, S, S), 0, 0);
    return { colore: tela, normali: telaN };
}

/* il materiale della foglia: le texture arrivano pronte da file; se mancano, si disegnano qui.
   Lucida ma senza clearcoat: un materiale standard si compila molto più in fretta. */
function materialeNinfea(i, fatto) {
    const mat = new THREE.MeshStandardMaterial({
        normalScale: new THREE.Vector2(1.15, 1.15),
        color: '#b9bdb5', alphaTest: 0.5, roughness: 0.36, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.75,
    });
    const usa = (colore, normali) => {
        colore.colorSpace = THREE.SRGBColorSpace;
        colore.anisotropy = 4;
        mat.map = colore; mat.normalMap = normali; mat.needsUpdate = true;
    };
    const disegna = () => {
        const { colore, normali } = disegnaFogliaNinfea(TIPI_NINFEA[i], i * 7 + 3);
        usa(new THREE.CanvasTexture(colore), new THREE.CanvasTexture(normali));
    };
    const caricatore = new THREE.TextureLoader();
    const qui = f => new URL(f, import.meta.url).href;
    let pronte = 0, errore = false;
    const mappe = [];
    const una = (k, tex) => {
        mappe[k] = tex;
        if (++pronte < 2) return;
        if (errore) disegna(); else usa(mappe[0], mappe[1]);
        fatto();
    };
    const sbaglia = k => { errore = true; una(k, null); };
    caricatore.load(qui(`ninfea-${i + 1}.webp`), t => una(0, t), undefined, () => sbaglia(0));
    caricatore.load(qui(`ninfea-${i + 1}-nor.webp`), t => una(1, t), undefined, () => sbaglia(1));
    return mat;
}

/* la foglia: un disco con il taglio fino al centro, il bordo appena rialzato e ondulato */
function geometriaNinfea(r) {
    const tacca = rand(0.12, 0.26), inizio = rand(0, Math.PI * 2), giri = 72, anelli = 10;
    const pos = [], uv = [], idx = [];
    const seme = rand(0, 100);
    for (let j = 0; j <= anelli; j++) {
        const d = j / anelli;
        for (let i = 0; i <= giri; i++) {
            // l'apertura del taglio si stringe verso il centro
            const t = i / giri, ap = tacca * Math.pow(d, 0.5);
            const a = inizio + ap / 2 + t * (Math.PI * 2 - ap);
            const onda = 1 + Math.sin(a * 5 + seme) * 0.012 + Math.sin(a * 11 + seme * 2) * 0.006;
            const x = Math.cos(a) * d * r * onda, z = Math.sin(a) * d * r * onda;
            const y = Math.pow(d, 7) * r * 0.08 + Math.sin(a * 3 + seme) * Math.pow(d, 3) * r * 0.012;
            pos.push(x, y, z);
            uv.push(0.5 + Math.cos(a) * d * 0.5 * onda, 0.5 - Math.sin(a) * d * 0.5 * onda);
        }
    }
    for (let j = 0; j < anelli; j++) for (let i = 0; i < giri; i++) {
        const a = j * (giri + 1) + i, b = a + giri + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
}

/* il fiore di ninfea: sepali verdi e rosati sotto, poi corone di petali appuntiti
   sempre più dritti verso il centro, e un ciuffo di stami gialli */
function geometriaPetalo(lung, largo, coppa, piega, punta, base) {
    const g = new THREE.PlaneGeometry(1, 1, 6, 10);
    const p = g.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5;         // u attraverso, v lungo il petalo
        const w = Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.04)), 0.75) * (1 - v * 0.35) * largo;
        const x = (u - 0.5) * w;
        const along = v * lung;
        // la coppa trasversale e la piega che porta la punta verso l'alto
        const y = Math.pow((u - 0.5) * 2, 2) * coppa * w + Math.pow(v, 2) * piega * lung;
        p.setXYZ(i, along, y, x);
        const k = Math.pow(v, 1.6);
        col.push(base[0] + (punta[0] - base[0]) * k, base[1] + (punta[1] - base[1]) * k, base[2] + (punta[2] - base[2]) * k);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
}

const TINTE_FIORE = [
    { base: [1, 0.95, 0.92], punta: [0.93, 0.42, 0.62] },
    { base: [0.98, 0.72, 0.82], punta: [0.82, 0.22, 0.48] },
    { base: [1, 1, 0.97], punta: [0.98, 0.86, 0.9] },
];

let MATERIALE_PETALI = null;   // uno solo per tutti i fiori: un programma da compilare invece di sei
function fioreDiNinfea(tinta) {
    const fiore = new THREE.Group();
    const lin = c => c.map(v => Math.pow(v, 2.2));
    // petali vellutati: la luce radente li fa brillare sul bordo, come quelli veri
    const mat = MATERIALE_PETALI || (MATERIALE_PETALI = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, emissive: '#4a2030', emissiveIntensity: 0.35 }));
    // i petali non si muovono l'uno rispetto all'altro: si posano tutti in una sola geometria,
    // così un fiore costa una chiamata di disegno invece di 45 (stessi triangoli, stessi colori)
    const pezzi = [];
    const rotY = new THREE.Matrix4(), rotZ = new THREE.Matrix4();
    const corona = (n, lung, largo, alza, coppa, giro, base, punta) => {
        for (let i = 0; i < n; i++) {
            const g = geometriaPetalo(lung * rand(0.92, 1.06), largo, coppa, 0.12, lin(punta), lin(base));
            rotY.makeRotationY((i / n) * Math.PI * 2 + giro + rand(-0.05, 0.05));
            rotZ.makeRotationZ(alza + rand(-0.06, 0.06));
            g.applyMatrix4(rotY.multiply(rotZ));
            pezzi.push(g);
        }
    };
    // sepali: più scuri fuori, quasi distesi sull'acqua
    corona(4, 0.2, 0.075, 0.08, 0.25, 0.4, [0.35, 0.45, 0.22], [0.55, 0.42, 0.4]);
    corona(10, 0.21, 0.07, 0.2, 0.35, 0, tinta.base, tinta.punta);
    corona(10, 0.19, 0.064, 0.46, 0.4, 0.31, tinta.base, tinta.punta);
    corona(9, 0.16, 0.057, 0.78, 0.45, 0.12, tinta.base, tinta.punta);
    corona(7, 0.125, 0.048, 1.08, 0.5, 0.5, tinta.base, tinta.punta);
    corona(5, 0.09, 0.04, 1.3, 0.55, 0.2, [1, 0.95, 0.75], tinta.punta);
    fiore.add(new THREE.Mesh(mergeGeometries(pezzi), mat));
    pezzi.forEach(g => g.dispose());
    // stami: tanti bastoncini gialli piegati verso l'interno, con la punta più chiara
    const stame = new THREE.CylinderGeometry(0.0035, 0.005, 0.07, 4).translate(0, 0.035, 0);
    const stami = new THREE.InstancedMesh(stame, new THREE.MeshStandardMaterial({ color: '#f2b52a', roughness: 0.7, emissive: '#5a3a00', emissiveIntensity: 0.3 }), 34);
    const o = new THREE.Object3D();
    for (let i = 0; i < 34; i++) {
        const a = i * 2.399, rr = 0.012 + (i % 3) * 0.008;
        o.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
        o.rotation.set(0, -a, 0);
        o.rotateZ(-0.35 - (i % 3) * 0.15);
        o.updateMatrix();
        stami.setMatrixAt(i, o.matrix);
    }
    fiore.add(stami);
    const cuore = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.02, 14), new THREE.MeshStandardMaterial({ color: '#e7c64a', roughness: 0.8 }));
    cuore.position.y = 0.01;
    fiore.add(cuore);
    return fiore;
}

/* un bocciolo chiuso, appuntito, che spunta dall'acqua */
function bocciolo(tinta) {
    const g = new THREE.SphereGeometry(0.05, 14, 10);
    const p = g.attributes.position, col = [];
    const lin = c => c.map(v => Math.pow(v, 2.2));
    const b = lin([0.35, 0.48, 0.22]), t = lin(tinta.punta);
    for (let i = 0; i < p.count; i++) {
        let y = p.getY(i) / 0.05;
        const s = y > 0 ? 1 - Math.pow(y, 1.5) * 0.75 : 1;
        p.setXYZ(i, p.getX(i) * s * 0.8, (y > 0 ? y * 2.2 : y * 0.6) * 0.05 + 0.02, p.getZ(i) * s * 0.8);
        const k = Math.max(0, Math.min(1, (y + 0.2) / 1.2));
        col.push(b[0] + (t[0] - b[0]) * k, b[1] + (t[1] - b[1]) * k, b[2] + (t[2] - b[2]) * k);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
}

/* =============================================================== montaggio */
export function mount(canvas, opts = {}) {
    const lite = !!opts.lite;
    const lingua = (document.documentElement.lang || 'it').startsWith('en') ? 'en' : 'it';
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, opts.maxDpr || 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setClearColor('#04121a');

    const galleggia = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
    const tipoRT = galleggia ? THREE.HalfFloatType : THREE.UnsignedByteType;

    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    camera.up.set(0, 0, -1);

    const sopra = new THREE.Scene();
    const sotto = new THREE.Scene();
    sotto.background = new THREE.Color('#06212b');

    // tutto quello che galleggia sta in un gruppo: capovolto, diventa il riflesso
    const galleggianti = new THREE.Group();
    sopra.add(galleggianti);

    const pmrem = new THREE.PMREMGenerator(renderer);
    sopra.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    sopra.environmentIntensity = 0.35;
    pmrem.dispose();

    // da dove viene la luce: di notte la luna sta dietro al laghetto e il suo riflesso cade in alto,
    // sopra il nome; di giorno il sole gira da sinistra (alba) a destra (tramonto). Vedi applicaLuce().
    const luce = new THREE.Vector3(0.06, Math.cos(INCLINA), -Math.sin(INCLINA) - 0.3).normalize();
    const emi = new THREE.HemisphereLight('#a9c8e8', '#0d2a2a', 1.1);
    sopra.add(emi);
    const sole = new THREE.DirectionalLight('#ffd09a', 2.4);
    sole.position.copy(luce).multiplyScalar(10);
    sopra.add(sole);
    const emiSotto = new THREE.HemisphereLight('#bfe6f2', '#123a44', 1.5);
    sotto.add(emiSotto);
    const soleSotto = new THREE.DirectionalLight('#ffe2b8', 1.4);
    soleSotto.position.copy(luce).multiplyScalar(10);
    sotto.add(soleSotto);

    /* misure: il lato corto del laghetto vale sempre almeno ~6,5 unità */
    let W = 1, Hh = 1, hx = 1, hz = 1, zSu = -1, zGiu = 1, xSu = 1, xGiu = 1;
    const misura = (w, h) => {
        W = Math.max(1, w); Hh = Math.max(1, h);
        const asp = W / Hh;
        const d = Math.max(3.4, 2.5 / asp) / TAN;
        camera.aspect = asp;
        camera.position.set(0, d * Math.cos(INCLINA), d * Math.sin(INCLINA));
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        // dove cadono gli angoli dello schermo sull'acqua: un trapezio, più largo in alto
        const angolo = (x, y) => { ray.setFromCamera(ndc.set(x, y), camera); return ray.ray.intersectPlane(piano, punto) ? punto.clone() : new THREE.Vector3(x * 5, 0, -y * 5); };
        const su = angolo(1, 1), giu = angolo(1, -1);
        zSu = su.z; zGiu = giu.z; xSu = Math.abs(su.x); xGiu = Math.abs(giu.x);
        hx = Math.min(xSu, xGiu); hz = Math.min(-zSu, zGiu);
    };
    const fuori = (x, z, k) => Math.abs(x) > hx * k || z < zSu * k || z > zGiu * k;

    /* ------------------------------------------------- fondo e ombre */
    const ombraTex = texturaOmbra();
    const fondoMat = new THREE.MeshLambertMaterial({ color: '#cfdde0' });
    const fondo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), fondoMat);
    fondo.position.y = FONDO;
    sotto.add(fondo);
    const ombra = (scala, forza) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ map: ombraTex, transparent: true, opacity: forza, depthWrite: false, color: '#000' }));
        m.scale.setScalar(scala);
        m.position.y = FONDO + 0.01;
        m.renderOrder = 1;
        sotto.add(m);
        return m;
    };
    const ombreggia = (m, x, y, z) => {
        const d = y - FONDO;
        m.position.x = x - luce.x / luce.y * d;
        m.position.z = z - luce.z / luce.y * d;
    };

    /* ----------------------------------------------------------- koi */
    const corpoKoi = geometriaKoi(), pinneKoi = geometriaPinne();
    const pesci = [];
    const nPesci = lite ? 6 : 9;
    for (let i = 0; i < nPesci; i++) {
        const [a, b, c] = KOI[i % KOI.length], chi = CARATTERI[i % CARATTERI.length];
        const uni = {
            fase: { value: rand(0, 6) }, ampiezza: { value: 0.06 }, curva: { value: 0 },
            cA: { value: new THREE.Color(a) }, cB: { value: new THREE.Color(b) }, cC: { value: new THREE.Color(c) },
            seme: { value: rand(0, 50) }, pinna: { value: 0 }
        };
        const corpo = new THREE.Mesh(corpoKoi, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: KOI_VERT, fragmentShader: KOI_FRAG }));
        const pinne = new THREE.Mesh(pinneKoi, new THREE.ShaderMaterial({
            uniforms: { ...uni, pinna: { value: 1 } }, vertexShader: KOI_VERT, fragmentShader: KOI_FRAG,
            transparent: true, depthWrite: false, side: THREE.DoubleSide
        }));
        const pesce = new THREE.Group();
        pesce.add(corpo, pinne);
        const scala = rand(0.75, 1.25);
        pesce.scale.setScalar(scala);
        sotto.add(pesce);
        pesci.push({
            g: pesce, uni, chi, scala, ombra: ombra(0.7 * scala, 0.35),
            x: rand(-3, 3), z: rand(-2.5, 2.5), y: rand(-1.0, -0.35), ang: rand(0, 6.28), voglia: 0, timer: 0,
            v: 0, base: rand(0.36, 0.48) * chi.passo, attesa: 0, paura: 0, px: 0, pz: 0, curva: 0, bacio: rand(4, 12)
        });
        pesci[i].voglia = pesci[i].ang;
    }

    /* ------------------------------------------------ ninfee e fiori */
    // tre tipi di foglia (giovane, con il bordo rosso, vecchia), ciascuno con la sua texture
    // fatto() arriva più sotto: lo si chiama solo quando le immagini sono caricate
    const matNinfee = TIPI_NINFEA.map((t, i) => materialeNinfea(i, () => fatto()));
    const ninfee = [];
    // a gruppi, come crescono davvero: qualche colonia vicino ai bordi
    const nColonie = lite ? 3 : 4, perColonia = lite ? 3 : 4;
    for (let c = 0; c < nColonie; c++) {
        const cu = [rand(-1, 1), rand(-1, 1)];
        for (let k = 0; k < perColonia; k++) {
            const r = k === 0 ? rand(0.36, 0.46) : rand(0.2, 0.36);
            const m = new THREE.Mesh(geometriaNinfea(r), matNinfee[(c + k) % matNinfee.length]);
            const g = new THREE.Group();
            g.add(m);
            const tinta = TINTE_FIORE[(c + k) % TINTE_FIORE.length];
            if (k === 0 || (k === 2 && c % 2)) {
                const f = fioreDiNinfea(tinta);
                f.scale.setScalar(r * 2.25);
                f.position.set(rand(-0.15, 0.15) * r, 0.012, rand(-0.15, 0.15) * r);
                g.add(f);
            } else if (k === 1 && c % 2 === 0) {
                const b = bocciolo(tinta);
                b.position.set(r * 1.15, 0, 0);
                b.scale.setScalar(r * 2.4);
                g.add(b);
            }
            galleggianti.add(g);
            ninfee.push({ g, r, ux: Math.max(-1, Math.min(1, cu[0] + rand(-0.18, 0.18))), uz: Math.max(-1, Math.min(1, cu[1] + rand(-0.2, 0.2))), x: 0, z: 0, rot: rand(0, 6.28), vr: rand(-0.03, 0.03), ombra: ombra(r * 2.2, 0.3) });
        }
    }

    /* ------------------------------------------------------ petali */
    const nPetali = lite ? 18 : 36;
    const petali = new THREE.InstancedMesh(new THREE.CircleGeometry(0.05, 7).scale(1, 0.62, 1).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide }), nPetali);
    const datiPetali = [];
    const tinte = ['#f7c3d6', '#fbe4ec', '#e9a5c3', '#c9b3f0', '#f3d0e0'];
    for (let i = 0; i < nPetali; i++) {
        petali.setColorAt(i, new THREE.Color(tinte[i % tinte.length]));
        datiPetali.push({ ux: rand(-1, 1), uz: rand(-1, 1), x: 0, z: 0, rot: rand(0, 6.28), vr: rand(-0.3, 0.3), s: rand(0.7, 1.4) });
    }
    galleggianti.add(petali);

    /* ------------------------------------------------------ nebbia
       un piano poco sopra l'acqua: copre anche ninfee e papere, non entra nel riflesso */
    const nebbiaMat = new THREE.ShaderMaterial({
        uniforms: { t: { value: 0 }, nebbia: { value: 0.2 }, nebbiaCol: { value: new THREE.Color() }, ris: { value: new THREE.Vector2(1, 1) } },
        vertexShader: NEBBIA_VERT, fragmentShader: NEBBIA_FRAG,
        transparent: true, depthWrite: false, depthTest: false
    });
    const nebbiaPiano = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), nebbiaMat);
    nebbiaPiano.position.y = 0.32;
    nebbiaPiano.renderOrder = 20;
    sopra.add(nebbiaPiano);

    /* ------------------------------------------------ punti di luce */
    function nuvolaDiLuci(n, colore, nucleo, alone) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
        geo.setAttribute('aLuce', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage));
        geo.setAttribute('aTaglia', new THREE.BufferAttribute(new Float32Array(n), 1));
        const mat = new THREE.ShaderMaterial({
            uniforms: { colore: { value: new THREE.Color(colore) }, scala: { value: 1 }, nucleo: { value: nucleo }, alone: { value: alone } },
            vertexShader: LUCI_VERT, fragmentShader: LUCI_FRAG,
            transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending
        });
        const punti = new THREE.Points(geo, mat);
        punti.frustumCulled = false;
        punti.renderOrder = 30;
        sopra.add(punti);
        return punti;
    }

    // pollini: granelli minuscoli e lenti, accesi dalla luce
    const nPollini = lite ? 28 : 64;
    const pollini = nuvolaDiLuci(nPollini, '#fff4dc', 22, 0.25);
    const datiPollini = [];
    for (let i = 0; i < nPollini; i++) {
        datiPollini.push({ ux: rand(-1, 1), uz: rand(-1, 1), y: rand(0.15, 1.5), x: 0, z: 0, fase: rand(0, 6.28), vel: rand(0.5, 1.4), s: rand(0.6, 1.5) });
        pollini.geometry.attributes.aTaglia.array[i] = rand(9, 18);
    }

    // lucciole: alcune vagano per conto loro, altre attraversano lo schermo a gruppi
    const MAX_LUCCIOLE = lite ? 14 : 40;
    const lucciole = nuvolaDiLuci(MAX_LUCCIOLE, '#ffe36a', 16, 0.55);
    const datiLucciole = Array.from({ length: MAX_LUCCIOLE }, () => ({ attiva: false }));
    for (let i = 0; i < MAX_LUCCIOLE; i++) lucciole.geometry.attributes.aTaglia.array[i] = rand(58, 86);
    const luccioleAcqua = Array.from({ length: 12 }, () => new THREE.Vector4());
    let forzaLucciole = 1, forzaPollini = 0.5, energia = 0, attesaGruppo = rand(2, 4), freddo = 0;

    /* ------------------------------------------------ pioggia e neve */
    function caduta(n, neve) {
        const estremi = neve ? 1 : 2;
        const semi = new Float32Array(n * estremi * 4), coda = new Float32Array(n * estremi);
        for (let i = 0; i < n; i++) {
            const s = [Math.random(), Math.random(), Math.random(), (i + 0.5) / n];
            for (let e = 0; e < estremi; e++) { semi.set(s, (i * estremi + e) * 4); coda[i * estremi + e] = e; }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * estremi * 3), 3));
        geo.setAttribute('aSeme', new THREE.BufferAttribute(semi, 4));
        if (!neve) geo.setAttribute('aCoda', new THREE.BufferAttribute(coda, 1));
        const mat = new THREE.ShaderMaterial({
            uniforms: {
                t: { value: 0 }, forza: { value: 0 }, area: { value: new THREE.Vector2(1, 1) }, scala: { value: 1 },
                quota: { value: neve ? 3 : 4.5 }, giri: { value: neve ? 0.17 : 1.9 },
                colore: { value: new THREE.Color() }, alfa: { value: neve ? 0.9 : 0.48 }
            },
            vertexShader: neve ? NEVE_VERT : PIOGGIA_VERT, fragmentShader: neve ? NEVE_FRAG : PIOGGIA_FRAG,
            transparent: true, depthWrite: false, depthTest: false
        });
        const o = neve ? new THREE.Points(geo, mat) : new THREE.LineSegments(geo, mat);
        o.frustumCulled = false;
        o.renderOrder = 25;
        o.visible = false;
        sopra.add(o);
        return o;
    }
    const pioggia = caduta(lite ? 110 : 260, false), neve = caduta(lite ? 90 : 220, true);

    /* ------------------------------------------------------ briciole */
    const MAX_BRICIOLE = lite ? 18 : 36;
    const geoBriciola = new THREE.IcosahedronGeometry(0.046, 0);
    const briciole = new THREE.InstancedMesh(geoBriciola, new THREE.MeshStandardMaterial({ color: '#e0b06a', roughness: 0.9 }), MAX_BRICIOLE);
    briciole.frustumCulled = false;
    briciole.count = 0;
    galleggianti.add(briciole);
    const cibo = [];              // x, z, quota, velocità, età
    let premuto = null;           // il dito o il tasto giù sull'acqua

    /* ------------------------------------------ le cose che galleggiano */
    const oggetti = oggettiPer(lite).map(o => {
        const g = new THREE.Group(), m = modelloOggetto(o.id, { lingua, fatto: () => fatto() });
        g.add(m);
        galleggianti.add(g);
        return { ...o, g, m, x: 0, z: 0, vx: 0, vz: 0, rot: o.giro, vr: 0, su: 0, volte: 0, luce: m.userData.luce, ombra: ombra(o.raggio * 2.2, 0.3) };
    });
    const portali = { aperti: false, eta: 0, blu: portale('#2f9dff'), arancio: portale('#ff8a1f'), invitata: null };
    sopra.add(portali.blu, portali.arancio);

    /* ------------------------------------------- papere e pervinche */
    const papere = [];
    const piante = [];
    const nPapere = lite ? 2 : 3;
    const caricatore = new GLTFLoader();
    const qui = (f) => new URL(f, import.meta.url).href;
    let pronti = 0;
    const totale = 3 + TIPI_NINFEA.length + oggetti.filter(o => CON_FOTO.includes(o.id)).length;   // sassi, papera, arbusti, foglie, carta e piastrella
    // a carico completo si compilano tutti gli shader in parallelo, senza bloccare la pagina;
    // solo dopo il laghetto disegna (fino ad allora resta la foto della pagina prima, o il caricamento)
    let caldo = false;
    const fatto = () => {
        if (++pronti !== totale) return;
        disponi(); applicaGalleggianti();
        const scaldati = () => { caldo = true; opts.onReady?.(); disegnaSeFermo(); };
        try {
            Promise.all([renderer.compileAsync(sopra, camera), renderer.compileAsync(sotto, camera), renderer.compileAsync(simScena, simCam)])
                .then(scaldati, scaldati);
        } catch { scaldati(); }
    };

    new THREE.TextureLoader().load(qui('sassi.jpg'), tex => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = 4;
        fondoMat.map = tex; fondoMat.needsUpdate = true;
        disponi();
        fatto();
    }, undefined, fatto);

    caricatore.load(qui('papera.gltf'), gltf => {
        const modello = gltf.scene;
        modello.traverse(o => { if (o.isMesh) o.material.envMapIntensity = 1; });
        for (let i = 0; i < nPapere; i++) {
            const g = new THREE.Group();
            const corpo = modello.clone(true);
            corpo.scale.setScalar(2.1);
            corpo.position.y = -0.06;
            g.add(corpo);
            galleggianti.add(g);
            const a = rand(0, 6.28);
            papere.push({ g, corpo, x: rand(-2, 2), z: rand(-1.5, 1.5), ang: a, voglia: a, timer: rand(1, 4), v: 0.1, paura: 0,
                salto: 0, schiaccia: 0, sv: 0, scia: 0, ombra: ombra(0.9, 0.3), curiosa: 0 });
        }
        fatto();
    }, undefined, fatto);

    caricatore.load(qui('arbusto.gltf'), gltf => {
        const pezzi = [];
        gltf.scene.traverse(o => { if (o.isMesh) pezzi.push(o); });
        // il vento: steli e fiori si piegano di più in punta che alla radice, a raffiche, ognuno con il suo tempo
        for (const mat of new Set(pezzi.map(p => p.material))) {
            mat.onBeforeCompile = sh => {
                sh.uniforms.uVento = vento;
                sh.vertexShader = 'uniform float uVento;\n' + sh.vertexShader.replace('#include <project_vertex>', `
                    vec4 mondoV = modelMatrix * vec4(transformed, 1.0);
                    vec3 radice = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
                    float fase = radice.x * 1.7 + radice.z * 2.3;
                    float alto = clamp(abs(mondoV.y - radice.y) / 2.0, 0.0, 1.0);
                    float piega = alto * alto * 0.16;
                    float raffica = 0.55 + 0.45 * sin(uVento * 0.61 + fase) * sin(uVento * 0.23 + fase * 0.5);
                    float frusc = sin(uVento * 6.3 + mondoV.x * 9.0 + mondoV.z * 7.0) * 0.18;
                    mondoV.x += (sin(uVento * 1.7 + fase) * 0.5 + 0.5 + frusc) * raffica * piega;
                    mondoV.z += (cos(uVento * 1.3 + fase * 1.3) * 0.35 + frusc) * raffica * piega;
                    vec4 mvPosition = viewMatrix * mondoV;
                    gl_Position = projectionMatrix * mvPosition;`);
            };
            mat.needsUpdate = true;
        }
        const n = lite ? 9 : 12;
        for (let i = 0; i < n; i++) {
            const base = pezzi[i % pezzi.length];
            const m = new THREE.Mesh(base.geometry, base.material);
            // il modello è quantizzato: scala e spostamento che riportano i vertici alle misure vere stanno sul nodo
            base.updateWorldMatrix(true, false);
            m.applyMatrix4(base.matrixWorld);
            const g = new THREE.Group();
            g.add(m);
            g.rotation.y = rand(0, 6.28);
            const s = rand(5, 8);
            g.scale.set(s, s * 0.8, s);
            galleggianti.add(g);
            piante.push({ g, k: i });
        }
        disponi();
        fatto();
    }, undefined, fatto);

    const vento = { value: 0 };   // il tempo del vento, condiviso dai cespugli

    /* cespugli sui bordi: angoli e lati, mai sopra il nome */
    const POSTI_PIANTE = [[-1, 1, 0.9], [-0.86, 0.96, 0.75], [-1, 0.72, 0.7], [1, -1, 0.95], [0.84, -0.98, 0.7], [1, -0.7, 0.65],
        [-1, -0.95, 0.6], [-0.9, -1, 0.5], [1, 0.95, 0.55], [0.88, 1, 0.5], [-0.2, 1.04, 0.45], [0.35, -1.05, 0.45]];

    /* ------------------------------------------------- superficie */
    let simA = null, simB = null, simN = [1, 1];
    const simScena = new THREE.Scene();
    const simCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const simMat = new THREE.ShaderMaterial({
        uniforms: { stato: { value: null }, px: { value: new THREE.Vector2() }, rett: { value: new THREE.Vector2() },
            gocce: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, quante: { value: 0 } },
        vertexShader: SIM_VERT, fragmentShader: SIM_FRAG, depthTest: false, depthWrite: false
    });
    simScena.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), simMat));

    let rtSotto = null, rtRiflessi = null;
    const acquaMat = new THREE.ShaderMaterial({
        uniforms: {
            sotto: { value: null }, sim: { value: null }, ris: { value: new THREE.Vector2() }, simPx: { value: new THREE.Vector2() },
            rett: { value: new THREE.Vector4() }, t: { value: 0 }, haSim: { value: galleggia ? 1 : 0 },
            lampada: { value: luce }, bagliore: { value: new THREE.Vector3() }, raggioBagliore: { value: 2 },
            riflessi: { value: null }, haRiflessi: { value: lite || opts.riflessi === false ? 0 : 1 }, fondoY: { value: FONDO },
            cella: { value: 0.05 }, foglie: { value: 1 }, vasca: { value: new THREE.Vector2(1, 1) }, vp: { value: new THREE.Matrix4() },
            lampadaCol: { value: new THREE.Vector3(1, 0.85, 0.62) }, lampadaForza: { value: 1 },
            cieloOr: { value: new THREE.Vector3() }, cieloZen: { value: new THREE.Vector3() }, nuvoleCol: { value: new THREE.Vector3() },
            diffusione: { value: new THREE.Vector3() }, stelle: { value: 1 }, forzaBagliore: { value: 1 },
            lucci: { value: luccioleAcqua }, lucciCol: { value: new THREE.Vector3(1, 0.82, 0.32) }
        },
        vertexShader: ACQUA_VERT, fragmentShader: ACQUA_FRAG
    });
    const acqua = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), acquaMat);
    acqua.renderOrder = -1;
    sopra.add(acqua);

    let RX = 1, RZ = 1;
    function costruisci() {
        RX = Math.max(xSu, xGiu) * 1.1; RZ = Math.max(-zSu, zGiu) * 1.1;
        acqua.scale.set(RX * 2, 1, RZ * 2);
        fondo.scale.set(RX * 2.6, 1, RZ * 2.6);
        if (fondoMat.map) fondoMat.map.repeat.set(RX * 2.6 / 3.2, RZ * 2.6 / 3.2);

        const dpr = renderer.getPixelRatio();
        rtSotto?.dispose();
        rtSotto = new THREE.WebGLRenderTarget(Math.round(W * dpr * 0.6), Math.round(Hh * dpr * 0.6), { type: tipoRT });
        acquaMat.uniforms.sotto.value = rtSotto.texture;
        rtRiflessi?.dispose(); rtRiflessi = null; riflessiPronti = false;
        if (!lite && opts.riflessi !== false) {
            rtRiflessi = new THREE.WebGLRenderTarget(Math.round(W * dpr * 0.5), Math.round(Hh * dpr * 0.5), { type: tipoRT });
            acquaMat.uniforms.riflessi.value = rtRiflessi.texture;
        }
        acquaMat.uniforms.vp.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        acquaMat.uniforms.vasca.value.set(Math.max(xSu, xGiu), Math.max(-zSu, zGiu));
        acquaMat.uniforms.ris.value.set(W * dpr, Hh * dpr);
        nebbiaMat.uniforms.ris.value.set(W * dpr, Hh * dpr);
        nebbiaPiano.scale.set(RX * 2.4, 1, RZ * 2.4);
        for (const o of [pioggia, neve]) { o.material.uniforms.area.value.set(RX, RZ); o.material.uniforms.scala.value = Hh * dpr / 170; }
        pollini.material.uniforms.scala.value = Hh * dpr / 170;
        lucciole.material.uniforms.scala.value = Hh * dpr / 170;

        // sotto il velo i dettagli fini delle onde non si vedono: basta una simulazione più piccola
        const nx = lite ? 200 : (opts.simRis || 384), nz = Math.max(32, Math.round(nx * RZ / RX));
        simN = [nx, nz];
        simA?.dispose(); simB?.dispose();
        if (galleggia) {
            const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
            simA = new THREE.WebGLRenderTarget(nx, nz, o);
            simB = new THREE.WebGLRenderTarget(nx, nz, o);
            const tieni = renderer.getRenderTarget(), colore = renderer.getClearColor(new THREE.Color()), alfa = renderer.getClearAlpha();
            renderer.setClearColor(0x000000, 0);
            for (const rt of [simA, simB]) { renderer.setRenderTarget(rt); renderer.clear(); }
            renderer.setClearColor(colore, alfa);
            renderer.setRenderTarget(tieni);
        }
        simMat.uniforms.px.value.set(1 / nx, 1 / nz);
        simMat.uniforms.rett.value.set(RX * 2, RZ * 2);
        acquaMat.uniforms.simPx.value.set(1 / nx, 1 / nz);
        acquaMat.uniforms.cella.value = RX * 2 / nx;
        acquaMat.uniforms.rett.value.set(-RX, -RZ, RX * 2, RZ * 2);
        acquaMat.uniforms.bagliore.value.set(0, 0, -hz * 0.05);
        acquaMat.uniforms.raggioBagliore.value = Math.min(hx, hz) * 0.75;
        disponi();
    }

    /* posizioni che dipendono dalle misure dello schermo */
    function disponi() {
        for (const n of ninfee) {
            n.x = n.ux * hx * 0.85; n.z = n.uz * hz * 0.82;
            // lontane dal centro, dove c'è il nome
            if (Math.abs(n.x) < hx * 0.45 && Math.abs(n.z) < hz * 0.35) n.z = Math.sign(n.uz || 1) * hz * rand(0.45, 0.8);
        }
        for (const o of oggetti) { o.x = o.posto[0] * hx; o.z = o.posto[1] * hz; }
        // nessuna sopra l'altra
        for (let k = 0; k < 20; k++) for (const a of ninfee) for (const b of ninfee) {
            if (a === b) continue;
            const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 0.01, min = a.r + b.r + 0.01;
            if (d < min) { a.x += dx / d * (min - d) * 0.5; a.z += dz / d * (min - d) * 0.5; }
        }
        for (const p of datiPetali) { p.x = p.ux * hx; p.z = p.uz * hz; }
        for (const p of datiPollini) { p.x = p.ux * RX; p.z = p.uz * RZ; }
        for (const pi of piante) {
            const [ux, uz, s] = POSTI_PIANTE[pi.k % POSTI_PIANTE.length];
            const corto = Math.min(hx, hz);
            const z = (uz < 0 ? -uz * zSu : uz * zGiu) * 0.95;
            const mezza = xSu + (xGiu - xSu) * (z - zSu) / (zGiu - zSu || 1);
            pi.g.position.set(ux * mezza * 0.95, 0.02, z);
            const k = (lite ? 0.85 : 1) * s * corto / 3.6;
            pi.g.scale.set(13 * k, 9 * k, 13 * k);
        }
        if (fondoMat.map) fondoMat.map.repeat.set(RX * 2.6 / 3.2, RZ * 2.6 / 3.2);
    }

    /* --------------------------------------------------------- gocce */
    const inCoda = [];            // per la simulazione
    const recenti = [];           // per far ondeggiare chi galleggia
    let ora = 0;
    function goccia(x, z, raggio, forza) {
        if (inCoda.length < 8) inCoda.push([x, z, raggio, forza]);
        else { const u = inCoda[inCoda.length - 1]; u[3] = Math.min(0.07, u[3] + forza * 0.5); }   // non più forte di un clic
        if (forza > 0.004) { recenti.push({ x, z, t: ora, s: forza * 6 }); if (recenti.length > 24) recenti.shift(); }
    }
    function ondaQui(x, z) {
        let h = 0, gx = 0, gz = 0;
        for (const d of recenti) {
            const eta = ora - d.t;
            if (eta > 3.5) continue;
            const dx = x - d.x, dz = z - d.z, dist = Math.hypot(dx, dz);
            if (dist > eta * 2.4 + 0.3) continue;
            const ph = dist * 7 - eta * 15, env = d.s * Math.exp(-eta * 1.3) * Math.exp(-dist * 0.7);
            h += env * Math.sin(ph);
            const sl = env * 7 * Math.cos(ph) / (dist + 1e-3);
            gx += sl * dx; gz += sl * dz;
        }
        return [h, gx, gz];
    }

    /* ------------------------------------------------------ cursore */
    const ray = new THREE.Raycaster(), piano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), punto = new THREE.Vector3(), ndc = new THREE.Vector2();
    const cursore = { x: 0, z: 0, attivo: false, fermo: 0, ultimo: 0 };
    function mondo(cx, cy) {
        const r = canvas.getBoundingClientRect();
        ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        return ray.ray.intersectPlane(piano, punto) ? [punto.x, punto.z] : null;
    }
    // chi ascolta il cursore: la pagina intera quando il laghetto fa da sfondo
    const host = opts.eventi || opts.host || canvas;
    const muovi = e => {
        if (e.pointerType === 'touch') return;
        const m = mondo(e.clientX, e.clientY);
        if (!m) return;
        const [x, z] = m;
        if (cursore.attivo) {
            const d = Math.hypot(x - cursore.x, z - cursore.z);
            const passi = Math.min(6, Math.ceil(d / 0.12));
            for (let i = 1; i <= passi; i++) {
                const k = i / passi;
                goccia(cursore.x + (x - cursore.x) * k, cursore.z + (z - cursore.z) * k, 0.16, Math.min(0.012, d * 0.02));
            }
            if (d > 0.01) cursore.fermo = 0;
        }
        cursore.x = x; cursore.z = z; cursore.attivo = true; cursore.ultimo = ora;
    };
    // con il dito o il tasto giù: le briciole seguono; se ci si sposta prima, non si voleva dar da mangiare
    const trascina = e => {
        if (!premuto || e.pointerId !== premuto.id) return;
        if (!premuto.versa) { if (Math.hypot(e.clientX - premuto.cx, e.clientY - premuto.cy) > 12) premuto = null; return; }
        const m = mondo(e.clientX, e.clientY);
        if (m) [premuto.x, premuto.z] = m;
    };
    const spaventa = (x, z) => {
        for (const p of pesci) {
            const d = Math.hypot(p.x - x, p.z - z);
            if (d < p.chi.paura) { p.paura = (1.6 + rand(0, 0.6)) * p.chi.durata; p.px = x; p.pz = z; }
        }
    };
    // tocco breve: i koi scappano. Se stava dando da mangiare, no
    const lascia = e => {
        if (!premuto || e.pointerId !== premuto.id) return;
        if (!premuto.versa) spaventa(premuto.x, premuto.z);
        premuto = null;
    };
    const annulla = () => { premuto = null; };
    const nienteSelezione = e => { if (premuto?.versa) e.preventDefault(); };
    // sopra testi e altre tele tenere premuto serve ad altro (selezionare, trascinare)
    const NON_ACQUA = 'p, h1, h2, h3, h4, h5, li, dt, dd, blockquote, figure, figcaption, pre, code, table, img, svg, video, canvas, dialog, [draggable="true"]';
    const esci = () => { cursore.attivo = false; };
    const tocca = e => {
        if (e.button > 0 || e.target.closest?.('a, button, input, textarea, select, label, summary, [contenteditable], [role="button"], .indice')) return;
        const m = mondo(e.clientX, e.clientY);
        if (!m) return;
        const [x, z] = m;
        goccia(x, z, 0.38, 0.07);
        if (fermo || e.isPrimary === false || e.target.closest?.(NON_ACQUA)) spaventa(x, z);
        else premuto = { id: e.pointerId, cx: e.clientX, cy: e.clientY, x, z, da: ora, versa: false, prossima: 0 };
        if (!e.target.closest?.(NON_ACQUA)) parla(x, z);
        for (const p of papere) {
            const d = Math.hypot(p.x - x, p.z - z);
            if (d < 0.45) { p.schiaccia = 1; p.sv = 0; qua(p); p.salto = 1; }
            else if (d < 1.5) { p.paura = 1.2; p.voglia = Math.atan2(p.z - z, p.x - x); p.salto = Math.max(p.salto, 0.6); }
        }
    };
    host.addEventListener('pointermove', muovi, { passive: true });
    host.addEventListener('pointerleave', esci, { passive: true });
    host.addEventListener('pointerdown', tocca, { passive: true });
    host.addEventListener('pointermove', trascina, { passive: true });
    host.addEventListener('pointerup', lascia, { passive: true });
    host.addEventListener('pointercancel', annulla, { passive: true });
    window.addEventListener('blur', annulla);
    document.addEventListener('selectstart', nienteSelezione);

    /* "qua!" sopra la papera toccata */
    const verso = lingua === 'en' ? 'quack!' : 'qua!';
    const v3 = new THREE.Vector3();
    function qua(p) {
        if (!opts.host) return;
        const el = document.createElement('span');
        el.className = 'lago__qua';
        el.setAttribute('aria-hidden', 'true');
        el.textContent = verso;
        const [sx, sy] = suSchermo(p.x, 0.5, p.z);
        el.style.left = `${sx}px`; el.style.top = `${sy}px`;
        opts.host.append(el);
        setTimeout(() => el.remove(), 1300);
    }
    function suSchermo(x, y, z) {
        v3.set(x, y, z).project(camera);
        const r = canvas.getBoundingClientRect(), hr = opts.host.getBoundingClientRect();
        return [(v3.x * 0.5 + 0.5) * r.width + r.left - hr.left, (-v3.y * 0.5 + 0.5) * r.height + r.top - hr.top];
    }

    /* il cartellino di chi è stato toccato: nome del koi o battuta dell'oggetto. Uno per volta */
    let cartellino = null, scade = 0;
    function dici(o, nome, testo) {
        if (!opts.host) return;
        cartellino?.remove();
        clearTimeout(scade);
        const el = cartellino = document.createElement('p');
        el.className = 'lago__dice';
        el.setAttribute('aria-hidden', 'true');
        if (nome) { const b = document.createElement('b'); b.textContent = nome; el.append(b, ' '); }
        el.append(testo);
        opts.host.append(el);
        // sopra la cosa toccata, senza uscire dallo schermo né finire sotto la testata
        const [sx, sy] = suSchermo(o.x, 0, o.z), l = el.offsetWidth, h = el.offsetHeight, largo = opts.host.clientWidth;
        const su = sy - h - 46;
        el.style.left = `${Math.max(14, Math.min(largo - l - 14, sx - l / 2))}px`;
        el.style.top = `${su > 76 ? su : sy + 46}px`;
        scade = setTimeout(() => { el.classList.add('via'); scade = setTimeout(() => el.remove(), 400); }, 2200 + testo.length * 45);
    }
    function parla(x, z) {
        if (toccato(papere, x, z, () => 0.45)) return;   // lei dice già la sua
        const o = toccato(oggetti, x, z, o => o.raggio * 1.15);
        if (o) {
            dici(o, '', battuta(o, o.volte++, lingua));
            // un colpetto: gira su sé stesso e scivola via dal dito
            const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz) || 1;
            o.vx += dx / d * 0.3; o.vz += dz / d * 0.3;
            o.vr += (x > o.x ? 1 : -1) * (o.id === 'piede' ? 7 : 1.6);
            o.su = 1;
            if (o.id === 'portalgun') apriPortali();
            return;
        }
        const p = toccato(pesci, x, z, p => 0.42 * p.scala);
        if (p) dici(p, p.chi.nome, p.chi[lingua]);
    }

    /* La pistola apre due portali: la papera più vicina ci va, ma vale per chiunque ci passi sopra
       (o sotto: i koi). Si chiudono da soli. */
    const DURATA_PORTALI = 9;
    function apriPortali() {
        if (fermo || portali.aperti || !papere.length) return;
        const gun = oggetti.find(o => o.id === 'portalgun');
        const p = papere.reduce((a, b) => (Math.hypot(a.x - gun.x, a.z - gun.z) <= Math.hypot(b.x - gun.x, b.z - gun.z) ? a : b));
        const dove = postiPortali(p, hx, hz);
        for (const k of ['blu', 'arancio']) { portali[k].position.x = dove[k].x; portali[k].position.z = dove[k].z; portali[k].visible = true; goccia(dove[k].x, dove[k].z, 0.4, 0.05); }
        portali.aperti = true; portali.eta = 0; portali.invitata = p;
    }
    function attraversa(o) {
        if (!portali.aperti || portali.eta < 0.5 || portali.eta > DURATA_PORTALI - 0.5 || (o.salta || 0) > ora) return false;
        for (const [da, a] of [[portali.blu, portali.arancio], [portali.arancio, portali.blu]]) {
            if (Math.hypot(o.x - da.position.x, o.z - da.position.z) > 0.24) continue;
            goccia(o.x, o.z, 0.3, 0.05);
            o.x = a.position.x; o.z = a.position.z;
            o.salta = ora + 2.5;
            goccia(o.x, o.z, 0.34, 0.06);
            return true;
        }
        return false;
    }
    function aggiornaPortali(dt) {
        if (!portali.aperti) return;
        portali.eta += dt;
        const k = Math.max(0, Math.min(1, portali.eta / 0.45, (DURATA_PORTALI - portali.eta) / 0.45)), s = k * k * (3 - 2 * k);
        for (const m of [portali.blu, portali.arancio]) {
            m.material.uniforms.t.value = portali.eta;
            m.material.uniforms.apri.value = s;
            m.scale.setScalar(1.25 * (0.3 + 0.7 * s));
        }
        for (const p of pesci) attraversa(p);
        for (const p of papere) if (attraversa(p)) { p.salto = 1; if (p === portali.invitata) portali.invitata = null; p.voglia = Math.atan2(-p.z, -p.x); }
        const gun = oggetti.find(o => o.luce);
        if (gun) gun.luce.color.set(portali.eta % 0.8 < 0.4 ? '#4fb4ff' : '#ff9a3c');
        if (portali.eta >= DURATA_PORTALI) {
            portali.aperti = portali.blu.visible = portali.arancio.visible = false;
            portali.invitata = null;
            gun?.luce.color.set('#4fb4ff');
        }
    }

    /* ----------------------------------------------------- movimento */
    function aggiornaPesci(dt) {
        for (const p of pesci) {
            p.timer -= dt;
            if (p.timer <= 0) { p.voglia = p.ang + (Math.random() < p.chi.ripensa ? Math.PI : rand(-1.3, 1.3)); p.timer = rand(2, 5.5); }
            let vuole = p.voglia, veloce = p.base;
            // i bordi riportano verso il centro
            if (fuori(p.x, p.z, 0.86)) { vuole = Math.atan2(-p.z, -p.x); p.voglia = vuole; }
            // curiosi: il cursore fermo sull'acqua li attira
            if (cursore.attivo && p.paura <= 0 && ora - cursore.ultimo < 6) {
                const dx = cursore.x - p.x, dz = cursore.z - p.z, d = Math.hypot(dx, dz);
                if (d < -p.chi.curioso) { vuole = Math.atan2(-dz, -dx); veloce = p.base * 1.6; }   // a Null non piace
                else if (d < p.chi.curioso && d > 0.35) { vuole = Math.atan2(dz, dx); veloce = p.base * 0.9; }
                else if (d <= 0.35) veloce = 0.08;
            }
            // le briciole battono la curiosità: si va alla più vicina, rallentando all'arrivo
            let fame = false;
            // ognuno ci mette il suo ad accorgersene
            p.attesa = cibo.length ? p.attesa + dt : 0;
            if (cibo.length && p.paura <= 0 && p.attesa >= p.chi.calma) {
                const bx = p.x + Math.cos(p.ang) * 0.3, bz = p.z + Math.sin(p.ang) * 0.3;
                let vicina = null, dm = p.chi.vista;
                for (const b of cibo) {
                    if (b.y > 0) continue;
                    const d = Math.hypot(b.x - bx, b.z - bz);
                    if (d < dm) { dm = d; vicina = b; }
                }
                if (vicina && dm < 0.17) {
                    cibo.splice(cibo.indexOf(vicina), 1);
                    goccia(vicina.x, vicina.z, 0.16, 0.03);
                } else if (vicina) {
                    fame = true;
                    vuole = Math.atan2(vicina.z - p.z, vicina.x - p.x);
                    veloce = p.base * (0.7 + Math.min(1.7, dm * 1.1)) * p.chi.fame;
                }
            }
            // non si scontrano
            for (const q of pesci) {
                if (q === p) continue;
                const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
                if (d < 0.55 && d > 0) {
                    const via = Math.atan2(dz, dx);
                    vuole += angolo(via - vuole) * (fame ? 0.12 : 0.35) * (1 - d / 0.55) * p.chi.largo;
                }
            }
            if (p.paura > 0) {
                p.paura -= dt;
                vuole = Math.atan2(p.z - p.pz, p.x - p.px);
                veloce = p.base * 4.2;
            }
            const diff = angolo(vuole - p.ang);
            const giro = Math.max(-1, Math.min(1, diff * 1.5)) * (p.paura > 0 ? 4.5 : fame ? 3.2 : 1.4);
            p.ang = angolo(p.ang + giro * dt);
            p.curva += (giro * 0.25 - p.curva) * Math.min(1, dt * 5);
            p.v += (veloce - p.v) * Math.min(1, dt * (p.paura > 0 ? 6 : 1.5));
            p.x += Math.cos(p.ang) * p.v * dt;
            p.z += Math.sin(p.ang) * p.v * dt;
            p.uni.fase.value += dt * (3 + p.v * 16);
            p.uni.ampiezza.value = 0.05 + Math.min(0.14, p.v * 0.12);
            p.uni.curva.value = p.curva;
            // ogni tanto sale a dare un bacio alla superficie
            p.bacio -= dt;
            const quota = fame || p.bacio < 1.2 ? -0.12 : p.y;
            if (p.bacio < 0) { goccia(p.x + Math.cos(p.ang) * 0.3, p.z + Math.sin(p.ang) * 0.3, 0.12, 0.02); p.bacio = rand(6, 16); }
            p.g.position.set(p.x, p.g.position.y + (quota - p.g.position.y) * Math.min(1, dt * 1.6), p.z);
            p.g.rotation.y = -p.ang;
            ombreggia(p.ombra, p.x, p.g.position.y, p.z);
        }
    }

    function aggiornaPapere(dt) {
        for (const p of papere) {
            p.timer -= dt;
            if (p.timer <= 0) { p.voglia = p.ang + rand(-1.6, 1.6); p.timer = rand(3, 7); }
            let vuole = p.voglia, veloce = 0.16;
            if (fuori(p.x, p.z, 0.86)) { vuole = Math.atan2(-p.z, -p.x); p.voglia = vuole; }
            if (cursore.attivo && p.paura <= 0 && ora - cursore.ultimo < 4) {
                const dx = cursore.x - p.x, dz = cursore.z - p.z, d = Math.hypot(dx, dz);
                if (d < 2.2 && d > 0.6) { vuole = Math.atan2(dz, dx); veloce = 0.24; }
            }
            for (const q of papere) {
                if (q === p) continue;
                const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
                if (d < 0.9 && d > 0) { const via = Math.atan2(dz, dx); vuole += angolo(via - vuole) * 0.5 * (1 - d / 0.9); }
            }
            if (p === portali.invitata) { vuole = Math.atan2(portali.blu.position.z - p.z, portali.blu.position.x - p.x); veloce = 0.42; }
            if (p.paura > 0) { p.paura -= dt; vuole = p.voglia; veloce = 0.75; }
            const diff = angolo(vuole - p.ang);
            p.ang = angolo(p.ang + Math.max(-1, Math.min(1, diff)) * (p.paura > 0 ? 3 : 0.9) * dt);
            p.v += (veloce - p.v) * Math.min(1, dt * 1.2);
            p.x += Math.cos(p.ang) * p.v * dt;
            p.z += Math.sin(p.ang) * p.v * dt;
            // scia dietro la coda
            // anche ferma, dondolando fa piccoli cerchi intorno a sé
            p.menisco = (p.menisco ?? rand(0, 1)) - dt;
            if (p.menisco <= 0) { goccia(p.x, p.z, 0.22, 0.003); p.menisco = rand(0.5, 0.9); }
            p.scia -= dt;
            if (p.scia <= 0 && p.v > 0.05) {
                goccia(p.x - Math.cos(p.ang) * 0.28, p.z - Math.sin(p.ang) * 0.28, 0.14, 0.004 + p.v * 0.008);
                p.scia = 0.09;
            }
            // salto e schiacciata, a molla
            let y = 0;
            if (p.salto > 0) {
                const prima = p.salto;
                p.salto = Math.max(0, p.salto - dt * 1.9);
                y = Math.sin((1 - p.salto) * Math.PI) * 0.35 * Math.min(1, prima + 0.2);
                if (prima > 0 && p.salto === 0) goccia(p.x, p.z, 0.32, 0.05);
            }
            p.sv += (-p.schiaccia * 160 - p.sv * 9) * dt;
            p.schiaccia += p.sv * dt;
            const sq = Math.max(-0.4, Math.min(0.5, p.schiaccia));
            const [h, gx, gz] = ondaQui(p.x, p.z);
            const dondola = Math.sin(ora * 1.4 + p.x * 2) * 0.012;
            p.g.position.set(p.x, y + dondola + h * 0.05, p.z);
            p.g.rotation.set(gz * 0.06 + Math.sin(ora * 1.1 + p.z) * 0.04, Math.PI / 2 - p.ang, -gx * 0.06);
            p.corpo.scale.set(2.1 * (1 + sq * 0.35), 2.1 * (1 - sq * 0.6), 2.1 * (1 + sq * 0.35));
            ombreggia(p.ombra, p.x, 0, p.z);
            p.ombra.material.opacity = 0.3 * (1 - y);
        }
    }

    function aggiornaNinfee(dt) {
        for (const n of ninfee) {
            // le papere le spostano
            for (const p of papere) {
                const dx = n.x - p.x, dz = n.z - p.z, d = Math.hypot(dx, dz), min = n.r + 0.3;
                if (d < min && d > 0) { n.x += dx / d * (min - d) * 0.5; n.z += dz / d * (min - d) * 0.5; n.vr += (Math.random() - 0.5) * 0.02; }
            }
            n.x += Math.sin(ora * 0.05 + n.ux * 9) * 0.01 * dt;
            n.z += Math.cos(ora * 0.04 + n.uz * 7) * 0.01 * dt;
            n.rot += n.vr * dt;
            n.vr *= 0.995;
            const [h, gx, gz] = ondaQui(n.x, n.z);
            n.g.position.set(n.x, 0.015 + h * 0.035, n.z);
            n.g.rotation.set(gz * 0.04, n.rot, -gx * 0.04);
            ombreggia(n.ombra, n.x, 0, n.z);
        }
    }

    /* Le cose vanno alla deriva intorno al loro posto: papere e ninfee le spostano, i tocchi pure */
    const scosta = (o, x, z, min, quanto) => {
        const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz);
        if (d >= min || d === 0) return;
        o.vx += dx / d * (min - d) * quanto; o.vz += dz / d * (min - d) * quanto;
        o.vr += (Math.random() - 0.5) * quanto * 0.1;
    };
    function aggiornaOggetti(dt) {
        for (const o of oggetti) {
            for (const p of papere) scosta(o, p.x, p.z, o.raggio + 0.24, 14 * dt);
            for (const n of ninfee) scosta(o, n.x, n.z, o.raggio + n.r, 5 * dt);
            for (const q of oggetti) if (q !== o) scosta(o, q.x, q.z, o.raggio + q.raggio, 5 * dt);
            const cx = o.posto[0] * hx + Math.sin(ora * 0.06 + o.giro * 9) * 0.22, cz = o.posto[1] * hz + Math.cos(ora * 0.05 + o.giro * 7) * 0.16;
            o.vx += (cx - o.x) * 0.05 * dt; o.vz += (cz - o.z) * 0.05 * dt;
            o.vr += Math.sin(ora * 0.13 + o.posto[0] * 5) * 0.01 * dt;
            const freno = Math.exp(-dt * 0.9);
            o.vx *= freno; o.vz *= freno; o.vr *= freno;
            o.x += o.vx * dt; o.z += o.vz * dt; o.rot += o.vr * dt;
            // con il cursore sopra si alza appena: si può toccare
            const sotto = cursore.attivo && Math.hypot(cursore.x - o.x, cursore.z - o.z) < o.raggio ? 0.45 : 0;
            o.su += (sotto - o.su) * Math.min(1, dt * 4);
            const [h, gx, gz] = ondaQui(o.x, o.z);
            o.g.position.set(o.x, 0.012 + Math.sin(ora * 1.2 + o.giro * 8) * 0.008 + h * 0.045 + o.su * 0.09, o.z);
            o.g.rotation.set(gz * 0.05 + Math.sin(ora * 0.9 + o.giro * 5) * 0.03, o.rot, -gx * 0.05 + Math.cos(ora * 0.8 + o.giro * 3) * 0.03);
            ombreggia(o.ombra, o.x, 0, o.z);
        }
    }

    const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ss = new THREE.Vector3(), pp = new THREE.Vector3(), ee = new THREE.Euler();
    function aggiornaPetali(dt) {
        for (let i = 0; i < datiPetali.length; i++) {
            const p = datiPetali[i];
            p.x += (Math.sin(ora * 0.07 + p.uz * 6) * 0.05 + 0.02) * dt;
            p.z += Math.cos(ora * 0.06 + p.ux * 5) * 0.04 * dt;
            if (p.x > RX) p.x = -RX;
            for (const q of papere) {
                const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
                if (d < 0.35 && d > 0) { p.x += dx / d * (0.35 - d) * 0.6; p.z += dz / d * (0.35 - d) * 0.6; }
            }
            p.rot += p.vr * dt;
            const [h, gx, gz] = ondaQui(p.x, p.z);
            pp.set(p.x, 0.012 + h * 0.03, p.z);
            qq.setFromEuler(ee.set(gz * 0.1, p.rot, -gx * 0.1));
            ss.setScalar(p.s);
            petali.setMatrixAt(i, mm.compose(pp, qq, ss));
        }
        petali.instanceMatrix.needsUpdate = true;
    }

    /* ----------------------------------------------------- briciole
       Tenendo premuto ne cade una ogni tanto intorno al dito; galleggiano una dozzina di secondi,
       poi si sfanno. */
    function aggiornaBriciole(dt) {
        if (premuto && !premuto.versa && ora - premuto.da > 0.35) premuto.versa = true;
        if (premuto?.versa && ora >= premuto.prossima && cibo.length < MAX_BRICIOLE) {
            const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * 0.42;
            cibo.push({ x: premuto.x + Math.cos(a) * r, z: premuto.z + Math.sin(a) * r, y: rand(0.9, 1.3), v: 0, eta: 0, rot: rand(0, 6), s: rand(0.7, 1.35) });
            premuto.prossima = ora + rand(0.09, 0.18);
        }
        if (!cibo.length && !briciole.count) return;
        for (let i = cibo.length - 1; i >= 0; i--) {
            const b = cibo[i];
            if (b.y > 0) {
                b.v += 5 * dt; b.y -= b.v * dt;
                if (b.y <= 0) { b.y = 0; goccia(b.x, b.z, 0.1, 0.014); }
            } else if ((b.eta += dt) > 13) cibo.splice(i, 1);
        }
        cibo.forEach((b, i) => {
            const h = b.y > 0 ? b.y : 0.012 + ondaQui(b.x, b.z)[0] * 0.03;
            pp.set(b.x, h, b.z);
            qq.setFromEuler(ee.set(b.rot, b.rot * 1.7 + b.y * 6, 0));
            ss.setScalar(b.s * Math.min(1, (13 - b.eta) / 2));
            briciole.setMatrixAt(i, mm.compose(pp, qq, ss));
        });
        briciole.count = cibo.length;
        briciole.instanceMatrix.needsUpdate = true;
    }

    /* -------------------------------------------------- il tempo che fa
       Cambia piano, in qualche secondo. Le gocce sull'acqua usano solo i posti lasciati liberi da
       cursore, pesci e papere, e non fanno ondeggiare chi galleggia: sono troppo piccole. */
    let tempoOra = opts.meteo || SERENO, tempoDa = tempoOra, tempoA = tempoOra, passaggio = 1, piovere = 0;
    function mostraTempo() {
        for (const [o, f] of [[pioggia, tempoOra.pioggia], [neve, tempoOra.neve]]) {
            o.visible = !fermo && f > 0.01;
            o.material.uniforms.forza.value = f;
        }
    }
    function aggiornaMeteo(dt) {
        if (passaggio < 1) {
            passaggio = Math.min(1, passaggio + dt / 5);
            tempoOra = mescolaTempo(tempoDa, tempoA, passaggio);
            applicaLuce(minutiLuce);
            mostraTempo();
        }
        const { pioggia: p, neve: n } = tempoOra;
        if (fermo || (p < 0.01 && n < 0.01)) return;
        pioggia.material.uniforms.t.value = neve.material.uniforms.t.value = ora % 3600;
        piovere = Math.min(6, piovere + (p * (lite ? 70 : 150) + n * 12) * dt);
        while (piovere >= 1) {
            piovere--;
            if (inCoda.length < 6) inCoda.push(p > n ? [rand(-RX, RX), rand(-RZ, RZ), rand(0.09, 0.14), rand(0.012, 0.03)] : [rand(-RX, RX), rand(-RZ, RZ), 0.09, 0.005]);
        }
    }

    /* ------------------------------------------------------ pollini */
    function aggiornaPollini(dt) {
        const pos = pollini.geometry.attributes.position.array, luci = pollini.geometry.attributes.aLuce.array;
        for (let i = 0; i < datiPollini.length; i++) {
            const p = datiPollini[i];
            p.x += (Math.sin(ora * 0.11 + p.fase) * 0.04 + 0.025) * p.vel * dt;
            p.z += Math.cos(ora * 0.09 + p.fase * 1.3) * 0.035 * p.vel * dt;
            p.y += Math.sin(ora * 0.3 + p.fase) * 0.02 * dt;
            if (p.x > RX) p.x = -RX;
            if (p.z > RZ) p.z = -RZ; else if (p.z < -RZ) p.z = RZ;
            pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
            luci[i] = forzaPollini * 0.55 * (0.3 + 0.7 * Math.pow(Math.max(0, Math.sin(ora * p.vel * 1.3 + p.fase)), 2)) * p.s;
        }
        pollini.geometry.attributes.position.needsUpdate = true;
        pollini.geometry.attributes.aLuce.needsUpdate = true;
    }

    /* ----------------------------------------------------- lucciole
       Le vaganti girano piano dove capita, quante dipende dall'ora. I gruppi attraversano lo
       schermo da un lato all'altro: partono da soli ogni tanto, e più spesso quando si scorre.
       La strada di un gruppo è scelta tra alcune a caso: vince quella che passa meno sui testi. */
    const pianoH = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), vv = new THREE.Vector3();
    function daSchermo(sx, sy, h) {
        ndc.set(sx * 2 - 1, -(sy * 2 - 1));
        ray.setFromCamera(ndc, camera);
        pianoH.constant = -h;
        return ray.ray.intersectPlane(pianoH, vv) ? [vv.x, vv.z] : [(sx - 0.5) * hx * 2, (sy - 0.5) * hz * 2];
    }
    function zone() {
        try {
            const r = opts.zoneTesto?.();
            if (!r || !r.length) return [];
            return r.map(z => [z.left / W - 0.015, z.top / Hh - 0.02, z.right / W + 0.015, z.bottom / Hh + 0.02]);
        } catch { return []; }
    }
    const sopraTesto = (z, sx, sy) => z.some(([l, t, r, b]) => sx > l && sx < r && sy > t && sy < b);
    function liberi(n) {
        const out = [];
        for (let i = 0; i < datiLucciole.length && out.length < n; i++) if (!datiLucciole[i].attiva) out.push(i);
        return out;
    }
    function nuovaVagante(i) {
        const z = zone();
        let sx = 0.5, sy = 0.5;
        for (let k = 0; k < 6; k++) {
            sx = rand(0.04, 0.96); sy = rand(0.08, 0.96);
            if (!sopraTesto(z, sx, sy)) break;
        }
        const y = rand(0.25, 0.95);
        const [x, zz] = daSchermo(sx, sy, y);
        datiLucciole[i] = { attiva: true, tipo: 0, x, z: zz, y, ang: rand(0, 6.28), vel: rand(0.07, 0.17), seme: rand(0, 50),
            fase: rand(0, 6.28), ritmo: rand(0.7, 1.5), vita: 0, durata: rand(7, 15), luce: 0 };
    }
    function nuovoGruppo() {
        const n = lite ? 3 + ((Math.random() * 3) | 0) : 5 + ((Math.random() * 4) | 0);
        const posti = liberi(n);
        if (posti.length < 2) return;
        const z = zone();
        let migliore = null, punteggio = Infinity;
        for (let k = 0; k < 7; k++) {
            let a, b;
            if (Math.random() < 0.72) {
                const sx = Math.random() < 0.5 ? -0.06 : 1.06, sy = rand(0.12, 0.92);
                a = [sx, sy]; b = [1 - sx, Math.min(0.97, Math.max(0.05, sy + rand(-0.45, 0.45)))];
            } else {
                const sy = Math.random() < 0.5 ? -0.06 : 1.06, sx = rand(0.08, 0.92);
                a = [sx, sy]; b = [Math.min(0.96, Math.max(0.04, sx + rand(-0.5, 0.5))), 1 - sy];
            }
            let s = 0;
            for (let j = 1; j < 14; j++) { const u = j / 14; if (sopraTesto(z, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)) s++; }
            if (s < punteggio || (s === punteggio && Math.random() < 0.4)) { punteggio = s; migliore = [a, b]; }
        }
        const [a, b] = migliore;
        const durata = rand(6, 9) * (lite ? 0.85 : 1);
        posti.forEach((i, j) => {
            datiLucciole[i] = { attiva: true, tipo: 1, a, b, t: -j * rand(0.2, 0.45), durata, lato: rand(-0.035, 0.035),
                y: rand(0.35, 1.05), seme: rand(0, 50), fase: rand(0, 6.28), ritmo: rand(0.9, 1.6), x: 0, z: 0, luce: 0 };
        });
    }
    let popolate = false;
    function aggiornaLucciole(dt) {
        if (!popolate) {
            // al primo giro le vaganti ci sono già, a metà della loro vita
            popolate = true;
            const n = Math.round(MAX_LUCCIOLE * 0.4 * forzaLucciole);
            for (const i of liberi(n)) { nuovaVagante(i); datiLucciole[i].vita = rand(1.2, datiLucciole[i].durata * 0.6); }
        }
        energia *= Math.exp(-dt * 0.5);
        freddo -= dt; attesaGruppo -= dt;
        if ((energia > 0.45 && freddo <= 0) || attesaGruppo <= 0) {
            nuovoGruppo();
            energia = 0; freddo = 2.2;
            attesaGruppo = rand(7, 12) / Math.max(0.5, forzaLucciole);
        }
        let vaganti = 0;
        for (const d of datiLucciole) if (d.attiva && d.tipo === 0) vaganti++;
        if (vaganti < Math.round(MAX_LUCCIOLE * 0.4 * forzaLucciole) && Math.random() < dt * 1.5) {
            const [i] = liberi(1);
            if (i !== undefined) nuovaVagante(i);
        }
        const pos = lucciole.geometry.attributes.position.array, luci = lucciole.geometry.attributes.aLuce.array;
        let acqua = 0;
        for (let i = 0; i < datiLucciole.length; i++) {
            const d = datiLucciole[i];
            let l = 0;
            if (d.attiva) {
                d.fase += d.ritmo * dt * 2.4;
                const pulsa = 0.22 + 0.78 * Math.pow(Math.max(0, Math.sin(d.fase)), 2.5);
                if (d.tipo === 0) {
                    d.vita += dt;
                    d.ang += Math.sin(ora * 0.6 + d.seme) * 0.9 * dt;
                    if (fuori(d.x, d.z, 1.02)) d.ang = Math.atan2(-d.z, -d.x);
                    d.x += Math.cos(d.ang) * d.vel * dt;
                    d.z += Math.sin(d.ang) * d.vel * dt;
                    d.y += Math.sin(ora * 0.9 + d.seme) * 0.05 * dt;
                    const env = Math.min(1, d.vita / 1.2, (d.durata - d.vita) / 1.2);
                    if (d.vita > d.durata) d.attiva = false;
                    l = Math.max(0, env) * pulsa * forzaLucciole;
                } else {
                    d.t += dt;
                    const u = d.t / d.durata;
                    if (u > 1) d.attiva = false;
                    else if (u >= 0) {
                        const dx = d.b[0] - d.a[0], dy = d.b[1] - d.a[1], lung = Math.hypot(dx, dy) || 1;
                        const onda = Math.sin(u * Math.PI * 2.2 + d.seme) * 0.035 + d.lato;
                        const sx = d.a[0] + dx * u - dy / lung * onda, sy = d.a[1] + dy * u + dx / lung * onda;
                        [d.x, d.z] = daSchermo(sx, sy, d.y);
                        const env = Math.min(1, u / 0.12, (1 - u) / 0.12);
                        l = env * pulsa * Math.max(0.65, forzaLucciole);
                    }
                }
            }
            d.luce = l;
            pos[i * 3] = d.x || 0; pos[i * 3 + 1] = d.y || 0; pos[i * 3 + 2] = d.z || 0;
            luci[i] = l;
            if (l > 0.05 && acqua < 12) luccioleAcqua[acqua++].set(d.x, d.y, d.z, l * 0.9);
        }
        for (let k = acqua; k < 12; k++) luccioleAcqua[k].w = 0;
        lucciole.geometry.attributes.position.needsUpdate = true;
        lucciole.geometry.attributes.aLuce.needsUpdate = true;
    }

    /* ------------------------------------------------------- la luce dell'ora */
    const SRGB = THREE.SRGBColorSpace;
    let momento = 'notte', minutiLuce = 0;
    function applicaLuce(minuti) {
        minutiLuce = minuti;
        const L = conMeteo(luceDelGiorno(minuti), tempoOra);
        momento = L.momento;
        luce.set(L.dir[0], L.dir[1], L.dir[2]);
        const u = acquaMat.uniforms;
        u.lampadaCol.value.set(...L.lampada); u.lampadaForza.value = L.lampadaForza;
        u.cieloOr.value.set(...L.cieloOrizzonte); u.cieloZen.value.set(...L.cieloZenit); u.nuvoleCol.value.set(...L.nuvole);
        u.stelle.value = L.stelle; u.diffusione.value.set(...L.diffusione); u.forzaBagliore.value = L.bagliore;
        sole.color.setRGB(...L.sole, SRGB); sole.intensity = L.soleForza; sole.position.copy(luce).multiplyScalar(10);
        soleSotto.color.setRGB(...L.soleSotto, SRGB); soleSotto.intensity = L.soleSottoForza; soleSotto.position.copy(luce).multiplyScalar(10);
        emi.color.setRGB(...L.emiCielo, SRGB); emi.groundColor.setRGB(...L.emiTerra, SRGB); emi.intensity = L.emiForza;
        emiSotto.color.setRGB(...L.sottoCielo, SRGB); emiSotto.groundColor.setRGB(...L.sottoTerra, SRGB); emiSotto.intensity = L.sottoForza;
        sotto.background.setRGB(...L.sfondo, SRGB);
        renderer.setClearColor(sotto.background);
        renderer.toneMappingExposure = L.esposizione;
        nebbiaMat.uniforms.nebbia.value = L.nebbia * (opts.nebbia ?? 1);
        nebbiaMat.uniforms.nebbiaCol.value.setRGB(...L.nebbiaColore, SRGB);
        // gocce e fiocchi prendono la luce del cielo: chiari di giorno, bluastri di notte
        pioggia.material.uniforms.colore.value.setRGB(...L.nebbiaColore.map(v => v * 0.75 + 0.25));
        neve.material.uniforms.colore.value.setRGB(...L.nebbiaColore.map(v => v * 0.5 + 0.5));
        forzaLucciole = L.lucciole; forzaPollini = L.pollini;
        for (const p of pesci) ombreggia(p.ombra, p.x, p.g.position.y, p.z);
    }
    applicaLuce(opts.minuti ?? minutiASassuolo());

    /* -------------------------------------------- continuità tra le pagine
       Prima di cambiare pagina si salva dove sono pesci, papere e ninfee; la pagina nuova
       riparte da lì, così il laghetto sembra lo stesso che continua. */
    let daRiprendere = null;
    function stato() {
        return {
            v: 1, ora, w: W, h: Hh,
            pesci: pesci.map(p => [p.x, p.z, p.ang, p.g.position.y, p.v, p.voglia, p.bacio]),
            papere: papere.map(p => [p.x, p.z, p.ang]),
            ninfee: ninfee.map(n => [n.x, n.z, n.rot]),
            oggetti: oggetti.map(o => [o.x, o.z, o.rot])
        };
    }
    function applicaGalleggianti() {
        const s = daRiprendere;
        if (!s || pronti < totale) return;
        daRiprendere = null;
        if (Math.abs(s.w - W) > 2 || Math.abs(s.h - Hh) > 2) return;   // schermo diverso: ninfee e papere al loro posto
        papere.forEach((p, i) => { const q = s.papere?.[i]; if (q) { [p.x, p.z, p.ang] = q; p.voglia = p.ang; } });
        ninfee.forEach((n, i) => { const q = s.ninfee?.[i]; if (q) [n.x, n.z, n.rot] = q; });
        oggetti.forEach((o, i) => { const q = s.oggetti?.[i]; if (q) [o.x, o.z, o.rot] = q; });
    }
    function riprendi(s) {
        if (!s || s.v !== 1) return;
        ora = Number(s.ora) || 0;
        pesci.forEach((p, i) => {
            const q = s.pesci?.[i];
            if (!q) return;
            [p.x, p.z, p.ang] = q;
            p.v = q[4]; p.voglia = q[5]; p.bacio = q[6] ?? p.bacio;
            p.g.position.set(p.x, q[3], p.z);
            p.g.rotation.y = -p.ang;
            ombreggia(p.ombra, p.x, q[3], p.z);
        });
        daRiprendere = s;
        applicaGalleggianti();
    }
    /* una foto del laghetto, piccola: la pagina nuova la mostra finché l'acqua non è pronta */
    function istantanea(scala = 0.6) {
        try {
            disegna();
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(canvas.width * scala));
            c.height = Math.max(1, Math.round(canvas.height * scala));
            c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
            return c.toDataURL('image/jpeg', 0.72);
        } catch { return null; }
    }

    /* --------------------------------------------------------- disegno */
    function passoSim() {
        if (!galleggia || !simA) { inCoda.length = 0; return; }
        const u = simMat.uniforms;
        u.quante.value = inCoda.length;
        inCoda.forEach(([x, z, r, f], i) => u.gocce.value[i].set((x + RX) / (RX * 2), (z + RZ) / (RZ * 2), r, f));
        inCoda.length = 0;
        u.stato.value = simA.texture;
        renderer.setRenderTarget(simB);
        renderer.render(simScena, simCam);
        [simA, simB] = [simB, simA];
    }

    const cc = new THREE.Color();
    let usaRiflessi = opts.riflessi !== false;
    // il riflesso di papere e fiori si muove piano: basta rifarlo un fotogramma su tre
    let giroRiflessi = 0, riflessiPronti = false;
    function disegna(sempre = true) {
        acquaMat.uniforms.sim.value = simA ? simA.texture : null;
        acquaMat.uniforms.t.value = ora;
        nebbiaMat.uniforms.t.value = ora;
        renderer.setRenderTarget(rtSotto);
        renderer.render(sotto, camera);
        if (rtRiflessi && usaRiflessi && (sempre || !riflessiPronti || ++giroRiflessi % 3 === 0)) {
            riflessiPronti = true;
            // papere, ninfee e fiori capovolti sotto il pelo dell'acqua: il loro riflesso
            const colore = renderer.getClearColor(cc), alfa = renderer.getClearAlpha();
            acqua.visible = false;
            nebbiaPiano.visible = false;
            pioggia.visible = neve.visible = false;
            portali.blu.visible = portali.arancio.visible = false;
            galleggianti.scale.y = -1;
            lucciole.scale.y = -1; pollini.scale.y = -1;
            renderer.setClearColor(0x000000, 0);
            renderer.setRenderTarget(rtRiflessi);
            renderer.clear();
            renderer.render(sopra, camera);
            renderer.setClearColor(colore, alfa);
            galleggianti.scale.y = 1;
            lucciole.scale.y = 1; pollini.scale.y = 1;
            nebbiaPiano.visible = true;
            mostraTempo();
            portali.blu.visible = portali.arancio.visible = portali.aperti;
            acqua.visible = true;
        }
        renderer.setRenderTarget(null);
        renderer.render(sopra, camera);
        opts.dopoDisegno?.();
    }

    /* dove stanno le lucciole sullo schermo (0..1), per chi le ridisegna sopra il velo */
    const proiettata = new THREE.Vector3();
    function luciSchermo() {
        const out = [];
        const scala = lucciole.material.uniforms.scala.value / renderer.getPixelRatio();
        const att = lucciole.geometry.attributes.aTaglia.array;
        datiLucciole.forEach((d, i) => {
            if (!d.attiva || d.luce < 0.02) return;
            proiettata.set(d.x, d.y, d.z).project(camera);
            const dist = camera.position.distanceTo(vv.set(d.x, d.y, d.z));
            out.push([proiettata.x * 0.5 + 0.5, 0.5 - proiettata.y * 0.5, d.luce, att[i] * scala / dist]);
        });
        return out;
    }

    /* Risoluzione che segue il computer: se i fotogrammi arrivano tardi si disegna a una risoluzione
       più bassa, e quando torna il margine si risale. Cambia solo il disegno, non la simulazione
       delle onde, che resta com'è (costruisci() la azzererebbe). */
    const campioni = [];
    // si parte prudenti, al 75%: si sale appena il computer dimostra di reggere.
    // tetto: sotto il velo scuro i dettagli non si vedono, si disegna più piccolo e il resto va alla pagina
    let fattore = 0.75, buoni = 0, tetto = 1, fattoreLibero = 0.75;
    const dprBase = renderer.getPixelRatio();
    function risoluzione(f) {
        fattore = f;
        renderer.setPixelRatio(dprBase * f);
        renderer.setSize(W, Hh, false);
        const dpr = renderer.getPixelRatio();
        rtSotto?.setSize(Math.round(W * dpr * 0.6), Math.round(Hh * dpr * 0.6));
        rtRiflessi?.setSize(Math.round(W * dpr * 0.5), Math.round(Hh * dpr * 0.5)); riflessiPronti = false;
        acquaMat.uniforms.ris.value.set(W * dpr, Hh * dpr);
        nebbiaMat.uniforms.ris.value.set(W * dpr, Hh * dpr);
        pollini.material.uniforms.scala.value = Hh * dpr / 170;
        lucciole.material.uniforms.scala.value = Hh * dpr / 170;
    }
    function regola(dt) {
        campioni.push(dt);
        if (campioni.length < 20) return;
        campioni.sort((a, b) => a - b);
        const tipico = campioni[Math.floor(campioni.length * 0.6)];    // un singhiozzo isolato non conta
        campioni.length = 0;
        const atteso = minimo ? minimo / 1000 : 1 / 60;
        if (tipico > atteso * 1.3 && fattore > 0.5) { buoni = 0; risoluzione(Math.max(0.5, fattore * 0.82)); }
        else if (tipico < atteso * 1.1 && fattore < tetto && ++buoni >= 3) { buoni = 0; risoluzione(Math.min(tetto, fattore * 1.12)); }
    }
    let fermo = !!opts.still, pausa = false, via = false, raf = 0, prima = 0, accumulo = 0, partito = false;
    let minimo = 0, scorso = 0;   // sotto il velo bastano 30 fotogrammi al secondo
    function aggiorna(dt) {
        vento.value = ora;
        aggiornaPesci(dt);
        aggiornaPapere(dt);
        aggiornaNinfee(dt);
        aggiornaOggetti(dt);
        aggiornaPortali(dt);
        aggiornaPetali(dt);
        aggiornaBriciole(dt);
        aggiornaPollini(dt);
        aggiornaLucciole(dt);
        aggiornaMeteo(dt);   // per ultimo: la pioggia prende i posti rimasti nella coda delle gocce
    }
    function giro(tms) {
        raf = 0;
        if (via || pausa || fermo) return;
        if (minimo && prima && tms - scorso < minimo - 2) { raf = requestAnimationFrame(giro); return; }
        scorso = tms;
        const dt = Math.min(0.05, prima ? (tms - prima) / 1000 : 0.016);
        prima = tms;
        if (caldo && !document.hidden) regola(dt);
        ora += dt;
        aggiorna(dt);
        if (!caldo) { raf = requestAnimationFrame(giro); return; }
        accumulo += dt;
        let n = 0;
        // un fotogramma lento non deve rincorrere con altri passi: al massimo due, il resto si lascia andare
        while (accumulo > 1 / 60 && n < 2) { passoSim(); accumulo -= 1 / 60; n++; }
        if (accumulo > 1 / 30) accumulo = 0;
        disegna(false);
        raf = requestAnimationFrame(giro);
    }
    function disegnaSeFermo() {
        if (!fermo || via || !caldo) return;
        // un istante qualunque, come una foto
        for (let i = 0; i < 40; i++) { ora += 0.05; aggiorna(0.05); }
        recenti.length = 0;
        disegna();
    }
    function riparti() {
        if (via || pausa || fermo || !partito || raf) return;
        prima = 0;
        raf = requestAnimationFrame(giro);
    }

    function resize(w, h) {
        renderer.setPixelRatio(dprBase * fattore);
        renderer.setSize(w, h, false);
        misura(w, h);
        costruisci();
        if (fermo) disegnaSeFermo();
    }
    resize(opts.width || innerWidth, opts.height || innerHeight);
    mostraTempo();

    return {
        start() { partito = true; if (fermo) disegnaSeFermo(); else riparti(); },
        resize,
        pause(si) { pausa = !!si; if (!pausa) riparti(); },
        fps(n) { minimo = n ? 1000 / n : 0; },
        /** 1 = qualità piena (l'apertura); meno di 1 = sfondo velato, risoluzione al massimo questa.
            Tornando a 1 si riprende subito la risoluzione che il computer reggeva prima. */
        qualita(t) {
            t = Math.min(1, Math.max(0.4, t));
            if (t === tetto) return;
            if (t < tetto && tetto === 1) fattoreLibero = fattore;
            tetto = t;
            const f = t === 1 ? fattoreLibero : Math.min(fattore, t);
            if (f !== fattore) { risoluzione(f); if (fermo) disegnaSeFermo(); }
        },
        riflessi(si) { usaRiflessi = !!si; acquaMat.uniforms.haRiflessi.value = si && rtRiflessi ? 1 : 0; },
        // da fermo non ci sono fotogrammi da misurare: l'immagine si disegna subito alla risoluzione più alta concessa
        still(si) { fermo = !!si; premuto = null; if (fermo && passaggio < 1) { passaggio = 1; tempoOra = tempoA; applicaLuce(minutiLuce); } mostraTempo(); if (fermo) { cancelAnimationFrame(raf); raf = 0; if (fattore < tetto) risoluzione(tetto); disegnaSeFermo(); } else riparti(); },
        /** minuti dalla mezzanotte: sposta la luce a quell'ora */
        luce(minuti) { applicaLuce(minuti); if (fermo && partito) disegna(); },
        get momento() { return momento; },
        /** il tempo che fa (meteo.js): ci si arriva in qualche secondo, da fermo subito */
        meteo(m) {
            if (fermo || !partito) { tempoOra = tempoA = m; passaggio = 1; applicaLuce(minutiLuce); mostraTempo(); if (fermo && partito && caldo) disegna(); }
            else { tempoDa = tempoOra; tempoA = m; passaggio = 0; }
        },
        /** quante briciole ci sono sull'acqua, per le prove */
        get briciole() { return cibo.length; },
        /** dove sono koi e oggetti sullo schermo, e se i portali sono aperti: per le prove */
        get abitanti() {
            const dove = o => suSchermo(o.x, 0, o.z);
            return { koi: pesci.map(p => [p.chi.nome, ...dove(p)]), oggetti: oggetti.map(o => [o.id, ...dove(o)]), papere: papere.map(dove), portali: portali.aperti };
        },
        /** pixel scorsi dalla pagina: le lucciole arrivano più spesso */
        scorri(px) { energia += Math.abs(px) / Math.max(1, Hh); },
        stato, riprendi, istantanea, luciSchermo,
        dispose() {
            via = true;
            cancelAnimationFrame(raf);
            clearTimeout(scade); cartellino?.remove();
            host.removeEventListener('pointermove', muovi);
            host.removeEventListener('pointerleave', esci);
            host.removeEventListener('pointerdown', tocca);
            host.removeEventListener('pointermove', trascina);
            host.removeEventListener('pointerup', lascia);
            host.removeEventListener('pointercancel', annulla);
            window.removeEventListener('blur', annulla);
            document.removeEventListener('selectstart', nienteSelezione);
            rtSotto?.dispose(); rtRiflessi?.dispose(); simA?.dispose(); simB?.dispose();
            renderer.dispose();
        }
    };
}
