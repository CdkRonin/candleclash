document.currentScript.outerHTML = `  <!-- COMBATE 3D 1v1 REAL (Yordi 2026-12-05: la batalla de prueba
       aparte se eliminó; esta vista es el render de los duelos
       reales). Las 15 razas tienen modelo 3D: la pelea se ve aquí
       siempre; si el 3D falla al cargar, aviso con REINTENTAR
       (Orden Yordi 2026-12-10: sin pelea 2D). El servidor decide
       el resultado:
       el 3D solo repite su log, nunca inventa un ganador. Cámara
       fija lateral; el 3v3 necesitará otro encuadre más adelante. -->
  <div id="view-fight3d" class="hidden view px-4 pt-4 pb-28 flex flex-col">
    <h2 class="cc-view-title mb-1" style="text-align:center">🥊 COMBATE 3D 1V1</h2>
    <p class="text-[11px] text-muted text-center mb-3">Tu gladiador contra el rival, en 3D. El resultado lo decide el servidor: aquí solo se ve la pelea.</p>
    <div id="f3-hud">
      <div class="f3-hud-side"><div class="flex justify-between items-baseline gap-2"><span id="f3-p1-name" class="f3-user">TÚ</span><span id="f3-p1-hp" class="f3-hpnum">100</span></div><div class="battle-hp"><div id="f3-p1-bar" class="hp-fill h-full bg-bull rounded" style="width:100%"></div></div><p id="f3-p1-sub" class="f3-sub"></p></div>
      <div class="f3-hud-side right"><div class="flex justify-between items-baseline gap-2"><span id="f3-p2-hp" class="f3-hpnum">100</span><span id="f3-p2-name" class="f3-user">RIVAL</span></div><div class="battle-hp"><div id="f3-p2-bar" class="hp-fill h-full bg-bear rounded" style="width:100%"></div></div><p id="f3-p2-sub" class="f3-sub"></p></div>
    </div>
    <p id="f3-status" class="text-center text-sm font-bold text-white mb-2">Cargando la arena 3D…</p>
    <div id="f3-stage" class="f3d-stage mb-2">
      <div id="f3-ko-banner" class="f3d-ko-banner"></div>
      <div id="f3-impact" class="stage-flash"></div>
      <div id="f3-floats" class="float-layer"></div>
      <div id="cc-energia-p1" class="cc-energia left"><span class="cc-energia-label">HABILIDAD</span><div class="cc-energia-track"><div id="cc-energia-p1-bar" class="cc-energia-fill"></div></div><span id="cc-energia-p1-num" class="cc-energia-num">0%</span></div>
      <div id="cc-energia-p2" class="cc-energia right"><span class="cc-energia-label">HABILIDAD</span><div class="cc-energia-track"><div id="cc-energia-p2-bar" class="cc-energia-fill"></div></div><span id="cc-energia-p2-num" class="cc-energia-num">0%</span></div>
      <div id="f3-rotate-hint">📱 Gira tu teléfono<br>para pelear en horizontal</div>
      <!-- Controles Libre táctiles (Yordi 2026-12-12): joystick
           cristal + ABCD en rombo sobre el escenario.
           A puño · B patada · C esquiva · D habilidad. -->
      <div id="f3-free-touch" class="f3d-free-controls hidden">
        <div id="f3-joy" class="f3d-joy"><div id="f3-joy-knob" class="f3d-joy-knob"></div></div>
        <div class="f3d-free-btns">
          <button id="f3-btn-punch" class="f3d-free-btn" aria-label="A puño">A</button>
          <button id="f3-btn-kick" class="f3d-free-btn" aria-label="B patada">B</button>
          <button id="f3-btn-roll" class="f3d-free-btn" aria-label="C esquiva">C</button>
          <button id="f3-btn-ability" class="f3d-free-btn" aria-label="D habilidad">D</button>
        </div>
      </div>
    </div>
    <!-- Acciones del duelo táctico en 3D: las mismas que las de la
         vista de arena (duelAct). Solo se ven durante un duelo táctico real. -->
    <div id="f3-duel-actions" class="hidden mb-2 grid grid-cols-3 gap-2">
      <button id="f3-duel-atk" onclick="duelAct('attack')" class="bg-bull text-black font-bold py-3 rounded-xl text-sm">⚔️ Atacar</button>
      <button id="f3-duel-abi" onclick="duelAct('ability')" class="bg-purple-500 text-white font-bold py-3 rounded-xl text-sm">✨ Habilidad</button>
      <button id="f3-duel-def" onclick="duelAct('defend')" class="bg-panel2 border border-gray-700 text-white font-bold py-3 rounded-xl text-sm">🛡️ Defender</button>
    </div>
    <button id="f3-skip-btn" onclick="skipBattle()" class="hidden w-full bg-panel2 border border-gray-700 text-muted font-bold py-2 rounded-xl text-xs mb-2">⏩ SALTAR AL RESULTADO</button>
    <!-- Combate libre (demo, sin rondas): en el teléfono, joystick
         virtual a la izquierda y botones a la derecha, estilo
         consola; en PC, teclado con teclas configurables (⚙). La
         detección es automática (la decide f3dFreeStart); solo se
         ve en el modo libre (lo enciende f3dShowRealUI). -->
    <div id="f3-free-controls" class="hidden mb-2">
      <div id="f3-free-kb" class="hidden">
        <p id="f3-free-kb-hint" class="text-center text-[11px] text-muted mb-2"></p>
        <button onclick="f3dFreeOpenKeys()" class="w-full bg-panel2 border border-gray-700 text-white font-bold py-2 rounded-xl text-xs">⚙ Configurar teclas</button>
      </div>
    </div>
    <!-- Configuración de teclas (PC): la pelea se pausa mientras se
         cambian las teclas; se guardan en localStorage. -->
    <div id="f3-keys-modal" class="hidden fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4">
      <h2 class="font-bold text-base mb-1">⚙ Controles de PC</h2>
      <p class="text-[11px] text-muted text-center mb-4">Toca un botón y pulsa la tecla que quieras. Se guarda sola.</p>
      <div id="f3-keys-rows" class="w-full max-w-xs"></div>
      <button onclick="f3dFreeResetKeys()" class="w-full max-w-xs bg-panel2 border border-gray-700 text-white font-bold py-2 rounded-xl text-xs mb-2">↩ Restablecer valores</button>
      <button onclick="f3dFreeCloseKeys()" class="w-full max-w-xs bg-bull text-black font-bold py-3 rounded-xl text-sm">✓ SEGUIR PELEANDO</button>
    </div>
    <p class="text-[10px] text-muted text-center mb-3">La pelea es real: caminan hacia el rival, los golpes solo impactan dentro del alcance y el ganador lo decide el servidor, no un guion. Cámara fija en un solo ángulo.</p>
    <button id="f3-exit-btn" onclick="showView('view-arena')">← SALIR</button>
  </div>

`;
