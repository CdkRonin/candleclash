// =============================================
// CONEXIÓN AL BACKEND (API REAL)
// =============================================
// El backend vive en Render. Login con MetaMask, mis gladiadores,
// batallas, oráculo, forja, mercado P2P, tienda de cajas y tienda de
// $TICK usan la API real con sesión. Sin sesión todo sigue simulado
// en local (ver comentarios en cada función).
// Para desarrollo local se puede apuntar a la API local con
// ?api=http://127.0.0.1:8000 o guardando 'cc_api_base' en localStorage.
// (Arreglo auditoría frontend 2026-11-29: solo se aceptan orígenes
// conocidos. Un ?api= a otro dominio mandaría el Bearer a un atacante.)
const API_BASES_PERMITIDAS = ['https://candleclash-backend-o1df.onrender.com', 'http://127.0.0.1:8000', 'http://localhost:8000'];
const _apiPedida = localStorage.getItem('cc_api_base') || new URLSearchParams(location.search).get('api');
const API_BASE = API_BASES_PERMITIDAS.includes(_apiPedida) ? _apiPedida : 'https://candleclash-backend-o1df.onrender.com';
let apiToken = localStorage.getItem('cc_token') || null;
let apiWallet = localStorage.getItem('cc_wallet') || null;
let sessionRestored = false; // true si el JWT guardado sigue válido
let oracleMultipliers = null; // {BTC: 1.03, ...} reales del oráculo

async function apiFetch(path, opts={}) {
  const headers = {'Content-Type':'application/json', ...(opts.headers||{})};
  if(apiToken) headers['Authorization']='Bearer '+apiToken;
  const res = await fetch(API_BASE+path, {...opts, headers});
  if(!res.ok) {
    // (Arreglo auditoría frontend 2026-11-29: un 401 significa sesión
    // muerta; se borra el JWT guardado para no reintentarlo siempre.)
    if(res.status === 401) { apiToken=null; apiWallet=null; sessionRestored=false; localStorage.removeItem('cc_token'); localStorage.removeItem('cc_wallet'); }
    // Mostrar el mensaje del servidor (p. ej. "Ya tienes tus 2
    // gladiadores gratis") en vez de un genérico "API 403".
    let msg = 'API '+res.status;
    try { const d = await res.json(); if(d && d.detail) msg = d.detail; } catch(e) {}
    throw new Error(msg);
  }
  return res.json();
}

// (Arreglo auditoría frontend 2026-11-29: el JWT dura 7 días; no
// restaurar uno ya caducado.)
function jwtExpirado(tok){
  try { const p = JSON.parse(atob(tok.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))); return !!(p.exp && p.exp*1000 < Date.now()); } catch(e){ return true; }
}

// Oráculo real: multiplicadores según el precio de cada cripto.
// Es público, se carga aunque no haya login. Si falla (Render dormido,
// sin red), se quedan los valores simulados del HTML.
// Ticker del oráculo: un solo formato en todas partes (×, p. ej. BTC ×1.03).
// Antes la cabecera tenía % simulados y el login otros: parecía simulado.
// Se carga el precio real del oráculo; mientras carga, dice "Cargando…".
function renderTicker(){
  const el=document.getElementById('ticker-inner');
  const loginEl=document.getElementById('login-prices');
  if(oracleMultipliers){
    const html=Object.keys(oracleMultipliers).map(sym=>{
      const m=oracleMultipliers[sym];
      const cls=m>=1?'text-bull':'text-bear';
      return `${sym} <span class="${cls}">×${m.toFixed(2)}</span> &nbsp;|&nbsp; `;
    }).join('');
    if(el) el.innerHTML=html;
    if(loginEl){
      loginEl.innerHTML=['BTC','ETH','SOL'].map(sym=>{
        const m=oracleMultipliers[sym];
        if(m==null) return '';
        const cls=m>=1?'text-bull':'text-bear';
        return `<span>${sym} <span class="${cls}">×${m.toFixed(2)}</span></span>`;
      }).join('');
    }
  } else {
    if(el) el.textContent='Cargando precios…';
    if(loginEl) loginEl.innerHTML='<span class="text-muted">Cargando precios…</span>';
  }
}
async function loadOracleMultipliers() {
  try {
    const mults = await apiFetch('/api/oracle/multipliers');
    oracleMultipliers = mults;
    renderTicker();
  } catch(e) { /* sin conexión al oráculo: se usa la simulación */ }
}

