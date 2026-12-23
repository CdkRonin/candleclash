// =============================================
// CONSTANTES
// =============================================
const RACE_IMAGES = {
  'Humano':'assets-3d/cards/humano.png','Elfo':'assets-3d/cards/elfo.png','Enano':'assets-3d/cards/enano.png',
  'Orco':'assets-3d/cards/orco.png','Goblin':'assets-3d/cards/goblin.png','Mediano':'assets-3d/cards/mediano.png',
  'Gnomo':'assets-3d/cards/gnomo.png','Dracónido':'assets-3d/cards/draconido.png','Tiefling':'assets-3d/cards/tiefling.png',
  'H.Lagarto':'assets-3d/cards/lagarto.png','Tabaxi':'assets-3d/cards/tabaxi.png','Minotauro':'assets-3d/cards/minotauro.png',
  'Forjado':'assets-3d/cards/forjado.png','Cíborg':'assets-3d/cards/ciborg.png','Alienígena':'assets-3d/cards/alienigena.png',
};
// Cache-bust v2: en algunos teléfonos quedó guardada una copia vieja de
// orco.png (solo su silueta blanca, sin color) y el navegador la seguía
// mostrando aunque el archivo en el servidor ya es a color. El ?v=2
// obliga a descargar de nuevo todas las imágenes de raza.
function raceImg(r){return (RACE_IMAGES[r]||'assets-3d/cards/humano.png')+'?v=2';}
// Video corto por raza: el heroe y las tarjetas usan la pose normal
// (assets-3d/card-idle/<id>.mp4, 480x320, 2.5 s en bucle, clip Idle del
// GLB piloto, rig nuevo) y el modal usa la animacion del puño
// (assets-3d/hero-punch/<id>.mp4, 480x320, 1 s en bucle). Si el video
// de una tarjeta no existe, cae a la imagen estatica: el <video> se
// elimina solo con onerror.
const RACE_VIDEO={'Humano':'humano','Elfo':'elfo','Enano':'enano','Orco':'orco','Goblin':'goblin','Mediano':'mediano','Gnomo':'gnomo','Dracónido':'draconido','Tiefling':'tiefling','H.Lagarto':'lagarto','Tabaxi':'tabaxi','Minotauro':'minotauro','Forjado':'forjado','Cíborg':'ciborg','Alienígena':'alienigena'};
function raceVideo(r){return RACE_VIDEO[r]||'humano';}

