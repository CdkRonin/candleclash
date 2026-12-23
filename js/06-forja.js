// =============================================
// FORJA — GENERAL
// =============================================
function switchForgeTab(tab) {
  forgeMode=tab;
  ['asc','lvl','ren'].forEach(t=>{
    document.getElementById('forge-panel-'+t)?.classList.add('hidden');
    const btn=document.getElementById('forge-tab-'+t);
    if(btn){btn.classList.remove('tab-active');btn.classList.add('text-muted');}
  });
  document.getElementById('forge-panel-'+tab)?.classList.remove('hidden');
  const activeBtn=document.getElementById('forge-tab-'+tab);
  if(activeBtn){activeBtn.classList.add('tab-active');activeBtn.classList.remove('text-muted');}
  resetAllForge();
}

function resetAllForge() {
  // Reset Ascender
  forgeSlots={main:null,s1:null,s2:null,s3:null};
  ['main','s1','s2','s3'].forEach(s=>{
    const el=document.getElementById('forge-'+s); if(!el) return;
    el.innerHTML=s==='main'?'<span class="text-gray-500 text-3xl">+</span>':'<span class="text-gray-600 text-xl">+</span>';
    el.style.borderColor=''; el.style.borderStyle='dashed';
    el.classList.remove('cc-forge-filled');
  });
  document.getElementById('forge-preview')?.classList.add('hidden');
  document.getElementById('forge-cost')?.classList.add('hidden');
  document.getElementById('forge-hint')?.classList.add('hidden');
  document.getElementById('forge-main-info')?.classList.add('hidden');
  document.getElementById('forge-sac-info')?.classList.add('hidden');
  document.getElementById('forge-auto-msg')?.classList.add('hidden');
  const fb=document.getElementById('forge-btn');
  if(fb){fb.disabled=true;fb.classList.add('opacity-40','cursor-not-allowed');}
  // Reset Level
  lvlSlots={'lvl-main':null,'lvl-f1':null,'lvl-f2':null,'lvl-f3':null,'lvl-f4':null};
  ['lvl-main','lvl-f1','lvl-f2','lvl-f3','lvl-f4'].forEach(s=>{
    const el=document.getElementById(s); if(!el) return;
    el.innerHTML=s==='lvl-main'?'<span class="text-gray-500 text-3xl">+</span>':'<span class="text-gray-600 text-lg">+</span>';
    el.style.borderColor=''; el.style.borderStyle='dashed';
    el.classList.remove('cc-forge-filled');
  });
  document.getElementById('lvl-main-info')?.classList.add('hidden');
  document.getElementById('lvl-preview')?.classList.add('hidden');
  document.getElementById('lvl-food-info')?.classList.add('hidden');
  const lb=document.getElementById('lvl-btn');
  if(lb){lb.disabled=true;lb.classList.add('opacity-40','cursor-not-allowed');}
  // Reset Renacimiento
  renSlots={'ren-main':null,'ren-sac':null};
  ['ren-main','ren-sac'].forEach(s=>{
    const el=document.getElementById(s); if(!el) return;
    el.innerHTML='<span class="text-gray-500 text-3xl">+</span>';
    el.style.borderColor=''; el.style.borderStyle='dashed';
    el.classList.remove('cc-forge-filled');
  });
  document.getElementById('ren-preview')?.classList.add('hidden');
  document.getElementById('ren-main-info')?.classList.add('hidden');
  document.getElementById('ren-sac-info')?.classList.add('hidden');
  document.getElementById('ren-auto-msg')?.classList.add('hidden');
  const rb=document.getElementById('ren-btn');
  if(rb){rb.disabled=true;rb.classList.add('opacity-40','cursor-not-allowed');}
  ccForgeFx();
}

