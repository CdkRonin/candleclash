document.currentScript.outerHTML = `<!-- MODALES -->
<div id="modal-wallet" class="hidden fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4 overflow-y-auto">
  <div class="w-full max-w-xs">
    <div id="wallet-content" class="bg-panel2 border border-gray-700 rounded-xl p-4 space-y-2"></div>
    <button onclick="closeModal('modal-wallet')" class="mt-4 bg-panel2 border border-gray-700 text-white font-bold py-3 px-10 rounded-xl w-full">CERRAR</button>
  </div>
</div>

<div id="modal-nft" class="hidden fixed inset-0 z-[100] bg-black/95 overflow-y-auto" style="max-height:100dvh">
  <button onclick="closeModal('modal-nft')" class="cc-modal-x" aria-label="Cerrar">×</button>
  <div class="cc-modal-nft-wrap">
    <div id="nft-detail-content" class="w-full max-w-xs"></div>
    <button onclick="closeModal('modal-nft')" class="mt-4 bg-panel2 border border-gray-700 text-white font-bold py-3 px-10 rounded-xl w-full max-w-xs flex-none">CERRAR</button>
  </div>
</div>

<div id="modal-forge-select" class="hidden fixed inset-0 z-[100] bg-black/95 flex flex-col p-4 overflow-y-auto">
  <div class="flex items-center justify-between mb-3">
    <h3 id="forge-select-title" class="font-bold">Selecciona NFT</h3>
    <button onclick="closeModal('modal-forge-select')" class="text-muted text-2xl leading-none">×</button>
  </div>
  <!-- Solo compatibles + filtros (en Subir de nivel: por raza, rareza y linaje). -->
  <label class="flex items-center gap-2 text-xs mb-3 cursor-pointer"><input type="checkbox" id="forge-only-compatible" checked onchange="renderForgeSelectGrid()" class="accent-green-500"> Solo compatibles con esta acción</label>
  <div id="forge-select-filters" class="hidden flex flex-wrap gap-2 mb-3">
    <select id="forge-filter-race" onchange="setForgeFilter('race',this.value)" class="flex-1 min-w-[90px] bg-panel2 border border-gray-700 rounded-lg text-xs py-2 px-2"><option value="all">Raza: todas</option></select>
    <select id="forge-filter-rarity" onchange="setForgeFilter('rarity',this.value)" class="flex-1 min-w-[90px] bg-panel2 border border-gray-700 rounded-lg text-xs py-2 px-2"><option value="all">Rareza: todas</option></select>
    <select id="forge-filter-lineage" onchange="setForgeFilter('lineage',this.value)" class="flex-1 min-w-[90px] bg-panel2 border border-gray-700 rounded-lg text-xs py-2 px-2"><option value="all">Linaje: todos</option></select>
  </div>
  <div id="forge-select-grid" class="grid grid-cols-2 gap-3"></div>
</div>

<div id="modal-pack-result" class="hidden fixed inset-0 z-[100] bg-black/95 flex flex-col items-center p-4 overflow-y-auto">
  <div class="w-full max-w-md flex flex-col items-center pt-6">
    <h2 id="pack-result-title" class="text-tick font-extrabold text-xl mb-4 animate-pulse">¡CAJA ABIERTA!</h2>
    <div id="pack-result-cards" class="flex flex-wrap justify-center gap-3 mb-6 w-full"></div>
    <p id="pack-result-extra" class="text-xs text-muted text-center mb-4 max-w-xs"></p>
    <button onclick="closeModal('modal-pack-result');showView('view-barracks')" class="bg-bull text-black font-bold py-3 px-10 rounded-xl w-full max-w-xs mb-8">IR A BARRACAS →</button>
  </div>
</div>

<!-- Reclamo de misión (XP): elige a qué gladiador va el XP. Si no
     eliges, el servidor lo asigna al de menor nivel. -->
<div id="modal-mission-xp" class="hidden fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4 overflow-y-auto">
  <div class="w-full max-w-xs bg-panel2 border border-gray-700 rounded-xl p-4">
    <h3 class="font-bold text-center mb-1">🎯 Reclamar misión</h3>
    <p id="mission-xp-label" class="text-xs text-muted text-center mb-3"></p>
    <label class="text-[10px] text-muted font-bold tracking-widest">¿A QUÉ GLADIADOR VA EL XP?</label>
    <select id="mission-xp-select" class="w-full bg-panel border border-gray-700 rounded-lg text-sm py-2.5 px-3 mt-1 mb-3"></select>
    <button onclick="confirmClaimMission()" class="bg-bull text-black font-bold py-3 px-10 rounded-xl w-full mb-2">RECLAMAR XP</button>
    <button onclick="closeModal('modal-mission-xp')" class="text-muted text-xs font-bold py-2 w-full">CANCELAR</button>
  </div>
</div>

<div id="modal-create" class="hidden fixed inset-0 z-[100] bg-black/95 flex flex-col items-center p-4 overflow-y-auto">
  <div class="w-full max-w-md pt-6">
    <h2 class="text-bull font-extrabold text-xl mb-1 text-center">⚔ CREAR GLADIADOR</h2>
    <p class="text-[11px] text-muted text-center mb-4">Cobre · Lv1 · elige raza y linaje, o déjalo al azar</p>
    <label class="text-[10px] text-muted font-bold tracking-widest">NOMBRE (OPCIONAL)</label>
    <input id="create-name" maxlength="20" placeholder="Nombre (opcional, p. ej. Humano · BTC)" class="w-full bg-panel2 border border-gray-700 rounded-xl text-sm py-2.5 px-3 mt-1 mb-4 outline-none focus:border-bull"/>
    <label class="text-[10px] text-muted font-bold tracking-widest">RAZA</label>
    <div id="create-race-grid" class="grid grid-cols-3 gap-2 mt-1 mb-4"></div>
    <label class="text-[10px] text-muted font-bold tracking-widest">LINAJE</label>
    <div id="create-lineage-grid" class="grid grid-cols-3 gap-2 mt-1 mb-5"></div>
    <button onclick="confirmCreateGladiator()" class="bg-bull text-black font-bold py-3 px-10 rounded-xl w-full mb-2">CREAR GLADIADOR</button>
    <button onclick="randomCreateGladiator()" class="bg-panel2 border border-gray-700 text-white font-bold py-3 px-10 rounded-xl w-full mb-2">🎲 ALEATORIO</button>
    <button onclick="closeModal('modal-create')" class="text-muted text-xs font-bold py-2 w-full">CANCELAR</button>
  </div>
</div>

`;
