document.currentScript.outerHTML = `  <!-- BARRACAS -->
  <div id="view-barracks" class="hidden view p-4">
    <p class="cc-view-eyebrow">BARRACAS · TU ESCUADRÓN</p>
    <div class="flex items-center justify-between mb-3">
      <h2 class="cc-view-title">MIS GLADIADORES</h2>
      <div class="flex items-center gap-2">
        <button id="barracks-clear-filter" onclick="filterRarity('all')" class="hidden text-[10px] font-bold text-bull">× Limpiar filtro</button>
        <span id="barracks-count" class="text-xs text-muted font-mono"></span>
      </div>
    </div>
    <!-- Solo visible con sesión real: reclutar (mint) en el backend -->
    <div id="barracks-api" class="hidden mb-3"></div>
    <div class="flex gap-2 mb-3 overflow-x-auto pb-1">
      <button onclick="filterRarity('all')" id="filter-all" class="filter-btn flex-none text-[10px] font-bold px-3 py-1.5 rounded-full bg-bull text-black">TODOS</button>
      <button onclick="filterRarity('Cobre')" id="filter-Cobre" class="filter-btn flex-none text-[10px] font-bold px-3 py-1.5 rounded-full bg-panel2 border border-gray-700 text-muted">COBRE</button>
      <button onclick="filterRarity('Bronce')" id="filter-Bronce" class="filter-btn flex-none text-[10px] font-bold px-3 py-1.5 rounded-full bg-panel2 border border-gray-700 text-muted">BRONCE</button>
      <button onclick="filterRarity('Plata')" id="filter-Plata" class="filter-btn flex-none text-[10px] font-bold px-3 py-1.5 rounded-full bg-panel2 border border-gray-700 text-muted">PLATA</button>
      <button onclick="filterRarity('Oro')" id="filter-Oro" class="filter-btn flex-none text-[10px] font-bold px-3 py-1.5 rounded-full bg-panel2 border border-gray-700 text-muted">ORO</button>
      <button onclick="filterRarity('Diamante')" id="filter-Diamante" class="filter-btn flex-none text-[10px] font-bold px-3 py-1.5 rounded-full bg-panel2 border border-gray-700 text-muted">DIAMANTE</button>
      <button onclick="filterRarity('Legendario')" id="filter-Legendario" class="filter-btn flex-none text-[10px] font-bold px-3 py-1.5 rounded-full bg-panel2 border border-gray-700 text-muted">LEGENDARIO</button>
    </div>
    <div id="barracks-grid" class="grid grid-cols-2 gap-3"></div>
  </div>

`;
