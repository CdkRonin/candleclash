document.currentScript.outerHTML = `<div id="view-inventory" class="hidden">
<link href="css/sala.css?v=20261224-equipar2" rel="stylesheet">
<link href="css/catalogo.css?v=20261231-catalogo3" rel="stylesheet">
<div id="inv-scene"></div><div id="inv-vignette"></div>
<div id="inv-top"><div><h2>SALA DE <span>EQUIPO</span></h2><p id="inv-status">Cargando la sala…</p><div id="inv-racebar"><label for="inv-race-select">Personaje:</label><select id="inv-race-select" onchange="invJumpRace(this.value)"></select></div><button id="cat-abrir" onclick="catAbrir()">🎒 Objetos</button></div><button id="inv-exit" onclick="showView('view-lobby')">✕ Salir</button></div>
<div id="inv-hint">Camina con el joystick · toca un maniquí para acercarte · toca una pieza para verla</div>
<div id="inv-rotate-hint">📱 Gira tu teléfono<br>para ver la sala en horizontal</div>
<aside id="inv-panel"><svg id="inv-wings" viewBox="0 0 240 60" aria-hidden="true"><defs><linearGradient id="invWingG" x1="0" x2="1"><stop offset="0" stop-color="#64C8FF"/><stop offset=".55" stop-color="#C084FC"/><stop offset="1" stop-color="#F472B6"/></linearGradient></defs><g fill="url(#invWingG)"><path d="M118 34C86 6 44 2 6 14c26 4 40 12 50 24C40 30 24 36 12 48c34 6 74 2 106-6Z"/><path d="M122 34c32-28 74-32 112-20-26 4-40 12-50 24 16-8 32-2 44 10-34 6-74 2-106-6Z"/></g><path d="M120 22l9 12-9 14-9-14Z" fill="#FFD8A8"/></svg><div id="inv-panel-head"><h3 id="inv-panel-title">ELFO · LEGENDARIO</h3><button id="inv-toggle" onclick="invPanelToggle()">▾</button></div>
<div id="inv-setbar">Equipado 0/13</div>
<div id="inv-body"><p id="inv-legend"><b>● Equipado</b> personaje · <i>● Inventario</i> mochila · ○ En maniquí</p>
<div id="inv-cols"><div><div class="inv-sec">⚔ EQUIPO Y ARTEFACTOS ⚔</div>
<div id="inv-doll"><svg id="inv-doll-fig" viewBox="0 0 100 200" aria-hidden="true"><defs><linearGradient id="invDollG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C084FC"/><stop offset="1" stop-color="#F472B6"/></linearGradient></defs><g fill="url(#invDollG)"><circle cx="50" cy="20" r="13"/><path d="M34 42q16-8 32 0l6 52-9 4-4-34-2 52 10 66H54l-4-58-4 58H33l10-66-2-52-4 34-9-4Z"/></g></svg><div id="inv-slots" style="display:contents"></div></div></div>
<div><div class="inv-sec">🎒 MOCHILA 🎒</div>
<div id="inv-bag"></div></div></div>
<div id="inv-stats"></div>
<div class="inv-btn-row">
<button class="inv-btn main" onclick="invEquipAll()">Equipar todo</button>
<button class="inv-btn" onclick="invRemoveAll()">Quitar a mochila</button>
<button class="inv-btn" onclick="invAllManiqui()">Todo al maniquí</button>
<button class="inv-btn" onclick="invVolver()">Vista general</button>
</div></div></aside>
<div id="inv-joy" class="f3d-joy" aria-label="Joystick para caminar"><div id="inv-joy-knob" class="f3d-joy-knob"></div></div>
<div id="inv-overlay"><div id="inv-ov-title"></div><div id="inv-ov-box"></div><div id="inv-ov-stats"></div>
<div style="color:#d8b4fe;font-size:12px;margin-top:4px">Arrastra para girar · pellizca o rueda para acercar</div>
<div id="inv-ov-row"><button id="inv-ov-equip">Equipar personaje</button><button id="inv-ov-alt" style="display:none">Equipar maniquí</button><button id="inv-ov-close">Cerrar</button></div></div>
</div>
`;
