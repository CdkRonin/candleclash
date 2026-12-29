// =============================================
// XP / NIVEL SYSTEM
// =============================================
function xpToNextLevel(lvl) {
  if(lvl>=MAX_LEVEL) return Infinity;
  return Math.floor(80 * Math.pow(lvl, 1.35));
}
function xpFromNFT(nft) {
  const base = RARITY_XP[nft.rarity] || 40;
  return Math.floor(base * Math.max(1, nft.level * 0.6));
}
function getStats(nft) {
  // Gladiadores del backend: usar los stats calculados por el servidor
  // (raza + rareza + nivel + renacimiento + oráculo). No recalcular aquí.
  if(nft.stats) return {
    hp:  nft.stats.vida,
    atq: nft.stats.atq_fisico,
    def: nft.stats.defensa || 0,
    vel: nft.stats.vel_ataque || 0,
  };
  const rMult = RARITIES[nft.rarity]?.mult || 1;
  const lMult = 1 + (nft.level - 1) * 0.07;
  const rebBonus = 1 + (nft.rebirths || 0) * 0.50;
  const m = rMult * lMult * rebBonus;
  return {
    hp:  Math.round((nft.baseHp  || 500) * raceMult(nft.race, 'vida') * m),
    atq: Math.round((nft.baseAtq || 95)  * raceMult(nft.race, 'atq_fisico') * m * ATK_BALANCE_FACTOR),
    def: nft.level >= 10 ? Math.round((nft.baseDef || 45) * raceMult(nft.race, 'defensa') * m) : 0,
    vel: nft.level >= 25 ? Math.round((nft.baseVel || 30) * raceMult(nft.race, 'vel_ataque') * m) : 0,
  };
}
// Los 15 stats efectivos de un gladiador. Con sesión, son los
// computed_stats del servidor (los bloqueados ya vienen en 0). Como
// invitado, se calculan con las bases por defecto, igual que el motor
// demo, y se bloquean por debajo de su nivel de desbloqueo.
function fullStats(nft) {
  if(nft.stats) return {...nft.stats};
  const m = (RARITIES[nft.rarity]?.mult || 1) * (1 + (nft.level - 1) * 0.07) * (1 + (nft.rebirths || 0) * 0.50);
  const out = {};
  for(const meta of STATS_META) {
    const k = meta.key;
    if(nft.level < STAT_UNLOCK_LEVEL[k]) { out[k] = 0; continue; }
    const base = k==='vida' ? (nft.baseHp||500) : k==='atq_fisico' ? (nft.baseAtq||95)
      : k==='defensa' ? (nft.baseDef||45) : k==='vel_ataque' ? (nft.baseVel||30) : BASE_DEFAULTS[k];
    if(meta.prob) out[k] = Math.round(Math.min(PROB_CAPS[k], base * raceMult(nft.race, k)) * 1000) / 1000;
    else out[k] = Math.max(1, Math.round(base * raceMult(nft.race, k) * m * ((k==='atq_fisico' || k==='atq_magico') ? ATK_BALANCE_FACTOR : 1)));
  }
  return out;
}
// Filas compactas (2 columnas) con los 15 stats para la tarjeta de
// Barracas: el bloqueado va en gris con candado y el nivel que lo abre.
function statRowsHtml(nft) {
  const fs = fullStats(nft);
  return STATS_META.map(meta=>{
    const locked = nft.level < STAT_UNLOCK_LEVEL[meta.key];
    if(locked) return `<div class="flex justify-between text-[9px] text-gray-600"><span>${meta.label}</span><span class="font-mono">🔒 Nv${STAT_UNLOCK_LEVEL[meta.key]}</span></div>`;
    const val = meta.prob ? (fs[meta.key]*100).toFixed(0)+'%' : fs[meta.key].toLocaleString();
    return `<div class="flex justify-between text-[9px]"><span class="text-muted">${meta.label}</span><span class="font-mono">${val}</span></div>`;
  }).join('');
}
// Lista completa para la ficha: barra para los números, % para las
// probabilidades y línea de candado para los bloqueados.
function fichaStatsHtml(nft) {
  const fs = fullStats(nft);
  return STATS_META.map(meta=>{
    const locked = nft.level < STAT_UNLOCK_LEVEL[meta.key];
    if(locked) return `<p class="text-[10px] text-muted">🔒 ${meta.label} — Requiere Lv${STAT_UNLOCK_LEVEL[meta.key]} · ${meta.crypto}</p>`;
    if(meta.prob) return `<div class="flex justify-between text-[10px]"><span class="text-muted">${meta.label} <span class="text-[8px]">· ${meta.crypto}</span></span><span class="font-mono">${(fs[meta.key]*100).toFixed(1)}%</span></div>`;
    return sbar(meta.label, fs[meta.key], meta.max, '#00C853');
  }).join('');
}
function addXP(nft, xpGained) {
  // Returns {levelsGained, leveledUp}
  let leveled = 0;
  nft.xp += xpGained;
  while(nft.level < MAX_LEVEL && nft.xp >= xpToNextLevel(nft.level)) {
    nft.xp -= xpToNextLevel(nft.level);
    nft.level++;
    leveled++;
  }
  if(nft.level >= MAX_LEVEL) nft.xp = 0;
  return leveled;
}

