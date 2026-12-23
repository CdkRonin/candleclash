// =============================================
// MERCADO
// =============================================
function renderMarket() {
  if(apiToken){ syncProfileFromServer(); loadRealListings().then(renderP2PListings); }
  loadBoxes(); loadTreasury();
  renderTickDisplay(); renderP2PListings(); updateReclutaButton();
}
function switchMarketTab(tab) {
  ['shop','p2p','tick'].forEach(t=>{
    document.getElementById('mkt-panel-'+t)?.classList.add('hidden');
    const b=document.getElementById('mkt-tab-'+t);
    if(b){b.classList.remove('tab-active-bull');b.classList.add('text-muted');}
  });
  document.getElementById('mkt-panel-'+tab)?.classList.remove('hidden');
  const ab=document.getElementById('mkt-tab-'+tab);
  if(ab){ab.classList.add('tab-active-bull');ab.classList.remove('text-muted');}
  if(tab==='tick'){ if(apiToken) syncProfileFromServer(); renderTickDisplay(); loadTreasury(); }
  if(tab==='shop'){ loadBoxes(); }
  if(tab==='p2p'){ if(apiToken) loadRealListings().then(renderP2PListings); else renderP2PListings(); }
}

// Tienda — Cajas REALES (economía v2)
// GET /api/market/boxes → lista con precio en $TICK y contenido;
// POST /api/market/boxes/buy {box_id} → gladiadores reales + saldos.
// El Paquete Recluta sigue aparte (POST /api/market/packs/recluta,
// 1 por cuenta; ver claimStarterPack). Sin sesión, la lista del
// modelo v2 se muestra en demo y comprar pide conectar la wallet;
// openPackModal queda solo para el demo local de invitado.
// Lista de respaldo (modelo v2 aprobado): solo si el servidor aún no
// sirve la lista; la compra siempre va al servidor.
const BOXES_FALLBACK = [
  {box_id:'basica', name:'Caja Básica', price_tick:40, price_usd:4, gladiators:1, legendary_guaranteed:0, legendary_lineages:[], free_recruits:false},
  {box_id:'escuadron', name:'Escuadrón', price_tick:100, price_usd:10, gladiators:5, legendary_guaranteed:0, legendary_lineages:[], free_recruits:true},
  {box_id:'batallon', name:'Batallón', price_tick:250, price_usd:25, gladiators:8, legendary_guaranteed:0, legendary_lineages:[], free_recruits:true},
  {box_id:'ballena', name:'Ballena', price_tick:500, price_usd:50, gladiators:16, legendary_guaranteed:1, legendary_lineages:[], free_recruits:true},
  {box_id:'ballena_plus', name:'Ballena+', price_tick:1000, price_usd:100, gladiators:32, legendary_guaranteed:2, legendary_lineages:['BTC','ETH'], free_recruits:true},
];
const BOX_ICONS = {basica:'📦',escuadron:'🎁',batallon:'💎',ballena:'🐋',ballena_plus:'👑'};
let boxesCache=null, boxesFromServer=false;
async function loadBoxes(){
  const listEl=document.getElementById('boxes-list'); if(!listEl) return;
  try{
    const res=await apiFetch('/api/market/boxes');
    boxesCache=res.boxes||[]; boxesFromServer=true;
  }catch(e){
    boxesCache=BOXES_FALLBACK; boxesFromServer=false;
  }
  renderBoxes();
}
function renderBoxes(){
  const listEl=document.getElementById('boxes-list'); if(!listEl) return;
  const note=document.getElementById('boxes-note');
  if(note) note.textContent = boxesFromServer ? '' : 'Lista del modelo v2 (el servidor aún no confirma los precios): la compra se cobra en el servidor.';
  listEl.innerHTML=(boxesCache||[]).map(b=>{
    const cap=BOX_FARM_CAPS[b.box_id];
    const leg=b.legendary_guaranteed>0
      ? `★ ${b.legendary_guaranteed} legendario${b.legendary_guaranteed>1?'s':''} garantizado${b.legendary_guaranteed>1?'s':''}${b.legendary_lineages&&b.legendary_lineages.length?` (${b.legendary_lineages.join(' o ')})`:''}`
      : 'Sorteo de rareza: Cobre 65% · Bronce 25% · Plata 7% · Oro 2% · Diamante 0.8% · Legendario 0.2%';
    const extras=[`${b.gladiators} gladiador${b.gladiators>1?'es':''}`, leg];
    if(b.free_recruits) extras.push('+ 2 reclutas gratis (1 vez por cuenta)');
    if(cap) extras.push(`Tope de farmeo: ${cap} $TICK/día`);
    const afford=PLAYER.tick>=(b.price_tick||0);
    return `<div class="bg-panel border border-gray-800 rounded-xl p-4">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-3"><span class="text-2xl">${BOX_ICONS[b.box_id]||'📦'}</span><div><h3 class="font-bold text-sm">${escHtml(b.name)}</h3><p class="text-xs text-muted">${escHtml(extras.join(' · '))}</p></div></div>
        <button onclick="buyBox('${b.box_id}')" class="flex-none bg-bull text-black font-bold py-2 px-4 rounded-lg text-sm ${(!apiToken||afford)?'':'opacity-40'}">${(b.price_tick||0).toLocaleString()} $TICK</button>
      </div>
      <p class="text-[10px] text-muted mt-1">≈ $${b.price_usd} · se gasta primero el $TICK con candado</p>
    </div>`;
  }).join('') || '<p class="text-xs text-muted text-center py-4">No hay cajas disponibles.</p>';
}
async function buyBox(boxId){
  const box=(boxesCache||[]).find(b=>b.box_id===boxId);
  // Sin sesión: demo local (como antes), con los precios del modelo v2.
  if(!apiToken){ openPackModal(boxId); return; }
  if(!box) return;
  if(PLAYER.tick<box.price_tick){ alert(`Te faltan ${(box.price_tick-PLAYER.tick).toLocaleString()} $TICK para la ${box.name}.`); return; }
  try{
    const res=await apiFetch('/api/market/boxes/buy',{method:'POST',body:JSON.stringify({box_id:boxId})});
    await loadMyGladiators();      // los gladiadores reales aparecen en Barracas
    await syncProfileFromServer(); // saldos y mejor caja actualizados
    const container=document.getElementById('pack-result-cards');
    container.innerHTML='';
    (res.gladiators||[]).forEach((doc,i)=>{ container.innerHTML+=packResultCard(doc,i); });
    setPackTitle('¡CAJA ABIERTA!');
    const extra=document.getElementById('pack-result-extra');
    if(extra){
      const spent=res.tick_spent||{};
      const parts=[];
      if(res.free_recruits_granted) parts.push('🎉 ¡Se te concedieron los 2 reclutas gratis! Créales en Barracas.');
      if(typeof spent.from_locked==='number' || typeof spent.from_unlocked==='number')
        parts.push(`Pagado con $TICK: ${spent.from_locked||0} con candado + ${spent.from_unlocked||0} sin candado.`);
      if(res.best_box_tier) parts.push(boxTierLabel(res.best_box_tier)+'.');
      extra.textContent=parts.join(' ');
    }
    bumpMission('boxes');
    openModal('modal-pack-result');
  }catch(e){
    alert('No se pudo comprar la caja: '+e.message);
    syncProfileFromServer();
  }
}
// Paquete Recluta — botón según el servidor (1 por cuenta, no un flag local).
function updateReclutaButton(){
  const btn=document.getElementById('recluta-btn');
  const note=document.getElementById('recluta-note');
  if(!btn) return;
  if(apiToken && starterPackClaimed){
    btn.disabled=true;
    btn.classList.add('opacity-40','cursor-not-allowed');
    btn.textContent='YA RECLAMADO · 1 POR CUENTA';
    if(note) note.textContent='Ya reclamaste tu Paquete Recluta. Los 5 NFTs están en tus Barracas.';
  } else {
    btn.disabled=false;
    btn.classList.remove('opacity-40','cursor-not-allowed');
    btn.textContent='COMPRAR · 15 USDT';
    if(note) note.textContent='1 por cuenta · los 5 NFTs son reales y aparecen en tus Barracas';
  }
}
// Tarjeta de resultado de un pack (sirve para los simulados y para los reales del servidor).
function packResultCard(nft,i){
  const rr=RARITIES[nft.rarity]||RARITIES.Cobre;
  return `<div class="text-center" style="animation:reveal .5s ${i*.1}s both">
    <div class="border-2 rounded-xl overflow-hidden w-24 h-24" style="border-color:${rr.color}">
      <img src="${raceImg(nft.race)}" class="w-full h-full object-cover"/>
    </div>
    <p class="text-[9px] font-bold mt-1" style="color:${rr.color}">${nft.rarity}</p>
    <p class="text-[8px] text-muted">${nft.race}/${nft.lineage} · Lv${nft.level||1}</p>
  </div>`;
}
// Reclamo real del Paquete Recluta en el servidor: 5 NFTs en la BD con
// sorteos reales + 100 $TICK; todos en Nivel 1. Una sola vez por cuenta.
function setPackTitle(text){ const t=document.getElementById('pack-result-title'); if(t) t.textContent=text; }
async function claimStarterPack(){
  try{
    const res=await apiFetch('/api/market/packs/recluta',{method:'POST'});
    starterPackClaimed=true;
    updateReclutaButton();
    await loadMyGladiators();      // los 5 NFTs reales aparecen en Barracas
    await syncProfileFromServer(); // +100 $TICK (y energía) actualizados
    const container=document.getElementById('pack-result-cards');
    container.innerHTML='';
    res.gladiators.forEach((doc,i)=>{ container.innerHTML+=packResultCard(doc,i); });
    setPackTitle('¡PAQUETE RECLUTA!');
    const extra=document.getElementById('pack-result-extra');
    if(extra) extra.textContent='';
    bumpMission('boxes');
    openModal('modal-pack-result');
  }catch(e){
    if(e.message.includes('Ya reclamaste')){ starterPackClaimed=true; updateReclutaButton(); }
    alert('No se pudo reclamar el Paquete Recluta: '+e.message);
  }
}
function openPackModal(type) {
  // Paquete Recluta con sesión: reclamo real en el servidor (1 por cuenta).
  if(type==='recluta' && apiToken){ claimStarterPack(); return; }
  // DEMO sin sesión: sorteo local con los números del modelo v2.
  // Con sesión ya no se llega aquí: buyBox compra en el servidor.
  const counts={basica:1,escuadron:5,batallon:8,ballena:16,ballena_plus:32,recluta:5};
  const costs={basica:4,escuadron:10,batallon:25,ballena:50,ballena_plus:100,recluta:15};
  if(PLAYER.usdt<costs[type]){alert(`Necesitas ${costs[type]} USDT`);return;}
  PLAYER.usdt-=costs[type];
  if(type==='recluta') PLAYER.tick+=100;
  const container=document.getElementById('pack-result-cards');
  container.innerHTML='';
  const extra=document.getElementById('pack-result-extra');
  if(extra) extra.textContent='Modo demo: gladiadores simulados, no se guardan en el servidor.';
  const newNFTs=[];
  for(let i=0;i<counts[type];i++){
    const nft=rollNFT(type==='batallon'&&i===0);
    // Demo: legendarios garantizados de Ballena / Ballena+.
    if(type==='ballena'&&i===0){ nft.rarity='Legendario'; }
    if(type==='ballena_plus'&&i<2){ nft.rarity='Legendario'; nft.lineage=i===0?'BTC':'ETH'; }
    inventory.push(nft); newNFTs.push(nft);
    container.innerHTML+=packResultCard(nft,i);
  }
  if(type==='recluta'&&newNFTs.length>0){
    const first=inventory.find(n=>n.id===newNFTs[0].id);
    if(first){first.level=1;first.xp=0;} // Invitado: todos nivel 1.
  }
  updateHeader();
  // El título del modal decía "¡PAQUETE ABIERTO!" para cualquier caja.
  setPackTitle(type==='recluta'?'¡PAQUETE RECLUTA!':'¡CAJA ABIERTA!');
  bumpMission('boxes');
  openModal('modal-pack-result');
}
function rollNFT(guaranteePlataPlus=false) {
  // Dos sorteos independientes: tier de linaje (qué cripto) y rareza
  // (qué tan fuerte). Antes solo salía Cobre (o Bronce con BTC/ETH) y
  // el "Épico garantizado" del Batallón pedía roll 86, que es tier
  // Común: la garantía no funcionaba. Ahora el Batallón garantiza
  // 1 NFT de rareza Plata o mejor.
  const tier=rollLineageTier();
  const pool=LINEAGE_KEYS.filter(k=>LINEAGES[k].tier===tier);
  const lineage=pool[Math.floor(Math.random()*pool.length)]||'ADA';
  const race=RACES[Math.floor(Math.random()*RACES.length)];
  return {id:nextId++,race,lineage,rarity:rollRarity(guaranteePlataPlus),
    level:1,xp:0,rebirths:0,baseHp:500,baseAtq:95,baseDef:45,baseVel:30};
}