// ABRIR MODAL SELECCIÓN — con "solo compatibles" y filtros.
// Estado del organizador de la forja (solo frontend; la forja sigue simulada).
let forgeSelectMode='asc';
let forgeFilterRace='all', forgeFilterRarity='all', forgeFilterLineage='all';
function fillForgeFilters(){
  const fill=(id, values)=>{
    const el=document.getElementById(id); if(!el||el.options.length>1) return;
    values.forEach(v=>{ const o=document.createElement('option'); o.value=v; o.textContent=v; el.appendChild(o); });
  };
  fill('forge-filter-race', RACES);
  fill('forge-filter-rarity', RARITY_ORDER);
  fill('forge-filter-lineage', LINEAGE_KEYS);
}
function setForgeFilter(k,v){
  if(k==='race') forgeFilterRace=v;
  else if(k==='rarity') forgeFilterRarity=v;
  else if(k==='lineage') forgeFilterLineage=v;
  renderForgeSelectGrid();
}
// ¿Es compatible este NFT con el slot que se está eligiendo?
// Las reglas son las del backend (routers/forge.py), que es la verdad:
//  - Ascender: principal de cualquier rareza salvo Legendario (ya está en
//    el tope); sacrificios idénticos al principal (misma raza+linaje+rareza).
//  - Subir de nivel: principal con nivel < 50; alimento: cualquier NFT.
//  - Renacer: principal y sacrificio en Lv50, misma raza+linaje,
//    principal con menos de 5 renacimientos. La rareza NO tiene que coincidir.
// Con sesión, la forja solo puede usar gladiadores reales (del
// servidor, con token_id) que no estén en venta: los demo no existen
// en el backend y el servidor rechaza los listados en Ascender.
function forgePool(){
  return apiToken ? inventory.filter(n=>n.fromApi && !n.is_listed) : inventory;
}
function forgeCompatible(nft, slot, mode){
  if(apiToken && !nft.fromApi) return false; // demo: sin token_id el servidor lo rechaza
  if(nft.is_listed) return false; // en venta: no se sacrifica lo que se está vendiendo
  const slotted=new Set([...Object.values(forgeSlots),...Object.values(lvlSlots),...Object.values(renSlots)].filter(Boolean).map(n=>n.id));
  if(slotted.has(nft.id)) return false;
  if(mode==='asc'){
    if(slot==='main') return nft.rarity!=='Legendario';
    const main=forgeSlots.main; if(!main) return true;
    return nft.race===main.race&&nft.lineage===main.lineage&&nft.rarity===main.rarity;
  }
  if(mode==='lvl'){
    if(slot==='lvl-main') return nft.level<MAX_LEVEL;
    return true; // alimento: cualquier NFT que no esté ya en un slot
  }
  if(mode==='ren'){
    if(nft.level<MAX_LEVEL) return false;
    if(slot==='ren-main') return (nft.rebirths||0)<MAX_REBIRTHS;
    const main=renSlots['ren-main']; if(!main) return true;
    return nft.race===main.race&&nft.lineage===main.lineage;
  }
  return true;
}
// Mensaje cuando el selector de la Forja no tiene nada que mostrar.
// Antes solo decía "No hay NFTs elegibles", sin decir por qué — p. ej.
// el Orco Legendario no aparece en Ascender porque Legendario es el
// tope de rareza, y los sacrificios solo aceptan copias idénticas.
function forgeSelectEmptyMsg(){
  const slot=forgeSelectSlot, mode=forgeSelectMode;
  const pool=forgePool();
  if(mode==='asc'){
    if(slot==='main'){
      const anyAscendable=pool.some(n=>n.rarity!=='Legendario');
      return anyAscendable
        ? 'Ningún gladiador coincide con los filtros. Quita el filtro "Solo compatibles" o cambia los filtros.'
        : 'Todos tus gladiadores son Legendarios: ya están en el tope de rareza y no se pueden ascender.';
    }
    const main=forgeSlots.main;
    if(!main) return 'Elige primero el gladiador principal.';
    return `No tienes más copias idénticas a ${main.race}/${main.lineage} ${main.rarity}. Para ascender necesitas 3 iguales (misma raza, linaje y rareza).`;
  }
  if(mode==='lvl'){
    if(slot==='lvl-main'){
      const maxLv=pool.length?Math.max(...pool.map(n=>n.level)):0;
      return `Ningún gladiador puede subir de nivel (todos están en Lv${MAX_LEVEL}). Tu nivel máximo ahora es Lv${maxLv}.`;
    }
    return 'No hay gladiadores disponibles como alimento.';
  }
  if(mode==='ren'){
    const maxLv=inventory.length?Math.max(...inventory.map(n=>n.level)):0;
    const any50=inventory.some(n=>n.level>=MAX_LEVEL);
    if(!any50) return `Ningún gladiador está en Nivel 50 todavía. Tu nivel máximo ahora es Lv${maxLv}.`;
    if(slot==='ren-main') return 'Ningún gladiador en Lv50 puede renacer más (máximo 5 renacimientos).';
    const main=renSlots['ren-main'];
    if(!main) return 'Elige primero el gladiador a renacer.';
    return `No hay ninguna copia idéntica a ${main.race}/${main.lineage} en Nivel 50 para sacrificar.`;
  }
  return 'No hay NFTs elegibles';
}
function renderForgeSelectGrid(){
  const slot=forgeSelectSlot, mode=forgeSelectMode;
  const onlyCompatible=document.getElementById('forge-only-compatible')?.checked!==false;
  const filtersEl=document.getElementById('forge-select-filters');
  if(filtersEl) filtersEl.classList.toggle('hidden', mode!=='lvl');
  let list=forgePool();
  if(onlyCompatible) list=list.filter(n=>forgeCompatible(n,slot,mode));
  if(mode==='lvl'){
    list=list.filter(n=>(forgeFilterRace==='all'||n.race===forgeFilterRace)
      &&(forgeFilterRarity==='all'||n.rarity===forgeFilterRarity)
      &&(forgeFilterLineage==='all'||n.lineage===forgeFilterLineage));
  }
  document.getElementById('forge-select-grid').innerHTML = list.length===0
    ? `<p class="text-muted text-sm col-span-2 text-center py-8">${forgeSelectEmptyMsg()}</p>`
    : list.map(n=>nftCard(n,{onclick:`selectForgeSlot(${n.id})`,
        foot: mode==='lvl'&&slot!=='lvl-main' ? `<p class="text-[9px] font-mono font-bold text-purple-400">+${xpFromNFT(n).toLocaleString()} XP al alimentar</p>` : ''})).join('');
}
function openForgeSelect(slot, mode) {
  forgeSelectSlot=slot; forgeSelectMode=mode;
  fillForgeFilters();
  document.getElementById('forge-select-title').textContent = mode==='ren'&&slot==='ren-sac' ? 'Selecciona Sacrificio (LVL 50)' :
    mode==='ren' ? 'Selecciona NFT (LVL 50)' : mode==='lvl'&&slot==='lvl-main' ? 'NFT a subir de nivel' : 'Selecciona NFT';
  renderForgeSelectGrid();
  openModal('modal-forge-select');
}