// =============================================
// GAME STATE
// =============================================
const PLAYER = {
  tick:1000, usdt:500, trophies:1250,
  wins:1, losses:1,
  // Economía v2 (dos $TICK): con candado = farmeado en automáticas
  // gratis (tope diario por tier); sin candado = ganado en batallas
  // por $TICK (retirable sin límite). tickBought/tickEarned se
  // conservan como alias (unlocked/locked). Sin sesión quedan en 0.
  tickLocked:0, tickUnlocked:0,
  bestBoxTier:null, farmCapToday:0, farmEarnedToday:0,
  // null = aún sin sincronizar (o backend sin estos campos): no se
  // muestra el aviso de "sin caja" ni se esconde el botón de reclutas
  // hasta que el servidor lo confirme.
  hasBox:null, freeRecruitsEligible:null, freeRecruitsClaimed:false,
  battleHistory:[
    {result:'WIN',rival:'Orco/ETH',rarity:'Cobre',reward:'+8 $TICK'},
    {result:'LOSS',rival:'Dracónido/BTC',rarity:'Bronce',reward:''},
  ]
};

// Modo invitado: todos los gladiadores demo empiezan en nivel 1.
let inventory = [
  {id:1,race:'Orco',     lineage:'BTC', rarity:'Legendario',level:1,xp:0, rebirths:0,baseHp:500,baseAtq:95,baseDef:45,baseVel:30},
  {id:2,race:'Elfo',     lineage:'SOL', rarity:'Oro',       level:1,xp:0, rebirths:0,baseHp:500,baseAtq:95,baseDef:45,baseVel:30},
  {id:3,race:'Dracónido',lineage:'ETH', rarity:'Plata',     level:1,xp:0, rebirths:0,baseHp:500,baseAtq:95,baseDef:45,baseVel:30},
  {id:4,race:'Minotauro',lineage:'BNB', rarity:'Bronce',    level:1,xp:0, rebirths:0,baseHp:500,baseAtq:95,baseDef:45,baseVel:30},
  {id:5,race:'Forjado',  lineage:'LINK',rarity:'Cobre',     level:1,xp:0, rebirths:0,baseHp:500,baseAtq:95,baseDef:45,baseVel:30},
  {id:6,race:'Tabaxi',   lineage:'DOGE',rarity:'Cobre',     level:1,xp:0, rebirths:0,baseHp:500,baseAtq:95,baseDef:45,baseVel:30},
];
let nextId = 7;