// P2P Marketplace
function showP2PTab(tab) {
  ['buy','sell'].forEach(t=>{
    document.getElementById('p2p-'+t+'-panel')?.classList.add('hidden');
    const b=document.getElementById('p2p-'+t+'-tab');
    if(b){b.classList.remove('bg-bull','text-black');b.classList.add('bg-panel2','border','border-gray-700','text-muted');}
  });
  document.getElementById('p2p-'+tab+'-panel')?.classList.remove('hidden');
  const ab=document.getElementById('p2p-'+tab+'-tab');
  if(ab){ab.classList.add('bg-bull','text-black');ab.classList.remove('bg-panel2','border','border-gray-700','text-muted');}
  if(tab==='sell') renderSellPanel();
}
function renderP2PListings() {
  // Con sesión: SOLO anuncios reales del servidor. Los simulados se
  // eliminan (no se mezclan): un anuncio falso junto a uno real con
  // dinero de verdad sería un engaño. Sin sesión, demo como antes.
  const allListings = apiToken ? realListings : [...p2pListings, ...playerListings];
  const el=document.getElementById('p2p-listings'); if(!el) return;
  const note = apiToken
    ? '<p class="text-[10px] text-tick font-bold mb-2">● ANUNCIOS REALES DEL SERVIDOR · se paga con tu USDT real</p>'
    : '<p class="text-[10px] text-yellow-300 mb-2">● ANUNCIOS DEMO (simulados) · conecta tu wallet para ver los reales</p>';
  el.innerHTML = note + (allListings.length===0
    ? '<p class="text-muted text-sm text-center py-6">No hay anuncios activos</p>'
    : allListings.map(l=>{
        const rr=RARITIES[l.nft.rarity]||RARITIES.Cobre;
        const s=getStats(l.nft);
        const mine=isMyListing(l);
        return `<div class="bg-panel2 border border-gray-700 rounded-xl p-3 flex items-center gap-3">
          <div class="w-14 h-14 rounded-xl overflow-hidden border-2 flex-none" style="border-color:${rr.color}">
            <img src="${raceImg(l.nft.race)}" class="w-full h-full object-cover"/>
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-xs font-bold truncate">${l.nft.race} <span class="font-mono" style="color:${rr.color}">${l.nft.rarity}</span></p>
            <p class="text-[9px] text-muted font-mono">${l.nft.lineage} · Lv${l.nft.level} · ATQ ${s.atq.toLocaleString()}</p>
            <p class="text-[9px] text-muted">Vendedor: ${mine?'Tú':escHtml(l.seller||'Tú')}</p>
          </div>
          <div class="text-right flex-none">
            <p class="text-sm font-mono font-bold text-bull">${l.price} USDT</p>
            ${mine
              ? `<p class="mt-1 text-[10px] font-bold text-tick">TU ANUNCIO</p><button onclick="cancelListing('${l.id}')" class="mt-1 text-bear text-[10px] font-bold px-2 py-1 rounded border border-bear">CANCELAR</button>`
              : `<button onclick="buyListedNFT('${l.id}')" class="mt-1 bg-bull text-black font-bold py-1 px-3 rounded-lg text-[10px]">COMPRAR</button>`}
          </div>
        </div>`;
      }).join(''));
}
async function buyListedNFT(listingId) {
  // REAL con sesión: POST /api/market/buy/{listing_id}. El servidor
  // cobra tu USDT real (con 5% de comisión para el vendedor), transfiere
  // el NFT a tu wallet y marca el anuncio como vendido.
  if(apiToken){
    const listing=realListings.find(l=>l.id===listingId);
    if(!listing){ alert('Anuncio no disponible'); return; }
    try{
      const res=await apiFetch('/api/market/buy/'+encodeURIComponent(listingId),{method:'POST'});
      await loadMyGladiators();
      await syncProfileFromServer();
      await loadRealListings();
      renderP2PListings();
      alert(`✅ ¡Comprado!\n${listing.nft.race}/${listing.nft.lineage} ${listing.nft.rarity} Lv${listing.nft.level}\n-${res.paid} USDT (comisión de plataforma: ${res.platform_fee} USDT)`);
    }catch(e){ alert('No se pudo comprar: '+e.message); }
    return;
  }
  // DEMO sin sesión: como antes, en local.
  const pL=playerListings.find(l=>l.id===listingId);
  const simL=p2pListings.find(l=>l.id===listingId);
  const listing=pL||simL;
  if(!listing){alert('Anuncio no disponible');return;}
  if(PLAYER.usdt<listing.price){alert(`Necesitas ${listing.price} USDT`);return;}
  PLAYER.usdt-=listing.price;
  if(pL) playerListings=playerListings.filter(l=>l.id!==listingId);
  else   p2pListings=p2pListings.filter(l=>l.id!==listingId);
  inventory.push({...listing.nft,id:nextId++});
  updateHeader();
  alert(`✅ ¡Comprado!\n${listing.nft.race}/${listing.nft.lineage} ${listing.nft.rarity} Lv${listing.nft.level}\n-${listing.price} USDT`);
  renderP2PListings();
}
function renderSellPanel() {
  selectedP2PNFT=null;
  document.getElementById('p2p-price-section').classList.add('hidden');
  // Con sesión solo se pueden vender gladiadores reales que no estén
  // ya en venta (el servidor rechaza los listados y los demo).
  const sellable = apiToken ? inventory.filter(n=>n.fromApi && !n.is_listed) : inventory;
  document.getElementById('p2p-my-nfts').innerHTML = sellable.length===0
    ? '<p class="text-muted text-sm text-center py-6 col-span-2">No tienes gladiadores para vender</p>'
    : sellable.map(n=>{
    const rr=RARITIES[n.rarity]||RARITIES.Cobre;
    return `<div id="sell-card-${n.id}" onclick="selectP2PNFT(${n.id})" class="bg-panel border-2 rounded-xl overflow-hidden cursor-pointer hover:scale-[1.03] transition-transform" style="border-color:${rr.color}">
      <img src="${raceImg(n.race)}" class="nft-img"/>
      <div class="p-1.5 text-center"><p class="text-[9px] font-bold truncate">${n.race}</p><p class="text-[8px] text-muted">Lv${n.level} · ${n.rarity}</p></div>
    </div>`;
  }).join('');
  // Mis anuncios: con sesión vienen del servidor (seller == yo); sin
  // sesión, de la lista local. Un anuncio real se puede cancelar con
  // DELETE /api/market/listings/{listing_id}: el NFT vuelve al inventario.
  const myListings = apiToken ? realListings.filter(isMyListing) : playerListings;
  document.getElementById('p2p-my-listings').innerHTML = myListings.length===0 ? '' :
    `<p class="text-[10px] text-muted font-bold tracking-widest mb-2 mt-3">${myListings.length===1?'TU ANUNCIO':'TUS ANUNCIOS'} (${myListings.length})</p>` +
    myListings.map(l=>`<div class="bg-panel2 border border-gray-700 rounded-xl p-2 flex items-center justify-between">
      <p class="text-xs">${l.nft.race}/${l.nft.lineage} · <span class="text-bull font-bold">${l.price} USDT</span></p>
      <button onclick="cancelListing('${l.id}')" class="text-bear text-[10px] font-bold px-2 py-1 rounded border border-bear">CANCELAR</button>
    </div>`).join('') +
    (apiToken && myListings.length>0 ? '<p class="text-[10px] text-yellow-300 mt-2">Al vender, recibes el precio menos 5% de comisión. Puedes cancelar el anuncio cuando quieras: el NFT vuelve a tu inventario.</p>' : '');
}
function selectP2PNFT(id) {
  selectedP2PNFT=inventory.find(n=>n.id===id);
  document.querySelectorAll('[id^="sell-card-"]').forEach(el=>el.style.boxShadow='');
  document.getElementById('sell-card-'+id).style.boxShadow='0 0 12px rgba(0,200,83,.5)';
  const suggested={Cobre:1.5,Bronce:3.5,Plata:8,Oro:20,Diamante:55,Legendario:150}[selectedP2PNFT.rarity]||2;
  document.getElementById('p2p-price-input').value=suggested.toFixed(2);
  document.getElementById('p2p-price-section').classList.remove('hidden');
}
async function listNFTForSale() {
  if(!selectedP2PNFT) return;
  const price=parseFloat(document.getElementById('p2p-price-input').value);
  if(!price||price<0.1){alert('Precio mínimo: 0.10 USDT');return;}
  // REAL con sesión: POST /api/market/list {gladiator_id, price_usdt}.
  // El servidor marca el NFT como en venta (sale de tu inventario
  // usable hasta que se venda) y devuelve el listing_id.
  if(apiToken){
    try{
      await apiFetch('/api/market/list',{method:'POST',
        body:JSON.stringify({gladiator_id:selectedP2PNFT.token_id, price_usdt:+price.toFixed(2)})});
      selectedP2PNFT=null;
      await loadMyGladiators();
      await loadRealListings();
      alert(`📋 NFT publicado por ${price.toFixed(2)} USDT\nRecibirás ${((price*0.95).toFixed(2))} USDT al venderse (5% de comisión).\nPuedes cancelarlo cuando quieras desde "Tus anuncios".`);
      renderSellPanel(); renderP2PListings();
    }catch(e){ alert('No se pudo publicar: '+e.message); }
    return;
  }
  // DEMO sin sesión: como antes, en local.
  playerListings.push({id:'pl'+Date.now(),seller:'Jugador_001',nft:{...selectedP2PNFT},price:+(price.toFixed(2))});
  inventory=inventory.filter(n=>n.id!==selectedP2PNFT.id);
  selectedP2PNFT=null;
  alert(`📋 NFT publicado por ${price.toFixed(2)} USDT`);
  renderSellPanel(); renderP2PListings();
}
async function cancelListing(id) {
  // REAL con sesión: DELETE /api/market/listings/{listing_id}. Solo el
  // vendedor puede cancelar su anuncio y solo si sigue activo; el NFT
  // vuelve a is_listed=False y reaparece en tu inventario.
  if(apiToken){
    const l=realListings.find(x=>x.id===id);
    if(!l){ alert('Anuncio no disponible'); return; }
    if(!confirm(`¿Cancelar el anuncio de ${l.nft.race}/${l.nft.lineage} ${l.nft.rarity} Lv${l.nft.level} por ${l.price} USDT?\nEl NFT volverá a tu inventario.`)) return;
    try{
      await apiFetch('/api/market/listings/'+encodeURIComponent(id),{method:'DELETE'});
      await loadMyGladiators();
      await loadRealListings();
      renderSellPanel(); renderP2PListings();
      alert('✅ Anuncio cancelado. El NFT volvió a tu inventario.');
    }catch(e){ alert('No se pudo cancelar: '+e.message); }
    return;
  }
  // DEMO sin sesión: como antes, en local.
  const l=playerListings.find(x=>x.id===id); if(!l) return;
  inventory.push({...l.nft,id:nextId++});
  playerListings=playerListings.filter(x=>x.id!==id);
  renderSellPanel(); renderP2PListings();
}