function forgeSlotElId(slot){
  // CAUSA del bug de Ascender: los slots se pasan como 'main','s1'.. en
  // el estado, pero sus elementos son 'forge-main','forge-s1'.. —
  // getElementById('main') no existe y setForgeSlotVisual salía sin
  // pintar nada (el estado SÍ cambiaba, por eso el Elfo elegido
  // desaparecía de la lista al reabrir el selector). En Nivel y
  // Renacer los ids sí coinciden ('lvl-main','ren-main'...), por eso
  // esas pestañas no tenían este bug.
  if(document.getElementById(slot)) return slot;
  return 'forge-'+slot;
}
function setForgeSlotVisual(slot, nft){
  const el=document.getElementById(forgeSlotElId(slot)); if(!el) return;
  el.innerHTML=`<img src="${raceImg(nft.race)}" class="w-full h-full object-cover rounded-xl"/>`;
  const rr=RARITIES[nft.rarity]||RARITIES.Cobre;
  el.style.borderColor=rr.color; el.style.borderStyle='solid';
  el.classList.add('cc-forge-filled');
  // El hueco también muestra quién se eligió: antes solo se veía la
  // imagen (en Ascender ni el nombre), igual que pasaba en Nivel antes
  // de updateLvlMainInfo. La info usa getStats, la misma función que
  // la ficha, la arena y la batalla, así que los números coinciden.
  if(['main','s1','s2','s3'].includes(slot)) updateForgeAscInfo();
  if(['ren-main','ren-sac'].includes(slot)) updateForgeRenInfo();
  ccForgeFx();
}
// Texto de un gladiador elegido en un hueco de la forja: nombre,
// linaje, rareza, nivel y los 4 stats visibles (los mismos de la ficha).
function forgeSlotInfo(nft){
  const s=getStats(nft);
  return `<p class="text-[11px] font-bold">${nft.race} · ${nft.lineage} · ${nft.rarity} · Lv${nft.level}</p><p class="text-[10px] font-mono text-muted">HP ${s.hp.toLocaleString()} · ATQ ${s.atq.toLocaleString()} · DEF ${s.def.toLocaleString()} · VEL ${s.vel.toLocaleString()}</p>`;
}
function updateForgeAscInfo(){
  const info=document.getElementById('forge-main-info');
  if(info){
    const m=forgeSlots.main;
    if(m){ info.innerHTML=forgeSlotInfo(m); info.classList.remove('hidden'); }
    else { info.innerHTML=''; info.classList.add('hidden'); }
  }
  const sac=document.getElementById('forge-sac-info');
  if(sac){
    const filled=['s1','s2','s3'].map(k=>forgeSlots[k]).filter(Boolean);
    if(filled.length){ sac.innerHTML=filled.map(n=>`${n.race} · ${n.lineage} · ${n.rarity} · Lv${n.level}`).join('<br>'); sac.classList.remove('hidden'); }
    else { sac.innerHTML=''; sac.classList.add('hidden'); }
  }
}
function updateForgeRenInfo(){
  const info=document.getElementById('ren-main-info');
  if(info){
    const m=renSlots['ren-main'];
    if(m){ info.innerHTML=forgeSlotInfo(m); info.classList.remove('hidden'); }
    else { info.innerHTML=''; info.classList.add('hidden'); }
  }
  const sac=document.getElementById('ren-sac-info');
  if(sac){
    const s=renSlots['ren-sac'];
    if(s){ sac.innerHTML=forgeSlotInfo(s); sac.classList.remove('hidden'); }
    else { sac.innerHTML=''; sac.classList.add('hidden'); }
  }
}
// Mensaje visible EN LA PÁGINA para los botones de auto-selección.
// CAUSA de los items 2 y 3: el feedback solo existía como alert() del
// navegador, que en la prueba no se veía (se cierra solo / no queda en
// pantalla), así que el botón parecía no responder. Ahora el mensaje
// queda escrito bajo el botón, sin depender del alert ni del aviso
// inferior genérico.
function showForgeMsg(id, text, ok){
  const el=document.getElementById(id); if(!el) return;
  el.textContent=text;
  el.classList.remove('hidden','text-yellow-300','text-bull');
  el.classList.add(ok?'text-bull':'text-yellow-300');
}
// Ascender: busca los 3 idénticos al principal y los coloca en s1-s3.
function autoFillAscend(){
  const main=forgeSlots.main;
  if(!main){ showForgeMsg('forge-auto-msg','Elige primero el gladiador principal.',false); return; }
  ['s1','s2','s3'].forEach(s=>{
    if(forgeSlots[s]) return; // respetar lo ya elegido a mano
    const next=forgePool().find(n=>n.id!==main.id&&n.race===main.race&&n.lineage===main.lineage&&n.rarity===main.rarity
      &&!Object.values(forgeSlots).some(v=>v&&v.id===n.id));
    if(next){ forgeSlots[s]=next; setForgeSlotVisual(s,next); }
  });
  checkForgeAscReady();
  const missing=['s1','s2','s3'].filter(s=>!forgeSlots[s]).length;
  if(missing===3) showForgeMsg('forge-auto-msg',`No tienes ningún gladiador idéntico a ${main.race}/${main.lineage} ${main.rarity} para sacrificar. Para ascender necesitas 3 copias idénticas (misma raza, linaje y rareza).`,false);
  else if(missing>0) showForgeMsg('forge-auto-msg',`Seleccioné ${3-missing} idéntico(s) a ${main.race}/${main.lineage} ${main.rarity}. Te faltan ${missing} para ascender.`,false);
  else showForgeMsg('forge-auto-msg','✓ Los 3 sacrificios idénticos están seleccionados.',true);
}
// Renacer: busca una copia idéntica Lv50 para el sacrificio.
function autoFillRebirth(){
  const main=renSlots['ren-main'];
  if(!main){
    const maxLv=inventory.length?Math.max(...inventory.map(n=>n.level)):0;
    showForgeMsg('ren-auto-msg',`Primero elige un gladiador principal para renacer (Nivel 50). Tu nivel máximo ahora es Lv${maxLv}.`,false);
    return;
  }
  const cand=forgePool().find(n=>n.id!==main.id&&n.level>=MAX_LEVEL&&n.race===main.race&&n.lineage===main.lineage);
  if(!cand){ showForgeMsg('ren-auto-msg',`No tienes una copia idéntica Lv50 de ${main.race}/${main.lineage}. Necesitas otro gladiador igual (misma raza y linaje) también en Nivel 50.`,false); return; }
  renSlots['ren-sac']=cand; setForgeSlotVisual('ren-sac',cand); checkForgeRenReady();
  showForgeMsg('ren-auto-msg',`✓ Copia idéntica Lv50 seleccionada: ${cand.race}/${cand.lineage} Lv50.`,true);
}

