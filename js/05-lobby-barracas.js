// =============================================
// LOBBY
// =============================================
function renderLobby() {
  document.getElementById('lobby-tick').textContent     = PLAYER.tick.toLocaleString()+' $TICK';
  document.getElementById('lobby-usdt').textContent     = PLAYER.usdt.toLocaleString()+' USDT';
  document.getElementById('lobby-trophies').textContent = PLAYER.trophies.toLocaleString();
  document.getElementById('lobby-avatar-img').src = raceImg(inventory[0]?.race||'Humano');
  renderMissions();
  renderTournaments();
  document.getElementById('lobby-history').innerHTML = PLAYER.battleHistory.map(b=>`
    <div class="flex items-center justify-between text-xs">
      <span class="${b.result==='WIN'?'text-bull':'text-bear'} font-bold font-mono">${b.result==='WIN'?'✓ VICTORIA':'✗ DERROTA'}</span>
      <span class="text-muted">vs ${escHtml(b.rival)}</span>
      <span class="text-tick font-mono">${b.reward||'-'}</span>
    </div>`).join('');
}

// =============================================
// BARRACAS
// =============================================
function renderBarracks() {
  const list = currentRarityFilter==='all' ? inventory : inventory.filter(n=>n.rarity===currentRarityFilter);
  const countEl=document.getElementById('barracks-count');
  if(countEl) countEl.textContent = list.length+'/'+inventory.length+' NFTs' + (currentRarityFilter!=='all' ? ' · filtro: '+currentRarityFilter : '');
  const clearBtn=document.getElementById('barracks-clear-filter');
  if(clearBtn) clearBtn.classList.toggle('hidden', currentRarityFilter==='all');
  // Aviso cuando hay gladiadores de demostración mezclados con los
  // reales (vienen de las cajas simuladas): no pelean batallas reales.
  const demoCount = apiToken ? inventory.filter(n=>!n.fromApi).length : 0;
  const demoNote = demoCount>0
    ? `<div class="col-span-2 bg-panel2 border border-yellow-700 rounded-xl p-3 text-center"><p class="text-[11px] text-yellow-300 font-bold">⚠ ${demoCount} gladiador(es) de demostración (de cajas simuladas): no pelean batallas reales ni gastan energía.</p></div>`
    : '';
  // Panel de recluta (abre el creador): con sesión, mint real en el
  // backend. Límite: 2 gladiadores gratis por wallet; muestra cuántos
  // quedan y desactiva el botón al llegar al límite. Sin sesión, el
  // creador también se muestra y crea un gladiador DEMO local.
  const apiPanel = document.getElementById('barracks-api');
  if(apiPanel){
    if(apiToken){
      apiPanel.classList.remove('hidden');
      const FREE_MINT_LIMIT = 2;
      const realCount = inventory.filter(n=>n.fromApi).length;
      // Economía v2: los 2 reclutas gratis SOLO se desbloquean al
      // comprar una caja desde $10 (el servidor lo dice con
      // free_recruits_eligible). Sin caja, el botón no aparece y se
      // explica por qué.
      const out = PLAYER.freeRecruitsClaimed || realCount >= FREE_MINT_LIMIT;
      if(PLAYER.freeRecruitsEligible===false && !out){
        apiPanel.innerHTML = `<button onclick="showView('view-market')" class="w-full bg-tick text-black font-bold py-3 rounded-xl text-sm">📦 COMPRAR UNA CAJA PARA DESBLOQUEAR RECLUTAS</button>
      <p class="text-[10px] text-muted text-center mt-1">Los 2 reclutas gratis se desbloquean al comprar una caja desde $10 (Escuadrón o mayor) · 1 vez por cuenta</p>`;
      } else {
        apiPanel.innerHTML = `<button onclick="openCreateModal()" ${out?'disabled':''} class="w-full ${out?'bg-panel2 text-muted cursor-not-allowed':'bg-bull text-black'} font-bold py-3 rounded-xl text-sm">${out?'LÍMITE DE RECLUTAS GRATIS ALCANZADO':'＋ CREAR GLADIADOR · GRATIS'}</button>
      <p class="text-[10px] text-muted text-center mt-1">${out?'Ya tienes tus 2 gladiadores gratis.':'Te quedan '+Math.max(0, FREE_MINT_LIMIT - realCount)+' de 2 reclutamientos gratis · Cobre Lv1, elige raza, linaje y nombre'}</p>`;
      }
    } else {
      apiPanel.classList.remove('hidden');
      apiPanel.innerHTML = `<button onclick="openCreateModal()" class="w-full bg-bull text-black font-bold py-3 rounded-xl text-sm">＋ CREAR GLADIADOR · DEMO</button>
      <p class="text-[10px] text-muted text-center mt-1">Modo invitado: el gladiador es de demostración (local, no se guarda en el servidor) · Conecta tu wallet para reclutar gladiadores reales</p>`;
    }
  }
  document.getElementById('barracks-grid').innerHTML = demoNote + (list.length===0
    ? `<div class="col-span-2 bg-panel border border-gray-800 rounded-xl p-4 text-center">
         <p class="text-sm font-bold mb-1">Sin gladiadores todavía</p>
         <p class="text-xs text-muted">${apiToken?'Recluta tu primer gladiador gratis con el botón de arriba.':'Conecta tu wallet con MetaMask para reclutar gladiadores reales.'}</p>
       </div>`
    : list.map(n=>nftCard(n,{onclick:`openNFTDetail(${n.id})`})).join(''));
}
function filterRarity(r) {
  currentRarityFilter=r;
  document.querySelectorAll('.filter-btn').forEach(b=>{b.classList.remove('bg-bull','text-black');b.classList.add('bg-panel2','border','border-gray-700','text-muted');});
  const btn=document.getElementById('filter-'+r);
  if(btn){btn.classList.add('bg-bull','text-black');btn.classList.remove('bg-panel2','border','border-gray-700','text-muted');}
  renderBarracks();
}
// Modal de la tarjeta: la animación del puño (rig nuevo). Si el video
// del puño no carga, se vuelve a la imagen estática de la raza.
function modalPunchFallback(el, race){
  var img=document.createElement('img');
  img.src=raceImg(race); img.className='w-full object-contain';
  img.style.cssText='max-height:220px;background:#181A20';
  el.replaceWith(img);
}
function openNFTDetail(id) {
  const nft=inventory.find(n=>n.id===id); if(!nft) return;
  const lg=LINEAGES[nft.lineage]||LINEAGES.BTC, rr=RARITIES[nft.rarity]||RARITIES.Cobre;
  const s=getStats(nft);
  const ab=abilityOf(nft);
  const xpNeed=nft.level>=MAX_LEVEL?'MÁX':xpToNextLevel(nft.level);
  const xpPct=nft.level>=MAX_LEVEL?100:Math.round(nft.xp/xpToNextLevel(nft.level)*100);
  document.getElementById('nft-detail-content').innerHTML=`
    <div class="border-2 rounded-xl overflow-hidden mb-3" style="border-color:${rr.color}">
      <video src="assets-3d/hero-punch/${raceVideo(nft.race)}.mp4" class="w-full object-contain" style="max-height:220px;background:#000" muted autoplay loop playsinline preload="auto" onerror="modalPunchFallback(this,'${nft.race}')"></video>
    </div>
    <div class="bg-panel2 rounded-xl p-3 space-y-1.5 mb-3">
      <div class="flex justify-between"><span class="text-xs text-muted">Nombre</span><span class="text-xs font-bold">${escHtml(gladiatorName(nft))}</span></div>
      <div class="flex justify-between"><span class="text-xs text-muted">Raza</span><span class="text-xs font-bold">${nft.race}</span></div>
      <div class="flex justify-between"><span class="text-xs text-muted">Linaje</span><span class="text-xs font-bold" style="color:${lg.color}">${nft.lineage} — ${lg.attr}</span></div>
      <div class="flex justify-between"><span class="text-xs text-muted">Rareza</span><span class="text-xs font-bold" style="color:${rr.color}">${nft.rarity}</span></div>
      <div class="pt-1 border-t border-gray-800">
        <div class="flex justify-between"><span class="text-xs text-muted">Habilidad</span><span class="text-xs font-bold text-purple-300">✨ ${ab.nombre}</span></div>
        <p class="text-[10px] text-muted mt-0.5">${ab.descripcion} · cada ${ab.cooldown} rondas</p>
      </div>
      <div class="flex justify-between"><span class="text-xs text-muted">Nivel</span><span class="text-xs font-bold">${nft.level} / ${MAX_LEVEL} ${nft.rebirths?`· 🔄×${nft.rebirths}`:''}</span></div>
      <div><div class="flex justify-between text-xs mb-1"><span class="text-muted">XP</span><span class="font-mono">${nft.xp} / ${xpNeed}</span></div><div class="xp-bar"><div class="xp-fill" style="width:${xpPct}%"></div></div></div>
    </div>
    <div class="bg-panel2 rounded-xl p-3 space-y-1.5">
      <p class="text-[10px] text-muted font-bold tracking-widest mb-1">STATS ACTUALES</p>
      ${fichaStatsHtml(nft)}
    </div>`;
  openModal('modal-nft');
}
function sbar(label,val,max,color){
  const pct=Math.min(100,Math.round(val/max*100));
  return `<div class="flex items-center gap-2"><span class="text-[10px] w-24 text-muted">${label}</span><div class="flex-1 h-1.5 bg-gray-800 rounded"><div class="h-full rounded" style="width:${pct}%;background:${color}"></div></div><span class="text-[9px] font-mono w-12 text-right">${val.toLocaleString()}</span></div>`;
}

