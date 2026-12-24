// =============================================
// NFT CARD
// =============================================
function nftCard(nft, opts={}) {
  const lg = LINEAGES[nft.lineage]||LINEAGES.BTC;
  const rr = RARITIES[nft.rarity]||RARITIES.Cobre;
  const img = raceImg(nft.race);
  const isLegLine = nft.lineage==='BTC'||nft.lineage==='ETH';
  const onclick = opts.onclick ? `onclick="${opts.onclick}"` : '';
  const s = getStats(nft);
  const xpPct = nft.level>=MAX_LEVEL ? 100 : Math.round(nft.xp/xpToNextLevel(nft.level)*100);
  return `
    <div ${onclick} class="bg-panel border-2 rarity-${nft.rarity} rounded-xl overflow-hidden cursor-pointer hover:scale-[1.03] transition-transform ${opts.extraClass||''}">
      <div class="relative">
        <video class="nft-img cc-card-video" src="assets-3d/card-idle/${raceVideo(nft.race)}.mp4" muted autoplay loop playsinline preload="metadata" onerror="this.remove()"></video>
        <img src="${img}" class="nft-img" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 fill=%22%231E2329%22/><text y=%2250%25%22 x=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-size=%2228%22>⚔️</text></svg>'"/>
        <div class="absolute top-1 left-1 z-10 rounded px-1.5 py-0.5 text-[8px] font-mono font-bold cc-card-chip cc-card-chip-l ${isLegLine?'lineage-leg':''}" style="background:#0B0E11CC;color:${isLegLine?'#FFD700':lg.color}">${nft.lineage}${isLegLine?' ★':''}</div>
        <div class="absolute top-1 right-1 z-10 rounded px-1.5 py-0.5 text-[8px] font-mono font-bold cc-card-chip cc-card-chip-r" style="background:#0B0E11CC;color:${rr.color}">Lv${nft.level}</div>
        ${nft.rebirths?`<div class="absolute bottom-1 left-1 z-10 bg-purple-900/80 text-purple-300 text-[7px] font-bold px-1 rounded">🔄×${nft.rebirths}</div>`:''}
        ${nft.is_listed?'<div class="absolute top-8 left-1 z-10 bg-tick text-black text-[7px] font-bold px-1 rounded">EN VENTA</div>':''}
        ${nft.level>=25?'<div class="absolute bottom-1 right-1 z-10 bg-bull text-black text-[7px] font-bold px-1 rounded">Nv25+ ✓</div>':''}
      </div>
      <div class="p-2 cc-card-body">
        <div class="mb-1">
          <p class="text-[11px] font-bold text-white truncate leading-tight">${escHtml(gladiatorName(nft))}</p>
          <p class="text-[8px] font-mono font-bold leading-tight" style="color:${rr.color}">${nft.race} · ${nft.rarity.toUpperCase()}</p>
        </div>
        ${opts.foot||''}
        <div class="xp-bar mb-1.5"><div class="xp-fill" style="width:${xpPct}%"></div></div>
        <div class="space-y-0.5">
          <div class="flex justify-between text-[9px]"><span class="text-bull">HP</span><span class="font-mono">${s.hp.toLocaleString()}</span></div>
          <div class="flex justify-between text-[9px]"><span class="text-bear">ATQ</span><span class="font-mono">${s.atq.toLocaleString()}</span></div>
          ${nft.level>=10?`<div class="flex justify-between text-[9px]"><span class="text-bull">DEF</span><span class="font-mono">${s.def.toLocaleString()}</span></div>`:''}
          ${nft.level>=25?`<div class="flex justify-between text-[9px]"><span class="text-tick">VEL</span><span class="font-mono">${s.vel.toLocaleString()}</span></div>`:''}
        </div>
        <details class="mt-1.5" onclick="event.stopPropagation()">
          <summary class="text-[8px] text-muted cursor-pointer select-none">Ver los 15 stats</summary>
          <div class="grid grid-cols-2 gap-x-2 mt-1">${statRowsHtml(nft)}</div>
        </details>
      </div>
    </div>`;
}