function selectForgeSlot(id) {
  const nft=inventory.find(n=>n.id===id); if(!nft) return;
  closeModal('modal-forge-select');
  const mode=forgeMode, slot=forgeSelectSlot;
  setForgeSlotVisual(slot, nft);
  // Al elegir a mano, el mensaje del botón automático queda obsoleto.
  if(mode==='asc') document.getElementById('forge-auto-msg')?.classList.add('hidden');
  if(mode==='ren') document.getElementById('ren-auto-msg')?.classList.add('hidden');
  if(mode==='asc') { forgeSlots[slot]=nft; checkForgeAscReady(); }
  else if(mode==='lvl') { lvlSlots[slot]=nft; updateLvlMainInfo(); updateLvlFoodInfo(); checkForgeLvlReady(); }
  else if(mode==='ren') { renSlots[slot]=nft; checkForgeRenReady(); }
}
// Info del principal en Subir de nivel: nombre, nivel y XP (antes el
// hueco solo mostraba la imagen, sin saber qué se había elegido).
function updateLvlMainInfo(){
  const info=document.getElementById('lvl-main-info');
  const mainNFT=lvlSlots['lvl-main'];
  if(!info) return;
  if(!mainNFT){ info.classList.add('hidden'); return; }
  const xpNeed=mainNFT.level>=MAX_LEVEL?'MÁX':xpToNextLevel(mainNFT.level);
  info.innerHTML=`<p class="text-[11px] font-bold">${mainNFT.race} · ${mainNFT.rarity} · Lv${mainNFT.level}</p><p class="text-[10px] font-mono text-muted">${mainNFT.xp}/${xpNeed} XP</p>`;
  info.classList.remove('hidden');
}
// Cuánta XP da cada alimento elegido (antes no se veía hasta el final).
function updateLvlFoodInfo(){
  const el=document.getElementById('lvl-food-info');
  const foods=['lvl-f1','lvl-f2','lvl-f3','lvl-f4'].map(k=>lvlSlots[k]).filter(Boolean);
  if(!el) return;
  if(foods.length===0){ el.classList.add('hidden'); return; }
  el.innerHTML=foods.map(f=>`${f.race} Lv${f.level} → +${xpFromNFT(f).toLocaleString()} XP`).join(' · ');
  el.classList.remove('hidden');
}

