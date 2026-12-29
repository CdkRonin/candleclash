// =============================================
// DISENO COMBINADO (2026-12-10): heroe, chispas y provocacion
// =============================================
// --- Chispas de choque: estallido de lineas doradas/rosas en un contenedor ---
function ccSparkBurst(container){
  if(!container) return;
  var colors=['#FFD166','#FFC48C','#FFF3C4','#FFFFFF','#FF9E3D','#FF7FB0'];
  for(var i=0;i<12;i++){
    var sp=document.createElement('span');
    sp.className='cc-spark';
    sp.style.setProperty('--rot', Math.floor(Math.random()*360)+'deg');
    sp.style.left=(30+Math.random()*40)+'%';
    sp.style.top=(25+Math.random()*45)+'%';
    sp.style.background='linear-gradient(#FFF3C4,'+colors[i%colors.length]+')';
    container.appendChild(sp);
    (function(el){ setTimeout(function(){ el.remove(); }, 650); })(sp);
  }
}
// Enganche a los destellos que YA existen (sin tocar la logica de dano):
// 3D: f3dFlash('hit') = impacto; 2D: stageShake = el que recibe el golpe.
if(typeof f3dFlash==='function'){
  var _ccF3dFlash=f3dFlash;
  f3dFlash=function(kind){ _ccF3dFlash(kind); if(kind==='hit') ccSparkBurst(document.getElementById('f3-stage')); };
}
if(typeof stageShake==='function'){
  var _ccStageShake=stageShake;
  stageShake=function(side){ _ccStageShake(side); ccSparkBurst(document.querySelector('.battle-stage')); };
}
if(typeof stageAbility==='function'){
  var _ccStageAbility=stageAbility;
  stageAbility=function(side,name,heal){ _ccStageAbility(side,name,heal); ccSparkBurst(document.querySelector('.battle-stage')); };
}

// --- Heroe: carrusel automatico (datos de luchadores del archivo combinado) ---
var HERO_FIGHTERS=[
  {race:'Dracónido', id:'draconido', rar:'Legendario', sub:'EN LLAMAS · SOL', d:'Alas, cola y fuego: 150 de ataque y la entrada más espectacular de la arena.'},
  {race:'Elfo', id:'elfo', rar:'Oro', sub:'VELOZ · ETH', d:'Veloz y preciso. Su linaje ETH sube con el mercado y su puño llega antes que el tuyo.'},
  {race:'Orco', id:'orco', rar:'Plata', sub:'EL BRUTO · BTC', d:'El bruto favorito de la arena. 138 de ataque y un gancho que se siente hasta en el teléfono.'},
  {race:'Humano', id:'humano', rar:'Plata', sub:'EQUILIBRADO · SOL', d:'Equilibrado y constante. El luchador para quien empieza: sin sorpresas, puro oficio.'},
  {race:'Minotauro', id:'minotauro', rar:'Oro', sub:'CARGA TOTAL · DOGE', d:'Carga como un tren. Su cornada abre la guardia de cualquiera.'},
  {race:'Goblin', id:'goblin', rar:'Cobre', sub:'RÁPIDO · SHIB', d:'Pequeño, rápido y tramposo. Entra por los lados, pega y se va.'}
];
var heroIdx=0, heroTimer=null;
function heroDots(){
  var d=document.getElementById('hero-dots'); if(!d) return;
  d.innerHTML=HERO_FIGHTERS.map(function(f,i){
    return '<button type="button" aria-label="'+f.race+'" class="'+(i===heroIdx?'on':'')+'" onclick="heroShow('+i+',true)"></button>';
  }).join('');
}
function heroShow(i, manual){
  heroIdx=((i%HERO_FIGHTERS.length)+HERO_FIGHTERS.length)%HERO_FIGHTERS.length;
  var f=HERO_FIGHTERS[heroIdx];
  var badge=document.getElementById('hero-badge');
  if(badge) badge.textContent='✦ '+f.race.toUpperCase()+' · '+f.rar.toUpperCase()+' ✦';
  var nm=document.getElementById('hero-name'); if(nm) nm.textContent=f.race.toUpperCase();
  var sb=document.getElementById('hero-sub'); if(sb) sb.textContent=f.sub;
  var ds=document.getElementById('hero-desc'); if(ds) ds.textContent=f.d;
  var img=document.getElementById('hero-fighter-img');
  if(img){ img.src=raceImg(f.race); img.alt=f.race; }
  heroDots();
  hero3dLoad(f.id);
  heroVideoUpdate(f.id);
  if(manual) heroRestart();
}
function heroNext(){ heroShow(heroIdx+1, true); }
function heroPrev(){ heroShow(heroIdx-1, true); }
function heroRestart(){
  if(heroTimer) clearInterval(heroTimer);
  heroTimer=setInterval(function(){ if(!document.hidden) heroShow(heroIdx+1, false); }, 4000);
}