// Forja state
let forgeSlots = {main:null,s1:null,s2:null,s3:null};
let forgeMode = 'asc'; // 'asc' | 'lvl' | 'ren'
let lvlSlots = {'lvl-main':null,'lvl-f1':null,'lvl-f2':null,'lvl-f3':null,'lvl-f4':null};
let renSlots = {'ren-main':null,'ren-sac':null};
let forgeSelectSlot = null;

let currentRarityFilter = 'all';
let selectedFighter = null;
// Escuadrón para batallas por $TICK (economía v2): 3 gladiadores
// reales, todos Nv 10+. Se guarda por id local; el duelo con entrada
// y el coliseo envían sus token_id al servidor.
let squadIds = [];
const BOX_TIERS = {basica:'Básica',escuadron:'Escuadrón',batallon:'Batallón',ballena:'Ballena',ballena_plus:'Ballena+'};
const BOX_FARM_CAPS = {basica:5,escuadron:8,batallon:12,ballena:16,ballena_plus:20};
function boxTierLabel(t){ return t ? ('Mejor caja: '+(BOX_TIERS[t]||t)) : 'Sin caja'; }
function squadMembers(){ return squadIds.map(id=>inventory.find(n=>n.id===id)).filter(Boolean); }
function squadReady(){ const ms=squadMembers(); return ms.length===3 && ms.every(n=>n.fromApi && n.level>=10); }
function toggleSquadMember(id){
  const nft=inventory.find(n=>n.id===id); if(!nft) return;
  if(squadIds.includes(id)){ squadIds=squadIds.filter(x=>x!==id); }
  else {
    if(!nft.fromApi){ alert('Ese gladiador es de demostración: el escuadrón solo acepta gladiadores reales.'); return; }
    if(nft.level<10){ alert('El escuadrón necesita gladiadores de Nivel 10 o más.'); return; }
    if(squadIds.length>=3){ alert('El escuadrón ya tiene 3 gladiadores. Toca uno para quitarlo.'); return; }
    squadIds.push(id);
  }
  if(typeof renderArenaSelect==='function')renderArenaSelect();
}
function renderSquadPanel(){
  const panel=document.getElementById('squad-panel'); if(!panel) return;
  const show = typeof battleMode!=='undefined' && battleMode==='paid' && !!apiToken;
  panel.classList.toggle('hidden', !show);
  if(!show) return;
  const slots=document.getElementById('squad-slots');
  const ms=squadMembers();
  if(slots){
    slots.innerHTML=[0,1,2].map(i=>{
      const n=ms[i];
      return n
        ? `<div class="flex-1 bg-panel2 border border-bull rounded-lg p-2 text-center"><p class="text-[11px] font-bold truncate">${escHtml(gladiatorName(n))}</p><p class="text-[9px] text-muted font-mono">${n.race} · Lv${n.level}</p></div>`
        : `<div class="flex-1 bg-panel2 border border-dashed border-gray-600 rounded-lg p-2 text-center"><p class="text-[11px] text-muted">Hueco ${i+1} vacío</p></div>`;
    }).join('');
  }
  const hint=document.getElementById('squad-hint');
  if(hint) hint.textContent = ms.length===3
    ? 'Escuadrón listo: 3 gladiadores Nv 10+ ✓'
    : `Elige ${3-ms.length} más (Nv 10+). Solo cuentan gladiadores reales.`;
}
// Marcador del escuadrón durante un duelo con entrada (datos de
// `squad` en el estado del duelo que manda el servidor).
function renderSquadScore(squad){
  const el=document.getElementById('squad-score'); if(!el) return;
  if(!squad){ el.classList.add('hidden'); el.textContent=''; return; }
  const pw=squad.player_bouts_won ?? 0, rw=squad.rival_bouts_won ?? 0;
  const idx=Math.min((squad.bout_index ?? 0)+1, 3);
  const bouts=(squad.bouts||[]).map(b=>b.result==='p1'?'✓':b.result==='p2'?'✗':'=').join(' ');
  el.classList.remove('hidden');
  el.textContent=`🏟 Escuadrón: tú ${pw} – ${rw} rival · Combate ${idx} de 3${bouts?' · '+bouts:''}`;
}
let battleState = null;
let battleTimer = null;
// La recompensa de una batalla se aplica UNA sola vez (ver showBattleResult).
let battleResultApplied = false;
let appliedBattle = {tick:0, xpGained:0, levelMsg:''};
let selectedP2PNFT = null;

