/* L'acqua del laghetto. Il conto che costava era rifatto da capo per ogni pixel dello schermo; qui ogni cosa
   si calcola una volta, alla risoluzione che le basta, e poi si legge:

   - il rumore (nuvole, foglie, nebbia, macchie dei koi) è una texture che si ripete, fatta all'avvio;
   - la profondità del laghetto è una mappa fatta quando cambiano le misure;
   - onde, increspature del cursore e caustiche stanno in una mappa piccola, vista dall'alto, una a fotogramma;
   - l'acqua si disegna in una tela sua, più piccola dello schermo sui computer lenti: papere e ninfee restano nitide;
   - il chiarore delle lucciole sono dodici macchie sommate, non dodici conti per ogni pixel. */
import * as THREE from 'three';

/* il rumore già pronto: fbm e valore semplice, si ripetono ogni 32 unità */
export const GLSL_RUMORE = /* glsl */`
    uniform sampler2D rumore;
    float fbm(vec2 p) { return texture2D(rumore, p * 0.03125).r; }
    float vnoise(vec2 p) { return texture2D(rumore, p * 0.03125).g; }
`;
const HASH = /* glsl */`
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
`;
const PIENO_VERT = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const RUMORE_FRAG = /* glsl */`
    precision highp float;
    varying vec2 vUv;
    ${HASH}
    float valore(vec2 p, float giro, float seme) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        #define N(o) hash(mod(i + o, giro) + seme)
        return mix(mix(N(vec2(0.0)), N(vec2(1.0, 0.0)), u.x), mix(N(vec2(0.0, 1.0)), N(vec2(1.0)), u.x), u.y);
    }
    void main() {
        vec2 p = vUv * 32.0;
        float s = valore(p, 32.0, 7.0) * 0.5 + valore(p * 2.0, 64.0, 91.0) * 0.25 + valore(p * 4.0, 128.0, 173.0) * 0.125 + valore(p * 8.0, 256.0, 311.0) * 0.0625;
        gl_FragColor = vec4(s, valore(p, 32.0, 503.0) * smoothstep(0.0, 1.2, min(length(p), min(length(p - vec2(32.0, 0.0)), min(length(p - vec2(0.0, 32.0)), length(p - 32.0))))), 0.0, 1.0);   // calmo intorno all'origine: lì c'è il nome
    }
`;

/* profondità: sui bordi è basso e si vedono i sassi, al centro è scuro */
const FONDALE_FRAG = /* glsl */`
    precision highp float;
    uniform vec4 rett; uniform vec2 vasca;
    varying vec2 vUv;
    ${GLSL_RUMORE}
    void main() {
        vec2 p = rett.xy + vUv * rett.zw, q = abs(p) / vasca;
        float d = mix(1.6, 0.5, smoothstep(0.55, 1.05, max(q.x, q.y))) + (fbm(p * 0.5) - 0.5) * 0.4;
        gl_FragColor = vec4(d * 0.5, 0.0, 0.0, 1.0);
    }
`;

/* le onde fisse: tre lunghe, più sette piccole in tante direzioni che spezzano il riflesso della luna in
   luccichii. I coefficienti si calcolano qui, una volta: allo shader arrivano già numeri. */
const ONDE_FISSE = (() => {
    const o = [[0.8, 0.6, 2.1, 1, 0.008], [-0.5, 0.86, 3.3, 1.5, 0.005], [0.95, -0.3, 6.1, 2.3, 0.0025]];
    for (let i = 0; i < 7; i++) {
        const a = i * 2.399 + 0.4;
        o.push([Math.cos(a), Math.sin(a), 7 + i * 2.3, 2.2 + i * 0.37, 0.0022 / (1 + i * 0.25)]);
    }
    const n = v => v.toFixed(6);
    return o.map(([x, y, k, s, a]) => `g += vec2(${n(x * k * a)}, ${n(y * k * a)}) * cos(dot(p, vec2(${n(x * k)}, ${n(y * k)})) + t * ${n(s)});`).join('\n        ');
})();