// ASCENDER — validación
function checkForgeAscReady() {
  const {main,s1,s2,s3}=forgeSlots;
  updateForgeAscInfo();
  // Pista cuando faltan sacrificios: antes el botón quedaba deshabilitado
  // sin decir por qué (y con "Solo compatibles" el selector se veía
  // vacío sin explicación).
  const hint=document.getElementById('forge-hint');
  if(hint){
    if(!main) hint.classList.add('hidden');
    else {
      const missing=['s1','s2','s3'].filter(s=>!forgeSlots[s]).length;
      if(missing>0){ hint.textContent=`Te faltan ${missing} sacrificio(s) idéntico(s) a ${main.race}/${main.lineage} ${main.rarity}. Usa AUTO-SELECCIONAR o elige uno a uno.`; hint.classList.remove('hidden'); }
      else hint.classList.add('hidden');
    }
  }
  if(!main||!s1||!s2||!s3){
    document.getElementById('forge-preview').classList.add('hidden');
    document.getElementById('forge-cost').classList.add('hidden');
    const btn=document.getElementById('forge-btn');
    btn.disabled=true; btn.classList.add('opacity-40','cursor-not-allowed');
    return;
  }
  const ok=s1.race===main.race&&s2.race===main.race&&s3.race===main.race&&
            s1.lineage===main.lineage&&s2.lineage===main.lineage&&s3.lineage===main.lineage&&
            s1.rarity===main.rarity&&s2.rarity===main.rarity&&s3.rarity===main.rarity;
  const nextRarity=RARITY_ORDER[RARITY_ORDER.indexOf(main.rarity)+1];
  document.getElementById('forge-preview').classList.remove('hidden');
  document.getElementById('forge-cost').classList.remove('hidden');
  const rt=document.getElementById('forge-result-text');
  const btn=document.getElementById('forge-btn');
  if(ok&&nextRarity){
    rt.innerHTML=`<span style="color:${RARITIES[nextRarity].color}">${main.race}/${main.lineage} → ${nextRarity.toUpperCase()}</span>`;
    btn.disabled=false; btn.classList.remove('opacity-40','cursor-not-allowed');
  } else {
    rt.innerHTML='<span class="text-bear">⚠ Los 4 NFTs deben ser idénticos</span>';
    btn.disabled=true; btn.classList.add('opacity-40','cursor-not-allowed');
  }
  ccForgeFx();
}
async function executeForge() {
  const {main,s1,s2,s3}=forgeSlots;
  if(!main||!s1||!s2||!s3) return;
  const nextRarity=RARITY_ORDER[RARITY_ORDER.indexOf(main.rarity)+1];
  // REAL con sesión: POST /api/forge/ascend {main_id, sacrifice_ids}
  // (token_id del servidor). El servidor cobra 50 $TICK, quema los 3
  // sacrificios y sube la rareza; si rechaza, se muestra SU mensaje.
  if(apiToken){
    try{
      const res=await apiFetch('/api/forge/ascend',{method:'POST',
        body:JSON.stringify({main_id:main.token_id, sacrifice_ids:[s1.token_id,s2.token_id,s3.token_id]})});
      bumpMission('forge');
      await loadMyGladiators();
      await syncProfileFromServer();
      resetAllForge();
      alert(`🔥 ¡FUSIÓN EXITOSA!\n${main.race}/${main.lineage} → ${res.new_rarity.toUpperCase()}\n−${res.tick_spent} $TICK`);
      showView('view-barracks');
    }catch(e){ alert('No se pudo ascender: '+e.message); }
    return;
  }
  // DEMO sin sesión: como antes, en local.
  if(PLAYER.tick<50){alert('Necesitas 50 $TICK');return;}
  PLAYER.tick-=50;
  inventory=inventory.filter(n=>n.id!==s1.id&&n.id!==s2.id&&n.id!==s3.id);
  const t=inventory.find(n=>n.id===main.id);
  if(t) t.rarity=nextRarity;
  updateHeader(); resetAllForge();
  bumpMission('forge');
  alert(`🔥 ¡FUSIÓN EXITOSA!\n${main.race}/${main.lineage} → ${nextRarity.toUpperCase()}\n−50 $TICK`);
  showView('view-barracks');
}

