// =============================================
// MODALES + INIT
// =============================================
function openModal(id){document.getElementById(id)?.classList.remove('hidden');}
function closeModal(id){document.getElementById(id)?.classList.add('hidden');}

window.addEventListener('load',()=>{
  ccRestaurarEstado(); // estado de invitado de la pagina anterior
  const _ruta=ccRutaActual();
  let _dentro=false;
  try{_dentro=sessionStorage.getItem('cc_dentro')==='1';}catch(e){}
  if(_ruta!=='/login' && !_dentro && !apiToken){
    location.replace('/login');return;}
  if(_ruta==='/login'){
    document.getElementById('app-header')?.classList.add('hidden');
    document.getElementById('app-nav')?.classList.add('hidden');
  }else{
    document.getElementById('app-header')?.classList.remove('hidden');
    document.getElementById('app-nav')?.classList.remove('hidden');
    if(apiToken)syncProfileFromServer();
    else energyState=guestEnergyState();
  }
// =============================================
// GUARD ANTI-DOBLE-CLIC (auditoría frontend 2026-11-29)
// =============================================
// Las acciones con dinero no se pueden lanzar dos veces mientras la
// petición vuela: un doble clic en "comprar $TICK" cobraba dos veces,
// porque el backend no tiene idempotencia en $TICK, coliseo ni mercado.
// Cajas, pack, mint y duelos ya se protegían en el servidor; esto los
// cubre a todos por igual en el botón. Los onclick llaman al nombre
// global, así que reasignar window[nombre] basta (sin 'use strict').
const _enVuelo = {};
function conGuardia(nombre, fn){
  return async (...args) => {
    if(_enVuelo[nombre]) return;
    _enVuelo[nombre] = true;
    try { return await fn(...args); } finally { _enVuelo[nombre] = false; }
  };
}
for(const n of ['buyBox','claimStarterPack','buyTick','sellTick','sellTickWindow','enterColiseum','buyListedNFT','cancelListing','executeForge','executeFeed','executeRebirth']){
  if(typeof window[n] === 'function') window[n] = conGuardia(n, window[n]);
}

  loadMissions(); // misiones diarias (estado real, reinicio diario)
  renderTicker(); // "Cargando precios…" hasta que llegue el oráculo
  startEnergyTicker(); // la cuenta atrás de energía avanza sola
  showView(CC_VISTA_RUTA[_ruta]);
  updateHeader();
  loadOracleMultipliers(); // el oráculo es público: se carga aunque no haya login
  // Restaurar sesión si hay un JWT guardado y sigue válido.
  if(apiToken && apiWallet && !jwtExpirado(apiToken)) {
    apiFetch('/api/auth/me').then(async ()=>{
      sessionRestored = true;
      // Si solo falla la carga de gladiadores, la sesión sigue siendo
      // válida: no se borra el token (antes se borraba y el usuario
      // quedaba como invitado con el inventario de demostración).
      // Barracas y Arena reintentan la carga al entrar.
      try { await loadMyGladiators(); }
      catch(e){ /* se reintentará al entrar a Barracas/Arena */ }
      updateHeader();
      if(_ruta==='/lobby' && typeof renderLobby==='function')renderLobby();
      if(_ruta==='/mercado' && typeof renderMarket==='function')renderMarket();
    }).catch(()=>{
      apiToken=null; apiWallet=null; sessionRestored=false;
      localStorage.removeItem('cc_token'); localStorage.removeItem('cc_wallet');
    });
  }
});