/* rg = pendenza dell'acqua, b = caustiche, a = luce concentrata dalle onde del cursore.
   Senza texture in virgola mobile i valori si stringono tra 0 e 1. */
const CODICE = /* glsl */`
    #ifdef INTERI
        #define CHIUDI(v) (v * vec4(4.0, 4.0, 0.5, 0.35) + vec4(0.5, 0.5, 0.0, 0.16))
        #define APRI(v) ((v - vec4(0.5, 0.5, 0.0, 0.16)) / vec4(4.0, 4.0, 0.5, 0.35))
    #else
        #define CHIUDI(v) v
        #define APRI(v) v
    #endif
`;
const ONDE_FRAG = /* glsl */`
    precision highp float;
    uniform sampler2D sim;
    uniform vec2 simPx; uniform vec4 rett; uniform float t, haSim, cella;
    varying vec2 vUv;
    ${GLSL_RUMORE}${HASH}${CODICE}
    float cellaW(vec2 p, float t) {
        vec2 i = floor(p), f = fract(p);
        float d1 = 64.0, d2 = 64.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 r = g + 0.5 + 0.42 * sin(t * 0.8 + 6.2831 * hash2(i + g)) - f;
            float d = dot(r, r);
            if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        return sqrt(d2) - sqrt(d1);
    }
    float caustiche(vec2 p, float t) {
        p += 0.35 * vec2(vnoise(p * 0.6 + t * 0.07), vnoise(p * 0.6 - t * 0.06 + 5.0));
        float a = 1.0 - smoothstep(0.0, 0.2, cellaW(p * 0.85, t));
        float b = 1.0 - smoothstep(0.0, 0.24, cellaW(p * 1.3 + vec2(3.1, 1.7), t * 1.25));
        float chiazze = smoothstep(0.25, 0.75, vnoise(p * 0.22 + t * 0.02));
        return (a * a * 0.8 + b * b * 0.5) * (0.35 + 0.65 * chiazze);
    }
    void main() {
        vec2 p = rett.xy + vUv * rett.zw, g = vec2(0.0);
        ${ONDE_FISSE}
        float cs = 0.0;
        if (haSim > 0.5) {
            float c = texture2D(sim, vUv).r;
            float e = texture2D(sim, vUv + vec2(simPx.x, 0.0)).r, o = texture2D(sim, vUv - vec2(simPx.x, 0.0)).r;
            float n = texture2D(sim, vUv + vec2(0.0, simPx.y)).r, s = texture2D(sim, vUv - vec2(0.0, simPx.y)).r;
            g += vec2(e - o, n - s) / (2.0 * cella) * 2.6;
            cs = clamp((4.0 * c - e - o - n - s) / (cella * cella) * 0.06, -0.45, 2.4);
        }
        vec4 v = vec4(g, caustiche(p * 0.9, t), cs);
        gl_FragColor = CHIUDI(v);
    }
`;