// NIVEL — validación y ejecución
function checkForgeLvlReady() {
  const mainNFT=lvlSlots['lvl-main'];
  const foods=['lvl-f1','lvl-f2','lvl-f3','lvl-f4'].map(k=>lvlSlots[k]).filter(Boolean);
  if(!mainNFT||foods.length===0){document.getElementById('lvl-preview').classList.add('hidden');return;}
  if(mainNFT.level>=MAX_LEVEL){
    document.getElementById('lvl-preview').classList.remove('hidden');
    document.getElementById('lvl-preview-text').innerHTML='<span class="text-tick">Nivel máximo alcanzado (50). Usa Renacimiento.</span>';
    return;
  }
  const totalXP=foods.reduce((a,n)=>a+xpFromNFT(n),0);
  let simLevel=mainNFT.level, simXP=mainNFT.xp+totalXP, levelsGained=0;
  while(simLevel<MAX_LEVEL&&simXP>=xpToNextLevel(simLevel)){simXP-=xpToNextLevel(simLevel);simLevel++;levelsGained++;}
  updateLvlMainInfo();
  updateLvlFoodInfo();
  document.getElementById('lvl-preview').classList.remove('hidden');
  document.getElementById('lvl-preview-text').innerHTML=`
    <div class="flex justify-between"><span class="text-muted">XP que recibirá:</span><span class="text-purple-400 font-bold">+${totalXP.toLocaleString()} XP</span></div>
    <div class="flex justify-between"><span class="text-muted">Alimento:</span><span class="text-purple-300 font-mono text-right">${foods.map(f=>f.race+' Lv'+f.level+' (+'+xpFromNFT(f).toLocaleString()+')').join(', ')}</span></div>
    <div class="flex justify-between"><span class="text-muted">Niveles ganados:</span><span class="${levelsGained>0?'text-bull':'text-muted'} font-bold">+${levelsGained} ${levelsGained>0?'🎉':''}</span></div>
    <div class="flex justify-between"><span class="text-muted">Nivel final:</span><span class="text-white font-bold">Lv ${simLevel}</span></div>`;
  const btn=document.getElementById('lvl-btn');
  btn.disabled=false; btn.classList.remove('opacity-40','cursor-not-allowed');
  ccForgeFx();
}
async function executeFeed() {
  const mainNFT=lvlSlots['lvl-main'];
  const foods=['lvl-f1','lvl-f2','lvl-f3','lvl-f4'].map(k=>lvlSlots[k]).filter(Boolean);
  if(!mainNFT||foods.length===0) return;
  // REAL con sesión: POST /api/forge/feed {main_id, food_ids: 1–4}.
  // Gratis; el servidor calcula la XP (rareza × nivel del alimento),
  // quema el alimento y devuelve nivel/XP nuevos.
  if(apiToken){
    try{
      const res=await apiFetch('/api/forge/feed',{method:'POST',
        body:JSON.stringify({main_id:mainNFT.token_id, food_ids:foods.map(f=>f.token_id)})});
      bumpMission('forge');
      await loadMyGladiators();
      await syncProfileFromServer();
      resetAllForge();
      alert(`⬆ ¡NIVEL SUBIDO!\n${mainNFT.race}/${mainNFT.lineage}\n+${res.xp_gained.toLocaleString()} XP · Nivel actual: ${res.new_level}`);
      showView('view-barracks');
    }catch(e){ alert('No se pudo alimentar: '+e.message); }
    return;
  }
  // DEMO sin sesión: como antes, en local.
  const totalXP=foods.reduce((a,n)=>a+xpFromNFT(n),0);
  const foodIds=foods.map(f=>f.id);
  inventory=inventory.filter(n=>!foodIds.includes(n.id));
  const target=inventory.find(n=>n.id===mainNFT.id);
  if(target){
    const levelsGained=addXP(target,totalXP);
    alert(`⬆ ¡NIVEL SUBIDO!\n${target.race}/${target.lineage}\n+${totalXP.toLocaleString()} XP · ${levelsGained>0?'+'+levelsGained+' nivel(es)':'XP acumulado'}\nNivel actual: ${target.level}`);
  }
  updateHeader(); resetAllForge(); bumpMission('forge'); showView('view-barracks');
}

