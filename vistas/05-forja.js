document.currentScript.outerHTML = `  <!-- FORJA -->
  <div id="view-forge" class="hidden view p-4">
    <p class="cc-view-eyebrow" style="text-align:center">FORJA · ASCIENDE Y RENACE</p>
    <h2 class="cc-view-title mb-3" style="text-align:center">🔥 LA FORJA</h2>
    <!-- Fuego de la forja: crece y se enciende a medida que se llenan los
         huecos de la pestaña activa (lo maneja ccForgeFx). -->
    <div id="forge-fire" class="cc-forge-fire" aria-hidden="true">
      <div class="cc-forge-flames"><span></span><span></span><span></span></div>
      <div class="cc-forge-embers"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <p class="cc-forge-heat-label">🔥 Calor de la forja: <b id="forge-heat-text">0/4</b></p>
      <div class="cc-forge-meter"><div id="forge-heat-bar"></div></div>
    </div>
    <!-- Animación de fundido (1.5 s) antes del resultado. -->
    <div id="forge-burn" class="hidden" aria-hidden="true"><div class="cc-forge-burn-in"><div class="big">🔥</div><p>¡FORJANDO...!</p><div class="cc-forge-sparks">✦&nbsp;✦&nbsp;✦</div></div></div>
    <!-- Tabs -->
    <div class="flex gap-1 bg-panel2 rounded-xl p-1 mb-4">
      <button id="forge-tab-asc" onclick="switchForgeTab('asc')" class="forge-tab flex-1 text-[10px] font-bold py-2 rounded-lg tab-active">🔥 Ascender</button>
      <button id="forge-tab-lvl" onclick="switchForgeTab('lvl')" class="forge-tab flex-1 text-[10px] font-bold py-2 rounded-lg text-muted">⬆ Nivel</button>
      <button id="forge-tab-ren" onclick="switchForgeTab('ren')" class="forge-tab flex-1 text-[10px] font-bold py-2 rounded-lg text-muted">🔄 Renacer</button>
    </div>

    <!-- PANEL: ASCENDER RAREZA -->
    <div id="forge-panel-asc" class="flex flex-col items-center">
      <p class="text-xs text-muted mb-4 text-center">4 NFTs idénticos → sube rareza · Cuesta 50 $TICK</p>
      <p class="text-[10px] text-muted mb-3 text-center max-w-xs">El principal puede ser de cualquier rareza <b class="text-white">salvo Legendario</b> (ya está en el tope, no se puede ascender). Los 3 sacrificios deben ser <b class="text-white">idénticos</b> al principal: misma raza, linaje y rareza.</p>
      <div class="mb-4 text-center">
        <p class="text-[10px] text-muted font-bold mb-1 tracking-widest">GLADIADOR PRINCIPAL</p>
        <div id="forge-main" onclick="openForgeSelect('main','asc')" class="forge-slot w-32 h-32 border-2 border-dashed border-gray-600 rounded-xl flex items-center justify-center bg-black/30 cursor-pointer overflow-hidden mx-auto"><span class="text-gray-500 text-3xl">+</span></div>
        <div id="forge-main-info" class="hidden mt-2 text-center"></div>
      </div>
      <div class="mb-4 text-center w-full">
        <p class="text-[10px] text-muted font-bold mb-2 tracking-widest">SACRIFICIOS (×3 idénticos)</p>
        <div class="flex justify-center gap-3">
          <div id="forge-s1" onclick="openForgeSelect('s1','asc')" class="forge-slot w-20 h-20 border-2 border-dashed border-gray-700 rounded-xl flex items-center justify-center bg-black/30 cursor-pointer overflow-hidden"><span class="text-gray-600 text-xl">+</span></div>
          <div id="forge-s2" onclick="openForgeSelect('s2','asc')" class="forge-slot w-20 h-20 border-2 border-dashed border-gray-700 rounded-xl flex items-center justify-center bg-black/30 cursor-pointer overflow-hidden"><span class="text-gray-600 text-xl">+</span></div>
          <div id="forge-s3" onclick="openForgeSelect('s3','asc')" class="forge-slot w-20 h-20 border-2 border-dashed border-gray-700 rounded-xl flex items-center justify-center bg-black/30 cursor-pointer overflow-hidden"><span class="text-gray-600 text-xl">+</span></div>
        </div>
        <div id="forge-sac-info" class="hidden mt-2 text-center text-[11px] text-muted"></div>
      </div>
      <div id="forge-preview" class="hidden mb-3 p-3 bg-panel2 border border-gray-700 rounded-xl text-center w-full max-w-xs"><p class="text-[10px] text-muted font-bold mb-1">RESULTADO</p><p id="forge-result-text" class="text-sm font-bold"></p></div>
      <div id="forge-cost" class="hidden text-xs text-muted mb-3 text-center">Costo: <span class="text-tick font-bold">50 $TICK</span></div>
      <button onclick="autoFillAscend()" class="w-full max-w-xs bg-panel2 border border-gray-700 text-white font-bold py-2 rounded-xl text-xs mb-2">✨ AUTO-SELECCIONAR IDÉNTICOS</button>
      <p id="forge-auto-msg" class="hidden text-[11px] text-center mb-2 max-w-xs"></p>
      <p id="forge-hint" class="hidden text-[11px] text-yellow-300 text-center mb-2 max-w-xs"></p>
      <button id="forge-btn" onclick="executeForge()" class="w-full max-w-xs bg-bear text-white font-bold py-4 rounded-xl opacity-40 cursor-not-allowed" disabled>FUNDIR EN LA FORJA</button>
    </div>

    <!-- PANEL: SUBIR NIVEL -->
    <div id="forge-panel-lvl" class="hidden flex flex-col items-center">
      <p class="text-xs text-muted mb-4 text-center">Usa NFTs como alimento para dar XP a tu gladiador</p>
      <p class="text-[10px] text-muted mb-3 text-center">Costo: gratis — solo consumes los NFTs que uses como alimento.</p>
      <div class="mb-4 text-center">
        <p class="text-[10px] text-muted font-bold mb-1 tracking-widest">GLADIADOR A SUBIR</p>
        <div id="lvl-main" onclick="openForgeSelect('lvl-main','lvl')" class="forge-slot w-32 h-32 border-2 border-dashed border-gray-600 rounded-xl flex items-center justify-center bg-black/30 cursor-pointer overflow-hidden mx-auto"><span class="text-gray-500 text-3xl">+</span></div>
        <div id="lvl-main-info" class="hidden mt-2 text-center"></div>
      </div>
      <div class="mb-4 text-center w-full">
        <p class="text-[10px] text-muted font-bold mb-2 tracking-widest">ALIMENTO (hasta 4 NFTs)</p>
        <div class="grid grid-cols-4 gap-2 max-w-xs mx-auto">
          <div id="lvl-f1" onclick="openForgeSelect('lvl-f1','lvl')" class="forge-slot w-full aspect-square border-2 border-dashed border-gray-700 rounded-xl flex items-center justify-center bg-black/30 cursor-pointer overflow-hidden"><span class="text-gray-600 text-lg">+</span></div>
          <div id="lvl-f2" onclick="openForgeSelect('lvl-f2','lvl')" class="forge-slot w-full aspect-square border-2 border-dashed border-gray-700 rounded-xl flex items-center justify-center bg-black/30 cursor-pointer overflow-hidden"><span class="text-gray-600 text-lg">+</span></div>
          <div id="lvl-f3" onclick="openForgeSelect('lvl-f3','lvl')" class="forge-slot w-full aspect-square border-2 border-dashed border-gray-700 rounded-xl flex items-center justify-center bg-black/30 cursor-pointer overflow-hidden"><span class="text-gray-600 text-lg">+</span></div>
          <div id="lvl-f4" onclick="openForgeSelect('lvl-f4','lvl')" class="forge-slot w-full aspect-square border-2 border-dashed border-gray-700 rounded-xl flex items-center justify-center bg-black/30 cursor-pointer overflow-hidden"><span class="text-gray-600 text-lg">+</span></div>
        </div>
      </div>
      <div id="lvl-preview" class="hidden mb-3 p-3 bg-panel2 border border-gray-700 rounded-xl text-center w-full max-w-xs">
        <p class="text-[10px] text-muted font-bold mb-1">PREVISUALIZACIÓN</p>
        <div id="lvl-preview-text" class="space-y-1 text-xs"></div>
      </div>
      <div id="lvl-food-info" class="hidden mb-3 text-[11px] text-purple-300 text-center max-w-xs"></div>
      <button id="lvl-btn" onclick="executeFeed()" class="w-full max-w-xs bg-purple-600 text-white font-bold py-4 rounded-xl opacity-40 cursor-not-allowed" disabled>⬆ ALIMENTAR Y SUBIR NIVEL</button>
    </div>

    <!-- PANEL: RENACIMIENTO -->
    <div id="forge-panel-ren" class="hidden flex flex-col items-center">
      <div class="bg-panel2 border border-gray-700 rounded-xl p-3 mb-4 w-full max-w-xs text-xs space-y-1">
        <p class="text-tick font-bold text-center mb-2">🔄 ¿Qué es el Renacimiento?</p>
        <p class="text-muted">• Requisito: un gladiador en Nivel 50 y una copia idéntica (misma raza y linaje) también en Nivel 50.</p>
        <p class="text-muted">• Al renacer vuelve al Nivel 1 con +50% permanente en todos sus stats.</p>
        <p class="text-muted">• Se puede renacer hasta 5 veces.</p>
        <p class="text-muted">Costo: <span class="text-tick font-bold">100 $TICK</span></p>
      </div>
      <div class="mb-4 text-center">
        <p class="text-[10px] text-muted font-bold mb-1 tracking-widest">GLADIADOR (LVL 50)</p>
        <div id="ren-main" onclick="openForgeSelect('ren-main','ren')" class="forge-slot w-32 h-32 border-2 border-dashed border-gray-600 rounded-xl flex items-center justify-center bg-black/30 cursor-pointer overflow-hidden mx-auto"><span class="text-gray-500 text-3xl">+</span></div>
        <div id="ren-main-info" class="hidden mt-2 text-center"></div>
      </div>
      <div class="mb-4 text-center">
        <p class="text-[10px] text-muted font-bold mb-1 tracking-widest">SACRIFICIO IDÉNTICO (LVL 50)</p>
        <div id="ren-sac" onclick="openForgeSelect('ren-sac','ren')" class="forge-slot w-32 h-32 border-2 border-dashed border-red-900 rounded-xl flex items-center justify-center bg-black/30 cursor-pointer overflow-hidden mx-auto"><span class="text-red-800 text-3xl">+</span></div>
        <div id="ren-sac-info" class="hidden mt-2 text-center"></div>
      </div>
      <div id="ren-preview" class="hidden mb-3 p-3 bg-panel2 border border-gray-700 rounded-xl text-center w-full max-w-xs"><p id="ren-preview-text" class="text-sm font-bold text-tick"></p></div>
      <button onclick="autoFillRebirth()" class="w-full max-w-xs bg-panel2 border border-gray-700 text-white font-bold py-2 rounded-xl text-xs mb-2">✨ BUSCAR COPIA IDÉNTICA LV50</button>
      <p id="ren-auto-msg" class="hidden text-[11px] text-center mb-2 max-w-xs"></p>
      <button id="ren-btn" onclick="executeRebirth()" class="w-full max-w-xs bg-purple-700 text-white font-bold py-4 rounded-xl opacity-40 cursor-not-allowed" disabled>🔄 RENACER · 100 $TICK</button>
    </div>
  </div>

`;
