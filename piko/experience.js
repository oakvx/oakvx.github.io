/* PIKO / MACHINE 001
 * A deliberately small interactive artwork. No trackers, no backend access.
 * The desktop demonstration below is a deterministic fiction, not computer use.
 */
(() => {
  'use strict';
  const qs = (selector) => document.querySelector(selector);
  const viewport = qs('#scene-viewport');
  const canvas = qs('#piko-canvas');
  const button = qs('#demo-next');
  const reset = qs('#demo-reset');
  const steps = Array.from(document.querySelectorAll('#demo-steps li'));
  const ticker = qs('#demo-timecode');
  const messages = [
    {headline:'SYSTEM / IDLE', text:'La macchina è inattiva. Per iniziare, autorizza una semplice osservazione simulata.', action:'OSSERVA LA FINESTRA', label:'IDLE'},
    {headline:'OBSERVATION / 01', text:'Finestra NOTES individuata. Il documento è ancora senza titolo. Nessuna interazione è stata eseguita.', action:'GENERA UN PIANO', label:'OBSERVED'},
    {headline:'PROPOSAL / 02', text:'Proposta: assegna il titolo «Piko, nota di prova» e salva. Il piano non ha permessi finché non lo approvi.', action:'APPROVA IL PIANO', label:'WAITING'},
    {headline:'AUTHORIZATION / 03', text:'Hai approvato la procedura di questa simulazione. La macchina è pronta, ma non ha ancora premuto niente.', action:'SIMULA ESECUZIONE', label:'AUTHORIZED'},
    {headline:'VERIFICATION / 04', text:'Procedura simulata: titolo aggiornato, salvataggio effettuato, stato confrontato. Non è stato toccato il tuo PC.', action:'RICOMINCIA', label:'VERIFIED'}
  ];
  let stage = 0, busy = false, threeUpdate = null, executionToken = 0;
  let startTime = performance.now();

  function updateClock() {
    if (!ticker) return;
    const total = Math.floor((performance.now() - startTime) / 1000);
    const two = (x) => String(x).padStart(2, '0');
    ticker.textContent = two(Math.floor(total / 3600)) + ':' + two(Math.floor(total / 60) % 60) + ':' + two(total % 60);
  }
  setInterval(updateClock, 1000);

  function renderDemo() {
    const current = messages[stage];
    qs('#demo-log-index').textContent = current.headline;
    qs('#demo-description').textContent = current.text;
    qs('#demo-button-text').textContent = current.action;
    qs('#demo-window-stage').textContent = current.label;
    qs('#demo-title-value').textContent = stage === 4 ? 'Piko, nota di prova' : 'Documento senza titolo';
    qs('#demo-file-status').innerHTML = stage === 4
      ? '<span class="status-sigil" style="color:#d4de91">●</span> SALVATO / VERIFICATO'
      : '<span class="status-sigil">●</span> NON SALVATO';
    qs('#demo-fake-button').classList.toggle('activated', stage === 4);
    qs('#console-led').style.background = stage === 4 ? '#d4de91' : stage === 2 ? '#f27d9e' : '#e8c48f';
    qs('#console-led').style.boxShadow = stage === 4 ? '0 0 20px #d4de91' : '0 0 20px #e8c48f';
    steps.forEach((element, index) => {
      element.classList.toggle('active', index === stage);
      element.classList.toggle('done', index < stage);
    });
    if (threeUpdate) threeUpdate(stage);
  }

  function goNext() {
    if (busy) return;
    if (stage === 4) {
      executionToken++;
      stage = 0;
      startTime = performance.now();
      renderDemo();
      return;
    }
    if (stage === 3) {
      busy = true;
      button.disabled = true;
      qs('#demo-button-text').textContent = 'VERIFICA IN CORSO…';
      qs('#demo-window-stage').textContent = 'EXECUTING…';
      const token = ++executionToken;
      window.setTimeout(() => {
        if (token !== executionToken) return;
        stage = 4;
        busy = false;
        button.disabled = false;
        renderDemo();
      }, 1100);
      return;
    }
    stage++;
    renderDemo();
  }
  button.addEventListener('click', goNext);
  reset.addEventListener('click', () => {
    executionToken++; busy = false; stage = 0; button.disabled = false; startTime = performance.now();
    renderDemo();
  });
  renderDemo();

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motionButton = qs('#motion-toggle');
  let motionPaused = prefersReduced;
  function motionLabel() {
    document.body.classList.toggle('motion-paused', motionPaused);
    motionButton.textContent = 'ANIMATIONS: ' + (motionPaused ? 'OFF' : 'ON');
    motionButton.setAttribute('aria-pressed', String(motionPaused));
  }
  motionButton.addEventListener('click', () => {
    motionPaused = !motionPaused; motionLabel();
  });
  motionLabel();

  const pointer = qs('.pointer-signal');
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', (event) => {
      pointer.style.left = event.clientX + 'px';
      pointer.style.top = event.clientY + 'px';
      document.body.classList.add('pointer-active');
    }, {passive:true});
    document.addEventListener('mouseleave', () => document.body.classList.remove('pointer-active'));
  }

  const webglOK = (() => {
    try {
      const probe = document.createElement('canvas');
      const ctx = probe.getContext('webgl2', {powerPreference:'low-power'}) || probe.getContext('webgl');
      if (!ctx) return false;
      const lose = ctx.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      return true;
    } catch { return false; }
  })();
  if (!webglOK || !viewport || !canvas) return;

  async function bootScene() {
    // All third-party code is version pinned; failure leaves a readable CSS artwork.
    let THREE;
    try {
      THREE = await import('https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js');
    } catch {
      viewport.classList.add('scene-unavailable');
      return;
    }
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x08080a, .047);
    const camera = new THREE.PerspectiveCamera(36, 1, .1, 120);
    camera.position.set(0, .35, 10.1);
    camera.lookAt(0, .05, 0);
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true, powerPreference:'high-performance'});
    } catch {
      viewport.classList.add('scene-unavailable');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.setClearColor(0x080808, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const assembly = new THREE.Group();
    scene.add(assembly);
    const metal = new THREE.MeshStandardMaterial({color:0x292a30, metalness:.81, roughness:.38});
    const edge = new THREE.MeshStandardMaterial({color:0x5b4b55, metalness:.85, roughness:.28});
    const dark = new THREE.MeshStandardMaterial({color:0x0b0c11, metalness:.4, roughness:.7});
    const silver = new THREE.MeshStandardMaterial({color:0x7d777c, metalness:.96, roughness:.25});
    const pink = new THREE.MeshStandardMaterial({color:0xf27d9e, emissive:0x9d345c, emissiveIntensity:.75, roughness:.28, metalness:.35});
    const orange = new THREE.MeshStandardMaterial({color:0xf1ad7f, emissive:0xb87542, emissiveIntensity:.5, roughness:.3});
    const gold = new THREE.MeshStandardMaterial({color:0x9fa979, emissive:0x6a764a, emissiveIntensity:.35, metalness:.6, roughness:.38});
    const cable = new THREE.MeshStandardMaterial({color:0x181a1d, roughness:.75, metalness:.3});
    const screenDrawers = [];
    const clickable = [];

    function box(parent, width, height, depth, material, x=0, y=0, z=0) {
      const item = new THREE.Mesh(new THREE.BoxGeometry(width,height,depth), material);
      item.position.set(x,y,z);
      item.castShadow = false;
      parent.add(item);
      return item;
    }
    function tube(parent, points, radius, material) {
      const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
      const item = new THREE.Mesh(new THREE.TubeGeometry(path, 64, radius, 6, false), material);
      parent.add(item);
      return item;
    }
    function line(parent, points, color, opacity=.55) {
      const geo = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(...p)));
      const mesh = new THREE.Line(geo, new THREE.LineBasicMaterial({color,transparent:true,opacity}));
      parent.add(mesh);
      return mesh;
    }
    function createTexture(width=1024, height=650) {
      const surface = document.createElement('canvas'); surface.width=width; surface.height=height;
      const ctx=surface.getContext('2d');
      const texture = new THREE.CanvasTexture(surface);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      return {ctx,texture,width,height};
    }
    function glowRect(ctx,x,y,w,h,fill) {ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
    function drawMachineScreen(target, kind) {
      const {ctx,texture,width,height}=target;
      const W=width,H=height;
      ctx.fillStyle=kind===0?'#101218':'#0b1115';ctx.fillRect(0,0,W,H);
      // Heavy black matte, hairline grid and raster imperfections.
      ctx.strokeStyle='#25303a';ctx.lineWidth=1;
      for(let x=0;x<W;x+=52){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
      for(let y=0;y<H;y+=52){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
      glowRect(ctx,0,0,W,10,kind===0?'#f27d9e':'#d7c2d0');
      ctx.font='700 25px monospace';ctx.fillStyle='#ffb6ca';
      ctx.fillText('P I K O   /   W O R K F I E L D',42,65);
      ctx.font='18px monospace';ctx.fillStyle='#9b8995';
      ctx.fillText(kind===0?'LOCAL AGENT / NO SESSION EXECUTION':'PERSISTED STATE / REVIEW REQUIRED',42,101);
      glowRect(ctx,42,128,W-84,2,'#443440');
      if(kind===0){
        ctx.fillStyle='#eee8e8';ctx.font='900 96px Arial,sans-serif';
        ctx.fillText(['WAITING','OBSERVED','REVIEW','APPROVED','VERIFIED'][stage],42,263);
        ctx.fillStyle=stage===4?'#d4de91':'#f27d9e';ctx.fillRect(42,293,Math.max(14,(W-84)*(stage+1)/5),11);
        ctx.font='22px monospace';ctx.fillStyle='#aca4a9';
        ctx.fillText(['NO USER INSTRUCTION','WINDOW IDENTIFIED','INPUTS HELD / NEEDS APPROVAL','GRANT ACCEPTED / STILL IDLE','OUTCOME VERIFIED / SIMULATION'][stage],42,358);
        ctx.fillText('TARGET // DEMO_NOTES.EXE',42,405);
        ctx.fillText('BOUNDARY // PINNED HWND',42,448);
        ctx.fillStyle='#df9ab7';ctx.font='18px monospace';ctx.fillText('01  OBSERVE  /  02  PLAN  /  03  APPROVE',42,H-72);
        ctx.fillText('04  EXECUTE  /  05  VERIFY',42,H-37);
      }else{
        ctx.font='700 38px monospace';ctx.fillStyle='#e7e1e2';
        ctx.fillText('EVIDENCE STREAM',42,220);
        for(let i=0;i<5;i++){
          ctx.font='20px monospace';ctx.fillStyle=i<=stage?'#f27d9e':'#5a555e';
          ctx.fillText(('0'+(i+1))+' / '+['OBSERVE','PLAN','CONSENT','DISPATCH','VERIFY'][i],42,290+i*61);
          glowRect(ctx,425,270+i*61,W-490,7,i<=stage?'#e98cab':'#343039');
        }
        ctx.fillStyle='#bba9b0';ctx.fillText('SYSTEM OUTCOME / '+(stage===4?'CONFIRMED':'PENDING'),42,H-39);
      }
      for(let y=0;y<H;y+=4){ctx.fillStyle='rgba(0,0,0,.048)';ctx.fillRect(0,y,W,1);}
      texture.needsUpdate=true;
    }

    function monitor({w,h,x,y,z,ry=0,rx=0,kind=0}) {
      const group = new THREE.Group();
      group.position.set(x,y,z);group.rotation.y=ry;group.rotation.x=rx;
      assembly.add(group);
      box(group,w+.24,h+.28,.23,metal,0,0,-.14);
      box(group,w+.13,h+.17,.055,edge,0,0,-.008);
      box(group,w,h,.03,dark,0,0,.034);
      for(const sign of [-1,1]){
        box(group,.018,h+.23,.07,sign===1?pink:silver,sign*(w/2+.102),0,.017);
        box(group,w+.17,.016,.06,silver,0,sign*(h/2+.12),.017);
      }
      const texture=createTexture();
      const display=new THREE.Mesh(new THREE.PlaneGeometry(w-.12,h-.12),new THREE.MeshBasicMaterial({map:texture.texture,toneMapped:false}));
      display.position.z=.058;
      group.add(display);
      clickable.push(display);
      screenDrawers.push(()=>drawMachineScreen(texture,kind));
      box(group,.25,.58,.24,silver,0,-h/2-.39,-.27);
      box(group,.94,.068,.59,metal,0,-h/2-.7,-.17);
      const led = new THREE.Mesh(new THREE.SphereGeometry(.032,10,10), pink);
      led.position.set(w/2-.18,-h/2-.085,.083);group.add(led);
      return group;
    }
    const center = monitor({w:3.47,h:2.27,x:.08,y:.31,z:.18,ry:-.12,rx:.028,kind:0});
    const side = monitor({w:2.25,h:1.55,x:-2.68,y:-.09,z:-1.55,ry:.34,rx:-.12,kind:1});
    const vertical = monitor({w:1.48,h:2.14,x:2.81,y:.08,z:-1.68,ry:-.38,rx:.065,kind:1});
    screenDrawers.forEach(draw=>draw());
    threeUpdate = () => screenDrawers.forEach(draw=>draw());

    // Circular mount, drives, anti-gravity coil and a few very physical cables.
    const plinth = new THREE.Group();plinth.position.set(.03,-2.62,-.35);assembly.add(plinth);
    box(plinth,7.8,.22,2.4,metal);
    box(plinth,7.6,.035,2.24,edge,0,.13,0);
    for(let i=-3;i<=3;i++) box(plinth,.07,.07,1.9,i%2?dark:silver,i*1.03,.185,0);
    box(plinth,2.28,.19,.61,dark,1.2,.26,1);
    for(let k=0;k<8;k++) box(plinth,.14,.08,.23,k%2?pink:silver,.33+k*.23,.34,1.16);
    tube(assembly,[[-2.65,-.95,-1.7],[-2.52,-1.8,-1.95],[-1.45,-2.53,-.6],[-.7,-2.6,.1]],.06,cable);
    tube(assembly,[[2.85,-1.11,-1.65],[3.1,-2.15,-1.4],[2.5,-2.58,-.8],[1.3,-2.68,-.4]],.055,cable);
    tube(assembly,[[.13,-1.2,.1],[.41,-1.8,-.4],[.65,-2.52,-.65]],.043,cable);

    // Independent luminous orbital apparatus; not a premade 3D model.
    const orbit = new THREE.Group();assembly.add(orbit);
    orbit.position.set(.12,.22,-2.16);orbit.rotation.set(.30,-.20,.12);
    const rings=[];
    for(let i=0;i<4;i++){
      const radius=2.46+i*.18;
      const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,.009+i*.002,7,210),i%2===0?pink:orange);
      mesh.rotation.set(.28+i*.19,-.1+i*.24,i*.40);
      orbit.add(mesh);rings.push(mesh);
    }
    const lens = new THREE.Mesh(new THREE.IcosahedronGeometry(.42,3),
      new THREE.MeshPhysicalMaterial({color:0x2d0d28,metalness:.65,roughness:.16,clearcoat:1,transmission:.14,
                                     emissive:0x470d27,emissiveIntensity:.8}));
    lens.position.set(.05,.35,-.1);orbit.add(lens);
    const helix=new THREE.Group();orbit.add(helix);
    for(let i=0;i<34;i++){
      const angle=i*Math.PI*2/34;const ringpart=new THREE.Mesh(new THREE.BoxGeometry(.045,.13,.13),i%2?orange:pink);
      ringpart.position.set(Math.cos(angle)*2.78,Math.sin(angle)*2.78,Math.sin(angle*5)*.24);
      ringpart.rotation.z=angle;helix.add(ringpart);
    }
    const floor = new THREE.GridHelper(16,45,0x854664,0x40303c);
    floor.position.set(.0,-2.97,-.45);floor.material.transparent=true;floor.material.opacity=.23;assembly.add(floor);
    line(assembly,[[-4.7,-2.63,0],[-4.7,2.55,-.9],[-3.9,2.55,-1.2]],0xc27f93,.2);
    line(assembly,[[4.75,-2.58,-.9],[4.75,2.73,-1.5],[3.35,2.73,-1.5]],0xc27f93,.2);

    // Dust cloud: slightly imperfect, non-regular distribution like a photographed machine.
    const positions=new Float32Array(920*3);
    for(let i=0;i<920;i++){
      const theta=i*2.3999632, radius=Math.sqrt((i+.5)/920)*7;
      positions[3*i]=Math.cos(theta)*radius+(Math.random()-.5)*.25;
      positions[3*i+1]=(Math.random()-.5)*6.5;
      positions[3*i+2]=-1.5-Math.random()*7;
    }
    const pointGeo=new THREE.BufferGeometry();pointGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const starfield=new THREE.Points(pointGeo,new THREE.PointsMaterial({color:0xf6a2bb,size:.019,transparent:true,opacity:.48,sizeAttenuation:true}));
    scene.add(starfield);

    scene.add(new THREE.AmbientLight(0xc0adbc,.38));
    const key=new THREE.PointLight(0xff99b4,105,14,2);key.position.set(2.8,3.8,3.5);scene.add(key);
    const fill=new THREE.PointLight(0xe4ac87,58,14,2);fill.position.set(-4,-2,2.5);scene.add(fill);
    const back=new THREE.PointLight(0x8e7bf2,38,12,2);back.position.set(0,1.4,-3.3);scene.add(back);

    // Volumetric-feeling procedural background from a tiny GLSL fragment shader.
    const haloUniforms={uTime:{value:0},uColor:{value:new THREE.Color(0xe987a7)}};
    const halo=new THREE.Mesh(new THREE.PlaneGeometry(14,11),new THREE.ShaderMaterial({
      uniforms:haloUniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,
      vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'uniform float uTime; uniform vec3 uColor; varying vec2 vUv; void main(){vec2 p=vUv-.5;float r=length(p*vec2(.88,1.13));float a=atan(p.y,p.x);float warp=.06*sin(8.0*a+uTime*.22)*sin(11.0*r-uTime*.19);float halo=exp(-pow((r-.31-warp)*7.5,2.0))*.13;float core=exp(-r*r*16.)*.09;gl_FragColor=vec4(uColor,(halo+core)*(1.0-smoothstep(.24,.82,r)));}'
    }));
    halo.position.set(.8,.4,-5.5);scene.add(halo);

    const pointerN={x:0,y:0},smooth={x:0,y:0};
    viewport.addEventListener('pointermove',(event)=>{
      const r=viewport.getBoundingClientRect();
      pointerN.x=((event.clientX-r.left)/r.width-.5)*2;
      pointerN.y=((event.clientY-r.top)/r.height-.5)*2;
    },{passive:true});
    viewport.addEventListener('pointerleave',()=>{pointerN.x=0;pointerN.y=0;});
    const raycaster=new THREE.Raycaster();
    viewport.addEventListener('click',(event)=>{
      const r=canvas.getBoundingClientRect();
      const mouse=new THREE.Vector2((event.clientX-r.left)/r.width*2-1,-((event.clientY-r.top)/r.height)*2+1);
      raycaster.setFromCamera(mouse,camera);
      if (raycaster.intersectObjects(clickable,false).length) {
        goNext();
      }
    });

    let visible=true,active=true;
    const observer=new IntersectionObserver((entries)=>{visible=entries[0].isIntersecting;},{threshold:0});
    observer.observe(viewport);
    const clock=new THREE.Clock();
    function resize(){
      const width=viewport.clientWidth, height=viewport.clientHeight;
      if(width<1||height<1)return;
      renderer.setSize(width,height,false);
      camera.aspect=width/height;
      const mobile=width<640;
      camera.fov=mobile?52:width<1050?43:36;
      camera.position.z=mobile?12.4:10.1;
      camera.position.y=mobile?.55:.35;
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(viewport);
    resize();
    canvas.addEventListener('webglcontextlost',(event)=>{
      event.preventDefault();active=false;viewport.classList.remove('webgl-ready');
    });
    viewport.classList.add('webgl-ready');
    let elapsed=0;
    function frame(){
      if(!active)return;
      requestAnimationFrame(frame);
      const delta=Math.min(clock.getDelta(),.05);
      if(!visible)return;
      if(!motionPaused){
        elapsed+=delta;
        smooth.x+=(pointerN.x-smooth.x)*Math.min(1,delta*3.1);
        smooth.y+=(pointerN.y-smooth.y)*Math.min(1,delta*3.1);
        assembly.rotation.y=-.065+smooth.x*.095+Math.sin(elapsed*.13)*.018;
        assembly.rotation.x=smooth.y*.049;
        assembly.position.y=Math.sin(elapsed*.52)*.035;
        orbit.rotation.z+=delta*.022;
        helix.rotation.z-=delta*.064;
        lens.rotation.y+=delta*.16;
        rings.forEach((item,i)=>{item.rotation.z+=delta*(i%2?-.022:.017);});
        haloUniforms.uTime.value=elapsed;
        starfield.rotation.y+=delta*.0015;
        const scrollFactor=Math.min(1,window.scrollY/Math.max(1,window.innerHeight));
        camera.position.x+=(scrollFactor*.24-camera.position.x)*.04;
      }
      renderer.render(scene,camera);
    }
    frame();
  }
  bootScene();
})();