const LINEAGES = {
  BTC:{color:'#F7931A',tier:'Legendario',attr:'Ataque Físico'},ETH:{color:'#627EEA',tier:'Legendario',attr:'Vida'},
  SOL:{color:'#9945FF',tier:'Epico',attr:'Vel. Ataque'},BNB:{color:'#F3BA2F',tier:'Epico',attr:'Defensa'},
  XRP:{color:'#00AAE4',tier:'Epico',attr:'Prioridad'},DOGE:{color:'#C2A633',tier:'Epico',attr:'Recuperación'},
  ADA:{color:'#0033AD',tier:'Comun',attr:'Prob. Crítico'},LINK:{color:'#2A5ADA',tier:'Comun',attr:'Crítico'},
  AVAX:{color:'#E84142',tier:'Epico',attr:'Ataque Mágico'},TRX:{color:'#EF0027',tier:'Comun',attr:'Def. Mágica'},
  SHIB:{color:'#FF8C00',tier:'Comun',attr:'Reflejo'},LTC:{color:'#BFBBBB',tier:'Comun',attr:'Vel. Recuperación'},
  DOT:{color:'#E6007A',tier:'Comun',attr:'Prob. Reflejo'},SUI:{color:'#4DA2FF',tier:'Comun',attr:'Prob. Bloqueo'},
  XAU:{color:'#FFD700',tier:'Comun',attr:'Bloqueo'}, // XAU (oro): su precio viene de PAXG (oro tokenizado)
};
const RARITIES = {
  Cobre:{color:'#CD7F32',mult:1.0},Bronce:{color:'#CD7F32',mult:1.4},Plata:{color:'#C0C0C0',mult:1.8},
  Oro:{color:'#FFD700',mult:2.4},Diamante:{color:'#64C8FF',mult:3.2},Legendario:{color:'#FF32FF',mult:4.5},
};
// XP que da cada raza sacrificada (base × nivel del NFT)
const RARITY_XP = {Cobre:40,Bronce:90,Plata:200,Oro:420,Diamante:850,Legendario:1800};
const RACES = ['Humano','Elfo','Enano','Orco','Goblin','Mediano','Gnomo','Dracónido','Tiefling','H.Lagarto','Tabaxi','Minotauro','Forjado','Cíborg','Alienígena'];
// Modificadores por raza: misma tabla que RACE_MODIFIERS en backend/config.py.
// Cada raza sube 2 stats y baja 1. El frontend solo muestra 4 stats
// (vida, ataque, defensa, velocidad), así que aquí solo se aplican esos;
// el cálculo completo de 15 stats vive en el backend (compute_stats).
const RACE_MODIFIERS = {
  'Humano':    {vida:1.10, atq_fisico:1.10, vel_ataque:0.95},
  'Elfo':      {vel_ataque:1.20, prob_critico:1.20, vida:0.90},
  'Enano':     {defensa:1.20, prob_bloqueo:1.20, vel_ataque:0.90},
  'Orco':      {atq_fisico:1.15, vida:1.10, vel_ataque:0.90},
  'Goblin':    {vel_ataque:1.20, prob_critico:1.20, defensa:0.90},
  'Mediano':   {prob_reflejo:1.20, prob_bloqueo:1.15, vel_ataque:0.95},
  'Gnomo':     {vel_ataque:1.20, prob_critico:1.20, defensa:0.90},
  'Dracónido': {atq_fisico:1.15, vida:1.10, vel_ataque:0.90},
  'Tiefling':  {prob_critico:1.20, vel_ataque:1.15, defensa:0.90},
  'H.Lagarto': {vida:1.15, defensa:1.10, vel_ataque:0.90},
  'Tabaxi':    {vel_ataque:1.20, prioridad:1.15, defensa:0.90},
  'Minotauro': {vida:1.20, atq_fisico:1.10, vel_ataque:0.90},
  'Forjado':   {defensa:1.20, vida:1.10, vel_ataque:0.90},
  'Cíborg':    {prob_bloqueo:1.20, defensa:1.10, vel_ataque:0.95},
  'Alienígena':{reflejo:1.20, prob_critico:1.20, defensa:0.90},
};
function raceMult(race, stat){ return (RACE_MODIFIERS[race]||{})[stat] || 1; }
// Nivel de desbloqueo de cada stat: MISMA TABLA que STAT_UNLOCK_LEVEL
// en backend/config.py. Por debajo de su nivel el stat vale 0 en pelea
// y la tarjeta lo muestra gris con candado (🔒 NvX).
const STAT_UNLOCK_LEVEL = {
  vida:1, atq_fisico:1, prob_critico:1, prob_bloqueo:1, reflejo:1,
  prob_reflejo:5, defensa:10, critico:15, prioridad:20, vel_ataque:25,
  atq_magico:30, def_magica:35, bloqueo:40, recuperacion:45, vel_recup:50,
};
// Los 15 stats, en el orden en que se desbloquean. crypto = la cripto
// del linaje que sube ese stat con el precio en vivo (ver
// CRYPTO_ATTRIBUTE_MAP en el backend). max = tope de la barra en la ficha.
const STATS_META = [
  {key:'vida',         label:'HP',          crypto:'ETH',  max:15000},
  {key:'atq_fisico',   label:'ATQ',         crypto:'BTC',  max:5000},
  {key:'prob_critico', label:'Prob. crít.', crypto:'ADA',  prob:true},
  {key:'prob_bloqueo', label:'Prob. bloq.', crypto:'SUI',  prob:true},
  {key:'reflejo',      label:'Reflejo',     crypto:'SHIB', max:3000},
  {key:'prob_reflejo', label:'Prob. refl.', crypto:'DOT',  prob:true},
  {key:'defensa',      label:'DEF',         crypto:'BNB',  max:3000},
  {key:'critico',      label:'Crítico',     crypto:'LINK', max:3000},
  {key:'prioridad',    label:'Prioridad',   crypto:'XRP',  max:3000},
  {key:'vel_ataque',   label:'VEL',         crypto:'SOL',  max:2000},
  {key:'atq_magico',   label:'ATQ mág.',    crypto:'AVAX', max:5000},
  {key:'def_magica',   label:'DEF mág.',    crypto:'TRX',  max:3000},
  {key:'bloqueo',      label:'Bloqueo',     crypto:'XAU',  max:3000},
  {key:'recuperacion', label:'Recuperación',crypto:'DOGE', max:3000},
  {key:'vel_recup',    label:'Vel. recup.', crypto:'LTC',  max:3000},
];
// Bases por defecto del modelo GladiatorStats (backend/models/gladiator.py):
// los gladiadores de demostración no traen stats del servidor, así que
// la tarjeta los calcula con estos valores, igual que hace el mint.
const BASE_DEFAULTS = {vida:500, atq_fisico:95, defensa:45, vel_ataque:30, recuperacion:25, vel_recup:20, prioridad:15, critico:10, prob_critico:0.15, reflejo:8, prob_reflejo:0.08, atq_magico:30, def_magica:25, bloqueo:20, prob_bloqueo:0.10};
// Factor de equilibrio de ataque (MISMO que ATK_BALANCE_FACTOR en
// backend/models/gladiator.py): el servidor multiplica atq_fisico y
// atq_magico por 0.70 en compute_stats. La demo local calcula sus
// stats en JS: sin este factor pegaba 1.43x más fuerte que el servidor
// y el KO llegaba en ~5 golpes en vez de ~7. Solo se aplica a los
// stats CALCULADOS aquí; los que vienen del servidor (nft.stats) ya
// lo traen y no se vuelven a tocar.
const ATK_BALANCE_FACTOR = 0.70;
const PROB_CAPS = {prob_critico:0.80, prob_reflejo:0.60, prob_bloqueo:0.50};
// Habilidades por raza: MISMA TABLA que RACE_ABILITIES en
// backend/config.py. SOLO para mostrarla y para la batalla demo de
// invitado; en batallas reales manda el servidor, nunca se calculan
// efectos aquí. kind: damage_mult (multiplica el daño de ese ataque),
// crit (el próximo ataque siempre es crítico), heal (cura value × vida
// máxima), block (protege del próximo ataque), extra_attack (segundo
// golpe en la misma ronda), reduce (el próximo ataque hace 1−value).
// Se dispara sola en el primer ataque de la ronda en que el
// enfriamiento está listo (rondas 1, 1+cooldown, ...).
const RACE_ABILITIES = {
  'Humano':    {id:'golpe_decisivo',    nombre:'Golpe Decisivo',    descripcion:'Un golpe certero con +40% de daño.',             kind:'damage_mult',  value:1.4,  cooldown:4},
  'Elfo':      {id:'tiro_certero',      nombre:'Tiro Certero',      descripcion:'El próximo ataque siempre es crítico.',           kind:'crit',         value:null, cooldown:4},
  'Enano':     {id:'muro_piedra',       nombre:'Muro de Piedra',    descripcion:'Bloquea por completo el próximo ataque enemigo.', kind:'block',        value:null, cooldown:4},
  'Orco':      {id:'furia_salvaje',     nombre:'Furia Salvaje',     descripcion:'Daño ×1.5 en el próximo ataque.',                 kind:'damage_mult',  value:1.5,  cooldown:5},
  'Goblin':    {id:'punalada_rapida',   nombre:'Puñalada Rápida',   descripcion:'Ataca una vez más en esta misma ronda.',          kind:'extra_attack', value:null, cooldown:5},
  'Mediano':   {id:'suerte_mediana',    nombre:'Suerte Mediana',    descripcion:'Recupera 15% de su vida máxima.',                 kind:'heal',         value:0.15, cooldown:4},
  'Gnomo':     {id:'chispa_arcana',     nombre:'Chispa Arcana',     descripcion:'Daño mágico: +50% de daño en el próximo ataque.', kind:'damage_mult',  value:1.5,  cooldown:4},
  'Dracónido': {id:'aliento_dragon',    nombre:'Aliento de Dragón', descripcion:'Daño ×1.5 en el próximo ataque.',                 kind:'damage_mult',  value:1.5,  cooldown:5},
  'Tiefling':  {id:'pacto_infernal',    nombre:'Pacto Infernal',    descripcion:'El próximo ataque siempre es crítico.',           kind:'crit',         value:null, cooldown:4},
  'H.Lagarto': {id:'regeneracion',      nombre:'Regeneración',      descripcion:'Recupera 15% de su vida máxima.',                 kind:'heal',         value:0.15, cooldown:5},
  'Tabaxi':    {id:'zarpazo_doble',     nombre:'Zarpazo Doble',     descripcion:'Ataca una vez más en esta misma ronda.',          kind:'extra_attack', value:null, cooldown:5},
  'Minotauro': {id:'embestida',         nombre:'Embestida',         descripcion:'Daño ×1.5 en el próximo ataque.',                 kind:'damage_mult',  value:1.5,  cooldown:5},
  'Forjado':   {id:'armadura_reforzada',nombre:'Armadura Reforzada',descripcion:'El próximo ataque enemigo hace la mitad de daño.', kind:'reduce',       value:0.5,  cooldown:4},
  'Cíborg':    {id:'escudo_energia',    nombre:'Escudo de Energía', descripcion:'Bloquea por completo el próximo ataque enemigo.', kind:'block',        value:null, cooldown:4},
  'Alienígena':{id:'mente_colmena',     nombre:'Mente Colmena',     descripcion:'Recupera 15% de su vida máxima.',                 kind:'heal',         value:0.15, cooldown:4},
};
function abilityOf(nft){ return nft.ability || RACE_ABILITIES[nft.race] || RACE_ABILITIES['Humano']; }
// Peleador 2D de perfil dibujado con SVG (cuerpo completo articulado:
// cabeza, torso, 2 brazos y 2 piernas con articulaciones). Las cartas,
// Barracas, la ficha y la selección siguen usando la PNG de raza; SOLO
// la escena de batalla usa este SVG. El jugador mira a la derecha; el
// rival es el mismo dibujo espejado (scale(-1,1)).
// skin: piel; armor: torso/manga; pants: piernas; accent: detalles.
// Rasgos: horns big/small (cuernos), ear point/long/cat (orejas),
// beard (barba), hat (gorro), tusks (colmillos), tail (cola),
// metal (placas), eye big/glow (ojo grande o brillante).
const FIGHTER_STYLE = {
  'Humano':    {skin:'#E8B88A', armor:'#3B5BDB', pants:'#2B3A67', accent:'#FFD700'},
  'Elfo':      {skin:'#F2C9A0', armor:'#2E7D32', pants:'#1B4D1B', accent:'#C0C0C0', ear:'point'},
  'Enano':     {skin:'#E0A878', armor:'#8D6E63', pants:'#4E342E', accent:'#FF8C00', beard:true},
  'Orco':      {skin:'#7CB342', armor:'#5D4037', pants:'#3E2723', accent:'#FF3D00', tusks:true},
  'Goblin':    {skin:'#9CCC65', armor:'#6A1B9A', pants:'#3E1361', accent:'#FFD700', ear:'long'},
  'Mediano':   {skin:'#E8B88A', armor:'#795548', pants:'#4E342E', accent:'#FFD700'},
  'Gnomo':     {skin:'#F2C9A0', armor:'#1565C0', pants:'#0D3B66', accent:'#FF4081', hat:true},
  'Dracónido': {skin:'#C62828', armor:'#37474F', pants:'#263238', accent:'#FFD700', horns:'small', tail:true},
  'Tiefling':  {skin:'#8E24AA', armor:'#212121', pants:'#171717', accent:'#FF3D00', horns:'small', tail:true},
  'H.Lagarto': {skin:'#558B2F', armor:'#33691E', pants:'#1B4D1B', accent:'#FFD700', tail:true},
  'Tabaxi':    {skin:'#D7CCC8', armor:'#4E342E', pants:'#3E2723', accent:'#FFD700', ear:'cat', tail:true},
  'Minotauro': {skin:'#8D6E63', armor:'#3E2723', pants:'#281A12', accent:'#FFD700', horns:'big'},
  'Forjado':   {skin:'#90A4AE', armor:'#455A64', pants:'#37474F', accent:'#00E5FF', metal:true},
  'Cíborg':    {skin:'#B0BEC5', armor:'#263238', pants:'#1C262B', accent:'#00E676', metal:true, eye:'glow'},
  'Alienígena':{skin:'#80CBC4', armor:'#00695C', pants:'#004D40', accent:'#B388FF', eye:'big'},
};
// Rasgos de la cabeza (vista de perfil mirando a la derecha, cabeza
// centrada en (70,34) r=11). Se dibujan sobre el círculo de la cabeza.
function fighterHeadFeatures(st){
  let f='';
  if(st.horns==='big') f+=`<path d="M62 27 Q52 10 44 13 Q53 20 58 29 Z" fill="#E8DCC8"/><path d="M78 27 Q88 10 96 13 Q87 20 82 29 Z" fill="#E8DCC8"/>`;
  else if(st.horns==='small') f+=`<path d="M63 26 L60 15 L68 24 Z" fill="#E8DCC8"/><path d="M77 24 L80 15 L82 26 Z" fill="#E8DCC8"/>`;
  if(st.ear==='point') f+=`<path d="M78 30 L93 23 L80 39 Z" fill="${st.skin}"/>`;
  else if(st.ear==='long') f+=`<path d="M78 29 L97 21 L81 40 Z" fill="${st.skin}"/>`;
  else if(st.ear==='cat') f+=`<path d="M62 27 L63 14 L71 24 Z" fill="${st.skin}"/><path d="M73 24 L80 13 L81 26 Z" fill="${st.skin}"/>`;
  if(st.hat) f+=`<path d="M58 29 L70 7 L82 29 Z" fill="${st.accent}"/><rect x="57" y="27" width="26" height="5" rx="2.5" fill="${st.accent}"/>`;
  if(st.metal) f+=`<rect x="60" y="23" width="20" height="7" rx="3" fill="#546E7A"/><circle cx="70" cy="26.5" r="1.6" fill="${st.accent}"/>`;
  if(st.beard) f+=`<ellipse cx="70" cy="45" rx="8" ry="6.5" fill="#6D4C41"/>`;
  if(st.tusks) f+=`<path d="M73 42 L75 37 L77 42 Z" fill="#FFF"/><path d="M78 42 L80 37 L82 42 Z" fill="#FFF"/>`;
  else if(!st.beard) f+=`<path d="M74 41 Q77 43.5 80 41" stroke="#1A1A1A" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
  if(st.eye==='big') f+=`<ellipse cx="75" cy="31" rx="3" ry="5.5" fill="#111"/><circle cx="76" cy="29" r="1" fill="#FFF"/>`;
  else if(st.eye==='glow') f+=`<circle cx="75" cy="32" r="2.6" fill="${st.accent}"/>`;
  else f+=`<circle cx="75" cy="32" r="1.8" fill="#1A1A1A"/>`;
  return f;
}
// SVG del peleador, viewBox 120×160, de perfil. side 'p1' mira a la
// derecha; 'p2' mira a la izquierda (espejo). Las clases de pose
// (f-punch, f-kick, f-crit, f-guard, f-heal, f-ko) se ponen en el <svg>
// y las animaciones CSS rotan los grupos sobre sus articulaciones.
function buildFighterSVG(race, side){
  const st=FIGHTER_STYLE[race]||FIGHTER_STYLE['Humano'];
  const inner=`
  <g class="f-jump"><g class="f-fall"><g class="f-idle">
    ${st.tail?`<path d="M56 90 Q42 98 38 114 Q46 112 52 98 Z" fill="${st.skin}"/>`:''}
    <g class="f-leg-back">
      <line x1="54" y1="92" x2="44" y2="122" stroke="${st.pants}" stroke-width="8" stroke-linecap="round"/>
      <g class="f-knee-back">
        <line x1="44" y1="122" x2="40" y2="152" stroke="${st.pants}" stroke-width="7" stroke-linecap="round"/>
        <ellipse cx="42" cy="154" rx="9" ry="4.5" fill="#222"/>
      </g>
    </g>
    <g class="f-arm-back">
      <line x1="56" y1="52" x2="46" y2="72" stroke="${st.armor}" stroke-width="7" stroke-linecap="round"/>
      <g class="f-elbow-back">
        <line x1="46" y1="72" x2="54" y2="58" stroke="${st.skin}" stroke-width="6" stroke-linecap="round"/>
        <circle cx="54" cy="57" r="4.5" fill="${st.skin}"/>
      </g>
    </g>
    <g class="f-torso">
      <rect x="51" y="46" width="25" height="49" rx="9" fill="${st.armor}"/>
      <rect x="51" y="86" width="25" height="7" rx="3" fill="${st.accent}"/>
      <circle cx="63" cy="62" r="3.5" fill="${st.accent}"/>
    </g>
    <g class="f-leg-front">
      <line x1="62" y1="92" x2="72" y2="122" stroke="${st.pants}" stroke-width="8" stroke-linecap="round"/>
      <g class="f-knee-front">
        <line x1="72" y1="122" x2="78" y2="152" stroke="${st.pants}" stroke-width="7" stroke-linecap="round"/>
        <ellipse cx="80" cy="154" rx="9" ry="4.5" fill="#222"/>
      </g>
    </g>
    <g class="f-arm-front">
      <line x1="68" y1="52" x2="76" y2="70" stroke="${st.armor}" stroke-width="7" stroke-linecap="round"/>
      <g class="f-elbow-front">
        <line x1="76" y1="70" x2="70" y2="54" stroke="${st.skin}" stroke-width="6" stroke-linecap="round"/>
        <circle cx="70" cy="53" r="4.5" fill="${st.skin}"/>
      </g>
    </g>
    <g class="f-head">
      <circle cx="70" cy="34" r="11" fill="${st.skin}"/>
      ${fighterHeadFeatures(st)}
    </g>
  </g></g></g>`;
  const body=side==='p2'?`<g transform="translate(120,0) scale(-1,1)">${inner}</g>`:inner;
  return `<svg viewBox="0 0 120 160" class="fighter-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}
// Sprites de Flow: una imagen por raza y pose en sprites/ (WebP con
// fondo transparente, generados en Google Flow y recortados con PIL).
// La escena de batalla usa el sprite cuando existe; si una raza no
// tiene sprite, cae al SVG de arriba. La carpeta es el nombre de la
// raza en minúsculas sin acentos ni puntos.
const SPRITE_FOLDER = {
  'Humano':'humano','Elfo':'elfo','Enano':'enano','Orco':'orco','Goblin':'goblin',
  'Mediano':'mediano','Gnomo':'gnomo','Dracónido':'draconido','Tiefling':'tiefling',
  'H.Lagarto':'lagarto','Tabaxi':'tabaxi','Minotauro':'minotauro','Forjado':'forjado',
  'Cíborg':'ciborg','Alienígena':'alienigena',
};
const SPRITE_POSES = ['idle','punch','kick','jump','block','ko'];
// Clase de pose SVG -> pose del sprite (la cura no tiene sprite
// propio: se queda en idle y el destello verde + el número ya la
// comunican; el crítico usa el salto).
const SPRITE_POSE = {'f-punch':'punch','f-kick':'kick','f-crit':'jump','f-guard':'block','f-heal':'idle','f-ko':'ko'};
function spritePath(race, pose){ const f=SPRITE_FOLDER[race]; return f ? `sprites/${f}-${pose}.webp` : null; }
// Si un sprite no existe o no carga (p. ej. aún no subido al repo),
// la escena cae al SVG de esa raza en vez de dejar la imagen rota.
function spriteImgFallback(img){
  const art=img.parentElement; if(!art) return;
  art.innerHTML=buildFighterSVG(img.dataset.spriteRace, img.dataset.spriteSide);
}
function buildFighterArt(race, side){
  const idle = spritePath(race, 'idle');
  if(idle) return `<img src="${idle}" data-sprite-race="${race}" data-sprite-side="${side}" onerror="spriteImgFallback(this)" class="fighter-sprite${side==='p2'?' sprite-p2':''}" alt="">`;
  return buildFighterSVG(race, side);
}
// Precarga las 6 poses de una raza para que el cambio de pose en
// mitad de la pelea no espere a la descarga (~20 KB por imagen).
function preloadFighterSprites(race){
  SPRITE_POSES.forEach(p=>{ const u=spritePath(race,p); if(u){ const im=new Image(); im.src=u; } });
}
// Poses del peleador SVG en la escena: pone la clase en el <svg> y la
// quita a los ms (salvo keep=true, para el KO, que queda tumbado hasta
// stageReset). No anima nada si SALTAR está activo.
const FIGHTER_POSES=['f-punch','f-kick','f-crit','f-guard','f-heal','f-ko'];
let fighterMoveAlt={p1:0,p2:0};
function fighterPose(side,cls,ms,keep){
  if(stageSkip) return;
  const art=document.getElementById('battle-'+side+'-art'); if(!art) return;
  // Sprite de Flow: cambiar de pose es cambiar la imagen (idle al
  // terminar, salvo keep=true para el KO, que queda tumbado).
  const img=art.querySelector('img.fighter-sprite');
  if(img){
    const pose=SPRITE_POSE[cls]; if(!pose) return;
    const race=img.dataset.spriteRace;
    img.src=spritePath(race,pose);
    img.classList.toggle('sprite-ko', cls==='f-ko');
    if(!keep) setTimeout(()=>{ img.src=spritePath(race,'idle'); img.classList.remove('sprite-ko'); },ms);
    return;
  }
  const svg=art.querySelector('svg.fighter-svg'); if(!svg) return;
  svg.classList.remove(cls); void svg.offsetWidth; svg.classList.add(cls);
  if(!keep) setTimeout(()=>svg.classList.remove(cls),ms);
}
// Puño y patada se alternan para que no se repita siempre el mismo golpe.
function fighterNextMove(side){
  const m=fighterMoveAlt[side]%2===0?'f-punch':'f-kick';
  fighterMoveAlt[side]++; return m;
}

// Nombre que se muestra: el elegido en el creador, o por defecto
// "Raza · Linaje" (igual que display_name del servidor).
function defaultName(nft){ return nft.race + ' · ' + nft.lineage; }
function gladiatorName(nft){ return nft.display_name || nft.name || defaultName(nft); }
// Escape HTML: el nombre del gladiador es entrada del usuario (creador)
// y se muestra en cartas, ficha, arena y anuncios P2P (lo ve OTRO
// jugador). Sin escapar, un nombre como <img src=x onerror=...> se
// ejecutaría al renderizar. Se usa SOLO donde el nombre va dentro de
// innerHTML; en textContent y alert() el nombre va tal cual (ahí no
// hay HTML que interpretar).
function escHtml(s){ return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
const LINEAGE_KEYS = Object.keys(LINEAGES);
const RARITY_ORDER = ['Cobre','Bronce','Plata','Oro','Diamante','Legendario'];
// Probabilidades de los packs (misma tabla que RARITY_ROLL /
// LINEAGE_TIER_ROLL en backend/config.py: fuente única de verdad del
// servidor). Son DOS sorteos independientes por gladiador: el linaje
// decide QUÉ cripto sale (65/25/10) y la rareza decide QUÉ TAN FUERTE
// es el gladiador (Cobre 65% … Legendario 0.2%).
const RARITY_ROLL = [['Cobre',65],['Bronce',25],['Plata',7],['Oro',2],['Diamante',0.8],['Legendario',0.2]];
const LINEAGE_TIER_ROLL = [['Comun',65],['Epico',25],['Legendario',10]];
function rollFromTable(table, value){
  let acc=0;
  for(const [name,pct] of table){ acc+=pct; if(value<acc) return name; }
  return table[table.length-1][0];
}
function rollRarity(guaranteePlataPlus=false){
  if(guaranteePlataPlus){
    // Batallón: al menos 1 NFT de rareza Plata o mejor (pesos relativos
    // de la tabla: Plata 7, Oro 2, Diamante 0.8, Legendario 0.2).
    return rollFromTable([['Plata',7],['Oro',2],['Diamante',0.8],['Legendario',0.2]], Math.random()*10);
  }
  return rollFromTable(RARITY_ROLL, Math.random()*100);
}
function rollLineageTier(){ return rollFromTable(LINEAGE_TIER_ROLL, Math.random()*100); }
const MAX_LEVEL = 50;
const MAX_REBIRTHS = 5;