// --- Video de la pose normal en teléfono (Orden Yordi 2026-12-10): el
// visor 3D pesa ~6.7 MB por GLB y queda desactivado en teléfono; en su
// lugar el héroe muestra el video corto de la pose normal en bucle
// (assets-3d/card-idle, clip Idle del GLB piloto, rig nuevo, 480x320,
// 2.5 s). El puño solo aparece en el modal. Si el video falla, cae a
// la imagen estática. En escritorio/tablet sigue el visor 3D.
function heroVideoCan(){
  return window.innerWidth<768 || !window.matchMedia('(pointer:fine)').matches;
}
function heroVideoUpdate(id){
  var v=document.getElementById('hero-punch-video'); if(!v) return;
  var st=document.getElementById('hero-stage');
  if(!heroVideoCan()){ v.pause(); v.classList.add('hidden'); if(st) st.classList.remove('cc-video-on'); return; }
  var url='assets-3d/card-idle/'+id+'.mp4';
  if(v.dataset.race!==id){ v.dataset.race=id; v.src=url; }
  v.classList.remove('hidden');
  if(st) st.classList.add('cc-video-on');
  var p=v.play(); if(p && p.catch) p.catch(function(){});
}
// Si el video no carga (404, formato), volver a la imagen estática.
(function(){
  var v=document.getElementById('hero-punch-video'); if(!v) return;
  v.addEventListener('error', function(){
    v.classList.add('hidden');
    var st=document.getElementById('hero-stage'); if(st) st.classList.remove('cc-video-on');
  });
})();

// --- Visor 3D del heroe: GLB ActionForge del personaje visible ---
// DESVIACION REPORTADA: en telefono el visor queda DESACTIVADO (GLB ~6.7 MB
// por personaje + three.js; en datos moviles es demasiado peso) y el heroe
// usa la imagen estatica. En escritorio/tablet con puntero fino si carga.
// Si WebGL, three.min.js o el GLB fallan, cae a la imagen sin romperse.
var hero3d={disabled:false, renderer:null, scene:null, camera:null, mixer:null,
  root:null, clips:{}, raf:0, loading:false, token:0, curId:null, punchTimer:0};