// =============================================
// ENERGÍA (batallas)
// =============================================
// Tope 10, 1 por batalla, regenera 1 cada 30 min. Con sesión, manda el
// servidor (/api/auth/me y la respuesta de /fight). Como invitado
// (demo local), la misma regla vive en localStorage.
const ENERGY_MAX = 10, ENERGY_REGEN_MS = 30*60*1000;
let energyState = {energy: ENERGY_MAX, nextInMin: 0};
let starterPackClaimed = false; // Paquete Recluta: 1 por cuenta (lo dice el servidor, en /api/auth/me)
function ccEsPruebaDefinitiva(){ return /[?&]prueba=definitiva(?:&|$)/.test(location.search); }
function guestEnergyState(){
  if(ccEsPruebaDefinitiva()){ localStorage.setItem('cc_energy',String(ENERGY_MAX)); localStorage.setItem('cc_energy_ts',String(Date.now())); return {energy:ENERGY_MAX,nextInMin:0}; }
  let e=parseInt(localStorage.getItem('cc_energy')||String(ENERGY_MAX),10);
  let ts=parseInt(localStorage.getItem('cc_energy_ts')||String(Date.now()),10);
  const now=Date.now();
  if(e>=ENERGY_MAX) return {energy:ENERGY_MAX,nextInMin:0};
  const gained=Math.floor((now-ts)/ENERGY_REGEN_MS);
  e=Math.min(ENERGY_MAX,e+gained);
  ts = e>=ENERGY_MAX ? now : ts+gained*ENERGY_REGEN_MS;
  localStorage.setItem('cc_energy',String(e));
  localStorage.setItem('cc_energy_ts',String(ts));
  const nextInMin = e>=ENERGY_MAX ? 0 : Math.ceil((ENERGY_REGEN_MS-((now-ts)%ENERGY_REGEN_MS))/60000);
  return {energy:e,nextInMin};
}
function guestConsumeEnergy(){
  if(ccEsPruebaDefinitiva()) return {energy:ENERGY_MAX,nextInMin:0}; // prueba: no gasta
  const s=guestEnergyState();
  if(s.energy<1) return s;
  const wasFull = s.energy>=ENERGY_MAX;
  localStorage.setItem('cc_energy',String(s.energy-1));
  if(wasFull) localStorage.setItem('cc_energy_ts',String(Date.now()));
  // BUG que dejaba la cabecera en "+1 en 0 min": al gastar desde lleno
  // se devolvía nextInMin del estado PREVIO (0, porque estaba lleno).
  // Al gastar desde lleno la próxima energía llega en 30 min.
  return {energy:s.energy-1,nextInMin: wasFull ? 30 : s.nextInMin};
}
function energyText(){
  // nextInMin nunca puede ser 0 con energía < MAX: 0 significa que la
  // próxima energía ya llegó (y entonces energy debería ser mayor).
  const m = energyState.energy<ENERGY_MAX ? Math.max(1, energyState.nextInMin||0) : 0;
  return energyState.energy<ENERGY_MAX
    ? `⚡ ${energyState.energy}/${ENERGY_MAX} · +1 en ${m} min`
    : `⚡ ${energyState.energy}/${ENERGY_MAX}`;
}
// Cuenta atrás de energía en pantalla: el servidor solo da los minutos
// restantes y el estado local solo se recalcularía al re-renderizar.
// Sin este temporizador la cabecera se quedaba congelada en
// "+1 en 0 min" aunque la energía ya se estuviera regenerando.
// Cada 30 s descuenta los minutos; al llegar a 0 vuelve a pedir el
// perfil al servidor (con sesión) o recalcula el estado local (invitado).
let energyNextAt = 0; // ms epoch de la próxima energía (con sesión)
let energyTickerStarted = false;
function setEnergyFromServer(energy, nextInMin){
  energyState={energy, nextInMin: nextInMin||0};
  energyNextAt = (energy<ENERGY_MAX && nextInMin>0) ? Date.now()+nextInMin*60000 : 0;
}
function tickEnergy(){
  if(!apiToken){
    const s=guestEnergyState();
    const changed = s.energy!==energyState.energy;
    energyState=s;
    updateHeader(); updateFightButton();
    if(changed && typeof renderArenaSelect==='function' && !document.getElementById('view-arena')?.classList.contains('hidden')) renderArenaSelect();
    return;
  }
  if(energyState.energy<ENERGY_MAX){
    const left = energyNextAt ? Math.ceil((energyNextAt-Date.now())/60000) : energyState.nextInMin;
    if(left<=0){ syncProfileFromServer(); return; }
    energyState.nextInMin=left;
    updateHeader(); updateFightButton();
  }
}
function startEnergyTicker(){
  if(energyTickerStarted) return; energyTickerStarted=true;
  setInterval(tickEnergy, 30000);
}
// Sincroniza el perfil real desde el servidor: $TICK, USDT, trofeos,
// victorias y energía. Se usa al entrar y tras cada batalla, forja o
// operación de mercado real. Es la única fuente de saldos con sesión:
// sin ella la cabecera seguiría mostrando los 500 USDT de demo.
async function syncProfileFromServer(){
  if(!apiToken) return;
  try {
    const u=await apiFetch('/api/auth/me');
    PLAYER.tick=u.tick_balance; PLAYER.usdt=u.usdt_balance; PLAYER.trophies=u.trophies;
    PLAYER.wins=u.wins; PLAYER.losses=u.losses;
    // Economía v2: dos $TICK (con/sin candado), tope de farmeo del
    // día, mejor caja, reclutas gratis. tick_bought=tick_unlocked y
    // tick_earned=tick_locked se conservan como alias. Ya no se usa
    // earned_daily_remaining (el retiro ya no tiene tope diario).
    PLAYER.tickBought=u.tick_bought ?? u.tick_unlocked ?? 0;
    PLAYER.tickEarned=u.tick_earned ?? u.tick_locked ?? 0;
    PLAYER.tickLocked=u.tick_locked ?? u.tick_earned ?? 0;
    PLAYER.tickUnlocked=u.tick_unlocked ?? u.tick_bought ?? 0;
    PLAYER.bestBoxTier=u.best_box_tier ?? null;
    PLAYER.farmCapToday=u.farm_cap_today ?? 0;
    PLAYER.farmEarnedToday=u.farm_earned_today ?? 0;
    PLAYER.hasBox=('has_box' in u) ? !!u.has_box : null;
    PLAYER.freeRecruitsEligible=('free_recruits_eligible' in u) ? !!u.free_recruits_eligible : null;
    PLAYER.freeRecruitsClaimed=('free_recruits_claimed' in u) ? !!u.free_recruits_claimed : false;
    PLAYER.windowRemaining=u.window_remaining;
    if(typeof u.energy==='number') setEnergyFromServer(u.energy, u.energy_next_in_min||0);
    starterPackClaimed=!!u.starter_pack_claimed;
    if(typeof updateReclutaButton==='function')updateReclutaButton();
    updateHeader(); updateFightButton();
    refreshServerMissions(); // misiones reales: progreso/reclamo del servidor
  } catch(e) { /* sin conexión: se queda el estado local */ }
}
function updateFightButton(){
  const btn=document.getElementById('arena-fight-btn');
  if(!btn) return;
  const noEnergy = energyState.energy<1;
  // Duelo con entrada: además de energía, hacen falta 10 $TICK y un
  // escuadrón de 3 gladiadores reales Nv 10+.
  const noTick = battleMode==='paid' && apiToken && PLAYER.tick<10;
  const noSquad = battleMode==='paid' && apiToken && !squadReady();
  const canFight = (battleMode==='paid' && apiToken)
    ? squadReady() && !noEnergy && !noTick
    : !!selectedFighter && !noEnergy && !noTick;
  btn.disabled=!canFight;
  btn.classList.toggle('opacity-40',!canFight);
  btn.classList.toggle('cursor-not-allowed',!canFight);
  btn.textContent = noEnergy
    ? 'SIN ENERGÍA · PRÓXIMA EN '+Math.max(1,energyState.nextInMin||0)+' MIN'
    : battleMode==='paid' && noSquad ? 'ELIGE TU ESCUADRÓN (3 · NV 10+)'
    : noTick ? 'FALTAN $TICK · NECESITAS 10 PARA LA ENTRADA'
    : battleMode==='paid' ? 'DUELO CON ENTRADA (10 $TICK) · ESCUADRÓN'
    : battleMode==='duel' ? 'INICIAR DUELO'
    : battleMode==='free' ? 'PELEAR LIBRE' : 'BUSCAR OPONENTE';
  const eEl=document.getElementById('arena-energy');
  if(eEl) eEl.textContent = energyState.energy<ENERGY_MAX
    ? `⚡ Energía: ${energyState.energy}/${ENERGY_MAX} · +1 en ${Math.max(1,energyState.nextInMin||0)} min`
    : `⚡ Energía: ${energyState.energy}/${ENERGY_MAX} (llena)`;
}

