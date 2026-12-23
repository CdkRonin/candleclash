document.currentScript.outerHTML = `  <!-- ARENA -->
  <div id="view-arena" class="hidden view p-4 flex flex-col">
    <!-- Aviso visible cuando TODO el 3D falla (Orden Yordi 2026-12-10:
         sin respaldo 2D): f3dRealFail lo muestra con REINTENTAR;
         resetArena y f3dShowRealUI lo ocultan. -->
    <div id="f3d-retry-banner" class="hidden bg-red-900/60 border border-red-500 rounded-xl p-3 mb-3 text-center">
      <p id="f3d-retry-text" class="text-sm font-bold text-red-100">La arena 3D no cargó. Revisa tu conexión y toca reintentar.</p>
      <button onclick="f3dRetry()" class="mt-2 bg-red-500 text-white font-bold py-2 px-6 rounded-xl text-sm">↻ REINTENTAR</button>
    </div>
    <div id="arena-select">
      <p class="cc-arena-eyebrow">MODO DE JUEGO · ELIGE TU LUCHADOR</p>
      <h2 class="cc-view-title mb-3" style="text-align:center">⚔️ SELECCIONA TU GLADIADOR</h2>
      <!-- Sin caja: con sesión y sin haber comprado ninguna caja, la
           Arena es solo demo. No se bloquea nada: es una invitación
           a comprar una caja en el Mercado para jugar de verdad. -->
      <div id="no-box-banner" class="hidden bg-panel border-2 border-tick rounded-xl p-3 mb-3 text-center">
        <p class="text-sm font-bold text-tick mb-1">📦 Aún no tienes caja</p>
        <p class="text-[11px] text-muted mb-2">Estás en modo demo: para tener gladiadores reales y ganar $TICK de verdad, compra una caja en el Mercado.</p>
        <button onclick="showView('view-market')" class="bg-tick text-black font-bold py-2 px-4 rounded-lg text-xs">COMPRAR UNA CAJA →</button>
      </div>
      <!-- Organizador: ordenar y filtrar. Por defecto, el mejor primero (poder ↓). -->
      <div class="flex flex-wrap gap-2 mb-2">
        <select id="arena-sort" onchange="setArenaSort(this.value)" class="flex-1 min-w-[110px] bg-panel2 border border-gray-700 rounded-lg text-xs font-bold py-2 px-2">
          <option value="power">Orden: Poder ↓</option>
          <option value="level">Orden: Nivel ↓</option>
          <option value="hp">Orden: Vida ↓</option>
          <option value="atq">Orden: Ataque ↓</option>
          <option value="race">Orden: Raza A–Z</option>
        </select>
        <select id="arena-filter-race" onchange="setArenaFilter('race',this.value)" class="flex-1 min-w-[100px] bg-panel2 border border-gray-700 rounded-lg text-xs py-2 px-2"><option value="all">Raza: todas</option></select>
        <select id="arena-filter-rarity" onchange="setArenaFilter('rarity',this.value)" class="flex-1 min-w-[100px] bg-panel2 border border-gray-700 rounded-lg text-xs py-2 px-2"><option value="all">Rareza: todas</option></select>
        <select id="arena-filter-lineage" onchange="setArenaFilter('lineage',this.value)" class="flex-1 min-w-[100px] bg-panel2 border border-gray-700 rounded-lg text-xs py-2 px-2"><option value="all">Linaje: todos</option></select>
      </div>
      <p id="arena-count" class="text-[10px] text-muted text-center mb-3"></p>
      <div id="arena-fighter-grid" class="grid grid-cols-2 gap-3 mb-4"></div>
      <p id="arena-selected-label" class="text-center text-xs font-bold text-bull mb-2"></p>
      <p id="arena-energy" class="text-center text-xs font-mono font-bold text-yellow-300 mb-2">⚡ Energía: 10/10</p>
      <!-- Modo de batalla: automática (el servidor simula todo), duelo
           táctico (eliges la acción en cada ronda), duelo con entrada
           (10 $TICK: ganas 18, el empate te devuelve la entrada) o
           combate libre (demo contra la IA, sin rondas: te mueves y
           pegas cuando quieres, sin recompensa). Los dos tácticos
           necesitan sesión: viven en el servidor. -->
      <div class="flex gap-1 bg-panel2 rounded-xl p-1 mb-2">
        <button id="mode-auto" onclick="setBattleMode('auto')" class="flex-1 text-xs font-bold py-2 rounded-lg tab-active-bull">🤖 Automática</button>
        <button id="mode-duel" onclick="setBattleMode('duel')" class="flex-1 text-xs font-bold py-2 rounded-lg text-muted">🎮 Duelo táctico</button>
        <button id="mode-paid" onclick="setBattleMode('paid')" class="flex-1 text-xs font-bold py-2 rounded-lg text-muted">💰 Duelo por TICK</button>
        <button id="mode-free" onclick="setBattleMode('free')" class="flex-1 text-xs font-bold py-2 rounded-lg text-muted">⚔ Libre</button>
      </div>
      <p id="mode-note" class="text-center text-[10px] text-muted mb-2">La batalla automática se simula sola en el servidor.</p>
      <!-- Escuadrón para batallas por $TICK (duelo con entrada y
           coliseo): 3 gladiadores propios, todos Nv 10+. Solo se ve
           en modo "Con entrada"; el duelo gratis sigue siendo 1v1. -->
      <div id="squad-panel" class="hidden bg-panel border border-tick rounded-xl p-3 mb-2">
        <p class="text-[10px] font-bold text-tick tracking-widest mb-1">TU ESCUADRÓN · 3 GLADIADORES NV 10+</p>
        <p class="text-[11px] text-muted mb-2">Toca 3 gladiadores de la lista de arriba (solo reales, Nv 10+). Las batallas por $TICK se juegan 3 combates: gana el escuadrón que gane 2.</p>
        <div id="squad-slots" class="flex gap-2"></div>
        <p id="squad-hint" class="text-[10px] text-muted text-center mt-2">Elige 3 gladiadores Nv 10+ para pelear por $TICK.</p>
      </div>
      <button onclick="startBattle()" id="arena-fight-btn" class="w-full bg-bull text-black font-bold py-4 rounded-xl text-base opacity-40 cursor-not-allowed" disabled>BUSCAR OPONENTE</button>
      <!-- COMBATE 3D: sin botón de prueba aparte (Yordi 2026-12-05:
           la batalla de prueba en 2D y 3D se eliminó). El combate 3D
           es el render de los duelos reales: al pelear, si las razas
           de los dos luchadores tienen modelo 3D, la arena carga en
           3D; si el 3D no carga, aviso con REINTENTAR (sin pelea 2D). -->
      <!-- Coliseo táctico: evento de 24 h, cupo 50, entrada 10 $TICK.
           Cada victoria en duelo táctico suma 1 punto; al cerrar, el
           pozo se reparte entre el top 10. Se carga desde el servidor
           (con sesión); sin sesión solo se muestra el aviso. -->
      <div id="coliseum-card" class="bg-panel border-2 border-tick rounded-xl p-3 mt-3">
        <p class="text-xs font-bold text-center mb-1">🏟️ Coliseo · Premio al top 10</p>
        <p id="coliseum-status" class="text-[10px] text-muted text-center">Cargando coliseo...</p>
        <div id="coliseum-table" class="mt-2"></div>
        <button id="coliseum-enter-btn" onclick="enterColiseum()" class="w-full bg-tick text-black font-bold py-2 rounded-xl text-xs mt-2 opacity-40 cursor-not-allowed" disabled>ENTRAR AL COLISEO (10 $TICK)</button>
      </div>
    </div>
    <!-- Vista previa del rival: se muestra antes de gastar energía -->
    <div id="arena-preview" class="hidden flex flex-col items-center">
      <h2 class="font-bold text-base mb-1 text-center">⚔️ Tu rival</h2>
      <p class="text-[10px] text-muted text-center mb-3">Rival de poder similar al tuyo · Si no te gusta, busca otro</p>
      <div id="preview-card" class="w-full max-w-xs mb-3"></div>
      <p id="preview-power" class="text-xs font-mono text-muted text-center mb-4"></p>
      <button onclick="confirmBattle()" class="w-full max-w-xs bg-bull text-black font-bold py-4 rounded-xl text-base mb-2">⚔ ¡PELEAR!</button>
      <button onclick="rerollOpponent()" class="w-full max-w-xs bg-panel2 border border-gray-700 text-white font-bold py-3 rounded-xl text-sm mb-2">🔄 OTRO RIVAL</button>
      <button onclick="cancelPreview()" class="w-full max-w-xs text-muted font-bold py-2 rounded-xl text-xs">← Volver a elegir gladiador</button>
    </div>
    <div id="arena-battle" class="hidden flex flex-col">
      <div class="flex justify-between items-center mb-3 gap-4">
        <div class="flex-1"><div class="flex justify-between text-xs font-mono mb-1"><span id="p1-name" class="text-bull font-bold text-[10px]">TÚ</span><span id="p1-hp" class="text-bull">100</span></div><div class="battle-hp"><div id="p1-bar" class="hp-fill h-full bg-bull rounded" style="width:100%"></div></div></div>
        <div class="flex items-center gap-0.5"><span class="sword-green text-xl">⚔</span><span class="sword-red text-xl">⚔</span></div>
        <div class="flex-1"><div class="flex justify-between text-xs font-mono mb-1"><span id="p2-hp" class="text-bear">100</span><span id="p2-name" class="text-bear font-bold text-[10px]">RIVAL</span></div><div class="battle-hp"><div id="p2-bar" class="hp-fill h-full bg-bear rounded" style="width:100%"></div></div></div>
      </div>
      <!-- Escena de arena: duelo grande y centrado con escenario
           (embestida, sacudida, números flotantes, destello de
           habilidad, KO). Las imágenes las ponen runDemoBattle /
           playServerBattle. -->
      <div class="text-center mb-2"><p id="battle-round" class="text-xs font-mono text-muted">RONDA 1</p><p id="battle-status" class="text-sm font-bold text-white mt-0.5">En combate...</p><p id="squad-score" class="hidden text-xs font-mono font-bold text-tick mt-0.5"></p></div>
      <div class="battle-stage mb-2">
        <div class="flex justify-between items-start">
          <div id="battle-p1-fighter" class="stage-fighter">
            <div id="battle-p1-art" class="stage-art rounded-xl border-2 border-bull"></div>
            <div id="p1-float" class="float-layer"></div>
            <p id="p1-stage-name" class="text-[11px] font-bold mt-1 truncate"></p>
          </div>
          <div id="battle-p2-fighter" class="stage-fighter">
            <div id="battle-p2-art" class="stage-art rounded-xl border-2 border-bear"></div>
            <div id="p2-float" class="float-layer"></div>
            <p id="p2-stage-name" class="text-[11px] font-bold mt-1 truncate"></p>
          </div>
        </div>
        <div class="stage-vs">VS</div>
        <div id="battle-flash" class="stage-flash"></div>
      </div>
      <div id="battle-ability" class="text-center text-sm font-bold text-purple-400 h-5 mb-2"></div>
      <div id="battle-log" class="bg-panel2 rounded-xl p-3 flex-1 overflow-y-auto space-y-1 text-xs font-mono"></div>
      <!-- Acciones del duelo táctico: solo se ven durante un duelo; en
           la batalla automática el servidor decide todo. -->
      <div id="duel-actions" class="hidden mt-3 grid grid-cols-3 gap-2">
        <button id="duel-atk" onclick="duelAct('attack')" class="bg-bull text-black font-bold py-3 rounded-xl text-sm">⚔️ Atacar</button>
        <button id="duel-abi" onclick="duelAct('ability')" class="bg-purple-500 text-white font-bold py-3 rounded-xl text-sm">✨ Habilidad</button>
        <button id="duel-def" onclick="duelAct('defend')" class="bg-panel2 border border-gray-700 text-white font-bold py-3 rounded-xl text-sm">🛡️ Defender</button>
      </div>
      <button id="battle-skip-btn" onclick="skipBattle()" class="mt-3 w-full bg-panel2 border border-gray-700 text-muted font-bold py-2 rounded-xl text-xs">⏩ SALTAR AL RESULTADO</button>
    </div>
    <div id="arena-result" class="hidden flex flex-col items-center py-6">
      <div id="result-icon" class="text-6xl mb-3"></div>
      <h2 id="result-title" class="text-2xl font-extrabold mb-1"></h2>
      <p id="result-sub" class="text-muted text-sm mb-4"></p>
      <div id="result-rewards" class="bg-panel2 rounded-xl p-4 w-full max-w-xs mb-4 space-y-2"></div>
      <button onclick="resetArena()" class="w-full max-w-xs bg-bull text-black font-bold py-3 rounded-xl">PELEAR DE NUEVO</button>
    </div>
  </div>

`;
