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
    'assets-3d/af/enano-nuevo-v2.glb': 'b8d1a67678efcfb2f6dd7062a91016b7399cf4b88bbce7650b311eb3d9fcec51',
    'assets-3d/af/goblin-nuevo-v2.glb': '913b8525ebdcd717cd2c4ba9d5ac64eb2d441a4675b832f065ba0970a5838541',
    'assets-3d/af/mediano-nuevo-v2.glb': 'f03ad4f256ceb80cda23cf78774aceedd4b2a06886fdb17faf3405110eac3a51',
    'assets-3d/af/gnomo-nuevo-v2.glb': '9459dfc3fb458b4b4b57d2eee6ba2b40b64e18b858e38dad3135fdeeb1173ef9',
    'assets-3d/af/humano-nuevo-v2.glb': '3eebc3fe408589b70657f7906556ebf36a999f2b4f1a447dee4438ca61b5febe',
    'assets-3d/af/orco-nuevo-v2.glb': '696682c299b7fce15bee3b3eaa57cef1d949aa6090f19c0e5719a0cde68e58bb',
    'assets-3d/af/draconido-nuevo-v2.glb': '21b144697440416b07e3431c9005ec58b005faf79cf464387f8140e1340be9fa',
    'assets-3d/af/tiefling-nuevo-v2.glb': '80a05d64196849a82fc1efd32d50fc77738b2602274d7e71fe9e49db4b651d2e',
    'assets-3d/af/lagarto-nuevo-v2.glb': 'cf6c9fdf99218f23efdf5bdcd6854a1c93480f04d9491feffd73e41d6ec3ec34',
    'assets-3d/af/tabaxi-nuevo-v2.glb': '2270c802bdd58df963c132ccbad682c142990a0be8179c244c7ff3f44b367057',
    'assets-3d/af/minotauro-nuevo-v2.glb': '76466b654157389369952ff7343cc95bcd0884d9b90f136bef2e1ca5863e2ae9',
    'assets-3d/af/forjado-nuevo-v2.glb': 'd8639e8781d36ab086cd7892baa30c84b075705b322f2efc155abc6292b9a66e',
    'assets-3d/af/ciborg-nuevo-v2.glb': '7e53794b0734604557a78d0303dafe05e831e60e6f1d1d103ac7987824eda508',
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
        if (pct >= 100) { var el = document.getElementById('cc-precarga'); if (el) el.remove(); } else badge('Preparando batalla ' + pct + '%'); // ccSinAvisos20261229
      });
    });
  }
  if (document.readyState === 'complete') setTimeout(precargar, 1500);
  else window.addEventListener('load', function(){ setTimeout(precargar, 1500); });
})();