const ACQUA_VERT = /* glsl */`
    varying vec3 vW;
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;
const ACQUA_FRAG = /* glsl */`
    uniform sampler2D sotto, onde, fondale, riflessi;
    uniform vec2 ris;
    uniform vec4 rett;        // x0, z0, larghezza, profondità del rettangolo simulato
    uniform float t, haRiflessi, fondoY, foglie;
    uniform vec3 lampada;     // verso la luce (sole o luna) che si specchia nell'acqua
    uniform vec3 lampadaCol;
    uniform float lampadaForza;
    uniform vec3 cieloOr, cieloZen, nuvoleCol, diffusione;
    uniform float stelle, forzaBagliore;
    uniform vec3 bagliore;
    uniform float raggioBagliore;
    uniform mat4 vp;
    varying vec3 vW;
    ${GLSL_RUMORE}${HASH}${CODICE}
    vec2 suv(vec2 p) { return (p - rett.xy) / rett.zw; }
    float profondita(vec2 p) { return texture2D(fondale, suv(p)).r * 2.0; }

    /* quello che sta sopra il laghetto, visto riflesso: cielo, stelle, lampada, chiome */
    vec3 cielo(vec3 R) {
        float e = clamp(R.y, 0.0, 1.0);
        vec3 c = mix(cieloOr, cieloZen, pow(e, 0.7));
        vec2 q = R.xz / (R.y + 0.3);
        float nub = smoothstep(0.5, 0.85, fbm(q * 1.4 + vec2(t * 0.012, 0.0)));
        c = mix(c, nuvoleCol, nub * 0.45);
        if (stelle > 0.01) {
            vec2 sq = floor(q * 70.0);
            c += step(0.996, hash(sq)) * (0.55 + 0.45 * sin(t * 1.7 + hash(sq + 3.0) * 40.0)) * 0.9 * (1.0 - nub) * stelle;
        }
        float l = max(dot(R, lampada), 0.0);
        c += lampadaCol * lampadaForza * (pow(l, 3000.0) * 1.5 + pow(l, 60.0) * 0.1);
        // rami e foglie che si sporgono sull'acqua, scuri contro il cielo
        float lato = smoothstep(0.18, 0.7, length(R.xz));
        float fo = fbm(q * 2.4 + 3.0) + fbm(q * 7.0) * 0.25;
        float chioma = smoothstep(0.5, 0.56, fo + lato * 0.45 - 0.18) * lato * foglie;
        return mix(c, vec3(0.008, 0.025, 0.018) + vec3(0.02, 0.05, 0.025) * vnoise(q * 30.0), chioma);
    }

    void main() {
        vec4 su = texture2D(onde, suv(vW.xz));
        su = APRI(su);
        vec3 n = normalize(vec3(-su.x, 1.0, -su.y));
        vec3 V = normalize(cameraPosition - vW);

        /* rifrazione: il raggio entra in acqua (Snell), scende fino al fondo */
        vec3 T = refract(-V, n, 0.75);
        float ty = max(-T.y, 0.25);
        vec3 B = vW + T * (profondita(vW.xz) / ty);
        B = vW + T * (profondita(B.xz) / ty);
        vec4 c4 = vp * vec4(vW + T * (-fondoY / ty), 1.0);
        vec3 fondo = texture2D(sotto, clamp(c4.xy / c4.w * 0.5 + 0.5, 0.001, 0.999)).rgb;

        /* caustiche: la luce che le onde concentrano sul fondo */
        vec4 giu = texture2D(onde, suv(B.xz));
        giu = APRI(giu);
        float ca = giu.b, cs = giu.a;
        vec2 dg = (B.xz - bagliore.xz) / raggioBagliore;
        float bg = exp(-dot(dg, dg));
        fondo *= 0.6 + ca * (0.55 + bg * 0.7 * forzaBagliore) + cs;
        fondo += mix(vec3(1.0, 0.5, 0.16), lampadaCol, 0.4) * bg * forzaBagliore * (0.05 + ca * 0.12 + max(cs, 0.0) * 0.15);

        /* l'acqua assorbe: il rosso sparisce per primo, il fondo diventa blu e verde */
        vec3 assorbe = exp(-vec3(0.5, 0.21, 0.07) * length(B - vW));
        vec3 sottoCol = fondo * assorbe + diffusione * (1.0 - assorbe);

        /* riflessione: il raggio rimbalza verso il cielo, o verso papere e fiori */
        vec3 R = reflect(-V, n);
        vec3 rif = cielo(R);
        if (haRiflessi > 0.5) {
            vec4 o = texture2D(riflessi, clamp(gl_FragCoord.xy / ris + n.xz * vec2(0.08, -0.08), 0.001, 0.999));
            rif = mix(rif, o.rgb * 0.7, o.a * 0.85);
        }
        float k = 1.0 - max(dot(n, V), 0.0), k2 = k * k;
        float fr = clamp((0.02 + 0.98 * k2 * k2 * k) * 1.6 + 0.03, 0.0, 1.0);
        vec3 col = mix(sottoCol, rif, fr);
        col += lampadaCol * lampadaForza * pow(max(dot(R, lampada), 0.0), 6000.0) * 1.4;
        gl_FragColor = vec4(col, 1.0);
    }