// RENACIMIENTO — validación y ejecución
function checkForgeRenReady() {
  const {main,sac}={'main':renSlots['ren-main'],'sac':renSlots['ren-sac']};
  updateForgeRenInfo();
  const btn=document.getElementById('ren-btn');
  const prev=document.getElementById('ren-preview');
  if(!main||!sac){prev.classList.add('hidden');btn.disabled=true;btn.classList.add('opacity-40','cursor-not-allowed');ccForgeFx();return;}
  const valid=main.level>=MAX_LEVEL&&sac.level>=MAX_LEVEL&&main.race===sac.race&&main.lineage===sac.lineage&&main.id!==sac.id;
  prev.classList.remove('hidden');
  const rebirthsAfter=(main.rebirths||0)+1;
  if(valid&&rebirthsAfter<=MAX_REBIRTHS){
    document.getElementById('ren-preview-text').innerHTML=`${main.race}/${main.lineage} renacerá al Lv1 con +${rebirthsAfter*50}% stats permanente`;
    btn.disabled=false; btn.classList.remove('opacity-40','cursor-not-allowed');
  } else if(rebirthsAfter>MAX_REBIRTHS){
    document.getElementById('ren-preview-text').innerHTML=`<span class="text-bear">Máximo de renacimientos (${MAX_REBIRTHS}) alcanzado</span>`;
    btn.disabled=true; btn.classList.add('opacity-40','cursor-not-allowed');
  } else {
    document.getElementById('ren-preview-text').innerHTML='<span class="text-bear">⚠ Se requieren dos NFTs idénticos al Lv50</span>';
    btn.disabled=true; btn.classList.add('opacity-40','cursor-not-allowed');
  }
  ccForgeFx();
}
async function executeRebirth() {
  const main=renSlots['ren-main'], sac=renSlots['ren-sac'];
  if(!main||!sac) return;
  // REAL con sesión: POST /api/forge/rebirth {main_id, sacrifice_id}.
  // Cuesta 100 $TICK; ambos Lv50, misma raza+linaje (la rareza no
  // tiene que coincidir). El principal vuelve a Lv1 con +50% por renacimiento.
  if(apiToken){
    try{
      const res=await apiFetch('/api/forge/rebirth',{method:'POST',
        body:JSON.stringify({main_id:main.token_id, sacrifice_id:sac.token_id})});
      bumpMission('forge');
      await loadMyGladiators();
      await syncProfileFromServer();
      resetAllForge();
      alert(`🔄 ¡RENACIMIENTO COMPLETADO!\n${main.race}/${main.lineage} volvió al Lv1\n+${res.stat_bonus_pct}% stats permanente (renacimiento ${res.rebirths}/5)\n−${res.tick_spent} $TICK`);
      showView('view-barracks');
    }catch(e){ alert('No se pudo renacer: '+e.message); }
    return;
  }
  // DEMO sin sesión: como antes, en local.
  if(PLAYER.tick<100){alert('Necesitas 100 $TICK');return;}
  PLAYER.tick-=100;
  inventory=inventory.filter(n=>n.id!==sac.id);
  const target=inventory.find(n=>n.id===main.id);
  if(target){target.level=1;target.xp=0;target.rebirths=(target.rebirths||0)+1;}
  updateHeader(); resetAllForge(); bumpMission('forge');
  alert(`🔄 ¡RENACIMIENTO COMPLETADO!\n${main.race}/${main.lineage} volvió al Lv1\n+${target.rebirths*50}% stats permanente\n−100 $TICK`);
  showView('view-barracks');
}

