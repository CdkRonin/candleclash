document.currentScript.outerHTML = `<!-- NAV -->
<nav id="app-nav" class="hidden fixed bottom-0 w-full h-20 bg-panel border-t border-gray-800/80 z-50 px-2 pb-2 flex-none">
  <ul class="flex justify-around items-center h-full">
    <li onclick="showView('view-lobby')"    id="nav-lobby"    class="nav-item flex-1 flex flex-col items-center justify-center text-muted cursor-pointer"><span class="text-2xl mb-0.5">🏠</span><span class="text-[10px] font-bold">INICIO</span></li>
    <li onclick="showView('view-barracks')" id="nav-barracks" class="nav-item flex-1 flex flex-col items-center justify-center text-muted cursor-pointer"><span class="text-2xl mb-0.5">🛡️</span><span class="text-[10px] font-bold">BARRACAS</span></li>
    <li onclick="showView('view-forge')"    id="nav-forge"    class="nav-item flex-1 flex flex-col items-center justify-center text-muted cursor-pointer"><span class="text-2xl mb-0.5">🔥</span><span class="text-[10px] font-bold">FORJA</span></li>
    <li onclick="showView('view-arena')"    id="nav-arena"    class="nav-item flex-1 flex flex-col items-center justify-center text-muted cursor-pointer -translate-y-2">
      <div id="nav-arena-circle" class="bg-main border-2 border-gray-700 w-14 h-14 rounded-full flex items-center justify-center"><span class="sword-green text-xl">⚔</span><span class="sword-red text-xl">⚔</span></div>
      <span class="text-[10px] font-bold mt-0.5">ARENA</span>
    </li>
    <li onclick="showView('view-inventory')" id="nav-inventory" class="nav-item flex-1 flex flex-col items-center justify-center text-muted cursor-pointer"><span class="text-2xl mb-0.5">🎒</span><span class="text-[10px] font-bold">INVENTARIO</span></li>
    <li onclick="showView('view-market')"   id="nav-market"   class="nav-item flex-1 flex flex-col items-center justify-center text-muted cursor-pointer"><span class="text-2xl mb-0.5">📦</span><span class="text-[10px] font-bold">MERCADO</span></li>
  </ul>
</nav>

`;