`;

/* una lucciola accende l'acqua sotto di sé: un punto vivo e un alone largo */
const LUME_VERT = /* glsl */`
    attribute vec4 aLume;     // x, y, z, intensità
    varying vec2 vD; varying vec3 vL;
    void main() {
        float alto = 0.1 + aLume.y, largo = 0.06 + alto * 0.16;
        vD = position.xz * 2.0 * sqrt(largo) * 2.0;
        vL = vec3(1.0 / (0.0025 + alto * 0.006), 1.0 / largo, aLume.w);
        gl_Position = projectionMatrix * viewMatrix * vec4(aLume.x + vD.x, 0.0, aLume.z + vD.y, 1.0);
    }
`;
const LUME_FRAG = /* glsl */`
    uniform vec3 colore; varying vec2 vD; varying vec3 vL;
    void main() {
        float r2 = dot(vD, vD);
        gl_FragColor = vec4(colore * vL.z * (exp(-r2 * vL.x) * 0.55 + max(0.0, exp(-r2 * vL.y) - 0.018) * 0.16), 1.0);
    }
`;

/* l'acqua finita, stesa sullo schermo: qui prende bordi scuri, esposizione e colori dello schermo */
const STESA_FRAG = /* glsl */`
    uniform sampler2D acqua; uniform vec2 ris;
    void main() {
        vec2 uv = gl_FragCoord.xy / ris, vg = uv - 0.5;
        gl_FragColor = vec4(texture2D(acqua, uv).rgb * (1.0 - dot(vg, vg) * 0.8), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }
`;

/** Tutto quello che serve a disegnare l'acqua. `tipo` è il formato delle tele, `galleggia` se tengono la virgola mobile. */
export function creaAcqua(renderer, { tipo, galleggia, luce, fondoY, lumi }) {
    const define = galleggia ? {} : { INTERI: 1 };
    const tela = (w, h, extra) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: tipo, depthBuffer: false, ...extra });
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), foglio = new THREE.PlaneGeometry(2, 2);
    const passata = (fragmentShader, uniforms) => {
        const scena = new THREE.Scene(), mat = new THREE.ShaderMaterial({ vertexShader: PIENO_VERT, fragmentShader, uniforms, defines: { ...define }, depthTest: false, depthWrite: false });
        const m = new THREE.Mesh(foglio, mat);
        m.frustumCulled = false;
        scena.add(m);
        return { scena, u: uniforms, mat };
    };
    const disegnaSu = (rt, scena, cam = camera) => { renderer.setRenderTarget(rt); renderer.render(scena, cam); };

    /* il rumore, una volta per tutte */
    const rtRumore = tela(512, 512, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const fabbrica = passata(RUMORE_FRAG, {});
    disegnaSu(rtRumore, fabbrica.scena);
    renderer.setRenderTarget(null);
    fabbrica.mat.dispose();
    const rumore = { value: rtRumore.texture };

    const rett = { value: new THREE.Vector4() }, tempo = { value: 0 };
    const rtFondale = tela(256, 144);
    const fondale = passata(FONDALE_FRAG, { rumore, rett, vasca: { value: new THREE.Vector2(1, 1) } });
    const onde = passata(ONDE_FRAG, { rumore, rett, t: tempo, sim: { value: null }, simPx: { value: new THREE.Vector2() }, haSim: { value: galleggia ? 1 : 0 }, cella: { value: 0.05 } });
    let rtOnde = null, rtAcqua = null;

    const mat = new THREE.ShaderMaterial({
        uniforms: {
            rumore, rett, t: tempo, sotto: { value: null }, onde: { value: null }, fondale: { value: rtFondale.texture }, riflessi: { value: null },
            ris: { value: new THREE.Vector2() }, haRiflessi: { value: 0 }, fondoY: { value: fondoY }, foglie: { value: 1 },
            lampada: { value: luce }, bagliore: { value: new THREE.Vector3() }, raggioBagliore: { value: 2 }, vp: { value: new THREE.Matrix4() },
            lampadaCol: { value: new THREE.Vector3(1, 0.85, 0.62) }, lampadaForza: { value: 1 },
            cieloOr: { value: new THREE.Vector3() }, cieloZen: { value: new THREE.Vector3() }, nuvoleCol: { value: new THREE.Vector3() },
            diffusione: { value: new THREE.Vector3() }, stelle: { value: 1 }, forzaBagliore: { value: 1 },
        },
        defines: { ...define }, vertexShader: ACQUA_VERT, fragmentShader: ACQUA_FRAG, depthTest: false, depthWrite: false
    });
    const scena = new THREE.Scene(), piano = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const pelo = new THREE.Mesh(piano, mat);
    pelo.frustumCulled = false;
    const lumiGeo = new THREE.InstancedBufferGeometry();
    lumiGeo.index = piano.index;
    lumiGeo.setAttribute('position', piano.attributes.position);
    const aLume = new THREE.InstancedBufferAttribute(new Float32Array(lumi.length * 4), 4).setUsage(THREE.DynamicDrawUsage);
    lumiGeo.setAttribute('aLume', aLume);
    const chiarori = new THREE.Mesh(lumiGeo, new THREE.ShaderMaterial({
        uniforms: { colore: { value: new THREE.Vector3(1, 0.82, 0.32) } }, vertexShader: LUME_VERT, fragmentShader: LUME_FRAG,
        transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false
    }));
    chiarori.frustumCulled = false;
    chiarori.renderOrder = 1;
    scena.add(pelo, chiarori);

    const stesaMat = new THREE.ShaderMaterial({ uniforms: { acqua: { value: null }, ris: { value: new THREE.Vector2(1, 1) } }, vertexShader: ACQUA_VERT, fragmentShader: STESA_FRAG });
    const stesa = new THREE.Mesh(piano, stesaMat);
    stesa.renderOrder = -1;

    return {
        /** l'acqua da mettere nella scena sopra: scrive la profondità, così papere e steli restano a mollo */
        stesa, u: mat.uniforms, rumore,
        /** il rettangolo di mondo coperto (mezze misure) e la vasca */
        misure(RX, RZ, vx, vz) {
            rett.value.set(-RX, -RZ, RX * 2, RZ * 2);
            pelo.scale.set(RX * 2, 1, RZ * 2);
            stesa.scale.copy(pelo.scale);
            fondale.u.vasca.value.set(vx, vz);
            disegnaSu(rtFondale, fondale.scena);
            renderer.setRenderTarget(null);
        },
        simulazione(nx, nz, cella) { onde.u.simPx.value.set(1 / nx, 1 / nz); onde.u.cella.value = cella; },
        /** w, h: pixel dello schermo; livello: una voce di LIVELLI */
        tele(w, h, livello) {
            const { z: lx, w: lz } = rett.value, nz = Math.max(32, Math.round(livello.onde * lz / lx));
            if (!rtOnde) rtOnde = tela(livello.onde, nz); else rtOnde.setSize(livello.onde, nz);
            const aw = Math.round(w * livello.acqua), ah = Math.round(h * livello.acqua);
            if (!rtAcqua) rtAcqua = tela(aw, ah); else rtAcqua.setSize(aw, ah);
            mat.uniforms.onde.value = rtOnde.texture;
            mat.uniforms.ris.value.set(aw, ah);
            stesaMat.uniforms.acqua.value = rtAcqua.texture;
            stesaMat.uniforms.ris.value.set(w, h);
        },
        disegna(t, sim, cameraScena) {
            tempo.value = t;
            onde.u.sim.value = sim;
            let n = 0;
            for (const l of lumi) if (l.w > 0.001) l.toArray(aLume.array, n++ * 4);
            lumiGeo.instanceCount = n;
            chiarori.visible = n > 0;
            aLume.needsUpdate = true;
            disegnaSu(rtOnde, onde.scena);
            disegnaSu(rtAcqua, scena, cameraScena);
        },
        /** quello che c'è da compilare prima del primo fotogramma: scena, camera, tela di destinazione */
        daCompilare: cam => [[onde.scena, camera, rtOnde], [scena, cam, rtAcqua]],
        dispose() { for (const r of [rtRumore, rtFondale, rtOnde, rtAcqua]) r?.dispose(); }
    };
}