// =============================================
// NAVEGACIÓN
// =============================================
function showView(id) {
  if(ccIrA(id))return; // otra pagina: navegar, no mostrar aqui
  ['view-login','view-lobby','view-barracks','view-forge','view-arena','view-market','view-inventory','view-fight3d'].forEach(v=>{
    document.getElementById(v)?.classList.add('hidden');
  });
  document.getElementById(id)?.classList.remove('hidden');
  document.querySelectorAll('.nav-item').forEach(n=>n.style.color='');
  const map={'view-lobby':'nav-lobby','view-barracks':'nav-barracks','view-forge':'nav-forge','view-arena':'nav-arena','view-market':'nav-market','view-inventory':'nav-inventory'};
  if(map[id]) document.getElementById(map[id]).style.color='#00C853';
  // El círculo de ARENA solo se ilumina cuando la Arena es la vista
  // actual: antes llevaba border-bull/arena-glow fijos en el HTML y
  // showView saltaba la arena, así que ARENA siempre parecía activa.
  const circle=document.getElementById('nav-arena-circle');
  if(circle){
    circle.classList.toggle('border-bull', id==='view-arena');
    circle.classList.toggle('arena-glow', id==='view-arena');
    circle.classList.toggle('border-gray-700', id!=='view-arena');
  }
  // El filtro de Barracas no persiste de forma confusa: al salir de la
  // vista se limpia, así al volver se ven todos los gladiadores.
  if(id!=='view-barracks' && currentRarityFilter!=='all' && typeof filterRarity==='function') filterRarity('all');
  if(id==='view-barracks' && typeof renderBarracks==='function') renderBarracks();
  if(id==='view-lobby' && typeof renderLobby==='function')    renderLobby();
  if(id==='view-arena' && typeof renderArenaSelect==='function')    renderArenaSelect();
  if(id==='view-forge' && typeof resetAllForge==='function')    resetAllForge();
  if(id==='view-market' && typeof renderMarket==='function')   renderMarket();
  if(id==='view-inventory'){if(typeof invInit==='function')invInit();} else if(typeof invStop==='function')invStop();
  // Al entrar a la pelea 3D, subir arriba del todo: si la página
  // venía bajada (p. ej. desde la Arena), las barras de vida
  // quedaban cortadas por la cabecera, como en la captura de Yordi.
  if(id==='view-fight3d') { window.scrollTo(0, 0); if(typeof f3dInit==='function')f3dInit(); } else if(typeof f3dStop==='function')f3dStop();
}