// === Precarga + verificador de integridad (Yordi 2026-12-26) ===
// Precarga arena y personaje principal en lobby, verifica SHA-256
// contra manifiesto de archivos originales. Si no coincide, se
// re-descarga una vez sin cache; si sigue mal, se reporta en
// consola y no se usa ese recurso precargado. Nunca se ejecuta
// codigo descargado: solo se calienta la cache del navegador.
(function () {
  var MANIFIESTO = {
    'assets-3d/arenas-min/gnomo-arena-piloto-50k-v2.glb': 'd6a7048b273a3f19fb31719247fbf029fb4e645824c8e43fb418e878a48ba9f2',
    'assets-3d/af/elfo-nuevo-v2.glb': '135685125ba9f51025015f19c024f6056843991874013731215171ce9dd177ab'
  };
  // Personajes nuevos 2026-12-28: manifiesto SHA-256 completo.
  // NO se precargan los 14 en lobby (~65 MB en el telefono de
  // Yordi); se descargan al cargar la batalla y la precarga
  // sigue con arena + Elfo como antes.
  var MANIFIESTO_PERSONAJES = {
    'assets-3d/af/enano-nuevo-v2.glb': 'df55b21115b77b3cee0d29aae7d62a560df35a602d17d3c2e7542f69a4e5798e',
    'assets-3d/af/goblin-nuevo-v2.glb': '201b912877c01597e39dcd961552835dc3d44d51a4191bf85983917498c64008',
    'assets-3d/af/mediano-nuevo-v2.glb': 'fff8cb0a409700e5a7aaab4bec253c12f1c7dc0e61a4a9df3f095f8fda8daea7',
    'assets-3d/af/gnomo-nuevo-v2.glb': 'b6e96876b9229b6d2b0f11dd1d630071895079c19162c2f37ba3efe3aab74406',
    'assets-3d/af/humano-nuevo-v2.glb': '4e1c1c212e6980fc496f6ea57abda98cc02b0bb1158937221b67cd9f6f642f08',
    'assets-3d/af/orco-nuevo-v2.glb': '496a020b2584ced7f1520173bb16160e21087024f315e18ec55b40a39da2e893',
    'assets-3d/af/draconido-nuevo-v2.glb': '5e134c597739a8e85976f754aa1077524c0b3acd97011b767f914aab64f0b87a',
    'assets-3d/af/tiefling-nuevo-v2.glb': '0560186c5a187f2ceaf0843e0a7146791dacfec4700b228cde4112076e77ba8d',
    'assets-3d/af/lagarto-nuevo-v2.glb': 'e3e0b16b4a1c8e61f5b0e1af2feafaa818abeda9bbf3b4e0b3cb051b9309908d',
    'assets-3d/af/tabaxi-nuevo-v2.glb': '826c25a802f80718fa603ecf2c199a68dc11b7d4ca8b7a2fcb22cf178082063a',
    'assets-3d/af/minotauro-nuevo-v2.glb': '02cce075d8816a5d4067da012a6c2cfe995e192a9696fdf6ae3f23b3b7c3c8fa',
    'assets-3d/af/forjado-nuevo-v2.glb': '4f8d8b2ee483f98c79326c9b6acaeb8ced02a98abc06ddbbae68f828d4e4814b',
    'assets-3d/af/ciborg-nuevo-v2.glb': '62626c2e879c15a305594cc7bd4f9353639a2a602000004b136cecc170d79f08',
    'assets-3d/af/alienigena-nuevo-v2.glb': '825bfa0718975d768734fce0c234927d35e42f4019d362d3e4ec490dc0a34aed'
  };
  window.CC_MANIFIESTO_PERSONAJES = MANIFIESTO_PERSONAJES;
  function badge(txt) {
    var el = document.getElementById('cc-precarga');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cc-precarga';
      el.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:9999;background:rgba(0,0,0,.65);color:#fff;font:12px sans-serif;padding:6px 10px;border-radius:10px;pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = txt;
    if (txt.indexOf('listo') >= 0 || txt.indexOf('error') >= 0) setTimeout(function(){ el.remove(); }, 4000);
  }
  function sha256(buf) {
    return crypto.subtle.digest('SHA-256', buf).then(function (h) {
      return Array.from(new Uint8Array(h)).map(function(b){ return b.toString(16).padStart(2,'0'); }).join('');
    });
  }
  function descargar(url, sinCache) {
    return fetch(url, sinCache ? { cache: 'reload' } : {}).then(function (r) {
      if (!r.ok) throw new Error(url + ' HTTP ' + r.status);
      return r.arrayBuffer();
    });
  }
  function verificar(url) {
    var esperado = MANIFIESTO[url];
    var t0 = performance.now();
    return descargar(url, false).then(sha256).then(function (hash) {
      if (hash === esperado) return true;
      console.warn('[integridad] hash no coincide, re-descargando', url);
      return descargar(url, true).then(sha256).then(function (hash2) {
        if (hash2 === esperado) return true;
        console.error('[integridad] archivo NO original, no se usa precargado:', url, hash2);
        return false;
      });
    }).then(function (ok) {
      try {
        var reg = JSON.parse(localStorage.getItem('cc-tiempos') || '{}');
        reg[url] = { ms: Math.round(performance.now() - t0), integridad: ok, cuando: Date.now() };
        localStorage.setItem('cc-tiempos', JSON.stringify(reg));
      } catch (e) {}
      return ok;
    }).catch(function (e) { console.error('[precarga]', e); return false; });
  }
  function precargar() {
    if (!window.crypto || !crypto.subtle) return;
    var urls = Object.keys(MANIFIESTO);
    var hechos = 0;
    badge('Preparando batalla 0%');
    urls.forEach(function (url) {
      verificar(url).then(function () {
        hechos++;
        var pct = Math.round(hechos / urls.length * 100);
        badge(pct >= 100 ? 'Batalla lista' : 'Preparando batalla ' + pct + '%');
      });
    });
  }
  if (document.readyState === 'complete') setTimeout(precargar, 1500);
  else window.addEventListener('load', function(){ setTimeout(precargar, 1500); });
})();
