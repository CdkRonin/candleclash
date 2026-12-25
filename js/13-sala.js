// SALA DE EQUIPO v3 (2026-12-21, correcciones Yordi): vista
// horizontal como batalla (pantalla completa + bloqueo landscape +
// aviso de girar), panel lateral derecho original CandleClash,
// pasillo largo por secciones de raza: 15 razas x 6 rangos seguidos
// = 90 estaciones, estandarte con la tarjeta de la raza arriba de
// cada seccion y tarjeta sobre cada maniqui, cofre visible con
// anillo/pendientes/brazalete, hombreras hacia afuera, guantes con
// los dedos hacia abajo. Movimiento con el joystick cristal de
// batalla, caminando normal entre secciones (sin boton rapido).
// Solo se cargan las piezas de las estaciones cercanas (pool de 5
// estaciones recicladas); hoy el unico set servido en
// assets-3d/equipo es Elfo Legendario, las demas estaciones quedan
// listas y cargaran al subir sus archivos (INV_SET_FILES).
// Equipar = la pieza se oculta en el maniqui y queda en el panel.
let invState=null;
const INV_RACES=[['Humano','humano'],['Elfo','elfo'],['Enano','enano'],['Orco','orco'],['Goblin','goblin'],['Mediano','mediano'],['Gnomo','gnomo'],['Dracónido','draconido'],['Tiefling','tiefling'],['H.Lagarto','lagarto'],['Tabaxi','tabaxi'],['Minotauro','minotauro'],['Forjado','forjado'],['Cíborg','ciborg'],['Alienígena','alienigena']];
const INV_RANKS=[['Cobre','cobre',0xCD7F32,1.0],['Bronce','bronce',0xE08A4C,1.4],['Plata','plata',0xC0C0C0,1.8],['Oro','oro',0xFFD700,2.4],['Diamante','diamante',0x64C8FF,3.2],['Legendario','legendario',0xFF32FF,4.5]];
// [clave,nombre,icono,dx,dy,dz,tamano,stat,valor,rotX,rotY,rotZ,parDX]
// posiciones locales a la estacion (maniqui -2.3, reliquias -.65,
// perchero .8, cofre 2.15 con cojines en 1.6/2.15/2.77)
const INV_PIECES=[
['casco','Casco','👑',-2.3,2.8,.12,.6,'DEF',42,0,0,0,0],
['hombreras','Hombreras','🦅',-2.3,2.34,.1,.7,'DEF',38,0,0,-.35,.54],
['pechera','Pechera','🛡️',-2.3,1.84,.14,.92,'DEF',86,0,0,0,0],
['brazales','Brazales','💪',-2.3,1.56,.22,.6,'DEF',30,0,0,.58,.66],
['guantes','Guantes','🧤',-2.3,1.02,.22,.54,'ATQ',24,0,0,Math.PI,.66],
['cinturon','Cinturón','🪢',-2.3,1.3,.2,.76,'VIDA',120,0,0,0,0],
['botas','Botas','🥾',-2.3,.38,.28,.7,'VEL',18,0,-1.15,0,0],
['collar','Collar','📿',-.65,2.34,.24,.6,'MAGIA',35,0,0,0,0],
['escudo','Escudo','🐲',-.65,1.3,.34,1.12,'DEF',64,-.06,0,0,0],
['arma','Arma','🏹',.8,1.62,.24,1.5,'ATQ',97,0,0,Math.PI/2,0],
['anillo','Anillo','💍',1.6,1.52,.42,.5,'CRIT',9,0,0,0,0],
['pendientes','Pendientes','💎',2.15,1.48,.42,.54,'MAGIA',22,0,0,0,.2],
['brazalete','Brazalete','⭕',2.77,1.44,.42,.6,'ATQ',19,0,0,0,0]];
const INV_SET_FILES={'elfo-legendario':{
 casco:'elfo-legendario-01-casco-sg-v1.glb',
 hombreras:'elfo-legendario-02-hombreras-sg-v1.glb',
 pechera:'elfo-legendario-03-pechera-sg-v1.glb',
 brazales:'elfo-legendario-04-brazales-sg-v1.glb',
 guantes:'elfo-legendario-05-guantes-sg-v1.glb',
 cinturon:'elfo-legendario-06-cinturon-sg-v1.glb',
 botas:'elfo-legendario-07-botas-sg-rig-v1.glb',
 escudo:'elfo-legendario-08-escudo-sg-v1.glb',
 arma:'elfo-legendario-09-arma-sg-v1.glb',
 collar:'elfo-legendario-10-collar-sg-v1.glb',
 pendientes:'elfo-legendario-11-pendientes-sg-v1.glb',
 anillo:'elfo-legendario-12-anillo-sg-v1.glb',
 brazalete:'elfo-legendario-13-brazalete-sg-v1.glb'}};

const INV_ICONS={'elfo-legendario':{
 casco:'assets-3d/equipo-2d/elfo-legendario-01-casco.png',
 hombreras:'assets-3d/equipo-2d/elfo-legendario-02-hombreras.png',
 pechera:'assets-3d/equipo-2d/elfo-legendario-03-pechera.png',
 brazales:'assets-3d/equipo-2d/elfo-legendario-04-brazales.png',
 guantes:'assets-3d/equipo-2d/elfo-legendario-05-guantes.png',
 cinturon:'assets-3d/equipo-2d/elfo-legendario-06-cinturon.png',
 botas:'assets-3d/equipo-2d/elfo-legendario-07-botas.png',
 escudo:'assets-3d/equipo-2d/elfo-legendario-08-escudo.png',
 arma:'assets-3d/equipo-2d/elfo-legendario-09-arma.png',
 collar:'assets-3d/equipo-2d/elfo-legendario-10-collar.png',
 pendientes:'assets-3d/equipo-2d/elfo-legendario-11-pendientes.png',
 anillo:'assets-3d/equipo-2d/elfo-legendario-12-anillo.png',
 brazalete:'assets-3d/equipo-2d/elfo-legendario-13-brazalete.png'}};
function invIconHtml(stn,p,cls){
 const m=INV_ICONS[stn.key],src=m&&m[p[0]];
 return src?'<img class="'+cls+'" src="'+src+'" alt="'+p[1]+
  '" loading="lazy">':'<span class="ic">'+p[2]+'</span>';}
const INV_SPACING=7.6, INV_STATIONS=90;
function invStation(i){const r=INV_RACES[Math.floor(i/6)],k=INV_RANKS[i%6];
 return {i,race:r[0],raceId:r[1],rank:k[0],rankId:k[1],color:k[2],mult:k[3],
  x:i*INV_SPACING,key:r[1]+'-'+k[1]};}
function invStatVal(p,stn){return Math.round(p[8]*stn.mult/4.5);}
let invLandscape=false,invLandscapeArmado=false;
function invTryLandscape(){
 if(!window.matchMedia||!matchMedia('(pointer:coarse)').matches)return;
 if(matchMedia('(orientation:landscape)').matches)return;
 try{const el=document.documentElement;
  const lock=()=>{try{if(screen.orientation&&screen.orientation.lock)
   screen.orientation.lock('landscape').catch(()=>{});}catch(e){}};
  if(document.fullscreenElement){lock();return;}
  const p=el.requestFullscreen?el.requestFullscreen():null;
  if(p&&p.then)p.then(lock).catch(()=>{});else lock();}catch(e){}}
function invEnterLandscape(){
 if(invLandscape)return;invLandscape=true;
 document.body.classList.add('cc-inv-landscape');
 invTryLandscape();
 // Al cargar /inventario no hay gesto del usuario y Chrome
 // rechaza pantalla completa + bloqueo: el primer toque en
 // cualquier parte gira solo, como antes al entrar por clic.
 if(!invLandscapeArmado){invLandscapeArmado=true;
  const gesto=()=>{if(invLandscape)invTryLandscape();};
  addEventListener('pointerdown',gesto,true);
  addEventListener('touchend',gesto,true);
  addEventListener('click',gesto,true);}}
function invExitLandscape(){
 if(!invLandscape)return;invLandscape=false;
 document.body.classList.remove('cc-inv-landscape');
 try{if(screen.orientation&&screen.orientation.unlock)
  screen.orientation.unlock();}catch(e){}
 try{if(document.fullscreenElement&&document.exitFullscreen)
  document.exitFullscreen().catch(()=>{});}catch(e){}}