// Mercado P2P
let playerListings = []; // {id, nft, price}
let p2pListings = generateSimulatedListings();
// Con sesión: anuncios REALES del servidor (GET /api/market/listings).
// Sin sesión se usan los simulados de arriba, marcados como demo.
// El servidor es la verdad: precio, vendedor y gladiador vienen de
// la BD; el frontend solo los muestra y llama a comprar/publicar.
let realListings = []; // {id: listing_id, seller, price, nft: local}
function listingToLocal(doc){
  const nft=apiGladiatorToLocal(doc.nft_snapshot||{});
  nft.id=nextId++;
  return {id:doc.listing_id, seller:doc.seller_wallet, price:doc.price_usdt, nft};
}
async function loadRealListings(){
  if(!apiToken){ realListings=[]; return []; }
  try{
    const docs=await apiFetch('/api/market/listings');
    realListings=(docs||[]).map(listingToLocal);
  }catch(e){ realListings=[]; }
  return realListings;
}
function isMyListing(l){ return !!(apiToken && apiWallet && (l.seller||'').toLowerCase()===apiWallet.toLowerCase()); }

function generateSimulatedListings() {
  const sellers = ['DarkOrco_88','CryptoWarrior','NightElf_Sol','GoblinKing','ForgedOne'];
  const r = [];
  for(let i=0;i<8;i++){
    const race=RACES[Math.floor(Math.random()*RACES.length)];
    const lineage=LINEAGE_KEYS[Math.floor(Math.random()*LINEAGE_KEYS.length)];
    const rar=RARITY_ORDER[Math.floor(Math.random()*4)];
    const lvl=1; // Invitado: todos los personajes demo en nivel 1.
    const basePrice={Cobre:1.5,Bronce:3.5,Plata:8,Oro:20,Diamante:55,Legendario:150}[rar]||2;
    const price=+(basePrice*(0.8+Math.random()*0.8)).toFixed(2);
    r.push({id:'sim'+i,seller:sellers[Math.floor(Math.random()*sellers.length)],
      nft:{id:'sim'+i,race,lineage,rarity:rar,level:lvl,xp:0,rebirths:0,baseHp:500,baseAtq:95,baseDef:45,baseVel:30},price});
  }
  return r;
}

