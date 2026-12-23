document.currentScript.outerHTML = `  <!-- MERCADO -->
  <div id="view-market" class="hidden view p-4">
    <p class="cc-view-eyebrow">MERCADO · CAJAS Y $TICK</p>
    <h2 class="cc-view-title mb-3">MERCADO</h2>
    <!-- Auditoría externa, arreglo 4: los saldos son internos del juego,
         no dinero real. Visible al entrar al Mercado, sin buscarlo. -->
    <p id="internal-balances-notice" data-audit="internal-balances" class="bg-panel2 border border-yellow-600/60 rounded-xl p-3 text-[11px] text-yellow-200 mb-3">⚠️ Saldos internos del juego: no son dinero real ni se pueden retirar todavía. Los premios y retiros dependen de que la tesorería tenga fondos reales.</p>
    <!-- Kill-switch (el servidor es la autoridad): cuando
         GET /api/treasury/status trae value_routes_enabled=false, la
         economía se muestra como pausada. Sin el campo, habilitada. -->
    <div id="value-routes-paused-banner" data-audit="value-routes-paused" class="hidden bg-red-900/60 border border-red-500 rounded-xl p-3 text-[12px] font-bold text-red-100 mb-3">⏸️ Economía pausada: las compras, ventas, P2P y premios están pausados temporalmente.</div>
    <div class="flex gap-1 bg-panel2 rounded-xl p-1 mb-4">
      <button id="mkt-tab-shop" onclick="switchMarketTab('shop')" class="mkt-tab flex-1 text-[10px] font-bold py-2 rounded-lg tab-active-bull">📦 Tienda</button>
      <button id="mkt-tab-p2p"  onclick="switchMarketTab('p2p')"  class="mkt-tab flex-1 text-[10px] font-bold py-2 rounded-lg text-muted">⚔️ P2P</button>
      <button id="mkt-tab-tick" onclick="switchMarketTab('tick')" class="mkt-tab flex-1 text-[10px] font-bold py-2 rounded-lg text-muted">💱 $TICK</button>
    </div>

    <!-- TIENDA -->
    <div id="mkt-panel-shop" class="space-y-3">
      <div class="bg-panel2 rounded-xl p-3 text-center text-xs text-muted">225 combinaciones · 15 razas × 15 linajes</div>
      <p class="text-[10px] text-muted text-center">Las cajas se compran con $TICK y los gladiadores son reales: aparecen en tus Barracas. El $TICK con candado se gasta primero.</p>
      <div class="bg-panel border-2 border-tick rounded-xl p-4 relative shadow-[0_0_15px_rgba(255,215,0,.15)]">
        <div class="absolute top-0 right-0 bg-tick text-black text-[9px] font-bold px-2 py-1 rounded-bl-lg">PRIMERA VEZ</div>
        <div class="flex items-center gap-3 mb-3"><span class="text-3xl">🎖️</span><div><h3 class="font-bold text-tick">Paquete Recluta</h3><p class="text-xs text-muted">5 NFTs en Nivel 1 + 100 $TICK</p></div></div>
        <button id="recluta-btn" onclick="openPackModal('recluta')" class="w-full bg-tick text-black font-bold py-3 rounded-xl text-sm">COMPRAR · 15 USDT</button>
        <p id="recluta-note" class="text-[10px] text-muted text-center mt-1">1 por cuenta · los 5 NFTs son reales y aparecen en tus Barracas</p>
      </div>
      <!-- Cajas REALES (GET /api/market/boxes → POST /api/market/boxes/buy).
           Se renderizan desde el servidor; sin sesión se muestra la
           lista del modelo v2 en modo demo (comprar pide conectar). -->
      <div id="boxes-list" class="space-y-3">
        <p class="text-xs text-muted text-center py-4">Cargando cajas…</p>
      </div>
      <p id="boxes-note" class="text-[10px] text-muted text-center"></p>
      <div class="bg-panel2 border border-gray-800 rounded-xl p-3">
        <h3 class="text-[10px] font-bold text-muted mb-2 tracking-widest">TASAS DE DROP</h3>
        <p class="text-[9px] text-muted mb-1">LINAJE · qué cripto sale</p>
        <div class="space-y-1 mb-3">
          <div class="flex justify-between text-xs"><span class="text-gray-400">Común (ADA, DOT, SUI…)</span><span class="font-mono">65%</span></div>
          <div class="flex justify-between text-xs"><span class="text-purple-400">Épico (SOL, BNB, AVAX…)</span><span class="font-mono">25%</span></div>
          <div class="flex justify-between text-xs"><span class="text-tick">Legendario ★ (BTC, ETH)</span><span class="font-mono">10%</span></div>
        </div>
        <p class="text-[9px] text-muted mb-1">RAREZA · qué tan fuerte es</p>
        <div class="space-y-1">
          <div class="flex justify-between text-xs"><span style="color:#CD7F32">Cobre</span><span class="font-mono">65%</span></div>
          <div class="flex justify-between text-xs"><span style="color:#CD7F32">Bronce</span><span class="font-mono">25%</span></div>
          <div class="flex justify-between text-xs"><span style="color:#C0C0C0">Plata</span><span class="font-mono">7%</span></div>
          <div class="flex justify-between text-xs"><span style="color:#FFD700">Oro</span><span class="font-mono">2%</span></div>
          <div class="flex justify-between text-xs"><span style="color:#64C8FF">Diamante</span><span class="font-mono">0.8%</span></div>
          <div class="flex justify-between text-xs"><span style="color:#FF32FF">Legendario</span><span class="font-mono">0.2%</span></div>
        </div>
      </div>
    </div>

    <!-- P2P -->
    <div id="mkt-panel-p2p" class="hidden space-y-4">
      <div class="flex gap-2">
        <button onclick="showP2PTab('buy')" id="p2p-buy-tab" class="flex-1 text-[10px] font-bold py-2 rounded-lg bg-bull text-black">COMPRAR</button>
        <button onclick="showP2PTab('sell')" id="p2p-sell-tab" class="flex-1 text-[10px] font-bold py-2 rounded-lg bg-panel2 border border-gray-700 text-muted">VENDER</button>
      </div>
      <div id="p2p-buy-panel">
        <p class="text-[10px] text-muted font-bold tracking-widest mb-2">ANUNCIOS ACTIVOS</p>
        <div id="p2p-listings" class="space-y-2"></div>
      </div>
      <div id="p2p-sell-panel" class="hidden">
        <p class="text-[10px] text-muted font-bold tracking-widest mb-2">SELECCIONA NFT A VENDER</p>
        <div id="p2p-my-nfts" class="grid grid-cols-2 gap-3 mb-3"></div>
        <div id="p2p-price-section" class="hidden bg-panel2 border border-gray-700 rounded-xl p-3">
          <p class="text-xs font-bold mb-2">Precio de venta:</p>
          <div class="flex gap-2 items-center">
            <input id="p2p-price-input" type="number" min="0.1" step="0.1" placeholder="0.00 USDT" class="flex-1 bg-panel border border-gray-600 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-bull outline-none"/>
            <button onclick="listNFTForSale()" class="bg-bull text-black font-bold py-2 px-4 rounded-lg text-sm">PUBLICAR</button>
          </div>
        </div>
        <div id="p2p-my-listings" class="mt-3 space-y-2"></div>
      </div>
    </div>

    <!-- TICK EXCHANGE -->
    <div id="mkt-panel-tick" class="hidden space-y-4">
      <div class="bg-panel2 border border-gray-700 rounded-xl p-3 text-center">
        <p class="text-xs text-muted">Tu saldo total</p>
        <p class="text-2xl font-mono font-bold text-tick mt-1" id="tick-balance-display">1000 $TICK</p>
        <p class="text-xs text-muted">≈ <span id="tick-usdt-equiv">100</span> USDT en valor</p>
        <div class="text-left mt-2 space-y-1">
          <p class="text-[11px]" id="tick-locked-display">🔒 $TICK con candado: 0 (farmeado, tope diario —)</p>
          <p class="text-[11px]" id="tick-unlocked-display">🔓 $TICK sin candado: 0 (ganado en batallas, retirable sin límite)</p>
          <p class="text-[11px] text-muted" id="tick-split-display">Comprado: 0 · Ganado: 0</p>
          <p class="text-[11px] text-muted" id="tick-farm-display"></p>
          <p class="text-[11px] text-muted" id="tick-tier-display"></p>
          <p class="text-[11px] text-muted" id="tick-limits-display"></p>
          <p class="text-[11px] text-yellow-200 mt-1">⚠️ Saldos internos del juego: no son dinero real ni se pueden retirar todavía.</p>
        </div>
      </div>
      <!-- Tesorería (solo lectura): saldo, $TICK en circulación,
           salud y meta de fondeo. GET /api/treasury/status. -->
      <div id="treasury-panel" class="hidden bg-panel2 border border-gray-700 rounded-xl p-3 text-xs space-y-1">
        <p class="text-tick font-bold mb-1">🏦 TESORERÍA</p>
        <div class="flex justify-between"><span class="text-muted">Saldo USDT</span><span class="font-mono font-bold" id="treasury-usdt">—</span></div>
        <div class="flex justify-between"><span class="text-muted">$TICK con candado en circulación</span><span class="font-mono" id="treasury-locked">—</span></div>
        <div class="flex justify-between"><span class="text-muted">$TICK sin candado en circulación</span><span class="font-mono" id="treasury-unlocked">—</span></div>
        <div class="flex justify-between"><span class="text-muted">Salud</span><span class="font-mono font-bold" id="treasury-health">—</span></div>
        <div class="flex justify-between"><span class="text-muted">Meta de fondeo</span><span class="font-mono" id="treasury-target">—</span></div>
        <p class="text-[10px] text-muted pt-1" id="treasury-flow"></p>
      </div>
      <div class="bg-panel2 border border-gray-700 rounded-xl p-3 text-xs space-y-1">
        <p class="text-tick font-bold mb-2">💡 Precio fijo anti-inflación</p>
        <div class="flex justify-between"><span class="text-muted">Comprar $TICK:</span><span class="text-white font-mono">1 USDT = <span class="text-bull font-bold">10 $TICK</span></span></div>
        <div class="flex justify-between"><span class="text-muted">Vender $TICK:</span><span class="text-white font-mono">10 $TICK = <span class="text-bull font-bold">0.80 USDT</span></span></div>
        <p class="text-muted pt-1">El 20% de comisión de venta mantiene el valor estable.</p>
      </div>
      <div class="bg-panel border border-gray-800 rounded-xl p-4">
        <p class="text-xs font-bold mb-3 text-bull">COMPRAR $TICK</p>
        <div class="flex gap-2 mb-2">
          <input id="buy-tick-input" type="number" min="1" step="1" placeholder="USDT a gastar" class="flex-1 bg-panel2 border border-gray-600 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-bull outline-none" oninput="updateBuyPreview()"/>
          <button onclick="buyTick()" class="bg-bull text-black font-bold py-2 px-4 rounded-lg text-sm">COMPRAR</button>
        </div>
        <p id="buy-tick-preview" class="text-xs text-muted font-mono">→ Recibirás 0 $TICK</p>
      </div>
      <div class="bg-panel border border-gray-800 rounded-xl p-4">
        <p class="text-xs font-bold mb-3 text-bear">VENDER $TICK</p>
        <div class="flex gap-2 mb-2">
          <input id="sell-tick-input" type="number" min="20" step="1" placeholder="$TICK a vender (mín. 20)" class="flex-1 bg-panel2 border border-gray-600 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-bear outline-none" oninput="updateSellPreview()"/>
          <button onclick="sellTick()" class="bg-bear text-white font-bold py-2 px-4 rounded-lg text-sm">VENDER</button>
        </div>
        <p id="sell-tick-preview" class="text-xs text-muted font-mono">→ Recibirás 0.00 USDT</p>
        <p class="text-[11px] text-muted mt-1">Mínimo 20 $TICK por venta, sin tope diario. Se vende primero el $TICK sin candado y luego el con candado. La ventana mensual es un proceso aparte, abajo.</p>
      </div>
      <div class="bg-panel border border-gray-800 rounded-xl p-4">
        <p class="text-xs font-bold mb-3 text-tick">USAR VENTANA MENSUAL</p>
        <div class="flex gap-2 mb-2">
          <input id="sell-window-input" type="number" min="10" step="10" placeholder="$TICK con candado a vender" class="flex-1 bg-panel2 border border-gray-600 rounded-lg px-3 py-2 text-sm font-mono text-white focus:border-bear outline-none" oninput="updateWindowPreview()"/>
          <button onclick="sellTickWindow()" class="bg-tick text-black font-bold py-2 px-4 rounded-lg text-sm">USAR VENTANA</button>
        </div>
        <p id="sell-window-preview" class="text-xs text-muted font-mono">→ Recibirás 0.00 USDT</p>
        <p class="text-[11px] text-muted mt-1">Vende solo $TICK con candado, hasta lo que te queda de ventana este mes (500). No toca el $TICK sin candado.</p>
      </div>
    </div>
  </div>

`;