// TICK Exchange
function renderTickDisplay() {
  const el=document.getElementById('tick-balance-display');
  const eq=document.getElementById('tick-usdt-equiv');
  if(el) el.textContent=PLAYER.tick.toLocaleString()+' $TICK';
  if(eq) eq.textContent=(PLAYER.tick*0.08).toFixed(2);
  // Economía v2: dos saldos. Con candado = farmeado (tope diario por
  // tier); sin candado = ganado en batallas por $TICK (retirable sin
  // límite). tick_bought/tick_earned se conservan como alias.
  const locked=document.getElementById('tick-locked-display');
  if(locked) locked.textContent=`🔒 $TICK con candado: ${(PLAYER.tickLocked||0).toLocaleString()} (farmeado, tope diario ${PLAYER.farmCapToday||'—'})`;
  const unlocked=document.getElementById('tick-unlocked-display');
  if(unlocked) unlocked.textContent=`🔓 $TICK sin candado: ${(PLAYER.tickUnlocked||0).toLocaleString()} (ganado en batallas, retirable sin límite)`;
  const split=document.getElementById('tick-split-display');
  if(split) split.textContent=`Comprado: ${(PLAYER.tickBought||0).toLocaleString()} · Ganado: ${(PLAYER.tickEarned||0).toLocaleString()}`;
  const farm=document.getElementById('tick-farm-display');
  if(farm) farm.textContent=(typeof PLAYER.farmCapToday==='number' && PLAYER.farmCapToday>0)
    ? `Farmeo hoy: ${PLAYER.farmEarnedToday||0}/${PLAYER.farmCapToday} $TICK con candado · quedan ${Math.max(0,(PLAYER.farmCapToday||0)-(PLAYER.farmEarnedToday||0))}`
    : '';
  const tier=document.getElementById('tick-tier-display');
  if(tier) tier.textContent=apiToken?boxTierLabel(PLAYER.bestBoxTier):'';
  const lim=document.getElementById('tick-limits-display');
  if(lim){
    lim.textContent=(typeof PLAYER.windowRemaining==='number')
      ? `Ventana mensual: ${PLAYER.windowRemaining} $TICK con candado (proceso aparte)`
      : '';
  }
}
// Tesorería (solo lectura): GET /api/treasury/status. Si el endpoint
// aún no existe, el panel se queda oculto.
async function loadTreasury(){
  const panel=document.getElementById('treasury-panel'); if(!panel) return;
  try{
    const t=await apiFetch('/api/treasury/status');
    panel.classList.remove('hidden');
    // Kill-switch (el servidor es la autoridad): si el campo no viene
    // (backend viejo), se trata como habilitado (true). La UI solo
    // refleja el estado; no bloquea nada por su cuenta.
    const routesEnabled=(typeof t.value_routes_enabled==='boolean') ? t.value_routes_enabled : true;
    const pausedBanner=document.getElementById('value-routes-paused-banner');
    if(pausedBanner) pausedBanner.classList.toggle('hidden', routesEnabled);
    const set=(id,txt)=>{ const e=document.getElementById(id); if(e) e.textContent=txt; };
    set('treasury-usdt',(t.usdt_balance ?? 0).toLocaleString()+' USDT');
    set('treasury-locked',(t.tick_locked_circulating ?? 0).toLocaleString()+' $TICK');
    set('treasury-unlocked',(t.tick_unlocked_circulating ?? 0).toLocaleString()+' $TICK');
    const healthEl=document.getElementById('treasury-health');
    if(healthEl){
      const h=t.health||'ok';
      healthEl.textContent=h==='ok'?'● Saludable':h==='low'?'● Baja':'● Crítica';
      healthEl.style.color=h==='ok'?'#00C853':h==='low'?'#FFD700':'#FF3D00';
    }
    set('treasury-target','Meta: '+(t.funding_target_usdt ?? 8000).toLocaleString()+' USDT');
    const flow=document.getElementById('treasury-flow');
    if(flow) flow.textContent=(typeof t.monthly_in_usdt==='number'&&typeof t.monthly_out_usdt==='number')
      ? `Este mes: +${t.monthly_in_usdt.toLocaleString()} USDT entran · −${t.monthly_out_usdt.toLocaleString()} USDT salen`
      : '';
  }catch(e){ panel.classList.add('hidden'); }
}
function updateBuyPreview() {
  const usdt=parseFloat(document.getElementById('buy-tick-input').value)||0;
  document.getElementById('buy-tick-preview').textContent=`→ Recibirás ${Math.floor(usdt*10).toLocaleString()} $TICK`;
}
function updateSellPreview() {
  const ticks=parseFloat(document.getElementById('sell-tick-input').value)||0;
  document.getElementById('sell-tick-preview').textContent=`→ Recibirás ${(ticks*0.08).toFixed(2)} USDT (comisión del 20% ya aplicada)`;
}
async function buyTick() {
  const usdt=parseFloat(document.getElementById('buy-tick-input').value)||0;
  if(usdt<0.1){alert('Mínimo 0.10 USDT');return;}
  // REAL con sesión: POST /api/market/tick/buy {usdt_amount}.
  // 1 USDT = 10 $TICK, con tu saldo real del servidor.
  if(apiToken){
    try{
      const res=await apiFetch('/api/market/tick/buy',{method:'POST',body:JSON.stringify({usdt_amount:usdt})});
      await syncProfileFromServer();
      renderTickDisplay();
      document.getElementById('buy-tick-input').value='';
      document.getElementById('buy-tick-preview').textContent='→ Recibirás 0 $TICK';
      alert(`✅ Compraste ${res.tick_received.toLocaleString()} $TICK\n-${res.usdt_spent} USDT`);
    }catch(e){ alert('No se pudo comprar $TICK: '+e.message); }
    return;
  }
  // DEMO sin sesión: como antes, en local.
  if(PLAYER.usdt<usdt){alert('Saldo USDT insuficiente');return;}
  const ticks=Math.floor(usdt*10);
  PLAYER.usdt=+(PLAYER.usdt-usdt).toFixed(2); PLAYER.tick+=ticks;
  updateHeader(); renderTickDisplay();
  document.getElementById('buy-tick-input').value='';
  document.getElementById('buy-tick-preview').textContent='→ Recibirás 0 $TICK';
  alert(`✅ Compraste ${ticks.toLocaleString()} $TICK\n-${usdt} USDT`);
}
async function sellTick() {
  const ticks=parseFloat(document.getElementById('sell-tick-input').value)||0;
  if(ticks<20){alert('Mínimo 20 $TICK por venta');return;}
  // REAL con sesión: POST /api/market/tick/sell {tick_amount}.
  // 10 $TICK = 0.80 USDT (comisión del 20% ya aplicada). Sin tope
  // diario: vende primero el $TICK sin candado y luego el con candado.
  if(apiToken){
    try{
      const res=await apiFetch('/api/market/tick/sell',{method:'POST',body:JSON.stringify({tick_amount:Math.floor(ticks)})});
      await syncProfileFromServer();
      renderTickDisplay();
      document.getElementById('sell-tick-input').value='';
      document.getElementById('sell-tick-preview').textContent='→ Recibirás 0.00 USDT';
      const sold=res.tick_sold ?? Math.floor(ticks);
      let msg=`✅ Vendiste ${sold.toLocaleString()} $TICK\n+${res.usdt_received} USDT (comisión del 20% ya aplicada)`;
      if(typeof res.from_unlocked==='number' || typeof res.from_locked==='number')
        msg+=`\nSin candado: ${res.from_unlocked||0} · Con candado: ${res.from_locked||0}`;
      alert(msg);
    }catch(e){ alert('No se pudo vender $TICK: '+e.message); }
    return;
  }
  // DEMO sin sesión: como antes, en local.
  if(PLAYER.tick<ticks){alert('Saldo $TICK insuficiente');return;}
  const usdt=+(ticks*0.08).toFixed(2);
  PLAYER.tick-=ticks; PLAYER.usdt=+(PLAYER.usdt+usdt).toFixed(2);
  updateHeader(); renderTickDisplay();
  document.getElementById('sell-tick-input').value='';
  document.getElementById('sell-tick-preview').textContent='→ Recibirás 0.00 USDT';
  alert(`✅ Vendiste ${ticks.toLocaleString()} $TICK\n+${usdt} USDT (comisión del 20% ya aplicada)`);
}