function invStop(){invExitLandscape();
 // La sincronizacion global es un cierre de la sesion anterior: si
 // queda viva, al reentrar invRefresh la llama sobre el heroe viejo
 // antes de que cargue el nuevo.
 if(window.invSyncHeroEquip)delete window.invSyncHeroEquip;
 if(invState){
 cancelAnimationFrame(invState.raf);
 removeEventListener('keydown',invState.keyH);
 removeEventListener('keyup',invState.keyU);
 removeEventListener('resize',invState.resize);
 if(invState.renderer)invState.renderer.dispose();
 if(invState.ov&&invState.ov.oren)invState.ov.oren.dispose();
 invState=null;}}
function invStatus(t){const e=document.getElementById('inv-status');
 if(e)e.textContent=t;}
function invPanelToggle(){const p=document.getElementById('inv-panel');
 p.classList.toggle('min');
 document.getElementById('inv-toggle').textContent=
  p.classList.contains('min')?'▸':'▾';}
function invCurStation(){const st=invState;
 return invStation(st?st.panelStation:11);}
const INV_STATE_LABEL={maniqui:'○ EN MANIQUÍ',inventario:'● INVENTARIO',equipado:'● EQUIPADO'};
function invPieceState(id){const st=invState;
 return (st&&st.pieceState[id])||'maniqui';}
function invSetPieceState(id,estado){const st=invState;if(!st)return;
 st.pieceState[id]=estado;window.__invPieceState=st.pieceState;}
function invSyncRaceSelect(){const sel=document.getElementById('inv-race-select');
 if(!sel||!invState)return;
 if(!sel.options.length)INV_RACES.forEach((r,i)=>{
  const o=document.createElement('option');o.value=i;
  o.textContent=r[0];sel.appendChild(o);});
 const ri=Math.floor(invState.panelStation/6);
 if(document.activeElement!==sel)sel.value=ri;}
function invJumpRace(v){const st=invState;if(!st)return;
 const ri=Math.max(0,Math.min(14,parseInt(v,10)||0));
 const target=ri*6; // Cobre de esa raza
 st.px=target*INV_SPACING-2.3;st.focus=null;st.speed=0;st.dir=0;
 st.panelStation=target;invRenderPanel();
 const stn=invStation(target);
 invStatus(stn.race+' · Cobre: camina a la derecha hasta Legendario.');
 const sel=document.getElementById('inv-race-select');
 if(sel){sel.value=ri;sel.blur();}}
function invRenderPanel(){
 const st=invState;if(!st)return;
 const stn=invCurStation(),files=INV_SET_FILES[stn.key];
 document.getElementById('inv-panel-title').textContent=
  (stn.race+' · '+stn.rank).toUpperCase();
 invSyncRaceSelect();
 const slots=document.getElementById('inv-slots');slots.innerHTML='';
 INV_PIECES.forEach(p=>{const d=document.createElement('button');
  const estado=invPieceState(stn.key+':'+p[0]);
  d.className='inv-slot st-'+estado+(files?'':' locked')+
   ((p[0]==='arma'||p[0]==='escudo')?' tall':'');
  d.id='inv-slot-'+p[0];d.style.gridArea=p[0];
  d.title=p[1];
  d.innerHTML=invIconHtml(stn,p,'inv-slot-img')+'<b>'+p[1].toUpperCase()+'</b><small>'+
   (files?p[7]+' +'+invStatVal(p,stn):'sin subir')+
   '</small><span class="st">'+(files?INV_STATE_LABEL[estado]:'')+'</span>';
  d.onclick=()=>invOpenPiece(p[0]);slots.appendChild(d);});
 invRefresh();}
function invRenderBag(stn,files){
 const bag=document.getElementById('inv-bag');if(!bag)return;
 bag.innerHTML='';
 const enMochila=files?INV_PIECES.filter(p=>
  invPieceState(stn.key+':'+p[0])==='inventario'):[];
 for(let i=0;i<20;i++){const p=enMochila[i];
  const c=document.createElement(p?'button':'div');
  c.className='inv-bag-cell '+(p?'full':'empty');
  if(p){c.id='inv-bag-'+p[0];c.title=p[1]+' en tu mochila';
   c.innerHTML=invIconHtml(stn,p,'inv-bag-img')+'<b>'+
    p[1].toUpperCase()+'</b>';
   c.onclick=()=>invOpenPiece(p[0]);}
  bag.appendChild(c);}}
function invRefresh(){
 const st=invState;if(!st)return;
 const stn=invCurStation(),files=INV_SET_FILES[stn.key];
 let n=0,nInv=0,nMan=0;const tot={};
 INV_PIECES.forEach(p=>{
  const estado=invPieceState(stn.key+':'+p[0]);
  if(estado==='equipado'){n++;tot[p[7]]=(tot[p[7]]||0)+invStatVal(p,stn);}
  else if(estado==='inventario')nInv++;else nMan++;
  const el=document.getElementById('inv-slot-'+p[0]);
  if(el){el.className='inv-slot st-'+estado+(files?'':' locked')+
   ((p[0]==='arma'||p[0]==='escudo')?' tall':'');
   const lab=el.querySelector('.st');
   if(lab)lab.textContent=files?INV_STATE_LABEL[estado]:'';}});
 st.rigs.forEach(rig=>{if(!rig.station)return;
  INV_PIECES.forEach(p=>{const o=rig.objects[p[0]];
   if(o)o.visible=invPieceState(rig.station.key+':'+p[0])==='maniqui';});});
 if(typeof invSyncHeroEquip==='function')invSyncHeroEquip(stn,files);
 window.__invPieceState=st.pieceState;
 invRenderBag(stn,files);
 document.getElementById('inv-setbar').textContent=files?
  ('Equipado '+n+'/13 · Inventario '+nInv+' · Maniquí '+nMan+
   (n>=4?' · Bonus de set activo +5%':'')):
  'Set aún no subido al servidor';
 document.getElementById('inv-stats').innerHTML=
  Object.entries(tot).map(([k,v])=>'<div><span>'+k+'</span><b>+'+v+
  '</b></div>').join('')||'<div><span>Sin piezas equipadas</span></div>';}
function invMovePiece(key,estado){const st=invState;if(!st)return;
 const stn=invCurStation();
 if(!INV_SET_FILES[stn.key]){
  invStatus('Ese set aún no está subido al servidor.');return;}
 const id=stn.key+':'+key;
 invSetPieceState(id,estado);invRefresh();
 const p=INV_PIECES.find(x=>x[0]===key);
 invStatus(estado==='equipado'?p[1]+' equipado al personaje: ya no está en el maniquí ni en el inventario.'
  :estado==='inventario'?p[1]+' quedó en tu inventario (espacio lila del panel).'
  :p[1]+' equipado al maniquí: volvió a su sitio en la sala.');
 invOvButtons(key);}
function invOvButtons(key){const st=invState;if(!st)return;
 const stn=invCurStation();
 const estado=invPieceState(stn.key+':'+key);
 const b=document.getElementById('inv-ov-equip');
 const alt=document.getElementById('inv-ov-alt');
 if(b)b.textContent=estado==='equipado'?'Quitar al inventario':'Equipar personaje';
 if(alt)alt.style.display=estado==='inventario'?'':'none';
 const est=document.getElementById('inv-ov-state');
 if(est)est.textContent='Estado: '+INV_STATE_LABEL[estado];}
function invEquipAll(){const st=invState;if(!st)return;
 const stn=invCurStation();if(!INV_SET_FILES[stn.key])return;
 INV_PIECES.forEach(p=>invSetPieceState(stn.key+':'+p[0],'equipado'));
 invRefresh();invStatus('Set completo equipado al personaje.');}
function invRemoveAll(){const st=invState;if(!st)return;
 const stn=invCurStation();if(!INV_SET_FILES[stn.key])return;
 INV_PIECES.forEach(p=>{if(invPieceState(stn.key+':'+p[0])==='equipado')
  invSetPieceState(stn.key+':'+p[0],'inventario');});
 invRefresh();invStatus('Lo equipado pasó a tu inventario.');}
function invAllManiqui(){const st=invState;if(!st)return;
 const stn=invCurStation();if(!INV_SET_FILES[stn.key])return;
 INV_PIECES.forEach(p=>invSetPieceState(stn.key+':'+p[0],'maniqui'));
 invRefresh();invStatus('Todo volvió a los maniquíes y al cofre.');}
function invVolver(){const st=invState;if(!st)return;st.focus=null;
 invStatus('Vista general. Camina con el joystick.');}
