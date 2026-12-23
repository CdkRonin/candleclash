document.currentScript.outerHTML = `  <!-- LOGIN -->
  <div id="view-login" class="view login-bg flex flex-col items-center justify-between py-10 px-6" style="min-height:100dvh;min-height:100vh">
    <!-- Banda gigante CANDLE / CLASH — encabezado de inicio (Yordi 17:50).
         CANDLE en contorno, CLASH sólido en degradado púrpura-rosa, Antonio.
         Debajo va el botón JUGAR AHORA (Yordi 18:21): la barra superior
         con el logo chico se quitó. -->
    <div class="cc-band" aria-hidden="true"><span class="cc-band-candle">CANDLE</span><span class="cc-band-clash">CLASH</span></div>
    <div class="w-full flex justify-center mt-4">
      <button type="button" class="cc-topbar-cta cc-cta-main" onclick="document.getElementById('login-actions').scrollIntoView({behavior:'smooth',block:'center'})">JUGAR AHORA</button>
    </div>
    <div class="flex flex-col items-center mt-2">
      <!-- Personaje destacado: carrusel automatico (7 cambios, 2026-12-10).
           La insignia dice RAZA · RANGO y cambia con cada personaje.
           En telefono, video de la pose normal en bucle (clip Idle del
           GLB piloto, rig nuevo, ver heroVideoUpdate); en escritorio,
           visor 3D (ver hero3d). El puño solo aparece en el modal. -->
      <div id="hero-showcase" class="cc-hero-showcase">
        <span id="hero-badge" class="cc-hero-badge">✦ DRACÓNIDO · LEGENDARIO ✦</span>
        <div id="hero-stage" class="cc-hero-stage">
          <img id="hero-fighter-img" src="assets-3d/cards/draconido.png" alt="Dracónido" />
          <video id="hero-punch-video" class="cc-hero-video hidden" autoplay muted loop playsinline preload="auto"></video>
          <div id="hero-3d" class="cc-hero-3d hidden"></div>
          <div id="hero-sparks" class="cc-spark-layer"></div>
        </div>
        <h2 id="hero-name" class="cc-hero-name">DRACÓNIDO</h2>
        <p id="hero-sub" class="cc-hero-sub">EN LLAMAS · SOL</p>
        <p id="hero-desc" class="cc-hero-desc">Alas, cola y fuego: 150 de ataque y la entrada más espectacular de la arena.</p>
        <div class="cc-hero-nav">
          <button type="button" onclick="heroPrev()" aria-label="Personaje anterior">‹</button>
          <div id="hero-dots" class="cc-hero-dots"></div>
          <button type="button" onclick="heroNext()" aria-label="Personaje siguiente">›</button>
        </div>
        <p class="cc-hero-hint">✦ Toca al luchador · sus puños sueltan chispas ✦</p>
      </div>
    </div>
    <div id="login-actions" class="w-full max-w-xs flex flex-col gap-3">
      <div class="bg-panel2 border border-gray-700 rounded-xl p-4 text-center">
        <p class="text-xs text-muted mb-1">Precios en vivo</p>
        <div id="login-prices" class="flex justify-around text-xs font-mono">
          <span class="text-muted">Cargando precios…</span>
        </div>
      </div>
      <div class="bg-panel2 border border-gray-700 rounded-xl p-3 text-left space-y-1">
        <p class="text-xs font-bold text-white">¿Cómo se juega?</p>
        <p class="text-[11px] text-muted">⚔️ Recluta gladiadores y pelea en la Arena para ganar $TICK.</p>
        <p class="text-[11px] text-muted">📈 Cada gladiador está ligado a una cripto: sus stats cambian con el precio real.</p>
        <p class="text-[11px] text-muted">👤 Invitado = modo demo: saldo simulado y tu progreso <b class="text-white">no se guarda</b>. Conecta tu wallet para jugar de verdad.</p>
      </div>
      <div class="cc-cta">
        <p class="cc-cta-eyebrow">⚔️ TU PRIMERA BATALLA TE ESPERA</p>
        <h3 class="cc-cta-title">¿LISTO PARA<br>LA <span class="cc-gold">ARENA</span>?</h3>
        <p class="cc-cta-sub">Tu primer gladiador ya está afilando la espada.<br>Entra gratis, sin instalar nada.</p>
        <div class="cc-cta-trust"><span>✓ Gratis para empezar</span><span>✓ Sin instalar nada</span><span>✓ 225 combinaciones</span></div>
      </div>
      <button id="btn-connect" onclick="connectWallet()" class="cc-btn-gold w-full bg-bull text-black font-bold py-4 rounded-xl text-base shadow-[0_0_20px_rgba(0,200,83,.35)] flex items-center justify-center gap-2">🦊 CONECTAR WALLET</button>
      <p class="text-[10px] text-muted text-center">🔒 La firma es gratuita y no mueve fondos: solo demuestra que eres dueño de tu wallet.</p>
      <button onclick="connectGuest()" class="cc-btn-ghost w-full bg-panel2 border border-gray-700 text-textmain font-semibold py-3 rounded-xl text-sm">Jugar como Invitado</button>
    </div>
    <div class="w-full max-w-md mt-8 px-1">
      <h2 class="cc-sec-title">El juego completo</h2>
      <p class="cc-sec-sub">Todo lo que trae CandleClash, en un solo lugar</p>
      <div class="cc-bento mt-3">
        <div class="cc-tile hero" style="min-height:138px">
          <img class="cc-tile-bg" src="assets-3d/arenas/draconido-legendario-arena.jpg" alt="Arena Dracónido" onerror="this.style.display='none'">
          <span class="cc-tile-hero-content">
            <span class="kicker" style="color:#FFD700">🏟️ Coliseo de 50</span>
            <span class="big" style="display:block">50 entran. Uno sale campeón.</span>
            <span class="sub" style="display:block">Pozo de $TICK para el top 10 · dura 24 h</span>
            <span class="stat-row"><span><b>50</b><span>gladiadores</span></span><span><b>10</b><span>premiados</span></span><span><b>24 h</b><span>de batalla</span></span></span>
          </span>
        </div>
        <div class="cc-tile"><span class="kicker">🆚 Duelo por TICK</span><span class="big" style="display:block">10 $TICK entran</span><span class="sub" style="display:block">El ganador se lleva 18</span></div>
        <div class="cc-tile"><span class="kicker">🎲 Combate libre</span><span class="big" style="display:block">Sin turnos</span><span class="sub" style="display:block">Combos, esquiva y joystick</span></div>
        <div class="cc-tile"><span class="kicker">🔥 Forja</span><span class="big" style="display:block">Funde y renace</span><span class="sub" style="display:block">Asciende rarezas con sacrificios. Renacer da +50% de stats.</span></div>
        <div class="cc-tile"><span class="kicker">📦 Mercado</span><span class="big" style="display:block">Cajas de $4 a $100</span><span class="sub" style="display:block">Gladiadores de todas las rarezas</span></div>
        <div class="cc-tile"><span class="kicker">📈 Precios en vivo</span><span class="big" style="display:block">BTC · ETH · SOL</span><span class="sub" style="display:block">Tus stats siguen a tu moneda</span></div>
        <div class="cc-tile"><span class="kicker">⚔️ 225 combinaciones</span><span class="big" style="display:block">15 razas × 15 linajes</span><span class="sub" style="display:block">Cada gladiador es único en la Arena</span></div>
    </div>
    </div>
    <footer class="cc-sitefoot w-full max-w-md">
      <div class="cc-foot-ghost">CANDLECLASH</div>
      <p class="cc-foot-legal">Gratis para empezar · Sin instalar nada · Juega desde tu teléfono</p>
    </footer>
    <p class="text-xs text-muted">225 combinaciones · 15 razas · 15 linajes cripto</p>
  </div>

`;
