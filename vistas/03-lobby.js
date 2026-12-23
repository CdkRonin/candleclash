document.currentScript.outerHTML = `  <!-- LOBBY -->
  <div id="view-lobby" class="hidden view p-4 space-y-4">
    <p class="cc-view-eyebrow">INICIO · TU ESCUADRÓN</p>
    <h2 class="cc-view-title">INICIO</h2>
    <div class="bg-panel2 rounded-xl p-3 flex items-center gap-3">
      <div class="w-12 h-12 rounded-full overflow-hidden border-2 border-bull flex-none"><img id="lobby-avatar-img" src="assets-3d/cards/humano.png?v=2" class="w-full h-full object-cover"/></div>
      <div><p id="lobby-player-name" class="font-bold text-sm">Jugador_001</p><p class="text-xs text-muted font-mono"><span id="lobby-trophies">1,250</span> 🏆 trofeos</p></div>
      <div class="ml-auto text-right">
        <p class="text-xs font-mono text-tick font-bold" id="lobby-tick">1000 $TICK</p>
        <p class="text-xs font-mono text-bull font-bold" id="lobby-usdt">500 USDT</p>
      </div>
    </div>
    <div class="bg-panel border border-gray-800 rounded-xl p-3">
      <h3 class="text-[10px] font-bold text-muted mb-2 tracking-widest">⚙ AJUSTES</h3>
      <div class="flex items-center justify-between gap-3">
        <div>
          <p class="text-xs font-semibold">Modo ligero</p>
          <p class="text-[11px] text-muted">Para teléfonos viejos: la pelea sigue en 3D, solo baja un poco la calidad para que corra suave.</p>
        </div>
        <button id="cc-light-toggle" class="cc-light-switch" onclick="ccToggleLightMode()" aria-label="Activar o desactivar el modo ligero"></button>
      </div>
      <div class="mt-3">
        <p class="text-xs font-semibold">Tu nombre de usuario</p>
        <p class="text-[11px] text-muted">Sale arriba de tu barra de vida en las peleas.</p>
        <div class="flex gap-2 mt-2">
          <input id="cc-username-input" maxlength="20" placeholder="Ej. Ronin" class="flex-1 min-w-0 bg-panel2 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white">
          <button onclick="ccSaveUserName()" class="bg-bull text-black font-bold px-4 py-2 rounded-xl text-sm">GUARDAR</button>
        </div>
        <p id="cc-username-msg" class="text-[11px] text-muted mt-1"></p>
      </div>
    </div>
    <div class="bg-panel border border-gray-800 rounded-xl p-3">
      <h3 class="text-[10px] font-bold text-muted mb-2 tracking-widest">MISIONES DIARIAS</h3>
      <div class="space-y-2">
        <div class="flex items-center justify-between"><div class="flex items-center gap-2"><span class="text-lg">⚔️</span><div><p class="text-xs font-semibold">Ganar 3 batallas</p><div class="w-24 h-1.5 bg-gray-800 rounded mt-1"><div id="m1-bar" class="h-full bg-bull rounded" style="width:0%"></div></div></div></div><span class="flex flex-col items-end"><span id="m1-count" class="text-[10px] font-mono text-muted">0/3</span><span id="m1-reward" class="text-xs font-mono text-purple-400">+120 XP</span></span></div>
        <div class="flex items-center justify-between"><div class="flex items-center gap-2"><span class="text-lg">📦</span><div><p class="text-xs font-semibold">Abrir 1 caja</p><div class="w-24 h-1.5 bg-gray-800 rounded mt-1"><div id="m2-bar" class="h-full bg-bull rounded" style="width:0%"></div></div></div></div><span class="flex flex-col items-end"><span id="m2-count" class="text-[10px] font-mono text-muted">0/1</span><span id="m2-reward" class="text-xs font-mono text-purple-400">+40 XP</span></span></div>
        <div class="flex items-center justify-between"><div class="flex items-center gap-2"><span class="text-lg">🔥</span><div><p class="text-xs font-semibold">Usar la Forja</p><div class="w-24 h-1.5 bg-gray-800 rounded mt-1"><div id="m3-bar" class="h-full bg-bull rounded" style="width:0%"></div></div></div></div><span class="flex flex-col items-end"><span id="m3-count" class="text-[10px] font-mono text-muted">0/1</span><span id="m3-reward" class="text-xs font-mono text-purple-400">+80 XP</span></span></div>
      </div>
    </div>
    <div class="bg-panel border border-tick rounded-xl p-4 relative shadow-[0_0_12px_rgba(255,215,0,.15)]">
      <div class="absolute top-0 right-0 bg-tick text-black text-[9px] font-bold px-2 py-1 rounded-bl-lg">Requisito: gladiador Lv25+</div>
      <h3 class="text-tick font-bold text-sm mb-1">🏆 Gran Torneo Semanal</h3>
      <p class="text-xs text-muted mb-3">Premio por anunciar · Se publicará cuando se abra la inscripción</p>
      <button id="gran-torneo-btn" onclick="explainGranTorneo()" class="w-full bg-gray-800 text-muted font-bold py-2 rounded-lg text-sm">🔒 BLOQUEADO</button>
      <p id="gran-torneo-note" class="text-[10px] text-muted text-center mt-2"></p>
    </div>
    <div class="bg-panel border border-gray-800 rounded-xl p-4">
      <h3 class="text-white font-bold text-sm mb-1">⚔️ Torneo de Liga</h3>
      <p class="text-xs text-muted mb-3">Clasificatorio diario · <span class="text-yellow-300">Próximamente</span></p>
      <button onclick="showView('view-arena')" class="w-full bg-bull text-black font-bold py-2 rounded-lg text-sm">⚔ PRACTICAR EN LA ARENA</button>
      <p class="text-[10px] text-muted text-center mt-2">El Torneo de Liga aún no está activo. Tus batallas en la Arena son de práctica por ahora.</p>
    </div>
    <div class="bg-panel border border-gray-800 rounded-xl p-3">
      <h3 class="text-[10px] font-bold text-muted mb-2 tracking-widest">HISTORIAL</h3>
      <div id="lobby-history" class="space-y-2"></div>
    </div>
  </div>

`;