// =============================================
// LOGIN
// =============================================
// Login real con MetaMask: pide nonce, firma los datos tipados EIP-712
// (eth_signTypedData_v4: dominio CandleClash + Polygon 137 + uri) y hace
// login en el backend; el JWT queda guardado en localStorage.
// Sin MetaMask (o si el login falla), entra como invitado (simulado).
async function connectWallet() {
  if(sessionRestored && apiToken) { enterApp(); return; }
  if(window.ethereum) {
    // El servidor gratis tarda ~50 s en despertar tras estar inactivo:
    // se muestra que está conectando para que no parezca congelado.
    const btn=document.getElementById('btn-connect');
    if(btn){btn.disabled=true;btn.textContent='⏳ CONECTANDO…';}
    try {
      const accounts = await window.ethereum.request({method:'eth_requestAccounts'});
      const wallet = accounts[0].toLowerCase();
      // La firma EIP-712 exige Polygon (chainId 137): si MetaMask está
      // en otra red (p. ej. Ethereum 0x1), rechaza la firma con
      // "active chainId is different than the one provided". Se pide
      // el cambio de red ANTES de firmar; si Polygon no está agregada
      // (error 4902), se agrega y luego se cambia.
      const POLYGON_CHAIN_ID = '0x89';
      try {
        const currentChain = await window.ethereum.request({method:'eth_chainId'});
        if(currentChain !== POLYGON_CHAIN_ID) {
          try {
            await window.ethereum.request({method:'wallet_switchEthereumChain', params:[{chainId: POLYGON_CHAIN_ID}]});
          } catch(switchErr) {
            if(switchErr && switchErr.code === 4902) {
              await window.ethereum.request({method:'wallet_addEthereumChain', params:[{chainId: POLYGON_CHAIN_ID, chainName:'Polygon Mainnet', nativeCurrency:{name:'MATIC', symbol:'MATIC', decimals:18}, rpcUrls:['https://polygon-rpc.com'], blockExplorerUrls:['https://polygonscan.com']}]});
            } else throw switchErr;
          }
        }
      } catch(chainErr) {
        if(chainErr && chainErr.code === 4001) throw new Error('Cambia tu MetaMask a la red Polygon para entrar');
        throw chainErr;
      }
      const {nonce, typedData} = await apiFetch('/api/auth/nonce/'+wallet);
      // (Arreglo auditoría frontend 2026-11-29: no firmar a ciegas.
      // El servidor debe pedir exactamente el dominio, la cadena y la
      // uri del juego; si algo no cuadra, es una API impostora.)
      if(!typedData || typedData.domain?.name !== 'CandleClash' || typedData.domain?.chainId !== 137 || typedData.message?.uri !== 'https://candleclash.vercel.app')
        throw new Error('Datos de login inesperados, no se firmó nada');
      const signature = await window.ethereum.request({method:'eth_signTypedData_v4', params:[wallet, JSON.stringify(typedData)]});
      const {access_token} = await apiFetch('/api/auth/login', {method:'POST',
        body: JSON.stringify({wallet_address: wallet, signature, nonce})});
      apiToken = access_token; apiWallet = wallet;
      localStorage.setItem('cc_token', apiToken);
      localStorage.setItem('cc_wallet', apiWallet);
      await loadMyGladiators();
      enterApp();
      if(btn){btn.disabled=false;btn.textContent='🦊 CONECTAR WALLET';}
      return;
    } catch(e) {
      // Sin media sesión: si el login o la carga de gladiadores falla,
      // se entra como invitado de verdad (antes quedaba el token puesto
      // con el inventario de demostración, y las batallas no gastaban energía).
      apiToken=null; apiWallet=null; sessionRestored=false;
      localStorage.removeItem('cc_token'); localStorage.removeItem('cc_wallet');
      alert('No se pudo conectar con MetaMask ('+e.message+'). Entras como invitado.');
      if(btn){btn.disabled=false;btn.textContent='🦊 CONECTAR WALLET';}
    }
  } else {
    alert('MetaMask no detectado. Entras como invitado (modo simulado).');
  }
  enterApp();
}
function connectGuest() {
  apiToken = null; apiWallet = null; sessionRestored = false;
  localStorage.removeItem('cc_token'); localStorage.removeItem('cc_wallet');
  enterApp();
}
function enterApp() {
  try{sessionStorage.setItem('cc_dentro','1');}catch(e){}
  if(ccRutaActual()==='/login'){ccGuardarEstado();location.assign('/lobby');return;}
  document.getElementById('app-header')?.classList.remove('hidden');
  document.getElementById('app-nav')?.classList.remove('hidden');
  if(apiToken) syncProfileFromServer(); // energía real del servidor
  else energyState=guestEnergyState();  // invitado: energía local
  updateHeader();
  showView('view-lobby');
}
function updateHeader() {
  const _t=document.getElementById('hdr-tick'); if(!_t)return;
  _t.textContent    = PLAYER.tick.toLocaleString()+' $TICK';
  document.getElementById('hdr-usdt').textContent    = PLAYER.usdt.toLocaleString()+' USDT';
  document.getElementById('hdr-trophies').textContent= '🏆 '+PLAYER.trophies.toLocaleString();
  const eEl=document.getElementById('hdr-energy');
  if(eEl) eEl.textContent=energyText();
  document.getElementById('hdr-avatar-img').src = raceImg(inventory[0]?.race||'Humano');
  const nameEl = document.getElementById('lobby-player-name');
  if(nameEl) nameEl.textContent = apiWallet ? apiWallet.slice(0,6)+'…'+apiWallet.slice(-4) : 'Jugador_001';
}
// El botón "Billetera" de la cabecera no hacía nada: ahora abre un
// resumen con la dirección (con sesión), los saldos y la energía.
function openWallet(){
  const el=document.getElementById('wallet-content'); if(!el) return;
  const addr = apiWallet || null;
  el.innerHTML=`
    <p class="text-tick font-bold text-center mb-1">👛 MI BILLETERA</p>
    ${addr
      ? `<div class="flex justify-between text-xs"><span class="text-muted">Dirección</span><span class="font-mono">${addr.slice(0,6)}…${addr.slice(-4)}</span></div>
         <button onclick="copyWallet()" class="w-full bg-panel border border-gray-700 text-white font-bold py-2 rounded-lg text-xs">📋 COPIAR DIRECCIÓN COMPLETA</button>
         <button onclick="logout()" class="w-full bg-panel border border-red-800 text-red-300 font-bold py-2 rounded-lg text-xs">🚪 CERRAR SESIÓN</button>`
      : `<p class="text-xs text-yellow-300 text-center">Modo invitado (demo): sin wallet conectada.<br>Tu progreso no se guarda.</p>`}
    <div class="flex justify-between text-xs"><span class="text-muted">$TICK</span><span class="text-tick font-mono font-bold">${PLAYER.tick.toLocaleString()}</span></div>
    <div class="flex justify-between text-xs"><span class="text-muted">🔒 con candado</span><span class="text-tick font-mono">${(PLAYER.tickLocked||0).toLocaleString()}</span></div>
    <div class="flex justify-between text-xs"><span class="text-muted">🔓 sin candado</span><span class="text-tick font-mono">${(PLAYER.tickUnlocked||0).toLocaleString()}</span></div>
    <div class="flex justify-between text-xs"><span class="text-muted">Farmeo hoy</span><span class="font-mono">${PLAYER.farmEarnedToday||0}/${PLAYER.farmCapToday||0} · ${boxTierLabel(PLAYER.bestBoxTier)}</span></div>
    <div class="flex justify-between text-xs"><span class="text-muted">USDT</span><span class="text-bull font-mono font-bold">${PLAYER.usdt.toLocaleString()}</span></div>
    <div class="flex justify-between text-xs"><span class="text-muted">Trofeos</span><span class="font-mono">🏆 ${PLAYER.trophies.toLocaleString()}</span></div>
    <div class="flex justify-between text-xs"><span class="text-muted">Energía</span><span class="font-mono">${energyText()}</span></div>
    <div class="flex justify-between text-xs"><span class="text-muted">Gladiadores</span><span class="font-mono">${inventory.length} (${apiToken?inventory.filter(n=>n.fromApi).length+' reales':'demo'})</span></div>
    ${addr?'':'<p class="text-[10px] text-muted text-center">Conecta tu wallet con MetaMask para jugar con gladiadores reales.</p>'}`;
  openModal('modal-wallet');
}
function copyWallet(){
  if(!apiWallet) return;
  if(navigator.clipboard?.writeText){ navigator.clipboard.writeText(apiWallet).then(()=>alert('Dirección copiada.')).catch(()=>alert(apiWallet)); }
  else alert(apiWallet);
}
// (Arreglo auditoría frontend 2026-11-29: antes no había forma de
// cerrar sesión; el JWT quedaba en localStorage hasta caducar.)
function logout(){
  apiToken=null; apiWallet=null; sessionRestored=false; ccSaliendo=true;
  localStorage.removeItem('cc_token'); localStorage.removeItem('cc_wallet');
  try{sessionStorage.removeItem('cc_dentro');
      sessionStorage.removeItem('cc_estado_ruta');}catch(e){}
  location.assign('/login');
}