function hero3dCan(){
  return !hero3d.disabled && window.matchMedia('(pointer:fine)').matches && window.innerWidth>=768;
}
function hero3dFail(){
  hero3d.disabled=true;
  if(hero3d.raf) cancelAnimationFrame(hero3d.raf); hero3d.raf=0;
  var box=document.getElementById('hero-3d'); if(box) box.classList.add('hidden');
  var st=document.getElementById('hero-stage'); if(st) st.classList.remove('cc-3d-on');
}
function hero3dEnsure(){
  if(!hero3dCan() || hero3d.renderer || hero3d.loading) return;
  if(typeof THREE==='undefined'){
    hero3d.loading=true;
    var sc=document.createElement('script');
    sc.src='assets-3d/three.min.js';
    sc.onload=function(){ hero3d.loading=false; hero3dBuild(); };
    sc.onerror=function(){ hero3d.loading=false; hero3dFail(); };
    document.head.appendChild(sc);
    return;
  }
  hero3dBuild();
}
function hero3dBuild(){
  try{
    var box=document.getElementById('hero-3d'); if(!box) return;
    var w=box.clientWidth||360, h=box.clientHeight||250;
    var renderer=new THREE.WebGLRenderer({antialias:true, alpha:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    box.appendChild(renderer.domElement);
    var scene=new THREE.Scene();
    var camera=new THREE.PerspectiveCamera(38, w/h, 0.1, 100);
    camera.position.set(0, 1.15, 3.4); camera.lookAt(0, 0.95, 0);
    scene.add(new THREE.HemisphereLight(0xeaf1ff, 0x55432a, 1.2));
    var sun=new THREE.DirectionalLight(0xffe3b3, 2.2); sun.position.set(2, 4, 3); scene.add(sun);
    var rim=new THREE.DirectionalLight(0x9fc0ff, 0.9); rim.position.set(-2, 2, -2); scene.add(rim);
    hero3d.renderer=renderer; hero3d.scene=scene; hero3d.camera=camera;
    var clock=new THREE.Clock();
    var loop=function(){
      hero3d.raf=requestAnimationFrame(loop);
      var login=document.getElementById('view-login');
      if(document.hidden || !login || login.classList.contains('hidden')) return;
      var dt=Math.min(clock.getDelta(), 0.05);
      if(hero3d.mixer) hero3d.mixer.update(dt);
      if(hero3d.mixer && hero3d.clips.Punching && Date.now()>hero3d.punchTimer) hero3dPunch();
      renderer.render(scene, camera);
    };
    loop();
    if(hero3d.curId) hero3dLoadGLB(hero3d.curId);
  }catch(e){ hero3dFail(); }
}
function hero3dPunch(){
  try{
    hero3d.punchTimer=Date.now()+3600;
    var mixer=hero3d.mixer; if(!mixer || !hero3d.clips.Punching) return;
    var idle=hero3d.clips.Idle ? mixer.clipAction(hero3d.clips.Idle) : null;
    var punch=mixer.clipAction(hero3d.clips.Punching);
    punch.reset().setLoop(THREE.LoopOnce, 1).setEffectiveTimeScale(2.2);
    if(idle) idle.fadeOut(0.15);
    punch.fadeIn(0.15).play();
    setTimeout(function(){ ccSparkBurst(document.getElementById('hero-stage')); }, 320);
    setTimeout(function(){
      if(!hero3d.mixer || hero3d.mixer!==mixer) return;
      punch.fadeOut(0.2);
      if(idle) idle.reset().fadeIn(0.2).play();
    }, 950);
  }catch(e){ /* el puno es decorativo: nunca rompe el heroe */ }
}
function hero3dLoad(id){
  hero3d.curId=id;
  if(!hero3dCan()) return; // telefono: imagen estatica
  if(!hero3d.renderer){ hero3dEnsure(); return; }
  hero3dLoadGLB(id);
}
function hero3dLoadGLB(id){
  if(!hero3d.renderer || !hero3d.scene) return;
  var token=++hero3d.token;
  var url=(id==='elfo'?'assets-3d/af/elfo-nuevo-v2.glb':'assets-3d/af/'+id+'-nuevo-v2.glb'); // Elfo nuevo (Yordi 2026-12-25)
  try{
    if(typeof f3dNewLoader!=='function'){hero3dFail();return;}
    var loader=f3dNewLoader();
    loader.load(url, function(gltf){
      if(token!==hero3d.token) return;
      try{
        if(hero3d.root){ hero3d.scene.remove(hero3d.root); }
        var root=gltf.scene;
        var bbox=new THREE.Box3().setFromObject(root);
        var size=new THREE.Vector3(); bbox.getSize(size);
        var center=new THREE.Vector3(); bbox.getCenter(center);
        if(size.y>0.01){ var k=1.9/size.y; root.scale.setScalar(k); }
        root.position.x=-center.x*(root.scale.x||1);
        root.position.z=-center.z*(root.scale.x||1);
        root.position.y=-bbox.min.y*(root.scale.x||1);
        root.traverse(function(o){ if(o.isMesh){ o.castShadow=false; } });
        hero3d.scene.add(root);
        hero3d.root=root;
        hero3d.clips={};
        gltf.animations.forEach(function(c){ hero3d.clips[c.name]=c; });
        if(hero3d.clips.Guardia){ hero3d.clips.Idle=hero3d.clips.Guardia; hero3d.clips.Punching=hero3d.clips.PunoDirecto; }
        hero3d.mixer=new THREE.AnimationMixer(root);
        if(hero3d.clips.Idle){
          hero3d.mixer.clipAction(hero3d.clips.Idle).play();
        }
        hero3d.punchTimer=Date.now()+1400;
        var box=document.getElementById('hero-3d'); if(box) box.classList.remove('hidden');
        var st=document.getElementById('hero-stage'); if(st) st.classList.add('cc-3d-on');
        // Precarga del siguiente (solo calienta la cache HTTP, no se instancian 2 GLB).
        var next=HERO_FIGHTERS[(heroIdx+1)%HERO_FIGHTERS.length];
        if(next && next.id!==id){ try{ fetch(next.id==='elfo'?'assets-3d/af/elfo-nuevo-v2.glb':'assets-3d/af/'+next.id+'-nuevo-v2.glb').catch(function(){}); }catch(e){} }
      }catch(e){ hero3dFail(); }
    }, undefined, function(){ hero3dFail(); });
  }catch(e){ hero3dFail(); }
}
document.getElementById('hero-stage')?.addEventListener('click', function(){
  ccSparkBurst(document.getElementById('hero-stage'));
  if(hero3d.mixer && hero3d.clips.Punching) hero3d.punchTimer=0;
});
heroDots();
heroShow(0, false);
heroRestart();

// --- Tarjetas de barracas: provocacion al entrar en vista o al tocar ---
var ccTauntObs=null;
function ccTauntInit(){
  var grid=document.getElementById('barracks-grid'); if(!grid) return;
  if(!ccTauntObs && 'IntersectionObserver' in window){
    ccTauntObs=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){ en.target.classList.add('cc-taunt-in'); ccTauntObs.unobserve(en.target); }
      });
    }, {threshold:0.35});
  }
  grid.querySelectorAll(':scope > div').forEach(function(card){
    if(card.classList.contains('cc-taunt-card')) return;
    card.classList.add('cc-taunt-card');
    var wrap=card.querySelector('.relative');
    if(wrap && !wrap.querySelector('.cc-taunt-bubble')){
      var b=document.createElement('span');
      b.className='cc-taunt-bubble';
      b.textContent='¡Ven a pelear!';
      wrap.appendChild(b);
    }
    if(ccTauntObs) ccTauntObs.observe(card);
  });
}
if('MutationObserver' in window){
  var _ccGrid=document.getElementById('barracks-grid');
  if(_ccGrid) new MutationObserver(function(){ ccTauntInit(); }).observe(_ccGrid, {childList:true});
}
ccTauntInit();


