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
