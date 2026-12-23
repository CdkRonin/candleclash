document.currentScript.outerHTML = `<!-- HEADER -->
<header id="app-header" class="hidden fixed top-0 w-full h-16 bg-panel border-b border-gray-800/60 z-50 flex items-center justify-between px-3 flex-none">
  <div class="flex items-center gap-2">
    <div class="w-10 h-10 rounded-full border border-gray-600 overflow-hidden bg-gray-800 flex-none">
      <img id="hdr-avatar-img" src="assets-3d/cards/humano.png?v=2" class="w-full h-full object-cover"/>
    </div>
    <div class="flex flex-col leading-tight">
      <span class="text-[10px] text-muted font-bold">🏆 TROFEOS</span>
      <span id="hdr-trophies" class="text-xs font-mono font-bold text-white">🏆 1,250</span>
    </div>
  </div>
  <div class="flex-1 mx-3 ticker-wrap text-[10px] font-mono font-bold bg-black/30 rounded px-2 py-1">
    <div id="ticker-inner" class="ticker-inner text-gray-300">Cargando precios…</div>
  </div>
  <div class="flex flex-col items-end leading-tight">
    <div class="flex items-center gap-2">
      <span id="hdr-tick" class="text-xs font-mono font-bold text-tick">1000 $TICK</span>
      <span id="hdr-usdt" class="text-xs font-mono font-bold text-bull">500 USDT</span>
    </div>
    <div class="flex items-center gap-2">
      <span id="hdr-energy" class="text-[10px] font-mono font-bold text-yellow-300">⚡ 10/10</span>
      <button onclick="openWallet()" class="text-[10px] text-muted font-bold underline">Billetera</button>
    </div>
  </div>
</header>

`;