function updateWindowPreview() {
  const ticks=parseFloat(document.getElementById('sell-window-input').value)||0;
  document.getElementById('sell-window-preview').textContent=`→ Recibirás ${(ticks*0.08).toFixed(2)} USDT (comisión del 20% ya aplicada)`;
}
async function sellTickWindow() {
  const ticks=parseFloat(document.getElementById('sell-window-input').value)||0;
  if(ticks<10){alert('Mínimo 10 $TICK');return;}
  // La ventana mensual es un proceso aparte: solo con sesión.
  if(!apiToken){alert('La ventana mensual necesita sesión: entra con MetaMask para usarla.');return;}
  // REAL con sesión: POST /api/market/tick/sell-window {tick_amount}.
  // Solo vende $TICK ganado, hasta lo que queda de ventana (500/mes).
  try{
    const res=await apiFetch('/api/market/tick/sell-window',{method:'POST',body:JSON.stringify({tick_amount:Math.floor(ticks)})});
    await syncProfileFromServer();
    renderTickDisplay();
    document.getElementById('sell-window-input').value='';
    document.getElementById('sell-window-preview').textContent='→ Recibirás 0.00 USDT';
    alert(`✅ Vendiste ${res.tick_sold.toLocaleString()} $TICK con la ventana mensual\n+${res.usdt_received} USDT (comisión del 20% ya aplicada)\nVentana restante este mes: ${res.window_remaining}`);
  }catch(e){ alert('No se pudo vender con la ventana: '+e.message); }
}