// Convierte un gladiador del backend a la forma que usa el frontend.
// stats = computed_stats del servidor: NO se recalculan en JS.
function apiGladiatorToLocal(doc) {
  const bs = doc.base_stats || {};
  return {
    id: nextId++,
    token_id: doc.token_id,
    fromApi: true,
    race: doc.race, lineage: doc.lineage, rarity: doc.rarity,
    level: doc.level, xp: doc.xp||0, rebirths: doc.rebirths||0,
    name: doc.name || null,
    display_name: doc.display_name || (doc.race + ' · ' + doc.lineage),
    ability: doc.ability || RACE_ABILITIES[doc.race] || RACE_ABILITIES['Humano'],
    is_listed: !!doc.is_listed, // en venta en el P2P: no se puede forjar ni volver a listar
    baseHp: bs.vida||500, baseAtq: bs.atq_fisico||95, baseDef: bs.defensa||45, baseVel: bs.vel_ataque||30,
    stats: doc.computed_stats || null,
  };
}

async function loadMyGladiators() {
  const docs = await apiFetch('/api/gladiators/my');
  inventory = docs.map(apiGladiatorToLocal);
  if(typeof renderBarracks==='function')renderBarracks();
  if(typeof renderArenaSelect==='function')renderArenaSelect();
  updateHeader();
}

// Cuerpo del POST /api/gladiators/mint. Solo se mandan los campos
// elegidos: sin raza/linaje/nombre el servidor sortea y deja el nombre
// por defecto ("Raza · Linaje"). El nombre se recorta a 20 caracteres.
function buildMintBody(race, lineage, name) {
  const body = {};
  if(race) body.race = race;
  if(lineage) body.lineage = lineage;
  const n = (name || '').trim();
  if(n) body.name = n.slice(0, 20);
  return body;
}

// Recluta (mint) un gladiador Cobre nivel 1 en el backend.
// Raza, linaje y nombre elegidos en el creador; aleatorios si no se
// indican. Límite: 2 gratis por wallet.
let minting = false;
async function mintGladiator(race, lineage, name) {
  if(!apiToken){ alert('Conecta tu wallet con MetaMask para reclutar.'); return; }
  if(minting) return; // evitar doble clic = doble mint
  minting = true;
  try {
    const doc = await apiFetch('/api/gladiators/mint', {
      method:'POST',
      body: JSON.stringify(buildMintBody(race, lineage, name)),
    });
    inventory.push(apiGladiatorToLocal(doc));
    if(typeof renderBarracks==='function')renderBarracks(); updateHeader();
    alert(`⚔ ¡Gladiador reclutado!\n${doc.display_name || (doc.race + ' · ' + doc.lineage)} · Cobre · Lv1`);
  } catch(e) { alert('No se pudo reclutar: '+e.message); }
  finally { minting = false; }
}

