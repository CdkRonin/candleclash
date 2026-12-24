// RUTAS SEPARADAS (Yordi 2026-12-24): cada seccion es su propio
// documento (/login /lobby /barracas /forja /inventario /arena
// /mercado) y carga solo su vista y su JS. Si una pagina falla,
// las demas siguen. El estado de invitado viaja en sessionStorage;
// con sesion manda el servidor (token en localStorage).
const CC_RUTAS={'view-login':'/login','view-lobby':'/lobby',
 'view-barracks':'/barracas','view-forge':'/forja',
 'view-inventory':'/inventario','view-arena':'/arena',
 'view-market':'/mercado','view-fight3d':'/arena'};
const CC_VISTA_RUTA={'/login':'view-login','/lobby':'view-lobby',
 '/barracas':'view-barracks','/forja':'view-forge',
 '/inventario':'view-inventory','/arena':'view-arena',
 '/mercado':'view-market'};
let ccSaliendo=false;
function ccRutaActual(){
 const p=location.pathname.replace(/\/+$/,'')||'/login';
 return CC_VISTA_RUTA[p]?p:'/login';}
function ccGuardarEstado(){
 if(ccSaliendo||typeof PLAYER==='undefined')return;
 try{sessionStorage.setItem('cc_estado_ruta',JSON.stringify({
  player:PLAYER,inventory:inventory,nextId:nextId,
  selectedId:selectedFighter?selectedFighter.id:null,
  squadIds:squadIds,starterPackClaimed:starterPackClaimed,
  playerListings:playerListings,
  invPieceState:window.__invPieceState||null}));}catch(e){}}
function ccRestaurarEstado(){
 try{const s=JSON.parse(sessionStorage.getItem('cc_estado_ruta')||'null');
  if(!s)return;
  if(s.player)Object.assign(PLAYER,s.player);
  if(Array.isArray(s.inventory))inventory=s.inventory;
  if(s.nextId)nextId=s.nextId;
  if(Array.isArray(s.squadIds))squadIds=s.squadIds;
  starterPackClaimed=!!s.starterPackClaimed;
  if(Array.isArray(s.playerListings))playerListings=s.playerListings;
  selectedFighter=inventory.find(n=>n.id===s.selectedId)||null;
  if(s.invPieceState)window.__invPieceState=s.invPieceState;
 }catch(e){}}
// true si navego a otro documento; false si la vista vive aqui
// (p. ej. view-fight3d dentro de /arena).
function ccIrA(viewId){
 const destino=CC_RUTAS[viewId];
 if(!destino||destino===ccRutaActual())return false;
 ccGuardarEstado();location.assign(destino);return true;}
addEventListener('beforeunload',ccGuardarEstado);