// =============================================
// FORJA INTERACTIVA — solo efectos visuales (la lógica no se toca).
// ccForgeFx sincroniza el fuego (calor según huecos llenos de la
// pestaña activa), el brillo de los huecos llenos y el brillo del
// botón cuando está listo. ccForgeBurn es la animación de fundido
// (1.5 s) que se ve antes del resultado de fundir/alimentar/renacer.
// =============================================
function ccForgeFx(){
  const view=document.getElementById('view-forge'); if(!view) return;
  const tab=forgeMode||'asc';
  const keys={asc:['main','s1','s2','s3'],lvl:['lvl-main','lvl-f1','lvl-f2','lvl-f3','lvl-f4'],ren:['ren-main','ren-sac']}[tab]||[];
  const slots={asc:forgeSlots,lvl:lvlSlots,ren:renSlots}[tab]||{};
  const filled=keys.filter(k=>slots[k]).length;
  view.style.setProperty('--cc-forge-heat', keys.length?filled/keys.length:0);
  const t=document.getElementById('forge-heat-text'); if(t) t.textContent=filled+'/'+keys.length;
  const bar=document.getElementById('forge-heat-bar'); if(bar) bar.style.width=Math.round((keys.length?filled/keys.length:0)*100)+'%';
  ['forge-btn','lvl-btn','ren-btn'].forEach(id=>{ const b=document.getElementById(id); if(b) b.classList.toggle('cc-forge-ready', !b.disabled); });
}
let _ccForging=false;
function ccForgeBurn(){
  return new Promise(res=>{
    const o=document.getElementById('forge-burn'); if(!o) return res();
    o.classList.add('cc-forge-burn-on');
    document.getElementById('view-forge')?.classList.add('cc-forge-burning');
    setTimeout(()=>{ o.classList.remove('cc-forge-burn-on'); document.getElementById('view-forge')?.classList.remove('cc-forge-burning'); res(); }, 1500);
  });
}
// Envolver los 3 ejecutar sin tocar sus funciones: la animación se ve
// primero y luego corre la lógica original (con su guarda anti-doble).
const _ccExecuteForge=executeForge, _ccExecuteFeed=executeFeed, _ccExecuteRebirth=executeRebirth;
async function _ccForgeRun(fn){ if(_ccForging) return; _ccForging=true; try{ await ccForgeBurn(); return await fn(); } finally { _ccForging=false; } }
executeForge=function(){ return _ccForgeRun(_ccExecuteForge); };
executeFeed=function(){ return _ccForgeRun(_ccExecuteFeed); };
executeRebirth=function(){ return _ccForgeRun(_ccExecuteRebirth); };