// =============================================
// CREADOR DE PERSONAJES
// =============================================
// Modal sencillo: nombre opcional (máx. 20), raza y linaje elegidos
// (las 15 de siempre, sin razas nuevas). Con sesión crea el gladiador
// real en el servidor; sin sesión crea uno DEMO local, como las cajas
// simuladas (no se guarda, no pelea batallas reales).
let createRace = 'Humano', createLineage = 'BTC';
function openCreateModal() {
  createRace = 'Humano'; createLineage = 'BTC';
  const input = document.getElementById('create-name');
  if(input) input.value = '';
  renderCreateSelectors();
  updateCreatePlaceholder();
  openModal('modal-create');
}
function updateCreatePlaceholder() {
  const el = document.getElementById('create-name');
  if(el) el.placeholder = 'Nombre (opcional, p. ej. ' + createRace + ' · ' + createLineage + ')';
}
function renderCreateSelectors() {
  const raceEl = document.getElementById('create-race-grid');
  if(raceEl) raceEl.innerHTML = RACES.map(r => {
    const ab = RACE_ABILITIES[r];
    const sel = r === createRace;
    return `<button onclick="setCreateRace('${r}')" class="rounded-xl overflow-hidden border-2 text-left ${sel ? 'border-bull' : 'border-gray-700'}" style="${sel ? 'box-shadow:0 0 10px rgba(0,200,83,.5);' : ''}">
      <img src="${raceImg(r)}" class="w-full h-14 object-contain"/>
      <p class="text-[9px] font-bold px-1 py-0.5 truncate ${sel ? 'text-bull' : ''}">${r}</p>
      <p class="text-[8px] text-purple-300 px-1 pb-1 truncate">✨ ${ab.nombre}</p>
    </button>`;
  }).join('');
  const linEl = document.getElementById('create-lineage-grid');
  if(linEl) linEl.innerHTML = LINEAGE_KEYS.map(k => {
    const lg = LINEAGES[k];
    const sel = k === createLineage;
    return `<button onclick="setCreateLineage('${k}')" class="rounded-lg border-2 px-2 py-1.5 text-left ${sel ? 'border-bull' : 'border-gray-700'}" style="${sel ? 'box-shadow:0 0 10px rgba(0,200,83,.5);' : ''}">
      <p class="text-[10px] font-bold font-mono" style="color:${lg.color}">● ${k}</p>
      <p class="text-[8px] text-muted">${lg.attr} · ${lg.tier}</p>
    </button>`;
  }).join('');
}
function setCreateRace(r) { createRace = r; renderCreateSelectors(); updateCreatePlaceholder(); }
function setCreateLineage(l) { createLineage = l; renderCreateSelectors(); updateCreatePlaceholder(); }
function createDemoGladiator(race, lineage, name) {
  const nm = (name || '').trim().slice(0, 20);
  const nft = {id: nextId++, race, lineage, rarity: 'Cobre', level: 1, xp: 0, rebirths: 0,
    baseHp: 500, baseAtq: 95, baseDef: 45, baseVel: 30, fromApi: false,
    name: nm || null, display_name: nm || (race + ' · ' + lineage),
    ability: RACE_ABILITIES[race] || RACE_ABILITIES['Humano']};
  inventory.push(nft);
  if(typeof renderBarracks==='function')renderBarracks();
  if(typeof renderArenaSelect==='function')renderArenaSelect();
  updateHeader();
  return nft;
}
function confirmCreateGladiator() {
  const name = document.getElementById('create-name')?.value || '';
  closeModal('modal-create');
  if(apiToken) mintGladiator(createRace, createLineage, name);
  else createDemoGladiator(createRace, createLineage, name);
}
function randomCreateGladiator() {
  closeModal('modal-create');
  if(apiToken) mintGladiator(); // sin raza/linaje/nombre: el servidor sortea
  else {
    const nft = rollNFT(); // demo aleatorio, como las cajas simuladas
    inventory.push(nft);
    if(typeof renderBarracks==='function')renderBarracks();
    if(typeof renderArenaSelect==='function')renderArenaSelect();
    updateHeader();
  }
}

// Refresca UN gladiador desde el servidor sin tocar la vista actual
// (se usa tras una batalla real para sincronizar nivel/XP).
async function refreshFighterFromServer(fighter) {
  if(!fighter.token_id) return;
  try {
    const doc = await apiFetch('/api/gladiators/'+encodeURIComponent(fighter.token_id));
    const upd = apiGladiatorToLocal(doc);
    Object.assign(fighter, {...upd, id: fighter.id}); // conservar id local
  } catch(e) { /* se queda el estado local */ }
}