function invPlay(){}
function invInit(){
 if(invState)return;
 invEnterLandscape();
 const start=11; // Elfo Legendario, el set ya servido
 const prevState=Object.assign({},window.__invPieceState||{});
 Object.entries(window.__invEquipped||{}).forEach(([id,on])=>{
  if(on&&!prevState[id])prevState[id]='equipado';});
 const st={raf:0,pieceState:prevState,
  rigs:[],selected:'pechera',px:start*INV_SPACING-2.3,dir:0,speed:0,
  focus:null,panelStation:start,flames:[],banners:[],cardTex:{}};
 invState=st;
 invRenderPanel();
 f3dEnsureThree(function(){
  if(invState!==st)return;
  const wrap=document.getElementById('inv-scene');wrap.innerHTML='';
  const renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  wrap.appendChild(renderer.domElement);st.renderer=renderer;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x0B0E11);
  scene.fog=new THREE.Fog(0x0B0E11,15,34);
  const camera=new THREE.PerspectiveCamera(44,1,.1,80);
  st.scene=scene;st.camera=camera;
  scene.add(new THREE.HemisphereLight(0xf5efe2,0x2a1c33,1.25));
  const key=new THREE.DirectionalLight(0xffd8a8,2.3);
  key.position.set(3,7,7);scene.add(key);
  const fill=new THREE.DirectionalLight(0xC084FC,.55);
  fill.position.set(-6,4,6);scene.add(fill);
  const rose=new THREE.PointLight(0xFF3D00,16,14);scene.add(rose);
  const goldL=new THREE.PointLight(0xFFD700,13,13);scene.add(goldL);
  st.followLights=[{l:key,dx:3},{l:fill,dx:-6},{l:rose,dx:-1,dy:3.2,dz:2.6},
   {l:goldL,dx:4,dy:3,dz:2.6}];
  // ---- texturas de lienzo ----
  function tex(w,h,draw,rx,ry){const c=document.createElement('canvas');
   c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
   const t=new THREE.CanvasTexture(c);
   t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx||1,ry||1);
   t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
  const CORRIDOR=INV_STATIONS*INV_SPACING;
  const wallTex=tex(512,512,g=>{g.fillStyle='#17121f';
   g.fillRect(0,0,512,512);const bh=64,bw=128;
   for(let y=0;y<8;y++)for(let x=-1;x<5;x++){
    const v=30+((x*13+y*19)%18),px=x*bw+(y%2)*64,py=y*bh;
    const gr=g.createLinearGradient(px,py,px,py+bh);
    gr.addColorStop(0,'rgb('+(v+22)+','+(v+12)+','+(v+34)+')');
    gr.addColorStop(1,'rgb('+(v+4)+','+v+','+(v+16)+')');
    g.fillStyle=gr;g.fillRect(px+3,py+3,bw-6,bh-6);
    g.fillStyle='rgba(255,230,190,.13)';g.fillRect(px+3,py+3,bw-6,3);
    g.fillStyle='rgba(0,0,0,.4)';g.fillRect(px+3,py+bh-7,bw-6,4);
    for(let i=0;i<26;i++){g.fillStyle='rgba(0,0,0,'+(.05+Math.random()*.12)+')';
     g.fillRect(px+6+Math.random()*(bw-14),py+6+Math.random()*(bh-14),2,2);}}},
   1,2.2);
  const floorTex=tex(512,512,g=>{g.fillStyle='#100d16';
   g.fillRect(0,0,512,512);const s=128;
   for(let y=0;y<4;y++)for(let x=0;x<4;x++){
    const v=24+((x*7+y*11)%14),dark=(x+y)%2;
    const gr=g.createLinearGradient(x*s,y*s,x*s+s,y*s+s);
    gr.addColorStop(0,'rgb('+(v+16-dark*7)+','+(v+9-dark*5)+','+(v+26-dark*8)+')');
    gr.addColorStop(1,'rgb('+(v+2)+','+v+','+(v+12)+')');
    g.fillStyle=gr;g.fillRect(x*s+3,y*s+3,s-6,s-6);
    g.strokeStyle='rgba(255,215,0,.16)';g.lineWidth=2;
    g.strokeRect(x*s+14,y*s+14,s-28,s-28);
    g.fillStyle='rgba(255,240,210,.07)';g.fillRect(x*s+3,y*s+3,s-6,4);}},
   1,3.4);
  const woodTex=tex(256,256,g=>{g.fillStyle='#5d3a1e';
   g.fillRect(0,0,256,256);
   for(let i=0;i<70;i++){
    g.strokeStyle='rgba('+(30+Math.random()*40)+','+(16+Math.random()*22)+',6,'+(.25+Math.random()*.4)+')';
    g.lineWidth=1+Math.random()*2.4;g.beginPath();
    const y=Math.random()*256;g.moveTo(0,y);
    g.bezierCurveTo(80,y+Math.random()*8-4,170,y+Math.random()*8-4,256,y);
    g.stroke();}
   for(let i=0;i<5;i++){const x=Math.random()*256,y=Math.random()*256;
    g.strokeStyle='rgba(35,18,5,.55)';g.beginPath();
    g.ellipse(x,y,7,4,0,0,7);g.stroke();}},1,1);
  const rugTex=tex(512,256,g=>{g.fillStyle='#33102a';
   g.fillRect(0,0,512,256);
   g.strokeStyle='#FFD700';g.lineWidth=5;g.strokeRect(14,14,484,228);
   g.strokeStyle='rgba(192,132,252,.8)';g.lineWidth=3;
   g.strokeRect(30,30,452,196);
   g.fillStyle='rgba(255,215,0,.75)';
   for(let x=64;x<512;x+=64)for(let y=64;y<256;y+=64){
    g.save();g.translate(x,y);g.rotate(Math.PI/4);
    g.fillRect(-9,-9,18,18);g.restore();}
   g.fillStyle='rgba(0,0,0,.18)';
   for(let i=0;i<900;i++)g.fillRect(Math.random()*512,Math.random()*256,2,2);},1,1);
  function bannerTex(c1,c2){return tex(256,512,g=>{
   const gr=g.createLinearGradient(0,0,256,0);
   gr.addColorStop(0,c2);gr.addColorStop(.5,c1);gr.addColorStop(1,c2);
   g.fillStyle=gr;g.fillRect(0,0,256,512);
   g.fillStyle='rgba(0,0,0,.16)';
   for(let x=18;x<256;x+=36)g.fillRect(x,0,9,512);
   g.strokeStyle='#FFD700';g.lineWidth=7;g.strokeRect(13,13,230,486);
   g.lineWidth=2.5;g.strokeRect(28,28,200,456);
   g.strokeStyle='#FFD700';g.lineWidth=6;
   g.beginPath();g.arc(128,185,74,0,7);g.stroke();
   g.fillStyle='#f5efe2';g.fillRect(112,196,32,74);
   g.fillStyle='#d8cdb4';g.fillRect(112,196,9,74);
   const fl=g.createRadialGradient(128,168,4,128,162,42);
   fl.addColorStop(0,'#fff3c4');fl.addColorStop(.45,'#FFD700');
   fl.addColorStop(1,'rgba(255,61,0,.05)');
   g.fillStyle=fl;g.beginPath();g.moveTo(128,112);
   g.bezierCurveTo(152,150,150,182,128,196);
   g.bezierCurveTo(106,182,104,150,128,112);g.fill();
   g.strokeStyle='rgba(255,215,0,.9)';g.lineWidth=4;
   g.beginPath();g.moveTo(66,330);g.lineTo(190,404);
   g.moveTo(190,330);g.lineTo(66,404);g.stroke();
   g.fillStyle='#FFD700';g.beginPath();g.arc(128,367,10,0,7);g.fill();},1,1);}
  const glowTex=tex(128,128,g=>{
   const gr=g.createRadialGradient(64,64,2,64,64,64);
   gr.addColorStop(0,'rgba(255,220,150,.95)');
   gr.addColorStop(.35,'rgba(255,140,40,.45)');
   gr.addColorStop(1,'rgba(255,80,0,0)');
   g.fillStyle=gr;g.fillRect(0,0,128,128);},1,1);
  const blobTex=tex(128,128,g=>{
   const gr=g.createRadialGradient(64,64,4,64,64,64);
   gr.addColorStop(0,'rgba(0,0,0,.62)');
   gr.addColorStop(1,'rgba(0,0,0,0)');
   g.fillStyle=gr;g.fillRect(0,0,128,128);},1,1);
  function blob(parent,x,z,s,op){
   const m=new THREE.Mesh(new THREE.PlaneGeometry(s,s*.62),
    new THREE.MeshBasicMaterial({map:blobTex,transparent:true,
     opacity:op||1,depthWrite:false}));
   m.rotation.x=-Math.PI/2;m.position.set(x,.015,z);
   parent.add(m);return m;}
  const stone=new THREE.MeshStandardMaterial({color:0x4a3f63,roughness:.9});
  const stoneDark=new THREE.MeshStandardMaterial({color:0x241c33,roughness:.95});
  const gold=new THREE.MeshStandardMaterial({color:0xd8a84e,metalness:.75,roughness:.3});
  const wood=new THREE.MeshStandardMaterial({map:woodTex,roughness:.78});
  const woodDark=new THREE.MeshStandardMaterial({map:woodTex,color:0x9a7a5c,roughness:.85});
  // ---- pasillo por segmentos reciclados (culling 2026-12-24) ----
  // Antes piso/pared/viga eran mallas de 684 m: se dibujaban
  // enteras siempre. Ahora 7 segmentos del ancho de una estacion
  // se reciclan junto a la camara y el frustum culling apaga los
  // que quedan fuera de pantalla o tras el panel.
  const segments=[];
  for(let j=0;j<7;j++){const seg=new THREE.Group();
   const wTex=wallTex.clone();wTex.needsUpdate=true;
   wTex.repeat.set(INV_SPACING/4,2.2);
   const fTex=floorTex.clone();fTex.needsUpdate=true;
   fTex.repeat.set(INV_SPACING/4,3.4);
   const floor=new THREE.Mesh(new THREE.PlaneGeometry(INV_SPACING,11),
    new THREE.MeshStandardMaterial({map:fTex,roughness:.55,metalness:.08}));
   floor.rotation.x=-Math.PI/2;floor.position.set(0,0,1.4);seg.add(floor);
   const wall=new THREE.Mesh(new THREE.PlaneGeometry(INV_SPACING,7.4),
    new THREE.MeshStandardMaterial({map:wTex,roughness:.95}));
   wall.position.set(0,3.7,-2.3);seg.add(wall);
   const beam=new THREE.Mesh(new THREE.BoxGeometry(INV_SPACING,.5,.5),woodDark);
   beam.position.set(0,6.15,-2.05);seg.add(beam);
   const skirt=new THREE.Mesh(new THREE.BoxGeometry(INV_SPACING,.34,.18),stoneDark);
   skirt.position.set(0,.17,-2.18);seg.add(skirt);
   const skirtTrim=new THREE.Mesh(new THREE.BoxGeometry(INV_SPACING,.05,.2),gold);
   skirtTrim.position.set(0,.36,-2.18);seg.add(skirtTrim);
   scene.add(seg);segments.push({grp:seg,wTex,fTex,x:null});}
  // ---- decoracion reciclada cerca de la camara ----
  const pillars=[];
  for(let j=0;j<8;j++){const pil=new THREE.Group();
   const shaft=new THREE.Mesh(new THREE.BoxGeometry(.52,5.9,.34),stone);
   shaft.position.y=2.95;pil.add(shaft);
   const cap=new THREE.Mesh(new THREE.BoxGeometry(.74,.3,.46),stoneDark);
   cap.position.y=5.85;pil.add(cap);
   const bas=new THREE.Mesh(new THREE.BoxGeometry(.74,.42,.46),stoneDark);
   bas.position.y=.21;pil.add(bas);
   const t1=new THREE.Mesh(new THREE.BoxGeometry(.56,.07,.38),gold);
   t1.position.y=5.62;pil.add(t1);
   const t2=t1.clone();t2.position.y=.48;pil.add(t2);
   pil.position.z=-2.12;scene.add(pil);pillars.push(pil);}
  const rugs=[];
  for(let j=0;j<5;j++){
   const rug=new THREE.Mesh(new THREE.PlaneGeometry(INV_SPACING,2.9),
    new THREE.MeshStandardMaterial({map:rugTex,roughness:1}));
   rug.rotation.x=-Math.PI/2;rug.position.set(0,.012,.75);
   scene.add(rug);rugs.push(rug);}
  const torches=[];
  for(let j=0;j<6;j++){const t=new THREE.Group();
   t.position.set(0,3.05,-1.95);
   const arm=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.55,8),gold);
   arm.rotation.x=1.05;arm.position.set(0,-.22,-.14);t.add(arm);
   const plate=new THREE.Mesh(new THREE.BoxGeometry(.16,.42,.05),stoneDark);
   plate.position.set(0,-.3,-.33);t.add(plate);
   const cup=new THREE.Mesh(new THREE.CylinderGeometry(.19,.08,.24,12,1,true),
    new THREE.MeshStandardMaterial({color:0x8a6a2f,metalness:.7,roughness:.4,
     side:THREE.DoubleSide}));
   t.add(cup);
   const rim=new THREE.Mesh(new THREE.TorusGeometry(.19,.025,8,20),gold);
   rim.rotation.x=Math.PI/2;rim.position.y=.12;t.add(rim);
   for(let k=0;k<3;k++){
    const log=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.3,7),woodDark);
    log.rotation.z=.7-k*.7;log.rotation.y=k*2.1;log.position.y=.1;t.add(log);}
   const flame=new THREE.Group();
   [[.17,.62,0xff6a00,.5],[.115,.48,0xffa63c,.75],[.06,.34,0xffe9a8,.95]]
    .forEach(([r,h,col,op])=>{
     const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,12),
      new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,
       blending:THREE.AdditiveBlending,depthWrite:false}));
     m.position.y=.14+h/2;flame.add(m);});
   t.add(flame);
   const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,
    transparent:true,opacity:.85,depthWrite:false}));
   glow.scale.set(1.5,1.5,1);glow.position.y=.42;t.add(glow);
   const pl=new THREE.PointLight(0xff8a2a,11,7.5);pl.position.y=.5;t.add(pl);
   scene.add(t);torches.push(t);
   st.flames.push({flame,glow,pl,ph:j*1.7});}
  const dustG=new THREE.BufferGeometry(),dp=[];
  for(let i=0;i<260;i++)dp.push((Math.random()-.5)*18,
   Math.random()*4.8,(Math.random()-.5)*4.5+.6);
  dustG.setAttribute('position',new THREE.Float32BufferAttribute(dp,3));
  const dust=new THREE.Points(dustG,new THREE.PointsMaterial(
   {color:0xFFD700,size:.022,transparent:true,opacity:.45}));
  dust.frustumCulled=false;scene.add(dust);
  // ---- tarjeta de raza (textura bajo demanda) ----
  function cardTexture(raceId){
   if(!st.cardTex[raceId]){
    const t=new THREE.TextureLoader().load(
     'assets-3d/cards/'+raceId+'.png?v=2');
    t.colorSpace=THREE.SRGBColorSpace;st.cardTex[raceId]=t;}
   return st.cardTex[raceId];}
  function plaqueCanvas(){
   const c=document.createElement('canvas');c.width=512;c.height=96;
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
   return {c,t,draw(txt,color){const g=c.getContext('2d');
    g.fillStyle='#181A20';g.fillRect(0,0,512,96);
    g.strokeStyle=color;g.lineWidth=5;g.strokeRect(6,6,500,84);
    g.fillStyle=color;g.font='900 42px Inter,sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.fillText(txt,256,50);t.needsUpdate=true;}};}
  // ---- estandarte grande de seccion (pool de 3) ----
  const sectionBanners=[];
  for(let j=0;j<3;j++){const grp=new THREE.Group();
   grp.position.set(0,0,-2.02);
   const shape=new THREE.Shape();
   shape.moveTo(-1.05,0);shape.lineTo(1.05,0);shape.lineTo(1.05,-2.5);
   shape.lineTo(0,-2.95);shape.lineTo(-1.05,-2.5);shape.closePath();
   const geo=new THREE.ShapeGeometry(shape);
   const uv=geo.attributes.uv,pos=geo.attributes.position;
   for(let k=0;k<uv.count;k++)
    uv.setXY(k,(pos.getX(k)+1.05)/2.1,(pos.getY(k)+2.95)/2.95);
   const cloth=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    map:bannerTex(j%2?'#9d174d':'#5b21b6',j%2?'#4a0e2c':'#2e1065'),
    side:THREE.DoubleSide,roughness:1}));
   grp.add(cloth);
   const rod=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,2.7,10),woodDark);
   rod.rotation.z=Math.PI/2;rod.position.y=.06;grp.add(rod);
   [-1.4,1.4].forEach(dx=>{
    const fin=new THREE.Mesh(new THREE.SphereGeometry(.08,12,10),gold);
    fin.position.set(dx,.06,0);grp.add(fin);});
   const frame=new THREE.Mesh(new THREE.BoxGeometry(1.24,1.56,.05),gold);
   frame.position.set(0,-1.28,.03);grp.add(frame);
   const cardMat=new THREE.MeshBasicMaterial({color:0xffffff});
   const card=new THREE.Mesh(new THREE.PlaneGeometry(1.12,1.44),cardMat);
   card.position.set(0,-1.28,.065);grp.add(card);
   const plq=plaqueCanvas();
   const name=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.32),
    new THREE.MeshBasicMaterial({map:plq.t}));
   name.position.set(0,-2.32,.07);grp.add(name);
   grp.position.y=5.85;scene.add(grp);
   sectionBanners.push({grp,cardMat,plq,race:-1});
   st.banners.push({grp,ph:j*2.1});}
  // ---- estacion reciclada: maniquies, perchero, cofre ----
  const loader=f3dNewLoader();
  const pieceMat=new THREE.MeshStandardMaterial({color:0xe3c491,
   metalness:.55,roughness:.32,side:THREE.DoubleSide});
  function pedestal(parent,x,w){const g=new THREE.Group();
   g.position.set(x,0,-.35);
   const s1=new THREE.Mesh(new THREE.BoxGeometry(w,.14,1.5),stoneDark);
   s1.position.y=.07;g.add(s1);
   const s2=new THREE.Mesh(new THREE.BoxGeometry(w-.3,.14,1.25),stone);
   s2.position.y=.2;g.add(s2);
   const trim=new THREE.Mesh(new THREE.BoxGeometry(w-.26,.035,1.29),gold);
   trim.position.y=.285;g.add(trim);
   parent.add(g);blob(parent,x,-.3,w+.7,.9);return trim;}
  function mannequin(parent,x,rig){
   const g=new THREE.Group();g.position.set(x,.3,-.35);
   const pts=[];
   [[.001,0],[.3,0],[.32,.07],[.1,.14],[.07,.5],[.16,.78],[.24,1.02],
    [.27,1.3],[.24,1.58],[.17,1.8],[.09,1.92],[.075,2.02]]
    .forEach(p=>pts.push(new THREE.Vector2(p[0],p[1])));
   const torso=new THREE.Mesh(new THREE.LatheGeometry(pts,22),wood);
   torso.scale.z=.74;g.add(torso);
   const neck=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.22,12),wood);
   neck.position.y=2.1;g.add(neck);
   const head=new THREE.Mesh(new THREE.SphereGeometry(.185,20,16),wood);
   head.position.y=2.38;head.scale.set(.88,1.16,.94);g.add(head);
   const bar=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.5,10),woodDark);
   bar.rotation.z=Math.PI/2;bar.position.y=1.94;g.add(bar);
   [-.77,.77].forEach(dx=>{
    const fin=new THREE.Mesh(new THREE.SphereGeometry(.065,12,10),gold);
    fin.position.set(dx,1.94,0);g.add(fin);});
   [-.66,.66].forEach(dx=>{
    const arm=new THREE.Mesh(new THREE.CylinderGeometry(.048,.04,.82,10),wood);
    arm.position.set(dx,1.56,0);arm.rotation.z=dx>0?.16:-.16;g.add(arm);});
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.34,.03,8,28),gold);
   ring.rotation.x=Math.PI/2;ring.position.y=.05;g.add(ring);
   const hit=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,3.2,10),
    new THREE.MeshBasicMaterial({visible:false}));
   hit.position.y=1.5;g.add(hit);
   g.traverse(o=>{o.userData.rig=rig;o.userData.localX=x;});
   parent.add(g);return g;}
  function buildRig(){
   const rig={station:null,objects:{},loaded:0,token:0};
   const g=new THREE.Group();rig.group=g;
   rig.trims=[pedestal(g,-2.3,2.3),pedestal(g,.05,2.7),pedestal(g,2.15,2.3)];
   mannequin(g,-2.3,rig);mannequin(g,-.65,rig);
   // tarjeta de la raza sobre el maniqui de armadura
   const cardFrame=new THREE.Mesh(new THREE.BoxGeometry(.98,1.24,.05),gold);
   cardFrame.position.set(-2.3,3.95,-1.15);g.add(cardFrame);
   rig.cardMat=new THREE.MeshBasicMaterial({color:0xffffff});
   const card=new THREE.Mesh(new THREE.PlaneGeometry(.88,1.14),rig.cardMat);
   card.position.set(-2.3,3.95,-1.12);g.add(card);
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.1,8),woodDark);
   post.position.set(-2.3,3.35,-1.18);g.add(post);
   // perchero del arma
   const rack=new THREE.Group();rack.position.set(.8,.3,-.35);
   const rpost=new THREE.Mesh(new THREE.CylinderGeometry(.045,.06,2.5,10),woodDark);
   rpost.position.y=1.25;rack.add(rpost);
   const hook=new THREE.Mesh(new THREE.TorusGeometry(.14,.03,8,18,Math.PI),gold);
   hook.position.y=2.42;rack.add(hook);
   const rbase=new THREE.Mesh(new THREE.CylinderGeometry(.3,.38,.1,18),woodDark);
   rbase.position.y=.05;rack.add(rbase);
   rack.traverse(o=>{o.userData.rig=rig;o.userData.localX=.8;});
   g.add(rack);
   // cofre abierto con cojines (anillo, pendientes, brazalete)
   const chest=new THREE.Group();chest.position.set(2.15,.5,-.1);
   const cblock=new THREE.Mesh(new THREE.BoxGeometry(2.05,.22,1.25),stone);
   cblock.position.set(2.15,.4,-.1);g.add(cblock);
   const cbox=new THREE.Mesh(new THREE.BoxGeometry(1.85,.62,.95),wood);
   cbox.position.y=.31;chest.add(cbox);
   for(let i=0;i<4;i++){
    const seam=new THREE.Mesh(new THREE.BoxGeometry(1.87,.025,.97),woodDark);
    seam.position.y=.14+i*.16;chest.add(seam);}
   [-.72,0,.72].forEach(dx=>{
    const band=new THREE.Mesh(new THREE.BoxGeometry(.1,.66,.99),gold);
    band.position.set(dx,.31,0);chest.add(band);});
   const lock=new THREE.Mesh(new THREE.BoxGeometry(.24,.3,.07),gold);
   lock.position.set(0,.48,.5);chest.add(lock);
   const lockHole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.09,10),stoneDark);
   lockHole.rotation.x=Math.PI/2;lockHole.position.set(0,.5,.52);chest.add(lockHole);
   const lidPivot=new THREE.Group();lidPivot.position.set(0,.62,-.47);
   chest.add(lidPivot);
   const lid=new THREE.Mesh(
    new THREE.CylinderGeometry(.48,.48,1.85,18,1,false,0,Math.PI),wood);
   lid.rotation.z=Math.PI/2;lid.rotation.y=Math.PI/2;
   lid.position.set(0,0,.47);lidPivot.add(lid);
   [-.72,0,.72].forEach(dx=>{
    const band=new THREE.Mesh(new THREE.TorusGeometry(.485,.035,8,20,Math.PI),gold);
    band.position.set(dx,0,.47);band.rotation.y=Math.PI/2;lidPivot.add(band);});
   lidPivot.rotation.x=-1.85;
   const velvet=new THREE.MeshStandardMaterial({color:0x4c1d95,roughness:1});
   [[-.55,.36],[0,.4],[.62,.36]].forEach(([dx,w])=>{
    const cush=new THREE.Mesh(new THREE.SphereGeometry(w,18,12),velvet);
    cush.scale.set(1,.34,.78);cush.position.set(dx,.64,.08);chest.add(cush);
    const trim=new THREE.Mesh(new THREE.TorusGeometry(w*.92,.018,8,26),gold);
    trim.rotation.x=Math.PI/2;trim.scale.y=.78;
    trim.position.set(dx,.63,.08);chest.add(trim);});
   const chestGlow=new THREE.Sprite(new THREE.SpriteMaterial(
    {map:glowTex,transparent:true,opacity:.5,depthWrite:false}));
   chestGlow.scale.set(1.9,1.1,1);chestGlow.position.set(0,1.05,.45);
   chest.add(chestGlow);
   const chit=new THREE.Mesh(new THREE.BoxGeometry(2.1,1.8,1.3),
    new THREE.MeshBasicMaterial({visible:false}));
   chit.position.y=.8;chest.add(chit);
   chest.traverse(o=>{o.userData.rig=rig;o.userData.localX=2.15;});
   g.add(chest);
   // placas: estacion y cofre
   rig.plaque=plaqueCanvas();
   const pm=new THREE.Mesh(new THREE.PlaneGeometry(1.9,.36),
    new THREE.MeshBasicMaterial({map:rig.plaque.t}));
   pm.position.set(-.4,.52,.42);pm.rotation.x=-.28;g.add(pm);
   const cp=plaqueCanvas();cp.draw('COFRE 💍','#FFD700');
   const cm=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.2),
    new THREE.MeshBasicMaterial({map:cp.t}));
   cm.position.set(2.15,.52,.55);cm.rotation.x=-.28;g.add(cm);
   rig.piecesGroup=new THREE.Group();g.add(rig.piecesGroup);
   scene.add(g);return rig;}
  function clearPieces(rig){
   rig.token++;rig.loaded=0;rig.objects={};
   const pg=rig.piecesGroup;
   // Sin dispose: geometria/material/textura son de la plantilla
   // cacheada compartida con equipar; disponerlos forzaba re-subir
   // todo a GPU al equipar (pegado escudo/arco/accesorios).
   while(pg.children.length)pg.remove(pg.children[0]);}
  function dress(o,key,rig){o.traverse(m=>{
   m.userData.piece=key;m.userData.rig=rig;
   if(m.isMesh){if(m.material&&m.material.map){
     if(m.material.side!==THREE.DoubleSide)m.material.side=THREE.DoubleSide;}
    else m.material=pieceMat;}});}
  function assignRig(rig,stationIdx){
   const stn=invStation(stationIdx);
   rig.station=stn;rig.group.position.x=stn.x;
   rig.cardMat.map=cardTexture(stn.raceId);
   rig.cardMat.needsUpdate=true;
   const col='#'+stn.color.toString(16).padStart(6,'0');
   rig.plaque.draw((stn.race+' · '+stn.rank).toUpperCase(),col);
   rig.trims.forEach(t=>{t.material=gold;});
   clearPieces(rig);
   const files=INV_SET_FILES[stn.key];
   if(!files)return;
   const token=rig.token;
   INV_PIECES.forEach(p=>{
    ccEquipTemplate('assets-3d/equipo/'+files[p[0]],tpl=>{
     const gl={scene:tpl};
     if(invState!==st||rig.token!==token)return;
     const grp=new THREE.Group();
     const mk=mirror=>{const o=gl.scene.clone(true);
      o.rotation.set(p[9],p[10],p[11]);
      const bb=new THREE.Box3().setFromObject(o),
       c=bb.getCenter(new THREE.Vector3()),
       s=bb.getSize(new THREE.Vector3());
      const sc=p[6]/Math.max(s.x,s.y,s.z);o.scale.setScalar(sc);
      o.position.set(-c.x*sc,-c.y*sc,-c.z*sc);
      const holder=new THREE.Group();holder.add(o);
      if(mirror)holder.scale.x=-1;
      dress(holder,p[0],rig);return holder;};
     if(p[12]){const flip=p[0]==='hombreras'; // plumas +X: sin espejo a la derecha y espejo a la izquierda = hacia afuera (Yordi 2026-12-22)
      const a=mk(flip);a.position.x=-p[12];grp.add(a);
      const b=mk(!flip);b.position.x=p[12];grp.add(b);}
     else grp.add(mk(false));
     grp.position.set(p[3],p[4],p[5]-.35);
     grp.visible=invPieceState(stn.key+':'+p[0])==='maniqui';
     rig.objects[p[0]]=grp;rig.piecesGroup.add(grp);rig.loaded++;
     if(st.panelStation===stn.i)
      invStatus(stn.race+' · '+stn.rank+': '+rig.loaded+
       '/13 piezas. Camina y toca una pieza.');
    },()=>{if(invState===st&&st.panelStation===stn.i)
      invStatus('No cargó '+p[1]);});});}
  for(let j=0;j<5;j++)st.rigs.push(buildRig());
  function syncRigs(centerIdx){
   const want=[];
   for(let d=-2;d<=2;d++){const i=centerIdx+d;
    if(i>=0&&i<INV_STATIONS)want.push(i);}
   const have=st.rigs.filter(r=>r.station&&want.includes(r.station.i));
   const free=st.rigs.filter(r=>!have.includes(r));
   want.filter(i=>!have.some(r=>r.station.i===i))
    .forEach(i=>{const rig=free.shift();if(rig)assignRig(rig,i);});}
  function syncDecor(camX){
   const base=Math.round(camX/INV_SPACING);
   pillars.forEach((p,j)=>p.position.x=(base-3+j)*INV_SPACING-INV_SPACING/2);
   torches.forEach((t,j)=>t.position.x=(base-2+j)*INV_SPACING+INV_SPACING/2);
   rugs.forEach((r,j)=>r.position.x=(base-2+j)*INV_SPACING);
   dust.position.x=camX;
   segments.forEach((seg,j)=>{const x=(base-3+j)*INV_SPACING;
    if(seg.x!==x){seg.x=x;seg.grp.position.x=x;
     const off=((x-INV_SPACING/2)/4)%1;
     seg.wTex.offset.x=off;seg.fTex.offset.x=off;}});
   const race=Math.min(14,Math.max(0,Math.floor(base/6)));
   sectionBanners.forEach((b,j)=>{
    const r=race-1+j;
    if(r<0||r>14){b.activo=false;b.grp.visible=false;return;}
    b.activo=true;
    b.grp.position.x=(r*6+2.5)*INV_SPACING;
    if(b.race!==r){b.race=r;
     b.cardMat.map=cardTexture(INV_RACES[r][1]);
     b.cardMat.needsUpdate=true;
     b.plq.draw(INV_RACES[r][0].toUpperCase(),'#FFD700');}});}
  // ---- personaje Elfo nuevo caminando (Yordi 2026-12-25) ----
  st.heroBlob=blob(scene,st.px,.85,1.15,.85);
  loader.load('assets-3d/af/elfo-nuevo-v1.glb',gl=>{
   if(invState!==st)return;st.hero=gl.scene;
   st.hero.position.set(st.px,0,.85);scene.add(st.hero);
   st.hero.traverse(o=>{o.frustumCulled=false;});
   st.mixer=new THREE.AnimationMixer(st.hero);st.clips={};
   gl.animations.forEach(c=>st.clips[c.name.toLowerCase()]=c);
   const pick=names=>{for(const n of names){
    const k=Object.keys(st.clips).find(x=>x.includes(n));
    if(k)return st.clips[k];}return null;};
   st.idleClip=pick(['idle']);
   st.walkClip=pick(['walk','jog','run','move'])||st.idleClip;
   st.action=null;invHeroAnim(false);
   if(typeof invSyncHeroEquip==='function')invSyncHeroEquip();
   // Pre-hornear botas en idle: equipar todo no debe congelar.
   const stn0=invCurStation(),files0=INV_SET_FILES[stn0.key];
   if(files0&&files0.botas&&typeof ccEquipPrebakeBoots==='function'&&
      invPieceState(stn0.key+':botas')!=='equipado')
    ccEquipPrebakeBoots(st.hero,'assets-3d/equipo/'+files0.botas);
  },undefined,()=>invStatus('No cargó el personaje.'));
  function invSyncHeroEquip(stnArg,filesArg){
   if(!st.hero||typeof ccEquipLoadByName!=='function')return;
   const stn=stnArg||invCurStation();
   const files=filesArg||INV_SET_FILES[stn.key];
   if(!st.heroEquip)st.heroEquip={};
   INV_PIECES.forEach(p=>{
    const slot=p[0],raw=files&&files[slot];
    const file=raw?(raw.indexOf('/')>=0?raw:'assets-3d/equipo/'+raw):null;
    const want=!!file&&invPieceState(stn.key+':'+slot)==='equipado';
    const cur=st.heroEquip[slot];
    if(want&&cur!==file){
     st.heroEquip[slot]=file;
     // Cola: equipar todo no ensambla las 13 en el mismo frame
     // (medir cuerpo + ajuste por pieza); 2 por frame, sin pegado.
     if(!st.equipQueue)st.equipQueue=[];
     st.equipQueue.push({slot:slot,file:file,key:stn.key});
     if(!st.equipBusy){st.equipBusy=true;
      const paso=()=>{if(invState!==st){st.equipBusy=false;return;}
       let n=0;
       while(st.equipQueue.length&&n<1){const q=st.equipQueue.shift();
        if(invPieceState(q.key+':'+q.slot)!=='equipado'||
         st.heroEquip[q.slot]!==q.file)continue;
        n++;
        ccEquipLoadByName(st.hero,q.file,function(w){
         if(!w && st.heroEquip[q.slot]===q.file)
          delete st.heroEquip[q.slot];});}
       if(st.equipQueue.length)requestAnimationFrame(paso);
       else st.equipBusy=false;};
      requestAnimationFrame(paso);}
    }else if(!want&&cur){
     delete st.heroEquip[slot];
     if(typeof ccEquipRemove==='function')ccEquipRemove(st.hero,slot);
    }
   });
  }
  window.invSyncHeroEquip=invSyncHeroEquip;
  function invHeroAnim(walking){
   if(!st.mixer)return;
   const clip=walking?st.walkClip:st.idleClip;
   if(!clip||st.actionClip===clip)return;
   st.actionClip=clip;if(st.action)st.action.fadeOut(.18);
   st.action=st.mixer.clipAction(clip);
   st.action.reset().fadeIn(.18).play();}
  st.heroAnim=invHeroAnim;
  // ---- joystick cristal horizontal (como batalla) ----
  const joy=document.getElementById('inv-joy');
  const knob=document.getElementById('inv-joy-knob');
  let joyActive=false;
  function invRotado(){return matchMedia('(orientation:portrait) and (pointer:coarse)').matches;}
  function joyMove(clientX,clientY){
   const rect=joy.getBoundingClientRect();
   const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
   const max=(invRotado()?rect.height:rect.width)/2;
   const raw=invRotado()?(clientY-cy):(clientX-cx);
   const dx=Math.max(-max,Math.min(max,raw));
   if(knob)knob.style.transform=
    'translate(calc(-50% + '+dx+'px), -50%)';
   const v=dx/max;
   st.speed=Math.abs(v)<.14?0:v*3.4;
   st.dir=st.speed>0?1:st.speed<0?-1:0;
   if(st.dir!==0)st.focus=null;}
  function joyEnd(){joyActive=false;st.speed=0;st.dir=0;
   if(knob)knob.style.transform='translate(-50%,-50%)';}
  joy.onpointerdown=e=>{e.preventDefault();
   try{joy.setPointerCapture(e.pointerId);}catch(err){}
   joyActive=true;joyMove(e.clientX,e.clientY);};
  joy.onpointermove=e=>{if(joyActive)joyMove(e.clientX,e.clientY);};
  joy.onpointerup=joyEnd;joy.onpointercancel=joyEnd;
  st.keyH=e=>{if(e.key==='ArrowLeft'){st.speed=-3.4;st.dir=-1;st.focus=null;}
   if(e.key==='ArrowRight'){st.speed=3.4;st.dir=1;st.focus=null;}};
  st.keyU=e=>{if(e.key==='ArrowLeft'&&st.dir<0){st.speed=0;st.dir=0;}
   if(e.key==='ArrowRight'&&st.dir>0){st.speed=0;st.dir=0;}};
  addEventListener('keydown',st.keyH);
  addEventListener('keyup',st.keyU);
  // tocar: pieza abre overlay, maniqui/cofre acerca la camara
  const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
  let downAt=0,downXY=null;
  renderer.domElement.addEventListener('pointerdown',e=>{
   downAt=Date.now();downXY=[e.clientX,e.clientY];});
  renderer.domElement.addEventListener('pointerup',e=>{
   if(Date.now()-downAt>400||!downXY||
    Math.hypot(e.clientX-downXY[0],e.clientY-downXY[1])>14)return;
   const r=renderer.domElement.getBoundingClientRect();
   if(invRotado())mouse.set(((e.clientY-r.top)/r.height)*2-1,
    -((r.right-e.clientX)/r.width)*2+1);
   else mouse.set(((e.clientX-r.left)/r.width)*2-1,
    -((e.clientY-r.top)/r.height)*2+1);
   ray.setFromCamera(mouse,camera);
   const hits=ray.intersectObjects(scene.children,true).filter(h=>{
    let o=h.object,vis=true;
    while(o){if(!o.visible)vis=false;o=o.parent;}
    return vis&&(h.object.userData.piece||
     h.object.userData.rig);});
   if(!hits.length)return;
   const pieceHit=hits.find(h=>h.object.userData.piece);
   if(pieceHit){const rig=pieceHit.object.userData.rig;
    if(rig&&rig.station&&rig.station.i!==st.panelStation){
     st.panelStation=rig.station.i;invRenderPanel();}
    invOpenPiece(pieceHit.object.userData.piece);return;}
   const rig=hits[0].object.userData.rig;
   if(rig&&rig.station){
    st.focus=rig.station.x+(hits[0].object.userData.localX||0);
    if(rig.station.i!==st.panelStation){
     st.panelStation=rig.station.i;invRenderPanel();}
    invStatus('De cerca: '+rig.station.race+' · '+rig.station.rank+
     '. Toca una pieza para verla como reliquia.');}});
  // ---- overlay reliquia ----
  const ov=document.getElementById('inv-overlay'),
   obox=document.getElementById('inv-ov-box');
  obox.innerHTML='';
  const oren=new THREE.WebGLRenderer({antialias:true,alpha:true});
  oren.setClearColor(0x000000,0);
  oren.setPixelRatio(Math.min(devicePixelRatio,1.75));
  obox.appendChild(oren.domElement);
  const oscene=new THREE.Scene();
  const ocam=new THREE.PerspectiveCamera(42,1,.1,50);
  ocam.position.set(0,.3,3.3);
  oscene.add(new THREE.HemisphereLight(0xf5efe2,0x2a1630,1.5));
  const ol=new THREE.DirectionalLight(0xffd8a8,2.6);
  ol.position.set(2,3,4);oscene.add(ol);
  const ol2=new THREE.PointLight(0xFF3D00,15,10);
  ol2.position.set(-2.5,1.5,2.5);oscene.add(ol2);
  const ol3=new THREE.PointLight(0xC084FC,12,10);
  ol3.position.set(2.5,-1,2.5);oscene.add(ol3);
  const oring=new THREE.Mesh(new THREE.TorusGeometry(.85,.02,10,64),
   new THREE.MeshBasicMaterial({color:0xFFD700,transparent:true,opacity:.65}));
  oring.rotation.x=Math.PI/2.25;oring.position.y=-1.02;oscene.add(oring);
  st.ov={ov,obox,oren,oscene,ocam,obj:null,drag:false,mx:0,my:0,
   pointers:new Map(),pinch:0};
  oren.domElement.addEventListener('pointerdown',e=>{const o=st.ov;
   o.pointers.set(e.pointerId,[e.clientX,e.clientY]);
   o.drag=true;o.mx=e.clientX;o.my=e.clientY;
   if(o.pointers.size===2){const v=[...o.pointers.values()];
    o.pinch=Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1]);}});
  addEventListener('pointerup',e=>{if(st.ov){
   st.ov.pointers.delete(e.pointerId);
   if(!st.ov.pointers.size)st.ov.drag=false;}});
  oren.domElement.addEventListener('pointermove',e=>{const o=st.ov;
   if(!o.obj)return;
   if(o.pointers.has(e.pointerId))
    o.pointers.set(e.pointerId,[e.clientX,e.clientY]);
   if(o.pointers.size===2){const v=[...o.pointers.values()];
    const d=Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1]);
    if(o.pinch)ocam.position.z=THREE.MathUtils.clamp(
     ocam.position.z-(d-o.pinch)*.008,1.7,5.5);
    o.pinch=d;return;}
   if(!o.drag)return;
   o.obj.rotation.y+=(e.clientX-o.mx)*.012;
   o.obj.rotation.x=THREE.MathUtils.clamp(
    o.obj.rotation.x+(e.clientY-o.my)*.008,-.9,.9);
   o.mx=e.clientX;o.my=e.clientY;});
  oren.domElement.addEventListener('wheel',e=>{
   ocam.position.z=THREE.MathUtils.clamp(
    ocam.position.z+e.deltaY*.003,1.7,5.5);});
  document.getElementById('inv-ov-close').onclick=
   ()=>ov.style.display='none';
  document.getElementById('inv-ov-equip').onclick=()=>{
   const stn=invCurStation();
   const estado=invPieceState(stn.key+':'+st.selected);
   invMovePiece(st.selected,estado==='equipado'?'inventario':'equipado');};
  document.getElementById('inv-ov-alt').onclick=
   ()=>invMovePiece(st.selected,'maniqui');
  ov.addEventListener('pointerdown',e=>{
   if(e.target===ov)ov.style.display='none';});
  function resize(){const w=wrap.clientWidth,h=wrap.clientHeight;
   if(!w)return;
   renderer.setSize(w,h);camera.aspect=w/h;
   camera.updateProjectionMatrix();
   const ow=obox.clientWidth,oh=obox.clientHeight;
   if(ow){oren.setSize(ow,oh);ocam.aspect=ow/oh;
    ocam.updateProjectionMatrix();}}
  st.resize=resize;addEventListener('resize',resize);resize();
  syncRigs(st.panelStation);syncDecor(st.px);
  invStatus('Elfo · Legendario: cargando piezas… Camina con el joystick.');
  const clock=new THREE.Clock();
  let camX=st.px,distCur=8.4,cyCur=2.5,tyCur=1.6,lastCenter=-1,lastFrame=0;
  (function loop(){if(invState!==st)return;
   st.raf=requestAnimationFrame(loop);
   // Quieto (sin caminar ni acercar): 30 fps, misma calidad,
   // mitad de GPU en el A05. Caminando/overlay: cada frame.
   const overlayOpen=ov.style.display==='flex';
   const activo=st.speed!==0||st.focus!==null||overlayOpen;
   const nowMs=performance.now();
   if(!activo&&nowMs-lastFrame<32)return;
   lastFrame=nowMs;
   const dt=Math.min(clock.getDelta(),.1),now=Date.now();
   if(st.speed!==0)st.px=THREE.MathUtils.clamp(
    st.px+st.speed*dt,-3.4,(INV_STATIONS-1)*INV_SPACING+3.4);
   if(st.hero){st.hero.position.x=st.px;
    const targetRot=st.dir!==0?st.dir*1.3:0;
    st.hero.rotation.y+=(targetRot-st.hero.rotation.y)*
     (1-Math.exp(-dt*7));
    if(st.heroAnim)st.heroAnim(st.dir!==0);}
   if(st.heroBlob)st.heroBlob.position.x=st.px;
   if(st.mixer)st.mixer.update(dt);
   const center=THREE.MathUtils.clamp(
    Math.round(st.px/INV_SPACING),0,INV_STATIONS-1);
   if(center!==lastCenter){lastCenter=center;syncRigs(center);
    if(st.focus===null&&center!==st.panelStation){
     st.panelStation=center;invRenderPanel();
     const stn=invStation(center);
     invStatus(stn.race+' · '+stn.rank+
      (INV_SET_FILES[stn.key]?': camina y toca una pieza.'
       :': set aún no subido al servidor.'));}}
   const narrow=camera.aspect<1;
   const focusX=st.focus!==null?st.focus:st.px;
   const dist=st.focus!==null?(narrow?5.2:4.3):(narrow?10.5:8.4);
   const cy=st.focus!==null?2.0:2.5;
   const ty=st.focus!==null?1.45:1.6;
   const lk=1-Math.exp(-dt*3.6);
   camX+=(focusX-camX)*lk;distCur+=(dist-distCur)*lk;
   cyCur+=(cy-cyCur)*lk;tyCur+=(ty-tyCur)*lk;
   // panel lateral: la escena se corre a la izquierda
   const panel=document.getElementById('inv-panel');
   const panelW=panel.classList.contains('min')?70:panel.offsetWidth;
   const frac=narrow?0:Math.min(.45,panelW/Math.max(1,wrap.clientWidth));
   const visW=2*distCur*Math.tan(camera.fov*Math.PI/360)*camera.aspect;
   const shift=frac*visW/2;
   camera.position.set(camX+shift,cyCur,distCur);
   camera.lookAt(camX+shift,tyCur,-.3);
   syncDecor(camX);
   st.followLights.forEach(f=>f.l.position.set(
    camX+f.dx,f.dy||7,f.dz||7));
   st.flames.forEach((f,fi)=>{
    f.pl.visible=Math.abs(torches[fi].position.x-camX)<INV_SPACING*1.2;
    const s=1+Math.sin(now*.013+f.ph)*.13+Math.sin(now*.031+f.ph*2)*.07;
    f.flame.scale.set(2-s,s,2-s);f.flame.rotation.y=now*.0012+f.ph;
    f.glow.material.opacity=.72+Math.sin(now*.017+f.ph)*.16;
    f.pl.intensity=10.5+Math.sin(now*.019+f.ph*3)*2.4;});
   st.banners.forEach(b=>{
    b.grp.rotation.x=Math.sin(now*.0009+b.ph)*.03;});
   dust.rotation.y=now*.000012;
   // FRUSTUM + OCCLUSION CULLING: solo se dibuja lo que la camara
   // ve; lo que queda fuera del frustum o totalmente tras el
   // panel lateral (ocluido) se apaga este frame.
   camera.updateMatrixWorld();
   if(!st._frustum){st._frustum=new THREE.Frustum();
    st._cullM=new THREE.Matrix4();st._cullS=new THREE.Sphere();}
   const frustum=st._frustum.setFromProjectionMatrix(
    st._cullM.multiplyMatrices(
     camera.projectionMatrix,camera.matrixWorldInverse));
   const panelLeftX=camX+shift+visW*(.5-frac);
   let culled=0,shown=0;
   const cull=(obj,x,y,z,r,activo)=>{
    st._cullS.center.set(x,y,z);st._cullS.radius=r;
    const vis=activo!==false&&frustum.intersectsSphere(st._cullS)&&
     (x-r<=panelLeftX);
    obj.visible=vis;if(vis)shown++;else culled++;};
   st.rigs.forEach(rig=>{if(rig.station)
    cull(rig.group,rig.station.x,1.9,-.2,4.3);});
   segments.forEach(seg=>cull(seg.grp,seg.x||0,3,0,5.2));
   pillars.forEach(p=>cull(p,p.position.x,3,-2.1,3.3));
   torches.forEach(t=>cull(t,t.position.x,3.2,-1.9,1.2));
   rugs.forEach(r=>cull(r,r.position.x,0,.75,4.1));
   sectionBanners.forEach(b=>cull(b.grp,b.grp.position.x,4.4,-2,2.3,b.activo));
   st.flames.forEach((fl,fi)=>{if(!torches[fi].visible)fl.pl.visible=false;});
   window.__invCulling={shown:shown,culled:culled};
   // Con la reliquia abierta la sala queda tapada: no se dibuja.
   if(!overlayOpen)renderer.render(scene,camera);
   window.__invCulling.drawCalls=renderer.info.render.calls;
   window.__invCulling.triangles=renderer.info.render.triangles;
   if(overlayOpen){
    if(st.ov.obj&&!st.ov.drag)st.ov.obj.rotation.y+=.009;
    oring.rotation.z=now*.0006;oren.render(oscene,ocam);}
  })();
  window.__invSala={st,open:invOpenPiece,stations:INV_STATIONS,move:invMovePiece,jump:invJumpRace,stateOf:invPieceState};
 });
}
function invOpenPiece(key){
 const st=invState,p=INV_PIECES.find(x=>x[0]===key);
 if(!st||!p)return;
 const stn=invCurStation(),files=INV_SET_FILES[stn.key];
 if(!files){invStatus(stn.race+' · '+stn.rank+
  ': ese set aún no está subido al servidor.');return;}
 st.selected=key;
 document.getElementById('inv-ov-title').textContent=
  p[1]+' '+stn.rank;
 document.getElementById('inv-ov-stats').innerHTML=
  'Reliquia del Set del '+stn.race+'<br><b>'+p[7]+' +'+
  invStatVal(p,stn)+'</b> · Durabilidad 100/100<br>'+
  'Bonus de set: +5% daño con 4 piezas<br>'+
  '<span id="inv-ov-state"></span>';
 invOvButtons(key);
 const rig=st.rigs.find(r=>r.station&&r.station.i===stn.i);
 const src=rig?rig.objects[key]:null;
 if(!src){invStatus(p[1]+' aún está cargando…');return;}
 const ov=document.getElementById('inv-overlay');
 ov.style.display='flex';
 if(st.resize)st.resize();
 if(!st.ov)return;
 if(st.ov.obj){st.ov.oscene.remove(st.ov.obj);st.ov.obj=null;}
 // userData.rig es circular: se limpia para clonar y se restaura
 const saved=[];src.traverse(m=>{saved.push([m,m.userData]);m.userData={};});
 const inner=src.clone(true);inner.visible=true;
 saved.forEach(([m,u])=>m.userData=u);
 const bb=new THREE.Box3().setFromObject(inner),
  c=bb.getCenter(new THREE.Vector3()),
  s=bb.getSize(new THREE.Vector3());
 const sc=1.72/Math.max(s.x,s.y,s.z);
 inner.scale.multiplyScalar(sc);
 inner.position.set(-(c.x-src.position.x)*sc,
  -(c.y-src.position.y)*sc,-(c.z-src.position.z)*sc);
 const wrapG=new THREE.Group();wrapG.add(inner);
 st.ov.obj=wrapG;st.ov.oscene.add(wrapG);
 st.ov.ocam.position.z=3.3;
 if(st.resize)st.resize();}