// =============================================
// MISIONES DIARIAS
// =============================================
// CON SESIÓN las misiones son REALES: el progreso y el reclamo
// viven en el servidor (GET /api/missions/status, POST
// /api/missions/claim) y el premio es SOLO EXPERIENCIA (reward_xp),
// nunca $TICK. Al reclamar se puede elegir a qué gladiador va el XP;
// si no se elige, el servidor lo asigna al de menor nivel. Las cajas
// ya son reales, así que su progreso también lo verifica el servidor.
// Sin sesión (invitado) el flujo local de siempre queda intacto, con
// su aviso de demo (el XP va al gladiador elegido o al primero).
// El día es UTC, como en el servidor.
const MISSIONS = [
  {key:'battles', target:3, reward_xp:120, label:'Ganar 3 batallas'},
  {key:'boxes',   target:1, reward_xp:40,  label:'Abrir 1 caja'},
  {key:'forge',   target:1, reward_xp:80, label:'Usar la Forja'},
];
let missionState = {date:'', battles:0, boxes:0, forge:0, done:{}};
let serverMissions = {}; // key -> {progress, completed, claimed, ...}
async function refreshServerMissions(){
  if(!apiToken) return;
  try{
    const res=await apiFetch('/api/missions/status');
    serverMissions={};
    (res.missions||[]).forEach(m=>{ serverMissions[m.mission_id]=m; });
  }catch(e){ /* sin conexión: se queda el estado anterior */ }
  renderMissions();
}
function refreshMissions(){
  if(apiToken) refreshServerMissions();
  else { loadMissions(); renderMissions(); }
}
// Reclamo de misión (XP): si el usuario tiene gladiadores reales,
// primero elige a cuál va el XP; si no tiene, el servidor asigna.
let pendingMissionKey=null;
async function claimMission(key){
  if(!apiToken) return;
  const m=MISSIONS.find(x=>x.key===key); if(!m) return;
  const s=serverMissions[key];
  const rewardXp=(s&&typeof s.reward_xp==='number')?s.reward_xp:m.reward_xp;
  const realGlads=inventory.filter(n=>n.fromApi);
  if(realGlads.length===0){ doClaimMission(key,null); return; }
  pendingMissionKey=key;
  const label=document.getElementById('mission-xp-label');
  if(label) label.textContent=`${m.label} · +${rewardXp} XP`;
  const sel=document.getElementById('mission-xp-select');
  if(sel){
    const sorted=[...realGlads].sort((a,b)=>a.level-b.level);
    sel.innerHTML='<option value="">Automático (el de menor nivel)</option>'
      +sorted.map(n=>`<option value="${escHtml(n.token_id||'')}">${escHtml(gladiatorName(n))} · Lv${n.level}</option>`).join('');
  }
  openModal('modal-mission-xp');
}
async function confirmClaimMission(){
  const key=pendingMissionKey; pendingMissionKey=null;
  closeModal('modal-mission-xp');
  if(!key) return;
  const sel=document.getElementById('mission-xp-select');
  await doClaimMission(key, sel&&sel.value?sel.value:null);
}
async function doClaimMission(key, gladiatorId){
  const m=MISSIONS.find(x=>x.key===key); if(!m) return;
  try{
    const body={mission_id:key};
    if(gladiatorId) body.gladiator_id=gladiatorId;
    const res=await apiFetch('/api/missions/claim',{method:'POST',
      body:JSON.stringify(body)});
    await syncProfileFromServer(); // el XP ya está en el servidor
    await refreshServerMissions();
    if(res.gladiator_id) await loadMyGladiators();
    const xp=res.xp_awarded ?? 0;
    let dest='';
    if(res.gladiator_id){
      const g=inventory.find(n=>n.token_id===res.gladiator_id);
      dest=g?` para ${gladiatorName(g)} (Lv${res.gladiator_level ?? g.level} · ${res.gladiator_xp ?? g.xp} XP)`:'';
    }
    alert(`🎯 ¡Misión completada: ${m.label}!\n+${xp} XP${dest}`);
  }catch(e){
    alert('No se pudo reclamar: '+e.message);
    refreshServerMissions();
  }
}
function loadMissions(){
  try {
    const saved = JSON.parse(localStorage.getItem('cc_missions')||'null');
    const today = new Date().toISOString().slice(0,10);
    if(saved && saved.date===today){ missionState=saved; return; }
  } catch(e) {}
  missionState={date:new Date().toISOString().slice(0,10), battles:0, boxes:0, forge:0, done:{}};
  localStorage.setItem('cc_missions', JSON.stringify(missionState));
}
function saveMissions(){ localStorage.setItem('cc_missions', JSON.stringify(missionState)); }
function renderMissions(){
  if(!missionState.date) loadMissions();
  MISSIONS.forEach((m,i)=>{
    const n=i+1;
    let val, claimed, completed, target=m.target, rewardXp=m.reward_xp;
    if(apiToken){
      const s=serverMissions[m.key];
      claimed=!!(s&&s.claimed);
      // El servidor es la verdad: progreso, objetivo y premio en XP.
      target=(s&&s.target)||m.target;
      val=Math.min((s&&s.progress)||0, target);
      completed=!!(s&&s.completed);
      if(s&&typeof s.reward_xp==='number') rewardXp=s.reward_xp;
    } else {
      val=Math.min(missionState[m.key]||0, m.target);
      claimed=!!missionState.done[m.key];
      completed=claimed;
    }
    const bar=document.getElementById('m'+n+'-bar');
    if(bar) bar.style.width=Math.round(val/target*100)+'%';
    const rw=document.getElementById('m'+n+'-reward');
    if(rw) rw.textContent='+'+rewardXp+' XP';
    const cnt=document.getElementById('m'+n+'-count');
    if(!cnt) return;
    if(claimed){
      cnt.textContent='✓ Completada';
      cnt.onclick=null; cnt.style.cursor='';
      cnt.classList.remove('text-tick','font-bold');
      cnt.classList.add('text-muted');
    } else if(completed){ // lista para reclamar en el servidor
      cnt.textContent='🎯 RECLAMAR +'+rewardXp+' XP';
      cnt.onclick=()=>claimMission(m.key);
      cnt.style.cursor='pointer';
      cnt.classList.remove('text-muted');
      cnt.classList.add('text-tick','font-bold');
    } else {
      cnt.textContent=val+'/'+target;
      cnt.onclick=null; cnt.style.cursor='';
      cnt.classList.remove('text-tick','font-bold');
      cnt.classList.add('text-muted');
    }
  });
}
async function bumpMission(key){
  const m=MISSIONS.find(x=>x.key===key); if(!m) return;
  // CON SESIÓN: el premio es XP del servidor; aquí solo se actualiza
  // el progreso y se avisa de que la misión está lista para reclamar.
  // Nunca se suma $TICK local: las misiones ya no dan $TICK.
  if(apiToken){
    await refreshServerMissions();
    const s=serverMissions[key];
    if(s && s.completed && !s.claimed)
      alert(`🎯 ¡Misión completada: ${m.label}!\nToca "RECLAMAR +${(typeof s.reward_xp==='number'?s.reward_xp:m.reward_xp)} XP" en el Lobby (Misiones).`);
    return;
  }
  // DEMO sin sesión: como antes, en local, pero el premio es XP
  // (va al gladiador elegido o al primero), nunca $TICK.
  if(missionState.done[key]) return;
  missionState[key]=Math.min((missionState[key]||0)+1, m.target);
  if(missionState[key]>=m.target){
    missionState.done[key]=true;
    const target=selectedFighter||inventory[0];
    let lvlMsg='';
    if(target){ const gained=addXP(target,m.reward_xp); if(gained>0) lvlMsg=` · ${gladiatorName(target)} subió al Lv${target.level} 🎉`; }
    updateHeader();
    alert(`🎯 ¡Misión completada: ${m.label}!\n+${m.reward_xp} XP${target?` para ${gladiatorName(target)}`:''}${lvlMsg}`);
  }
  saveMissions(); renderMissions();
}
// Gran Torneo: "LVL25+" sin explicación. El botón explica por qué
// está bloqueado y qué falta (un gladiador en Nivel 25 o más).
function renderTournaments(){
  const btn=document.getElementById('gran-torneo-btn');
  const note=document.getElementById('gran-torneo-note');
  if(!btn) return;
  const maxLv=inventory.length?Math.max(...inventory.map(n=>n.level)):0;
  const has25=inventory.some(n=>n.level>=25);
  if(has25){
    btn.textContent='⏳ PRÓXIMAMENTE';
    if(note) note.textContent='Tienes un gladiador en Nivel 25 o más ✓ — el torneo se activa pronto.';
  } else {
    btn.textContent='🔒 BLOQUEADO';
    if(note) note.textContent=`Se desbloquea al tener un gladiador en Nivel 25 o más. Tu máximo ahora es Lv${maxLv}.`;
  }
}
function explainGranTorneo(){
  const maxLv=inventory.length?Math.max(...inventory.map(n=>n.level)):0;
  const has25=inventory.some(n=>n.level>=25);
  alert(has25
    ? '🏆 Gran Torneo Semanal.\nAún no está activo: el premio se anunciará cuando se abra la inscripción.'
    : `🏆 Gran Torneo Semanal.\nEstá bloqueado porque necesitas un gladiador en Nivel 25 o más.\nTu máximo ahora es Lv${maxLv}.`);
}

