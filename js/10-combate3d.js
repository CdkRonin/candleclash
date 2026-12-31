// =============================================
// COMBATE 3D 1v1 — RENDER DE LAS BATALLAS REALES (Yordi 2026-12-05:
// la batalla de prueba aparte se eliminó; esta vista es el render
// de los duelos reales). El servidor decide el resultado: el 3D
// solo repite su log entrada a entrada (f3dApplyServerEntry) con la
// vida y el daño reales — nunca simula ni inventa un ganador.
// Solo las 15 razas con modelo GLB se ven en 3D; sin modelo no hay
// pelea 3D (aviso con REINTENTAR). Cámara fija lateral para el 1v1
// (sin OrbitControls: la cámara no se mueve); el 3v3 necesitará
// otro encuadre más adelante.
// Velocidad (Yordi 2026-12-05: a 1x se veían lentos): ataques
// y reacción a 1.5x, caminar a 1.2x, Idle 1x, Muerte 1.25x.
// Los clips corren a 30 FPS; el timeScale se aplica sobre eso.

// Pantalla de carga batalla (Yordi 2026-12-26): porcentaje en vez
// de pantalla negra + tiempos locales, sin enviar datos.
function ccCargaBatalla(pct, txt) {
  var el = document.getElementById('cc-carga-batalla');
  if (!el) {
    el = document.createElement('div');
    el.id = 'cc-carga-batalla';
    el.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(10,6,20,.88);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font:16px sans-serif;gap:12px';
    el.innerHTML = '<div id="cc-carga-txt">Cargando batalla</div><div style="width:70%;height:10px;background:#333;border-radius:6px"><div id="cc-carga-barra" style="height:100%;width:0;background:#a855f7;border-radius:6px"></div></div><div id="cc-carga-pct">0%</div>';
    document.body.appendChild(el);
  }
  el.style.display = pct >= 100 ? 'none' : 'flex';
  var b = document.getElementById('cc-carga-barra'), p = document.getElementById('cc-carga-pct'), t = document.getElementById('cc-carga-txt');
  if (b) b.style.width = pct + '%';
  if (p) p.textContent = pct + '%';
  if (t && txt) t.textContent = txt;
}
function ccProgresoCarga(nombre) {
  return function (ev) {
    if (ev && ev.total > 0) ccCargaBatalla(Math.min(95, Math.round(ev.loaded / ev.total * 100)), 'Cargando ' + nombre);
  };
}

const F3D_CHARS = [
  { id: 'enano',     name: 'Enano',     file: 'assets-3d/af/enano-nuevo-v2.glb',     h: 0.68 },
  { id: 'draconido', name: 'Dracónido', file: 'assets-3d/af/draconido-nuevo-v2.glb' },
  { id: 'tiefling',  name: 'Tiefling',  file: 'assets-3d/af/tiefling-nuevo-v2.glb' },
  { id: 'tabaxi',    name: 'Tabaxi',    file: 'assets-3d/af/tabaxi-nuevo-v2.glb' },
  { id: 'minotauro', name: 'Minotauro', file: 'assets-3d/af/minotauro-nuevo-v2.glb' },
  { id: 'mediano',   name: 'Mediano',   file: 'assets-3d/af/mediano-nuevo-v2.glb',   h: 0.68 },
  { id: 'gnomo',     name: 'Gnomo',     file: 'assets-3d/af/gnomo-nuevo-v2.glb',     h: 0.68 },
  { id: 'lagarto',   name: 'H.Lagarto', file: 'assets-3d/af/lagarto-nuevo-v2.glb' },
  { id: 'forjado',   name: 'Forjado',   file: 'assets-3d/af/forjado-nuevo-v2.glb' },
  { id: 'ciborg',    name: 'Cíborg',    file: 'assets-3d/af/ciborg-nuevo-v2.glb' },
  { id: 'humano',    name: 'Humano',    file: 'assets-3d/af/humano-nuevo-v2.glb' },
  { id: 'elfo',      name: 'Elfo',      file: 'assets-3d/af/elfo-nuevo-v2.glb', h: 0.62 }, // Yordi 2026-12-29: GLB Elfo mide 1.9037 m en vivo vs Humano 1.1796/Draconido 1.0873; 0.62 lo deja en 1.18 m, acorde a los altos
  { id: 'orco',      name: 'Orco',      file: 'assets-3d/af/orco-nuevo-v2.glb' },
  { id: 'goblin',    name: 'Goblin',    file: 'assets-3d/af/goblin-nuevo-v2.glb',    h: 0.68 },
  { id: 'alienigena', name: 'Alienígena', file: 'assets-3d/af/alienigena-nuevo-v2.glb' },
];
const F3D_HP = 100;
// Razas con modelo 3D (15 de 15). Sin modelo no hay pelea 3D.
const F3D_RACE_TO_ID = { 'Enano': 'enano', 'Dracónido': 'draconido', 'Tiefling': 'tiefling', 'Tabaxi': 'tabaxi', 'Minotauro': 'minotauro', 'Mediano': 'mediano', 'Gnomo': 'gnomo', 'H.Lagarto': 'lagarto', 'Forjado': 'forjado', 'Cíborg': 'ciborg', 'Humano': 'humano', 'Elfo': 'elfo', 'Orco': 'orco', 'Goblin': 'goblin', 'Alienígena': 'alienigena' };
function f3dRaceId(race) {
  if (!race) return null;
  const k = Object.keys(F3D_RACE_TO_ID).find(r => r.toLowerCase() === String(race).toLowerCase());
  return k ? F3D_RACE_TO_ID[k] : null;
}
function f3dBothHaveModels(r1, r2) { return !!f3dRaceId(r1) && !!f3dRaceId(r2); }
// Batalla real en curso renderizada en 3D (null = no hay): kind
// 'auto' (batalla automática) o 'duel' (duelo táctico gratis 1v1).
// Con entrada (escuadrón 3v3) NO se usa todavía: el escuadrón sigue
// su camino actual. El coliseo en sí no se toca; sus duelos
// tácticos usan este mismo camino 1v1.
let f3dReal = null;
let f3dReturnTimer = null;
function f3dRealActive() { return !!f3dReal; }
const F3D_STEP = 1 / 60;
// Arena en metros (igual que arena-3d: suelo radio 5.4).
// Empiezan cerca (±1.2 m) para que el primer golpe llegue rápido:
// a ±1.8 m el acercamiento caminando se comía ~2,5 s antes del
// primer golpe y la pelea se sentía lenta.
const F3D_HOME_X = [-1.2, 1.2];
const F3D_MIN_SEP = 0.75;   // separación mínima entre centros (m)
const F3D_MIN_X = -3.2, F3D_MAX_X = 3.2;
const F3D_WALK_VMAX = 0.9;  // m/s de respaldo si el clip no mide avance
const F3D_WALK_ACC = 9, F3D_WALK_FRIC = 12;
// Voltereta (Roll, clip de ActionForge, 8o clip): el clip viene SIN
// root motion — la location del Hips del FBX era basura (barre
// -624 m en Z) y se quitó al embebarlo — y el desplazamiento lo
// pone el motor en f3dStepF, como el caminar (ver
// f3dSetupLocomotion, que quita el avance del clip de Walking).
// 2.25 m en 0.75 s a 2.0x.
const F3D_ROLL_SPEED = 3.0; // m/s hacia el rival durante la voltereta
// Salto hacia atras (Yordi 2026-12-14): en combate libre, mover
// hacia atras ya NO camina con el clip de caminar hacia adelante:
// salta hacia atras (clip BackJump simple, rodillas al pecho,
// embebido en los GLB af -min-v3 junto a las patadas reales,
// Victory, Fall y Uppercut). El clip no trae desplazamiento
// horizontal: lo pone el motor en f3dStepF, alejandose del rival
// y mirandolo siempre. Clip 0.767 s a TS 1.3 = 0.59 s; a 2.0 m/s
// recorre ~1.05 m.
const F3D_BACKJUMP_SPEED = 2.0; // m/s alejandose del rival en el salto
// Ataques: ventana activa en TIEMPO DE CLIP (s). El contacto es
// la máxima extensión del puño/pie, MEDIDA en Blender 2026-12-08
// (tabaxi.glb, 30 FPS): Punching pico en el fotograma 13 = 0.433 s,
// Kicking pico en el fotograma 38 = 1.267 s (Punching 31f = 1.03 s,
// Kicking 66f = 2.20 s en total). Antes se asumía 0.30 / 0.70 y la
// vida caía 67 ms (puño) y 283 ms (patada) ANTES de que el golpe se
// viera llegar — el desfase que reportó Yordi. La vida baja en el
// CONTACTO, no antes. kb bajo (2026-12-08): el retroceso alejaba
// tanto al defensor que el siguiente golpe tardaba en llegar
// caminando; ahora se quedan cerca y la pelea no se para.
// Altura por raza (Yordi 2026-12-07): Enano, Mediano, Gnomo y Goblin
// son razas PEQUEÑAS y se ven claramente más bajas que las altas.
// El GLB ya viene a 1.9037 m; `h` es el factor visual: 0.68 ≈
// 1.29 m. Sin `h` la raza queda a 1.9037 m como siempre.
const F3D_ATK = {
  // Hitstun REAL (Yordi 2026-12-08): tras un golpe con daño el que
  // recibe queda aturdido y NO puede contraatacar ni caminar hasta
  // que se le pasa (puño 300 ms, patada 400 ms, más rápido desde
  // 2026-12-08 14:24). La repetición
  // espera solo hasta el CONTACTO (ver f3dFireAttack): el siguiente
  // ataque arranca al caer el contacto y el aturdimiento lo impone
  // la cola — el golpe en espera no sale mientras dura (ver
  // f3dRealPendingStep) —, no el ritmo. Así los dos pelean en
  // paralelo y no por turnos.
  Punching: { range: 1.05, startup: 0.367, active: 0.25, dmg: 9,  hitstun: 300, hitstop: 70,  kb: 0.7 },
  // Patada frontal real (2026-12-14, GLB -min-v3): 27f, impacto
  // f11 (planta al frente); a TS 2.8 el contacto cae a 131 ms y
  // el clip dura 310 ms. El startup es el respaldo f11/30.
  Kicking:  { range: 1.30, startup: 0.367, active: 0.35, dmg: 13, hitstun: 400, hitstop: 100, kb: 1.0 },
  // Gancho rapido de ActionForge (Melee Hook, 15f) y su espejo de
  // izquierda: el puño del combate libre (Yordi 2026-12-08: los
  // puñetazos ALTERNAN de brazo). Contacto f9 medido en Blender
  // (mano que golpea en maxima extension). Mismo daño, aturdimiento
  // y alcance que el Punching de Mixamo; solo cambia el clip.
  Hook:     { range: 1.05, startup: 0.3, active: 0.25, dmg: 9,  hitstun: 300, hitstop: 70,  kb: 0.7 },
  HookLeft: { range: 1.05, startup: 0.3, active: 0.25, dmg: 9,  hitstun: 300, hitstop: 70,  kb: 0.7 },
  // Golpes cortos de mocap (FlowHMR, video de perfil 06, retarget a
  // Mixamo 2026-12-08): jab y cross reales, mismo daño, alcance y
  // aturdimiento que el gancho; solo cambia el clip. Impacto medido
  // en Blender: jab f10, cross f4 (igual en las 15 razas: el clip es
  // el mismo, solo cambia la longitud del brazo).
  // CrossFlowLeft (2026-12-09): espejo por fcurve de CrossFlow, el
  // cross de izquierda. Es el puño del combate libre: JabFlow se
  // veía como pistola de dedos en las razas de mano abierta
  // (Humano, Gnomo, Lagarto) y Hook como martillo desde atrás.
  JabFlow:  { range: 1.05, startup: 0.333, active: 0.25, dmg: 9,  hitstun: 300, hitstop: 70,  kb: 0.7 },
  CrossFlow:{ range: 1.05, startup: 0.133, active: 0.25, dmg: 9,  hitstun: 300, hitstop: 70,  kb: 0.7 },
  CrossFlowLeft:{ range: 1.05, startup: 0.133, active: 0.25, dmg: 9,  hitstun: 300, hitstop: 70,  kb: 0.7 },
  // Patada con la otra pierna (real, 2026-12-14): mismo daño,
  // alcance, aturdimiento e impacto f11 que Kicking.
  KickRight:{ range: 1.30, startup: 0.767, active: 0.35, dmg: 13, hitstun: 400, hitstop: 100, kb: 1.0 },
  // Uppercut (2026-12-14): remate de la cadena de puños del
  // jugador en Libre; 33f, impacto f15 (gancho ascendente a la
  // barbilla). Más aturdimiento y retroceso que el puño normal.
  Uppercut: { range: 1.05, startup: 0.533, active: 0.25, dmg: 12, hitstun: 450, hitstop: 100, kb: 1.2 },
  // Animaciones elegidas por Yordi 2026-12-28 (grupos 1-3).
  PunoDirecto:{ range: 1.05, startup: 0.35, active: 0.25, dmg: 9, hitstun: 300, hitstop: 70, kb: 0.7 },
  PunoCruzado:{ range: 1.05, startup: 0.40, active: 0.25, dmg: 9, hitstun: 300, hitstop: 70, kb: 0.7 },
  Gancho:     { range: 1.05, startup: 0.20, active: 0.25, dmg: 12, hitstun: 450, hitstop: 100, kb: 1.2 },
  PatadaLado: { range: 1.30, startup: 0.45, active: 0.35, dmg: 13, hitstun: 400, hitstop: 100, kb: 1.0 },
  PatadaFrente:{ range: 1.30, startup: 0.45, active: 0.35, dmg: 13, hitstun: 400, hitstop: 100, kb: 1.0 },
  PatadaCircular:{ range: 1.30, startup: 0.50, active: 0.35, dmg: 13, hitstun: 400, hitstop: 100, kb: 1.0 },
  PatadaGirando:{ range: 1.30, startup: 0.70, active: 0.35, dmg: 15, hitstun: 500, hitstop: 120, kb: 1.4 },
};
// Fotograma de impacto MEDIDO en Blender por raza (30 fps): el
// fotograma en que el puño/pie que golpea llega a su máxima
// extensión hacia adelante (posición Z del puño/pie en el espacio
// de la armadura, con el movimiento de la cadera incluido). El
// pase anterior midió solo Tabaxi (puño f13, patada f38): la
// patada estaba ~7 fotogramas tarde (el pie ya se había recogido
// cuando caía la vida) y el puño varía de f10 a f15 según la raza
// — por eso quedaba "algo" de desfase (Yordi 2026-12-08 09:46).
// El `startup` de F3D_ATK es solo el respaldo (f11/f31, los más
// comunes); el contacto real usa f3dStartup con la raza del que
// golpea (f.def.id).
// DOS tablas por origen del GLB (2026-12-10): la del piloto
// ActionForge NO vale para los GLB viejos de Mixamo (el contacto
// real es antes: CrossFlow f4, no f9). f3dStartup elige por el GLB
// que cargó el luchador (f.entry.pilot), no por el modo: la caché
// es compartida entre modos, así que un libre con piloto deja el
// GLB nuevo en caché y una automática posterior con la misma raza
// lo reutiliza (y al revés).
// Tabla VIEJA (Mixamo, assets-3d/): Punching y Kicking medidos por
// raza 2026-12-08; CrossFlow/CrossFlowLeft f4 y JabFlow f10
// medidos en Blender (ver F3D_ATK); Hook/HookLeft f9 (startup 0.3);
// KickRight es el espejo de Kicking, así que lleva su mismo
// fotograma por raza (31/32).
const F3D_IMPACT_FRAME = {
  humano:     { Punching: 14, Kicking: 31, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 31, Uppercut: 15 },
  elfo:       { Punching: 15, Kicking: 31, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 31, Uppercut: 15 },
  orco:       { Punching: 14, Kicking: 31, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 31, Uppercut: 15 },
  goblin:     { Punching: 14, Kicking: 32, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 32, Uppercut: 15 },
  enano:      { Punching: 10, Kicking: 32, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 32, Uppercut: 15 },
  tabaxi:     { Punching: 11, Kicking: 31, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 31, Uppercut: 15 },
  minotauro:  { Punching: 11, Kicking: 31, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 31, Uppercut: 15 },
  draconido:  { Punching: 11, Kicking: 32, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 32, Uppercut: 15 },
  tiefling:   { Punching: 11, Kicking: 31, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 31, Uppercut: 15 },
  lagarto:    { Punching: 10, Kicking: 31, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 31, Uppercut: 15 },
  mediano:    { Punching: 11, Kicking: 32, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 32, Uppercut: 15 },
  gnomo:      { Punching: 10, Kicking: 32, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 32, Uppercut: 15 },
  forjado:    { Punching: 10, Kicking: 31, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 31, Uppercut: 15 },
  ciborg:     { Punching: 10, Kicking: 31, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 31, Uppercut: 15 },
  alienigena: { Punching: 11, Kicking: 31, Hook: 9, HookLeft: 9, JabFlow: 10, CrossFlow: 4, CrossFlowLeft: 4, KickRight: 31, Uppercut: 15 },
};
// Tabla PILOTO (ActionForge, assets-3d/af/): medición 2026-12-09
// en el GLB piloto real (Elfo, 30 fps): los clips nuevos son
// IDÉNTICOS en las 15 razas, así que todas las filas llevan los
// mismos fotogramas. CrossFlow f9, CrossFlowLeft f5, Punching f9,
// Hook f7. Patadas reales (2026-12-14, GLB -min-v3): Kicking y
// KickRight impacto f11; Uppercut impacto f15. HookLeft y JabFlow
// no se re-midieron (los clips nuevos no los traen): quedan en
// sus valores viejos (f9 / f10) y el juego los maneja sin
// animación.
const F3D_IMPACT_FRAME_AF = {
  humano:     { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  elfo:       { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  orco:       { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  goblin:     { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  enano:      { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  tabaxi:     { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  minotauro:  { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  draconido:  { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  tiefling:   { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  lagarto:    { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  mediano:    { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  gnomo:      { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  forjado:    { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  ciborg:     { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
  alienigena: { Punching: 9, Kicking: 11, Hook: 7, HookLeft: 9, JabFlow: 10, CrossFlow: 9, CrossFlowLeft: 5, KickRight: 23, Uppercut: 16 },
};
function f3dStartup(f, kind) {
  const id = f && f.def && f.def.id;
  // Origen del GLB que carga el luchador (f.entry.pilot, ver
  // f3dLoadCharacter): piloto ActionForge o viejo Mixamo. Sin
  // entry (aún no cargó) se usa la vieja, que es la de la mayoría
  // de los modos.
  const table = (f && f.entry && f.entry.pilot) ? F3D_IMPACT_FRAME_AF : F3D_IMPACT_FRAME;
  const row = id && table[id];
  if (row && row[kind]) return row[kind] / 30;
  const spec = F3D_ATK[kind];
  return spec ? spec.startup : 0.367;
}
// Alcance REAL del golpe (medido en Blender 2026-12-07): el puño
// llega a 0.73 m del centro y el pie a 0.75 m (el más corto de las
// razas); el pecho del defensor está a ~0.25 m de su centro. El
// alcance es puño/pie + pecho, cada uno por su escala de raza: un
// Enano (0.68) no llega tan lejos como un Elfo, y su pecho está más
// cerca. El `range` de F3D_ATK queda como respaldo sin uso.
function f3dAtkRange(kind, att, def) {
  const reach = (kind === 'Kicking' || kind === 'KickRight') ? 0.75 : 0.73;
  const as = (att && att.scale) || 1, ds = (def && def.scale) || 1;
  return reach * as + 0.25 * ds;
}
// Separación mínima entre centros según la pareja: dos luchadores
// pequeños se paran más cerca (sus cuerpos son más estrechos).
function f3dPairMinSep() {
  const a = f3dFighters[0], b = f3dFighters[1];
  if (!a || !b) return F3D_MIN_SEP;
  return F3D_MIN_SEP * Math.min(a.scale || 1, b.scale || 1);
}
const F3D_KO_KB = 4.5, F3D_KO_HITSTOP = 250;
// Velocidades de los clips 3D (Yordi 2026-12-07: ritmo Mortal
// Kombat — golpes rápidos, poco tiempo muerto; la vida baja en el
// CONTACTO y la repetición espera a que termine el clip, así que
// acelerar es subir la velocidad del clip, no cortar nada).
const F3D_TS = { CaminarGrande: 1.6, CaminarAtras: 1.6, PasoIzquierda: 1.6, PasoDerecha: 1.6, Guardia: 1.0, PunoDirecto: 2.8, PunoCruzado: 2.8, Gancho: 2.8, PatadaLado: 2.8, PatadaFrente: 2.8, PatadaCircular: 2.8, PatadaGirando: 2.8, GolpePecho: 2.4, CaidaC: 1.5, Levantarse: 1.5, EsquivaAtras: 2.0, Mareado: 1.0, Empujon: 2.0, ConsumirPoder: 1.5, Levitacion: 1.5, GolpeSuelo: 1.8, CargarPoder: 1.8, ExplosionPoder: 1.5, Idle: 1.0, Walking: 2.2, Punching: 2.8, Kicking: 2.8, 'Hit Reaction': 2.4, Death: 1.5, Blocking: 2.0, Roll: 2.0, Hook: 2.8, HookLeft: 2.8, SwordA: 2.8, JabFlow: 2.8, CrossFlow: 2.8, CrossFlowLeft: 2.8, KickRight: 3.5, BackJump: 3.5, Victory: 2.0, Fall: 1.4, Uppercut: 2.6 };
const F3D_ONESHOT = { PunoDirecto: true, PunoCruzado: true, Gancho: true, PatadaLado: true, PatadaFrente: true, PatadaCircular: true, PatadaGirando: true, GolpePecho: true, CaidaC: true, Levantarse: true, EsquivaAtras: true, Mareado: true, Empujon: true, ConsumirPoder: true, Levitacion: true, GolpeSuelo: true, CargarPoder: true, ExplosionPoder: true, Punching: true, Kicking: true, 'Hit Reaction': true, Death: true, Blocking: true, Roll: true, Hook: true, HookLeft: true, SwordA: true, JabFlow: true, CrossFlow: true, CrossFlowLeft: true, KickRight: true, BackJump: true, Victory: true, Fall: true, Uppercut: true };

// ============================================================
// MODO LIGERO (rendimiento en teléfonos viejos, 2026-12-11)
// La pelea sigue SIEMPRE en 3D; el modo ligero solo baja el costo
// de dibujarla (resolución, sombras, destellos, tope 30 fps). Solo
// se activa si el usuario acepta la oferta o lo enciende en Inicio
// (Ajustes); nunca a la fuerza ni en silencio. La elección se
// guarda en localStorage ('cc_light_mode': '1' sí, '0' no).
// ============================================================
let ccLightMode = false, ccLightDecided = false;
try {
  const _lm = localStorage.getItem('cc_light_mode');
  ccLightDecided = _lm !== null;
  ccLightMode = _lm === '1';
} catch (e) { /* sin localStorage: modo normal */ }
let ccLightOfferShown = false, ccPendingLightOffer = false;
// ccAdaptativo20261229: niveles 0..3 por FPS real. Baja DPR/sombra/
 // luces/particulas/colision si lento, sube si fluido. Sin diezmar.
const ccEsMovilDebil = (typeof window !== 'undefined') && ((window.matchMedia && window.matchMedia('(pointer:coarse)').matches) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4)); // ccHitboxesRend20261229 perfil inicial A05
let ccNivelRend = ccLightMode ? 3 : (ccEsMovilDebil ? 2 : 0), ccRendFrames = 0, ccRendTime = 0, ccRendWarm = 0, ccRendGood = 0;
const CC_REND = [ // ccHitboxesRend20261229: arranque movil nivel2 (DPR0.95/sombra256 cada6/1 luz extra), baja a 3 si <32fps
 { dpr: 1.25, sombra: 512, sombraCada: 3, lucesExtra: 2, particulas: 0.7, colisionCada: 2 },
 { dpr: 1.1, sombra: 512, sombraCada: 4, lucesExtra: 1, particulas: 0.5, colisionCada: 2 },
 { dpr: 0.95, sombra: 256, sombraCada: 6, lucesExtra: 1, particulas: 0.3, colisionCada: 3 },
 { dpr: 0.8, sombra: 0, sombraCada: 999, lucesExtra: 0, particulas: 0.15, colisionCada: 4 }
];
function ccAplicarNivelRend() {
  const cfg = CC_REND[ccNivelRend]; window.ccNivelRend = ccNivelRend;
  if (!f3dRenderer) return;
  f3dRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.dpr));
  if (typeof f3dFrameCamera === 'function') f3dFrameCamera();
  if (f3dSun) {
    f3dSun.castShadow = cfg.sombra > 0;
    if (cfg.sombra > 0 && f3dSun.shadow.mapSize.x !== cfg.sombra) { f3dSun.shadow.mapSize.set(cfg.sombra, cfg.sombra); if (f3dSun.shadow.map) { f3dSun.shadow.map.dispose(); f3dSun.shadow.map = null; } }
    f3dRenderer.shadowMap.needsUpdate = true;
  }
  (window.ccLucesExtra || []).forEach(function (l, i) { l.visible = i < cfg.lucesExtra; });
}
function ccMonitorRend(d) {
  if (!(d > 0 && d < 1000)) return;
  if (ccRendWarm < 20) { ccRendWarm++; return; } // ccHitboxesRend20261229 reacciona antes
  ccRendFrames++; ccRendTime += d;
  if (ccRendFrames < 45) return; // ccHitboxesRend20261229 ventana corta
  const fps = ccRendFrames / (ccRendTime / 1000);
  ccRendFrames = 0; ccRendTime = 0; window.ccFpsRend = Math.round(fps * 10) / 10;
  if (fps < 32 && ccNivelRend < 3) { ccNivelRend++; ccRendGood = 0; ccAplicarNivelRend(); } // ccHitboxesRend20261229
  else if (fps > 55 && ccNivelRend > (ccLightMode ? 3 : (ccEsMovilDebil ? 2 : 0))) { if (++ccRendGood >= 4) { ccNivelRend--; ccRendGood = 0; ccAplicarNivelRend(); } }
  else ccRendGood = 0;
}
let ccFpsLast = 0, ccFpsWarm = 0, ccFpsFrames = 0, ccFpsTime = 0;

function ccSyncLightToggle() {
  const b = document.getElementById('cc-light-toggle');
  if (b) b.classList.toggle('on', ccLightMode);
}
function ccApplyLightToFight() { ccNivelRend = ccLightMode ? 3 : Math.max(ccNivelRend, ccEsMovilDebil ? 2 : 0); ccAplicarNivelRend(); } // ccHitboxesRend20261229 // ccAdaptativo20261229
function ccSetLightMode(on) {
  ccLightMode = !!on;
  ccLightDecided = true;
  try { localStorage.setItem('cc_light_mode', ccLightMode ? '1' : '0'); } catch (e) {}
  ccSyncLightToggle();
  ccApplyLightToFight();
}
function ccToggleLightMode() { ccSetLightMode(!ccLightMode); }
function ccUserName() {
  try { return (localStorage.getItem('cc_username') || '').trim(); } catch (e) { return ''; }
}
function ccSaveUserName() {
  const inp = document.getElementById('cc-username-input');
  const name = inp ? inp.value.trim().slice(0, 20) : '';
  try { if (name) localStorage.setItem('cc_username', name); else localStorage.removeItem('cc_username'); } catch (e) {}
  const msg = document.getElementById('cc-username-msg');
  if (msg) msg.textContent = name ? ('Guardado: ' + name) : 'Nombre borrado.';
  f3dUpdateNames();
}
function ccMaybeOfferLight() {
  if (ccLightDecided || ccLightMode || ccLightOfferShown) return;
  const b = document.getElementById('cc-light-banner');
  if (!b) return;
  ccLightOfferShown = true;
  b.classList.remove('hidden');
}
function ccAnswerLightOffer(yes) {
  const b = document.getElementById('cc-light-banner');
  if (b) b.classList.add('hidden');
  ccSetLightMode(yes);
}
// Teléfono débil por especificaciones: poca RAM declarada, GPU vieja,
// o pocos núcleos con poca RAM/texturas chicas. iPhone no expone RAM:
// a esos los caza la medición real de fps en la pelea (ccFpsProbe).
function ccDetectWeakPhone() {
  try {
    const mem = navigator.deviceMemory || 0;
    const cores = navigator.hardwareConcurrency || 0;
    if (mem && mem <= 2) return true;
    let gpu = '', maxTex = 0;
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (gl) {
        maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 0;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        if (ext) gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      }
    } catch (e) {}
    if (/mali-(4|t[678])|adreno \(tm\) [34]|powervr (sgx|ge8)/i.test(gpu)) return true;
    if (cores && cores <= 4 && ((mem && mem <= 4) || (maxTex && maxTex <= 4096))) return true;
  } catch (e) {}
  return false;
}
// Medición real de fps durante la pelea (solo si el usuario aún no
// decide): se saltan 60 frames de calentamiento (carga/compilación)
// y se promedian 300; si sostiene menos de 25 fps, se ofrece el modo
// ligero al salir de la pelea (ccPendingLightOffer -> f3dStop).
function ccFpsReset() { ccFpsLast = 0; ccFpsWarm = 0; ccFpsFrames = 0; ccFpsTime = 0; }
let ccPerfFrames = [], ccPerfStart = 0, ccPerfFirst = 0, ccGpuName = '';
function ccPerfSave() {
  try {
    if (ccPerfFrames.length < 60) return;
    const arr = ccPerfFrames.slice().sort(function (a, b) { return a - b; });
    const sum = arr.reduce(function (a, b) { return a + b; }, 0);
    if (!ccGpuName) { try { const gl = f3dRenderer && f3dRenderer.getContext(); const ext = gl && gl.getExtension('WEBGL_debug_renderer_info'); ccGpuName = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : ''; } catch (e) {} }
    localStorage.setItem('cc-perf', JSON.stringify({ fecha: Date.now(), fpsMedio: Math.round(1000 / (sum / arr.length) * 10) / 10, p95FrameMs: Math.round(arr[Math.floor(arr.length * 0.95)] * 10) / 10, primerFrameMs: ccPerfFirst ? Math.round(ccPerfFirst - ccPerfStart) : null, dpr: CC_REND[ccNivelRend].dpr, nivelRend: ccNivelRend, ligero: ccLightMode, gpu: ccGpuName, render: window.ccPerfInfo || null })); // ccRendimiento20261229 draw calls/tris reales en cc-perf
  } catch (e) {}
}
function ccFpsProbe(t) {
  if (ccFpsLast) ccMonitorRend(t - ccFpsLast); // ccAdaptativo20261229
  if (!ccPerfStart) ccPerfStart = t;
  if (!ccPerfFirst && ccFpsLast) ccPerfFirst = t;
  if (ccFpsLast) { const pd = t - ccFpsLast; if (pd > 0 && pd < 1000) { ccPerfFrames.push(pd); if (ccPerfFrames.length >= 600) { ccPerfSave(); ccPerfFrames = []; } } }
  if (ccLightDecided || ccLightMode || ccPendingLightOffer) { ccFpsLast = t; return; }
  if (ccFpsLast) {
    const d = t - ccFpsLast;
    if (ccFpsWarm < 60) ccFpsWarm++;
    else if (d > 0 && d < 1000) { ccFpsFrames++; ccFpsTime += d; }
  }
  ccFpsLast = t;
  if (ccFpsFrames >= 300) {
    const fps = ccFpsFrames / (ccFpsTime / 1000);
    ccFpsReset();
    if (fps < 25) ccPendingLightOffer = true;
  }
}
window.addEventListener('load', function () {
  ccSyncLightToggle();
  const _un = document.getElementById('cc-username-input');
  if (_un) _un.value = ccUserName();
  if (!ccLightDecided) {
    setTimeout(function () { if (ccDetectWeakPhone()) ccMaybeOfferLight(); }, 3000);
  }
});

let f3dScene = null, f3dCamera = null, f3dRenderer = null, f3dSun = null;
let f3dMixers = [];
let f3dCache = {};
let f3dPair = [-1, -1];
let f3dFighters = [null, null];
let f3dRunning = false, f3dRAF = 0, f3dLastTick = 0, f3dAcc = 0;
let f3dHitstopT = 0, f3dLastErr = '';
// Sacudida de cámara al impacto: cuánto queda y la posición base
// (la cámara es fija lateral; solo se mueve unas décimas al golpear).
let f3dShakeT = 0;
let f3dCamBase = { x: 0, y: 12, z: 38 };
let f3dSceneReady = false, f3dThreeLoading = false, f3dPairLoading = false;

function f3dInfo(msg) {
  const el = document.getElementById('f3-status');
  if (el) el.textContent = msg;
}
let ccKOBannerToken = 0; // ccMareadoCartelExpira
function f3dShowKOBanner(text, ms) {
  const el = document.getElementById('f3-ko-banner');
  if (!el) return;
  const token = ++ccKOBannerToken;
  el.textContent = text;
  el.style.display = 'flex';
  // ccMareadoCartelExpira: avisos temporales (Mareado) expiran por
  // reloj real; KO/empate sin ms quedan hasta la siguiente batalla.
  if (ms > 0) setTimeout(function () { if (ccKOBannerToken === token) el.style.display = 'none'; }, ms);
}
function f3dHideKOBanner() {
  ccKOBannerToken++;
  const el = document.getElementById('f3-ko-banner');
  if (el) el.style.display = 'none';
}
function f3dClamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function f3dApproach(v, target, step) {
  if (v < target) return Math.min(v + step, target);
  if (v > target) return Math.max(v - step, target);
  return v;
}
function f3dCharName(i) { return F3D_CHARS[i] ? F3D_CHARS[i].name : '?'; }

// GLB comprimidos con meshopt+WebP (2026-12-11, archivos -min.glb):
// todo loader lleva el decoder si ya cargó (script defer en el head).
function f3dNewLoader() {
  const loader = new THREE.GLTFLoader();
  if (window.MeshoptDecoder) loader.setMeshoptDecoder(window.MeshoptDecoder);
  return loader;
}

// EQUIPO AUTOMATICO (2026-12-15): adapta cualquier pieza al cuerpo
// sin ajustar una por una. Mide la caja real de la parte del cuerpo
// (vertices de la malla con peso en los huesos del slot, en espacio
// local del personaje) y la caja de la pieza; escala la pieza por
// eje (ancho/alto/fondo, con limite para no deformarla feo), la
// centra segun el ancla del slot y la cuelga del hueso, asi sigue
// la animacion en inventario y en combate. Sirve igual para casco,
// pechera, guantes, botas, pantalon, brazalete, escudo y demas:
// solo cambia la fila del slot. Las piezas de par (guantes, botas,
// brazaletes, hombreras) se clonan a cada lado con ccEquipFitPair.
// AREAS COMUNES (idea Yordi 2026-12-15, como el ensamble/
// explosionado de Solid Edge/SolidWorks): lo que debe coincidir no
// es la caja exterior de la pieza con el cuerpo, sino el AREA
// INTERIOR de la pieza (la cavidad/cascara que abraza) con el AREA
// EXTERIOR del cuerpo en ese segmento, con una holgura pequena, y
// el CENTRO de esa cavidad con el CENTRO del segmento del cuerpo
// (ej. centro del casco = centro de la cabeza/cara; interior de la
// bota = exterior del pie; interior del brazalete cerrado =
// exterior del antebrazo entre muneca y codo). Lo decorativo que
// sobresale (alas del casco, relieve de hombrera, cara del escudo)
// NO manda en la escala: es eje libre y sigue `fit`.
// contact:{kind, seg, axes, inner, body, gap}
//   axes  = ejes de contacto (transversales a la cavidad); el resto
//           es cobertura/decorativo y usa fit como antes.
//   inner = fraccion de la caja exterior que es cavidad util en ese
//           eje (las piezas Hunyuan son macizas/cascara fina: la
//           cavidad real no siempre se puede medir, se estima por
//           tipo de pieza; si se mide en Blender, se corrige aqui
//           una vez por slot, no pieza por pieza).
//   body  = fraccion de la caja medida que es cuerpo de contacto
//           (la caja de la cabeza incluye pelo/orejas: el craneo que
//           abraza la banda es menor, sobre todo en fondo).
//   gap   = holgura relativa: interior = cuerpo*(1+gap). Sin
//           holgura la pieza se clava en la piel/pelo al animar.
// Escala en eje de contacto:
//   sc = cuerpo*body*(1+gap) / (pieza*inner)
// Los valores de hoy reproducen el tamano ya verificado en vivo
// (casco incluido): cambia el SIGNIFICADO de los numeros, no el
// resultado. cavity = centro de la cavidad dentro de la caja de la
// pieza [0..1]; ese punto, no el centro de la caja, se lleva al
// centro del segmento (anchor sobre la caja del cuerpo).
const CC_EQUIP_SLOTS = {
  // Casco: contacto = banda interior contra craneo (x/z); el alto
  // (alas/corona) es decorativo. faceAxis: el centro lateral NO es
  // el centro de la caja de la cabeza (pelo/orejas la corren
  // ~1.5 cm y el casco se veia hacia un lado, veredicto Yordi
  // 2026-12-15): centro de cavidad = eje de la cara, con su giro.
  casco:     { bones:['Head','head'], fit:[1.10,0.91,0.80], anchor:[0.5,0.79,0.74], faceAxis:true, pitch:-0.08,
               contact:{kind:'cavidad', seg:'banda-craneo', axes:'xz', inner:[0.88,1,0.95], body:[0.92,1,0.72], gap:0.05}, cavity:[0.5,0.5,0.5] },
  // Pechera centrada (2026-12-21, veredicto Yordi: moverla un poco
  // a la izquierda): con anchor x 0,5 el centro de la pieza caia en
  // x +0,030 (centro de la caja spine_02/03, corrida por la pose),
  // mientras el eje de la columna (spine_03 x~0,00, neck_01 x~-0,01)
  // va ~3 cm a la izquierda en pantalla. anchor x 0,44 lleva el
  // centro a x~+0,006, sobre el eje del torso.
  pechera:   { bones:['spine_03','spine_02','Chest','chest'], fit:[1.18,1.04,1.20], anchor:[0.41,0.76,0.66], pitch:0.12,
               contact:{kind:'cascara', seg:'torso', axes:'xyz', inner:[0.88,1.0,0.82], body:[1,1,0.80], gap:0.08}, cavity:[0.5,0.5,0.5] },
  pantalon:  { bones:['thigh_l','thigh_r','calf_l','calf_r','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg'], fit:[1.12,1.02,1.15], anchor:[0.5,0.5,0.5],
               contact:{kind:'cavidad', seg:'cadera-pierna', axes:'xyz', inner:[0.94,1.0,0.91], body:[1,1,1], gap:0.05}, cavity:[0.5,0.5,0.5] },
  cinturon:  { bones:['pelvis','Hips','hips'], fit:[1.08,0.55,1.10], anchor:[0.5,0.78,0.5],
               contact:{kind:'cavidad', seg:'cintura', axes:'xz', inner:[0.82,1,0.82], body:[1,1,0.8], gap:0.15}, cavity:[0.5,0.5,0.5] },
  // Collar: el segmento de contacto es el CUELLO, no el torso.
  // Medir con spine_03 escalaba el collar contra el ancho del
  // torso (0.41 m) y quedaba enorme, corrido y flotando sobre los
  // hombros (2026-12-15). Pero la caja de neck_01 sola tampoco
  // sirve de escala: solo trae la garganta frontal (0,097x0,068x
  // 0,041 medido 2026-12-21) y la pieza salia de 0,178x0,135x
  // 0,114 m pegada bajo la barbilla, invisible en sala. La pieza
  // es un anillo diagonal (colgante delante-abajo, cierre detras-
  // arriba; caja GLB 1,72x1,70x1,99): escala determinista por
  // altura del cuerpo como botas, con z menor porque el fondo
  // util del cuerpo (cuello a pecho ~0,27) es mucho menor que el
  // ancho de hombros (~0,34); x/y casi uniformes. offset en
  // metros desde el ancla del cuello: baja el centro al pecho;
  // el z deja el colgante sobre las solapas del traje (superficie
  // frontal medida z~0,183 a y1,25-1,45; con el centro en la
  // garganta la pieza quedaba dentro del traje) y el cierre tras
  // el cuello, dentro del pelo.
  collar:    { bones:['neck_01','Neck','neck'], fit:[1.6,2.0,1.6], anchor:[0.5,0.35,0.55],
               heightScaleXYZ:[0.101,0.096,0.069], offset:[0,-0.093,-0.027],
               contact:{kind:'colgante', seg:'cuello', axes:'', inner:[1,1,1], body:[1,1,1], gap:0}, cavity:[0.5,0.5,0.5] },
  pendientes:{ pair:['Head','Head'], pairAnchors:[[0.06,0.38,0.5],[0.94,0.38,0.5]], mirrorPair:true, fit:[0.22,0.42,0.22], anchor:[0.5,0.38,0.5],
               contact:{kind:'colgante', seg:'oreja', axes:'', inner:[1,1,1], body:[1,1,1], gap:0}, cavity:[0.5,0.5,0.5] },
  // Guantes centrados en la mano (2026-12-21, veredicto Yordi:
  // fuera de lugar). Medido: anchor z 0,72 ponia el centro 2,4 cm
  // delante del centro de la mano (z 0,169 contra 0,145) y el
  // inflado 0,085 (~1,2 cm por lado ya escalado) lo volvia un vaso
  // alrededor del puno; caja 0,135x0,274x0,152 para una mano de
  // 0,075x0,118x0,109. anchor z 0,60 = centro de la mano +1 cm (los dedos tapan el puno; 0,50 lo dejaba detras), y 0,62
  // sube la pieza ~8 mm (los dedos caian 7 cm bajo el puno),
  // heightScale 0,062 (escala ~0,122, caja ~0,12x0,24x0,135: mano
  // + puno de la manga) e inflado 0,015 (~2 mm) en la tabla.
  guantes:   { pair:['hand_l','hand_r'], pairAnchors:[[0.5,0.50,0.52],[0.5,0.50,0.52]], mirrorPair:true, heightScale:0.058, rot:[0,Math.PI/2,Math.PI], fit:[1.8,2.3,1.8], anchor:[0.5,0.62,0.5],
               contact:{kind:'cavidad', seg:'mano', axes:'xz', inner:[0.60,1,0.60], body:[1,1,1], gap:0.15}, cavity:[0.5,0.5,0.5] },
  // Botas StableGen (orden Yordi 2026-12-22): union nueva y limpia,
  // sin deformar la malla ni inflarla. Rig de DOS huesos por bota:
  // la cana sigue al hueso de la pierna (calf) y la planta/punta al
  // hueso del pie (foot), con mezcla suave solo en el tobillo.
  // Cana alta: borde casi a la rodilla (heightScale 0,100), escala
  // uniforme en ambos pies. cavity x 0,25 = eje de la cana medido
  // en el GLB (x~-0,35), centrado sobre el tobillo y derecho, punta
  // al frente del pie (alignYaw). El GLB trae el par junto: se
  // separa por mitades Z sin espejar, cada bota a su pie.
  // Puestas vs inventario (Yordi 2026-12-22): mismo GLB, pero en
  // el maniqui se exhibe a 0,70 m y puestas la escala uniforme
  // 0,207 dejaba la punta 7 cm corta (tobillo->punta del pie
  // 0,29 m contra 0,214 de bota: asomaba la bota verde) y la cana
  // de 0,128 m de ancho dentro del pantalon: no se leia el diseno.
  // Alto intacto (0,105: borde ~0,41 casi a la rodilla 0,43);
  // largo x1,35 y ancho x1,32 para envolver pantalon y pie sin
  // borrar la pierna ni deformar la malla.
  botas:     { pair:['calf_l','calf_r'], pairAnchors:[[0.5,0.38,0.5],[0.5,0.30,0.5]], uniform:true, heightScaleXYZ:[0.142,0.105,0.139], alignYaw:true, alignYawFactor:0.45, bootRig:true, rot:[0,-Math.PI/2,0], fit:[1.15,3.0,1.20], anchor:[0.5,0.30,0.5],
               contact:{kind:'cavidad', seg:'pie', axes:'xz', inner:[0.90,1,0.72], body:[1,1,1], gap:0.10}, cavity:[0.30,0.27,0.5] },
  // Brazalete/brazal: interior cerrado = exterior del antebrazo;
  // el largo cubre una fraccion muneca->codo (fit en y).
  brazaletes:{ pair:['lowerarm_l','lowerarm_r'], mirrorPair:true, fit:[1.20,0.28,1.20], anchor:[0.5,0.25,0.5],
               contact:{kind:'cavidad', seg:'muneca-codo', axes:'xz', inner:[0.78,1,0.78], body:[0.9,1,0.7], gap:0.12}, cavity:[0.5,0.5,0.5] },
  // Brazales proporcionados (2026-12-21, veredicto Yordi: deformados
  // muchisimo, muy grandes; para eso estan los valores). Medido:
  // inner 0,64/gap 0,30/inflado 0,055 daba escala x/z 0,182/0,253 y
  // caja 0,171x0,469x0,276, con el inflado en unidades de pieza
  // (~1,4 cm por lado ya escalado): tubos enormes. Antes
  // (inner 0,72/gap 0,15/inflado 0,006) era escala 0,143/0,206 y
  // caja 0,145x0,428x0,224, proporcional pero asomaba verde.
  // Punto medio medido: inner 0,70/gap 0,18 -> escala ~0,151/0,217
  // (+5% sobre el proporcional, -13% bajo el exagerado) e inflado
  // 0,012 (~2,5 mm por lado) para tapar el verde sin deformar.
  brazales:  { pair:['lowerarm_l','lowerarm_r'], mirrorPair:true, rot:[0.40,0,0.58], fit:[1.22,1.15,1.22], anchor:[0.5,0.45,0.5],
               contact:{kind:'cavidad', seg:'muneca-codo', axes:'xz', inner:[0.70,1,0.70], body:[1,1,1], gap:0.18}, cavity:[0.5,0.5,0.5] },
  // Hombrera: cascara interior contra el hombro; el relieve
  // exterior es libre (por eso inner bajo: mucha pieza es adorno).
  // Elfo Legendario (2026-12-21): la escala por caja del upperarm
  // deformaba la pieza (0,123-0,145/0,160/0,222: fondo inflado
  // 1,8x, ancho aplastado), salia dispar por lado (0,242 contra
  // 0,206 de ancho) y alta (tope y1,60, a la mandibula): de frente
  // un manojo pequeno pegado al cuello y de lado una cupula. La
  // pieza es UNA hombrera de plumas (GLB 1,64x1,99x1,19, punta
  // alta en -X y plumas barriendo a +X hacia abajo): -X va al
  // cuello y +X hacia afuera en cada lado (espejo en la derecha),
  // como el diseno. Escala uniforme determinista por altura como
  // botas/escudo (0,10 -> ~0,197: 0,32x0,39x0,235, igual en ambos
  // lados) y pairAnchors medidos para centrar en |x|~0,25 e
  // y~1,35 (tope ~1,54, puntas ~1,15 sobre el brazo, borde
  // externo |x|~0,41): los anclas difieren por lado porque la
  // caja del upperarm en Idle difiere (brazo derecho atras).
  hombreras: { pair:['upperarm_l','upperarm_r'], pairAnchors:[[0.62,0.67,0.5],[0.05,0.64,0.5]], mirrorPair:true, heightScale:0.10, fit:[1.25,0.95,1.25], anchor:[0.5,0.65,0.5],
               contact:{kind:'cascara', seg:'hombro', axes:'xz', inner:[0.76,1,0.76], body:[1,1,1], gap:0.10}, cavity:[0.5,0.5,0.5] },
  // Escudo/arma/grimorio/anillo/artefacto: no abrazan un segmento;
  // el area comun es el AGARRE (centro de la mano) y el tamano es
  // de diseno (fit), no de cavidad.
  // Escudo (2026-12-21): equipaba pero detras del antebrazo y el
  // torso (centro z 0,060, cara z max 0,171, a ras del pecho):
  // solo asomaba un borde y parecia no equipado. Ademas fit z
  // inflaba el grosor (escala 0,266/0,284/0,393). Escala uniforme
  // determinista por altura y offset en metros: dorso en contacto
  // con el frente del antebrazo (z~0,11), cara del dragon hacia
  // adelante y legible en sala, como el arco.
  escudo:    { bones:['lowerarm_l'], fit:[3.2,1.8,2.8], anchor:[0.65,0.5,0.6],
               heightScale:0.128, offset:[-0.015,0.035,0.105],
               contact:{kind:'agarre', seg:'antebrazo', axes:'', inner:[1,1,1], body:[1,1,1], gap:0}, cavity:[0.5,0.5,0.5] },
  // Arco (2026-12-21): cavity = empuñadura medida en el GLB
  // (x centro, y -0.10, z +0.08 panza; cuerda en z-), no el centro
  // de la caja: con cavity 0.5 el agarre caia 5.7 cm hacia adentro
  // de la mano, pegado a la cadera. anchor x bajo = lado externo de
  // la mano derecha (0.85 era el borde interno, hacia la pierna).
  // rot: Rz 1.42 endereza la diagonal del GLB (puntas a 8.6 grados)
  // y Ry -0.55 gira el plano del arco: panza afuera/frente, cuerda
  // hacia el personaje, legible de frente y de lado. fit sube el
  // alto de 0.78 a ~1.06 m (antes no pasaba de la rodilla al pecho).
  arma:      { bones:['hand_r'], rot:[0,-0.55,1.42], fit:[15,2.6,1.3], anchor:[0.02,0.45,0.70],
               contact:{kind:'agarre', seg:'mano', axes:'', inner:[1,1,1], body:[1,1,1], gap:0}, cavity:[0.50,0.37,0.74] },
  grimorio:  { bones:['hand_l'], fit:[1.2,1.2,1.2], anchor:[0.5,0.5,0.5],
               contact:{kind:'agarre', seg:'mano', axes:'', inner:[1,1,1], body:[1,1,1], gap:0}, cavity:[0.5,0.5,0.5] },
  anillo:    { bones:['hand_r'], fit:[0.7,1.4,0.7], anchor:[0.5,0.35,1.10],
               contact:{kind:'cavidad', seg:'dedo', axes:'xz', inner:[0.85,1,0.85], body:[0.364,1,0.364], gap:0.05}, cavity:[0.5,0.5,0.5] },
  artefacto: { bones:['pelvis','Hips','hips'], fit:[0.8,0.8,0.8], anchor:[0.92,0.55,0.5],
               contact:{kind:'colgante', seg:'cadera', axes:'', inner:[1,1,1], body:[1,1,1], gap:0}, cavity:[0.5,0.5,0.5] },
};

// Guarda la pose de reposo de los huesos al cargar el personaje:
// al equipar, la pieza se orienta con el giro actual de la cabeza
// (delta contra reposo), no con los ejes del mundo, para que el
// frente de la pieza mire a donde mira el personaje.
function ccCaptureBindPose(root){
  if(!root) return;
  root.updateMatrixWorld(true);
  if(!root.userData.ccBindRootMatrix){
    root.userData.ccBindRootMatrix=root.matrixWorld.clone();
    root.userData.ccBindRootQuat=root.getWorldQuaternion(new THREE.Quaternion());
  }
  root.traverse(function(o){
    if(o.isBone && !o.userData.ccBindQuat){
      o.userData.ccBindQuat=o.getWorldQuaternion(new THREE.Quaternion());
      o.userData.ccBindPos=o.getWorldPosition(new THREE.Vector3());
    }
  });
}
function ccBoneKey(n){ return String(n||'').replace(/^mixamorig:/i,'').toLowerCase(); }
function ccFindBone(root, names){
  let found=null;
  const want=(names||[]).map(ccBoneKey);
  root.traverse(function(o){ if(!found && o.isBone && want.indexOf(ccBoneKey(o.name))>=0) found=o; });
  return found;
}
// Caja de la parte del cuerpo en espacio LOCAL del personaje
// (asi no importa si en combate mira a un lado o al otro).
function ccBodyPartBox(root, boneNames){
  // Cache corta: equipar todo mide 13 segmentos seguidos sobre la
  // misma pose; sin cache cada pieza re-escaneaba el cuerpo entero.
  const cacheKey=(boneNames||[]).join(',');
  const cache=root.userData.ccPartBoxCache||(root.userData.ccPartBoxCache={});
  const hit=cache[cacheKey];
  if(hit&&Date.now()-hit.t<2000)return hit.box;
  const box0=ccBodyPartBoxRaw(root,boneNames);
  if(box0)cache[cacheKey]={t:Date.now(),box:box0};
  return box0;
}
function ccBodyPartBoxRaw(root, boneNames){
  const want=(boneNames||[]).map(ccBoneKey);
  root.updateMatrixWorld(true);
  const invRoot=new THREE.Matrix4().copy(root.matrixWorld).invert();
  const box=new THREE.Box3(); const v=new THREE.Vector3(); const tmp=new THREE.Vector3(); let n=0;
  const pts=[[],[],[]]; // percentiles 2/98: fuera pelo/ropa suelta que infla la caja
  const samples=[]; // [x,y,z] para el eje de la cara (faceAxis)
  root.traverse(function(o){
    if(!o.isSkinnedMesh || !o.skeleton) return;
    const idx={};
    o.skeleton.bones.forEach(function(b,i){ if(want.indexOf(ccBoneKey(b.name))>=0) idx[i]=1; });
    if(!Object.keys(idx).length) return;
    const pos=o.geometry.attributes.position, si=o.geometry.attributes.skinIndex, sw=o.geometry.attributes.skinWeight;
    if(!pos||!si||!sw) return;
    // Vertice CON skinning, como lo dibuja el motor: la posicion
    // cruda de la geometria va referida al hueso raiz (cadera), no
    // al suelo; sin esto la caja de la cabeza salia a media altura
    // y el casco quedaba en la nalga (2026-12-15).
    o.skeleton.update();
    const boneMats=o.skeleton.bones.map(function(b,i){
      return new THREE.Matrix4().fromArray(o.skeleton.boneMatrices,i*16); });
    const stride=pos.count>30000?4:1; // caja por percentiles: muestreo basta
    for(let i=0;i<pos.count;i+=stride){
      let w=0;
      for(let k=0;k<4;k++){ const bi=si.getComponent(i,k); if(idx[bi]) w+=sw.getComponent(i,k); }
      if(w<0.35) continue;
      tmp.fromBufferAttribute(pos,i).applyMatrix4(o.bindMatrix);
      v.set(0,0,0);
      for(let k=0;k<4;k++){ const bi=si.getComponent(i,k), wt=sw.getComponent(i,k);
        if(wt){ const e=boneMats[bi].elements;
          v.x+=(e[0]*tmp.x+e[4]*tmp.y+e[8]*tmp.z+e[12])*wt;
          v.y+=(e[1]*tmp.x+e[5]*tmp.y+e[9]*tmp.z+e[13])*wt;
          v.z+=(e[2]*tmp.x+e[6]*tmp.y+e[10]*tmp.z+e[14])*wt; } }
      v.applyMatrix4(o.bindMatrixInverse).applyMatrix4(o.matrixWorld).applyMatrix4(invRoot);
      pts[0].push(v.x); pts[1].push(v.y); pts[2].push(v.z); samples.push([v.x,v.y,v.z]); n++;
    }
  });
  if(n>20){
    const lo=[],hi=[];
    for(let a=0;a<3;a++){ pts[a].sort(function(x,y){return x-y;});
      lo.push(pts[a][Math.floor(pts[a].length*0.02)]);
      hi.push(pts[a][Math.min(pts[a].length-1,Math.floor(pts[a].length*0.98))]); }
    box.min.fromArray(lo); box.max.fromArray(hi);
    if(!box.isEmpty()){
      // Eje de la cara: centroide de los vertices mas frontales
      // (+Z local) en la franja alta de la caja. El centro de la
      // caja lo corren pelo/orejas; la cara es lo que el ojo usa
      // para juzgar si el casco esta centrado.
      const zCut=lo[2]+(hi[2]-lo[2])*0.82, yLo=lo[1]+(hi[1]-lo[1])*0.15;
      let fx=0,fz=0,fn=0;
      for(let i=0;i<samples.length;i++){ const s=samples[i];
        if(s[2]>=zCut && s[1]>=yLo){ fx+=s[0]; fz+=s[2]; fn++; } }
      if(fn>10){
        fx/=fn; fz/=fn;
        const cx=(lo[0]+hi[0])/2, cz=(lo[2]+hi[2])/2;
        box.ccFace={x:fx,z:fz,yaw:Math.atan2(fx-cx,Math.max(0.02,fz-cz))};
      }
      return box;
    }
  }
  // Respaldo: segmento del hueso, expandido.
  const bone=ccFindBone(root,boneNames);
  if(!bone) return null;
  const a=new THREE.Vector3(), b=new THREE.Vector3();
  bone.getWorldPosition(a); a.applyMatrix4(invRoot);
  if(bone.children.length) bone.children[0].getWorldPosition(b); else b.copy(a);
  b.applyMatrix4(invRoot);
  box.setFromPoints([a,b]); box.expandByScalar(0.12);
  return box;
}
function ccEquipRemove(root, slot){
  // Invalidar cargas en vuelo de este slot: quitar la pieza tambien
  // cancela la version que todavia viene cargando.
  if(root.userData && root.userData.ccEquipGen)
    root.userData.ccEquipGen[slot]=(root.userData.ccEquipGen[slot]||0)+1;
  const dead=[];
  // bootRig (botas) vive fuera del root: se busca en el padre pero
  // solo se borra lo de ESTE personaje (ccOwner), no lo del rival.
  (root.parent||root).traverse(function(o){
    if(o.name!=='cc-equip-'+slot && o.name.indexOf('cc-equip-'+slot+'-')!==0) return;
    let anc=o, mine=o.userData&&o.userData.ccOwner===root;
    while(!mine&&anc){ if(anc===root) mine=true; anc=anc.parent; }
    if(mine) dead.push(o); });
  dead.forEach(function(o){ if(o.parent) o.parent.remove(o); });
  if(dead.length) ccEquipMaskRefresh(root);
}
// Cuelga `item` (Object3D ya cargado) del hueso del slot, escalado
// y centrado sobre la parte del cuerpo medida. boneName opcional
// para un lado concreto de un par. Devuelve el envoltorio o null.
function ccEquipFit(item, charRoot, slot, boneName, anchorOverride, mirrored, scaleOverride){
  const def=CC_EQUIP_SLOTS[slot]; if(!def||!item||!charRoot) return null;
  const bones=boneName?[boneName]:(def.bones||def.pair||[]);
  const bone=ccFindBone(charRoot,bones); if(!bone) return null;
  const part=ccBodyPartBox(charRoot,bones); if(!part) return null;
  const pSize=part.getSize(new THREE.Vector3());
  const iBox=new THREE.Box3().setFromObject(item);
  const iSize=iBox.getSize(new THREE.Vector3()), iCenter=iBox.getCenter(new THREE.Vector3());
  if(iSize.x<1e-4||iSize.y<1e-4||iSize.z<1e-4) return null;
  // Escala por eje: en ejes de CONTACTO manda el area comun
  // (interior de la pieza = exterior del cuerpo + holgura); en
  // ejes libres/decorativos manda fit. Se limita la diferencia
  // entre ejes para que la pieza no se deforme feo.
  const ct=def.contact||null, iArr=iSize.toArray();
  let pArr=pSize.toArray(), fitArr=def.fit.slice();
  let bodyArr=ct?ct.body.slice():[1,1,1], innerArr=ct?ct.inner.slice():[1,1,1];
  if(def.rot && Math.abs(Math.abs(def.rot[1])-Math.PI/2)<0.01){
    pArr=[pArr[2],pArr[1],pArr[0]]; fitArr=[fitArr[2],fitArr[1],fitArr[0]];
    bodyArr=[bodyArr[2],bodyArr[1],bodyArr[0]]; innerArr=[innerArr[2],innerArr[1],innerArr[0]];
  }
  let sc=[0,1,2].map(function(a){
    if(ct && ct.axes.indexOf('xyz'[a])>=0)
      return pArr[a]*bodyArr[a]*(1+ct.gap)/(iArr[a]*innerArr[a]);
    return pArr[a]*fitArr[a]/iArr[a];
  });
  const med=sc.slice().sort(function(a,b){return a-b;})[1];
  sc=sc.map(function(x){ return Math.min(Math.max(x,med*0.72),med*1.38); });
  // uniform (botas): escala unica desde el alto, sin deformar la
  // pieza; scaleOverride iguala el segundo pie al primero.
  if(def.uniform) sc=[sc[1],sc[1],sc[1]];
  // heightScale (botas): escala determinista por altura del cuerpo
  // en reposo (geometria), igual cargue en Idle o caminando.
  if(def.heightScale||def.heightScaleXYZ){
    let bh=charRoot.userData.ccBodyHeight;
    if(!bh){ const bm=ccEquipBodyMesh(charRoot);
      if(bm){ bm.geometry.computeBoundingBox();
        bh=bm.geometry.boundingBox.max.y-bm.geometry.boundingBox.min.y; }
      if(!(bh>0.5&&bh<3)) bh=1.88;
      charRoot.userData.ccBodyHeight=bh; }
    // heightScaleXYZ (collar): misma idea determinista, pero la
    // pieza diagonal necesita menos fondo que ancho (medido en
    // la fila); x/y quedan casi uniformes.
    if(def.heightScaleXYZ) sc=def.heightScaleXYZ.map(function(k){return k*bh;});
    else { const hs=def.heightScale*bh; sc=[hs,hs,hs]; }
  }
  if(scaleOverride) sc=Array.isArray(scaleOverride)?scaleOverride.slice()
    :[scaleOverride,scaleOverride,scaleOverride];
  const anchor=anchorOverride||def.anchor||[0.5,0.5,0.5];
  const center=new THREE.Vector3(
    part.min.x+pSize.x*anchor[0], part.min.y+pSize.y*anchor[1], part.min.z+pSize.z*anchor[2]);
  // Casco: centrado lateral sobre el eje de la cara, no sobre la
  // caja (que el pelo corre), y girado con el giro lateral de la
  // cabeza para que la gema quede sobre la nariz.
  let yaw=0;
  if(def.faceAxis && part.ccFace){ center.x=part.ccFace.x; yaw=part.ccFace.yaw; }
  // alignYaw (botas): la pieza mira a donde apunta el hueso (tobillo->
  // punta del pie), no al frente del personaje; en Idle los pies van
  // girados y la bota recta quedaba al lado de la pierna.
  if(def.alignYaw && bone.children.length){
    const bp=new THREE.Vector3(), cp=new THREE.Vector3();
    // Direccion de la punta: tobillo->punta (foot->ball), aunque la
    // pieza cuelgue de la pantorrilla (calf->foot es casi vertical
    // y su yaw horizontal es ruido).
    const footBone=/^calf/.test(ccBoneKey(bone.name))?bone.children[0]:bone;
    footBone.getWorldPosition(bp);
    (footBone.children[0]||footBone).getWorldPosition(cp);
    const dir=cp.clone().sub(bp).applyQuaternion(charRoot.getWorldQuaternion(new THREE.Quaternion()).invert());
    if(Math.abs(dir.x)+Math.abs(dir.z)>1e-4) yaw=Math.atan2(dir.x,dir.z); // bootRig: direccion EXACTA tobillo->bola (orden Yordi 2026-12-22: conectar puntos de huesos; limitar/factorizar dejaba la punta fuera del pie)
    // Centro sobre el tobillo (hueso), no sobre la caja del pie:
    // la punta girada corre la caja hacia afuera y la bota quedaba
    // al lado de la pierna.
    const invRoot=new THREE.Matrix4().copy(charRoot.matrixWorld).invert();
    const bpLocal=bp.clone().applyMatrix4(invRoot);
    center.x=bpLocal.x; center.z=bpLocal.z;
    // bootRig: centro sobre el eje tobillo->rodilla (la pierna va
    // inclinada en Idle; centrada solo en el tobillo la cana
    // vertical quedaba corrida y dentro de la bota del traje).
    if(def.bootRig){
      const kneeLocal=bone.getWorldPosition(new THREE.Vector3()).applyMatrix4(invRoot);
      center.x+=(kneeLocal.x-bpLocal.x)*0.4;
      center.z+=(kneeLocal.z-bpLocal.z)*0.4;
    }
  }
  // offset (collar): desplazamiento del centro en metros desde el
  // ancla; el anchor en fracciones de una caja minuscula (cuello)
  // pediria valores negativos enormes y fragiles entre razas.
  if(def.offset){ center.x+=def.offset[0]; center.y+=def.offset[1]; center.z+=def.offset[2]; }
  const wrap=new THREE.Group();
  wrap.name='cc-equip-'+slot+(boneName?'-'+boneName:'');
  // Se alinea el CENTRO DE LA CAVIDAD (cavity dentro de la caja
  // de la pieza) con el centro del segmento del cuerpo, no el
  // centro de la caja exterior: las alas/relieves decorativos
  // corren la caja y descentraban la pieza.
  const cav=(def.cavity||[0.5,0.5,0.5]).slice(); if(mirrored&&!def.alignYaw) cav[0]=1-cav[0]; // alignYaw (botas): espejar la cavidad corre la bota derecha tras la pierna
  const cavPoint=new THREE.Vector3(
    iBox.min.x+iSize.x*cav[0], iBox.min.y+iSize.y*cav[1], iBox.min.z+iSize.z*cav[2]);
  item.position.sub(cavPoint);
  item.traverse(function(o){ if(o.isMesh){ o.castShadow=true;
    // Las piezas Hunyuan vienen solo con POSITION: sin normales el
    // inflado anti-clip hace normalize(0)=NaN y la pieza desaparece.
    if(o.geometry && !o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    const ms=Array.isArray(o.material)?o.material:[o.material];
    ms.forEach(function(m){ if(m){ if(slot!=='botas') ccEquipAntiClip(m,slot); m.side=THREE.DoubleSide; if(!m.map&&m.color){m.color.set(0xc9ccd4); if(typeof m.roughness==='number')m.roughness=0.6;}
      if(typeof m.metalness==='number') m.metalness=Math.min(m.metalness,0.35); } }); } });
  wrap.add(item);
  // Matriz deseada en espacio local del personaje -> local del hueso.
  charRoot.updateMatrixWorld(true);
  // Sin delta contra reposo: la caja ya se midio en la pose actual
  // y la matriz local al hueso deja la pieza exacta al equipar;
  // despues sigue la animacion colgando del hueso. El delta contra
  // la pose de carga inclinaba el casco hacia adelante de lado.
  // Espejo+rot no conmuta: el clon lleva scale.x=-1 dentro, asi
  // que su rot se conjuga M*R*M = [rx,-ry,-rz]; sin esto un
  // brazal diagonal se verticaliza en un brazo y se tumba en el
  // otro, y la punta de la bota espejada mira hacia atras.
  const rot=mirrored&&def.rot&&!def.alignYaw?[def.rot[0],-def.rot[1],-def.rot[2]]:def.rot; // alignYaw: conjugar rot.y manda la punta de la bota espejada hacia atras
  const desiredM=new THREE.Matrix4().compose(center,
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw)
      .multiply(new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(1,0,0),def.pitch||0))
      .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(
        rot?rot[0]:0,rot?rot[1]:0,rot?rot[2]:0))),
    new THREE.Vector3(sc[0],sc[1],sc[2]));
  // bootRig (botas, union nueva 2026-12-22): rig de dos huesos.
  // La geometria se hornea TAL CUAL en espacio local del personaje
  // (sin doblar la cana, sin inflar, sin deformar) y se le dan pesos
  // por altura de la pieza: cana -> hueso de la pierna (calf),
  // planta/punta -> hueso del pie (foot), mezcla suave en el
  // tobillo (oy -0,25..0,20, la zona estrecha medida del GLB).
  // Bind identidad y boneInverses = inversa del hueso local al
  // personaje al equipar; el wrap va fuera del root porque el
  // shader ya aplica rootMW*delta (dentro se aplicaba dos veces).
  if(def.bootRig && bone.children.length){
    const footBone=bone.children[0];
    const ballBone=footBone.children[0]||footBone;
    // Pesos del propio personaje (orden Yordi 2026-12-22): cada
    // vertice de la bota copia los pesos calf/foot/ball del vertice
    // del cuerpo mas cercano, renormalizados. Antes: mezcla solo
    // por altura de la pieza, sin ball.
    // ANOMALIA (2026-12-24, Yordi: botas se deforman al entrar/
    // salir del set, el resto no): todo se horneaba en la POSE DEL
    // MOMENTO de equipar (muestras de pierna, tobillo/rodilla/bola
    // y boneInverses). Equipar caminando/girando dejaba la bota
    // horneada con la rodilla doblada y al volver a Idle quedaba
    // deformada (medido: alto 0,513 vs 0,419 y bajo el piso).
    // El resto de piezas cuelga rigido de un hueso y no sufre esto.
    // Arreglo: hornear SIEMPRE en pose de reposo (bind) del GLB:
    // muestras = geometria bind, anclas = inversa de las IBM del
    // esqueleto y boneInverses = las IBM tal cual. Equipar en
    // cualquier pose da la misma bota; la animacion la mueve
    // desde reposo, igual que al cuerpo.
    // Igual que pechera/casco (plantilla compartida): la pierna en
    // reposo no cambia, asi que muestras+arbol se construyen UNA
    // vez por personaje/lado y se reutilizan en cada equipado.
    // Antes se re-escaneaba el cuerpo entero por pie y por equipado.
    const legSide=/(_l|left)$/.test(ccBoneKey(bone.name))?'l':'r';
    const legCacheAll=charRoot.userData.ccLegCache||(charRoot.userData.ccLegCache={});
    const legCached=legCacheAll[legSide];
    const legSamples=legCached?legCached.samples:[];
    let bindInv=legCached?legCached.bindInv:null; // [calf,foot,ball] IBM
    let legKD=legCached?legCached.kd:null;
    if(!legCached) (function(){
      const bm=ccEquipBodyMesh(charRoot); if(!bm||!bm.skeleton) return;
      const names=bm.skeleton.bones.map(function(b){return ccBoneKey(b.name);});
      const side=/(_l|left)$/.test(ccBoneKey(bone.name))?'l':'r';
      const want=['calf_'+side,'foot_'+side,'ball_'+side].map(function(n){return names.indexOf(n);});
      if(want[0]<0||want[1]<0) return;
      if(bm.skeleton.boneInverses&&want[2]>=0)
        bindInv=want.map(function(i){return bm.skeleton.boneInverses[i].clone();});
      const pos=bm.geometry.attributes.position, si=bm.geometry.attributes.skinIndex, sw=bm.geometry.attributes.skinWeight;
      const v=new THREE.Vector3();
      for(let i=0;i<pos.count;i++){
        const w=[0,0,0]; let tot=0;
        for(let k=0;k<4;k++){ const bi=si.getComponent(i,k), wt=sw.getComponent(i,k);
          for(let j=0;j<3;j++) if(bi===want[j]){ w[j]+=wt; tot+=wt; } }
        if(tot<0.2) continue;
        // Pose de reposo: la geometria bind ya esta en espacio
        // local del personaje (bindMatrix del loader).
        v.fromBufferAttribute(pos,i).applyMatrix4(bm.bindMatrix);
        legSamples.push({x:v.x,y:v.y,z:v.z,w:[w[0]/tot,w[1]/tot,w[2]/tot]});
      }
    })();
    if(!legCached&&legSamples.length){
      // Rejilla hash de 2 cm del vecino mas cercano. Antes: rejilla
      // de 5 cm escaneando 27 celdas llenas por vertice, y luego KD
      // recursivo: ambos congelaban ~2 s en el A05 al equipar,
      // mientras pechera/casco solo clonan la plantilla (0 ms).
      legKD=new Map();
      for(let i=0;i<legSamples.length;i++){ const q=legSamples[i];
        const key=(Math.floor(q.x*50)+64)*16384+Math.floor(q.y*50)*128+(Math.floor(q.z*50)+64);
        let cell=legKD.get(key); if(!cell){ cell=[]; legKD.set(key,cell); }
        cell.push(q);
      }
      legCacheAll[legSide]={samples:legSamples,kd:legKD,bindInv:bindInv};
    }
    function legWeights(v,oy){
      let best=null,bd=1e9;
      if(legKD){
        const cx=Math.floor(v.x*50),cy=Math.floor(v.y*50),cz=Math.floor(v.z*50);
        for(let r=1;r<=6&&(!best||bd>(r*0.02)*(r*0.02));r++)
          for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++)for(let dz=-r;dz<=r;dz++){
            if(r>1&&Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))<r) continue;
            const cell=legKD.get((cx+dx+64)*16384+(cy+dy)*128+(cz+dz+64));
            if(!cell) continue;
            for(let i=0;i<cell.length;i++){ const q=cell[i];
              const d=(q.x-v.x)**2+(q.y-v.y)**2+(q.z-v.z)**2;
              if(d<bd){ bd=d; best=q; } }
          }
      }
      if(best) return best.w;
      let t=(oy+0.25)/0.45; t=Math.max(0,Math.min(1,t)); t=t*t*(3-2*t);
      return [t,1-t,0];
    }
    const invRoot2=new THREE.Matrix4().copy(charRoot.matrixWorld).invert();
    // Anclas en pose de reposo (inversa de la IBM); respaldo a la
    // pose actual solo si el esqueleto no trae IBM.
    const bindPos=function(idx,b){
      if(bindInv) return new THREE.Vector3().setFromMatrixPosition(
        new THREE.Matrix4().copy(bindInv[idx]).invert());
      return b.getWorldPosition(new THREE.Vector3()).applyMatrix4(invRoot2); };
    const ankle=bindPos(1,footBone), knee=bindPos(0,bone), ball=bindPos(2,ballBone);
    // Union hueso con hueso (orden Yordi 2026-12-22): el punto de
    // union de la bota (cavity: eje de cana a altura del tobillo)
    // cae EXACTO sobre el hueso foot; la planta/punta se orienta
    // tobillo->bola y la cana tobillo->rodilla. Dos matrices con
    // el mismo ancla, mezcladas por el peso calf de cada vertice:
    // la bota se dobla solo en el tobillo, como el pie.
    const toeDir=ball.clone().sub(ankle); toeDir.y=0; toeDir.normalize();
    const shaftDir=knee.clone().sub(ankle).normalize();
    const basisM=function(xAxis,yAxis){
      const zAxis=new THREE.Vector3().crossVectors(xAxis,yAxis).normalize();
      const x2=new THREE.Vector3().crossVectors(yAxis,zAxis).normalize();
      const m=new THREE.Matrix4().makeBasis(
        x2.multiplyScalar(sc[0]),yAxis.clone().multiplyScalar(sc[1]),
        zAxis.multiplyScalar(sc[2]));
      m.setPosition(ankle); return m; };
    const footM=basisM(toeDir,new THREE.Vector3(0,1,0));
    const shaftM=basisM(toeDir,shaftDir);
    item.updateMatrix();
    wrap.remove(item); // el item crudo no se dibuja: solo el skinned
    const meshes=[]; item.traverse(function(o){ if(o.isMesh&&o.geometry) meshes.push(o); });
    // Geometria horneada cacheada por personaje/lado/pieza/escala:
    // en reposo el resultado es identico en cada equipado, asi que
    // re-equipar (entrar/salir del set) clona la plantilla como
    // pechera/casco, sin re-hornear 40k vertices.
    const bakedAll=charRoot.userData.ccBootBaked||(charRoot.userData.ccBootBaked={});
    meshes.forEach(function(o){
      o.updateMatrix();
      const localM=new THREE.Matrix4().multiplyMatrices(item.matrix,o.matrix);
      const mFoot=new THREE.Matrix4().multiplyMatrices(footM,localM);
      const mShaft=new THREE.Matrix4().multiplyMatrices(shaftM,localM);
      const bakedKey=legSide+'|'+o.geometry.uuid+'|'+sc.join(',');
      let geo=bakedAll[bakedKey];
      if(!geo){
      geo=o.geometry.clone();
      const pos=geo.attributes.position, pa=pos.array;
      const skinIndex=new Uint16Array(pos.count*4), skinWeight=new Float32Array(pos.count*4);
      // Normales originales del GLB transformadas (como pechera/
      // casco, que las conservan), no computeVertexNormals sobre
      // 25k triangulos por pie en cada equipado.
      const nrm=geo.attributes.normal, na=nrm?nrm.array:null;
      const fe=mFoot.elements, se=mShaft.elements;
      const nfe=nrm?new THREE.Matrix3().getNormalMatrix(mFoot).elements:null;
      const nse=nrm?new THREE.Matrix3().getNormalMatrix(mShaft).elements:null;
      // Bucle directo sobre arrays tipados y clave numerica: con
      // Vector3 + clave string por vertice el primer horneado
      // congelaba la pantalla en el A05.
      const lwCache=new Map(), vTmp={x:0,y:0,z:0};
      for(let i=0;i<pos.count;i++){
        const i3=i*3, rx=pa[i3], ry=pa[i3+1], rz=pa[i3+2];
        const fx=fe[0]*rx+fe[4]*ry+fe[8]*rz+fe[12];
        const fy=fe[1]*rx+fe[5]*ry+fe[9]*rz+fe[13];
        const fz=fe[2]*rx+fe[6]*ry+fe[10]*rz+fe[14];
        // Peso cacheado en celdas de 5 mm: el campo de pesos varia
        // suave (tobillo) y asi el vecino mas cercano se busca
        // miles de veces menos; la banda de 5 mm no se ve.
        const key=(Math.round(fx*200)+128)*65536
          +Math.round(fy*200)*256+(Math.round(fz*200)+128);
        let lw=lwCache.get(key);
        if(!lw){ vTmp.x=fx; vTmp.y=fy; vTmp.z=fz; lw=legWeights(vTmp,ry); lwCache.set(key,lw); }
        const w0=lw[0];
        pa[i3]=fx+(se[0]*rx+se[4]*ry+se[8]*rz+se[12]-fx)*w0;
        pa[i3+1]=fy+(se[1]*rx+se[5]*ry+se[9]*rz+se[13]-fy)*w0;
        pa[i3+2]=fz+(se[2]*rx+se[6]*ry+se[10]*rz+se[14]-fz)*w0;
        if(na){
          const nx=na[i3], ny=na[i3+1], nz=na[i3+2];
          let ox=(nfe[0]*nx+nfe[3]*ny+nfe[6]*nz);
          let oy2=(nfe[1]*nx+nfe[4]*ny+nfe[7]*nz);
          let oz=(nfe[2]*nx+nfe[5]*ny+nfe[8]*nz);
          ox+=((nse[0]*nx+nse[3]*ny+nse[6]*nz)-ox)*w0;
          oy2+=((nse[1]*nx+nse[4]*ny+nse[7]*nz)-oy2)*w0;
          oz+=((nse[2]*nx+nse[5]*ny+nse[8]*nz)-oz)*w0;
          const il=1/Math.sqrt(ox*ox+oy2*oy2+oz*oz||1);
          na[i3]=ox*il; na[i3+1]=oy2*il; na[i3+2]=oz*il;
        }
        const i4=i*4;
        skinIndex[i4]=0; skinIndex[i4+1]=1; skinIndex[i4+2]=2; skinIndex[i4+3]=0;
        skinWeight[i4]=w0; skinWeight[i4+1]=lw[1]; skinWeight[i4+2]=lw[2]; skinWeight[i4+3]=0;
      }
      geo.setAttribute('skinIndex',new THREE.BufferAttribute(skinIndex,4));
      geo.setAttribute('skinWeight',new THREE.BufferAttribute(skinWeight,4));
      if(!nrm) geo.computeVertexNormals();
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      bakedAll[bakedKey]=geo;
      }
      const sm=new THREE.SkinnedMesh(geo,o.material);
      sm.castShadow=true; sm.frustumCulled=false;
      const legBones=[bone,footBone,ballBone];
      // boneInverses = IBM de reposo (geometria horneada en
      // reposo); respaldo a la pose de equipar si no hay IBM.
      const skel=new THREE.Skeleton(legBones,
        bindInv?bindInv.map(function(m){return m.clone();})
        :legBones.map(function(b){ return new THREE.Matrix4().copy(b.matrixWorld).invert()
          .multiply(charRoot.matrixWorld); }));
      sm.bind(skel,new THREE.Matrix4());
      wrap.add(sm);
    });
    wrap.userData.ccOwner=charRoot;
    const wrapParent=charRoot.parent||charRoot;
    wrapParent.updateMatrixWorld(true);
    wrap.matrixAutoUpdate=false;
    wrap.matrix.copy(new THREE.Matrix4().copy(wrapParent.matrixWorld).invert());
    wrapParent.add(wrap);
    wrap.userData.ccFit={slot:slot,partSize:pSize.toArray(),itemSize:iSize.toArray(),scale:sc,center:center.toArray(),face:part.ccFace||null,yaw:yaw,bootRig:true,
      bones:[bone.name,footBone.name,ballBone.name],legSamples:legSamples.length,ankle:ankle.toArray(),knee:knee.toArray(),ball:ball.toArray(),toeDir:toeDir.toArray(),shaftDir:shaftDir.toArray()};
    ccEquipMaskRefresh(charRoot);
    return wrap;
  }
  const world=new THREE.Matrix4().multiplyMatrices(charRoot.matrixWorld,desiredM);
  const local=new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().copy(bone.matrixWorld).invert(),world);
  local.decompose(wrap.position,wrap.quaternion,wrap.scale);
  bone.add(wrap);
  wrap.userData.ccFit={slot:slot,partSize:pSize.toArray(),itemSize:iSize.toArray(),scale:sc,center:center.toArray(),face:part.ccFace||null,yaw:yaw,
    contact:ct?{kind:ct.kind,seg:ct.seg,axes:ct.axes,gap:ct.gap,
      innerEst:[0,1,2].map(function(a){return iArr[a]*sc[a]*ct.inner[a];}),
      bodyContact:[0,1,2].map(function(a){return pArr[a]*ct.body[a];})}:null};
  ccEquipMaskRefresh(charRoot);
  return wrap;
}

// El GLB de botas trae EL PAR junto (dos componentes separados en Z,
// medido 2026-12-21: cada bota 1,48x1,99x0,62 dentro de una caja
// 1,48x1,99x1,71). Clonar el item entero en cada pie ponia dos pares
// miniatura dentro de las botas del traje. Se filtra la geometria por
// el signo Z del centroide de cada triangulo para quedarnos con una.
const ccBootSplitCache=new WeakMap(); // mitad por geometria plantilla
function ccEquipSplitBoots(item, keepPositiveZ){
  const out=item.clone(true);
  out.traverse(function(o){
    if(!o.isMesh||!o.geometry||!o.geometry.attributes.position) return;
    // Mitad cacheada: separar/compactar el par una sola vez, como
    // la plantilla de pechera/casco; antes se compactaban los
    // 39.632 vertices en cada equipado.
    let halves=ccBootSplitCache.get(o.geometry);
    if(halves&&halves[keepPositiveZ?'p':'n']){
      o.geometry=halves[keepPositiveZ?'p':'n']; return;
    }
    const srcGeo=o.geometry;
    const geo=new THREE.BufferGeometry(), pos=srcGeo.attributes.position;
    // ANOMALIA (2026-12-24): filtrar solo el indice dejaba TODOS
    // los vertices del par en cada bota (39.632 medidos en el GLB
    // vivo): bootRig horneaba el par entero dos veces y la GPU
    // subia el doble. Se compacta a los vertices usados por los
    // triangulos de esta mitad (~mitad), sin tocar forma ni UV.
    const srcIdx=srcGeo.index?srcGeo.index.array:null;
    const triCount=srcIdx?srcIdx.length:pos.count;
    const kept=new Uint32Array(triCount); let keptN=0;
    const pz=pos.array;
    for(let i=0;i<triCount;i+=3){
      const a=srcIdx?srcIdx[i]:i, b=srcIdx?srcIdx[i+1]:i+1, c=srcIdx?srcIdx[i+2]:i+2;
      const z=(pz[a*3+2]+pz[b*3+2]+pz[c*3+2])/3;
      if(keepPositiveZ?z>0:z<0){ kept[keptN++]=a; kept[keptN++]=b; kept[keptN++]=c; }
    }
    const remap=new Int32Array(pos.count).fill(-1);
    const used=new Uint32Array(pos.count); let usedN=0;
    for(let i=0;i<keptN;i++){ const src=kept[i];
      if(remap[src]<0){ remap[src]=usedN; used[usedN++]=src; } }
    Object.keys(srcGeo.attributes).forEach(function(name){
      const at=srcGeo.attributes[name], arr=new at.array.constructor(usedN*at.itemSize);
      for(let j=0;j<usedN;j++){ const src=used[j]*at.itemSize, dst=j*at.itemSize;
        for(let k=0;k<at.itemSize;k++) arr[dst+k]=at.array[src+k]; }
      geo.setAttribute(name,new THREE.BufferAttribute(arr,at.itemSize));
    });
    const outIdx=new Uint32Array(keptN);
    for(let i=0;i<keptN;i++) outIdx[i]=remap[kept[i]];
    geo.setIndex(new THREE.BufferAttribute(outIdx,1));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    halves=halves||{}; halves[keepPositiveZ?'p':'n']=geo;
    ccBootSplitCache.set(srcGeo,halves);
    o.geometry=geo;
  });
  return out;
}
function ccEquipFitPair(item, charRoot, slot){
  const def=CC_EQUIP_SLOTS[slot]; if(!def||!def.pair) return null;
  ccEquipRemove(charRoot,slot);
  const pa=def.pairAnchors||[null,null];
  // Clonar ANTES de ajustar: ccEquipFit desplaza item.position
  // (centro de cavidad); clonar despues heredaba ese desplazamiento
  // y el lado espejado quedaba corrido (botas/guantes, 2026-12-15).
  let leftItem=item, clone;
  // Mitad Z<0 = bota izquierda y Z>0 = derecha: con rot.y=-90 el
  // lado decorativo exterior (+Z en la derecha, -Z en la izquierda)
  // queda hacia afuera en cada pie, sin espejar ninguna.
  if(slot==='botas'){ leftItem=ccEquipSplitBoots(item,false); clone=ccEquipSplitBoots(item,true); }
  else clone=item.clone(true);
  if(def.mirrorPair) clone.scale.x=-1;
  const a=ccEquipFit(leftItem,charRoot,slot,def.pair[0],pa[0]);
  const b=ccEquipFit(clone,charRoot,slot,def.pair[1],pa[1],!!def.mirrorPair,
    def.uniform&&a&&a.userData.ccFit?a.userData.ccFit.scale:null);
  return [a,b];
}
// ENSAMBLE AUTOMATICO POR NOMBRE DE PIEZA (2026-12-15): el nombre
// del archivo ya dice que es: raza-rango-NN-pieza.glb (ej.
// elfo-legendario-01-casco.glb). De ahi sale el slot y se equipa
// solo con ccEquipFit/ccEquipFitPair, sin configurar pieza por
// pieza. Numeros de la lamina: 01 casco, 02 hombreras, 03 pechera,
// 04 brazales, 05 guantes, 06 cinturon, 07 botas, 08 escudo,
// 09 arma, 10 collar, 11 pendientes, 12 anillo, 13 brazalete.
const CC_EQUIP_RACES=['humano','elfo','enano','orco','goblin','mediano',
  'gnomo','draconido','tiefling','tabaxi','lagarto','forjado',
  'minotauro','alienigena','ciborg'];
const CC_EQUIP_RANKS=['cobre','bronce','plata','oro','diamante','legendario'];
const CC_EQUIP_PIECE_SLOT={
  casco:'casco',diadema:'casco',corona:'casco',yelmo:'casco',
  hombreras:'hombreras',hombrera:'hombreras',
  pechera:'pechera',coraza:'pechera',armadura:'pechera',tunica:'pechera',
  brazales:'brazales',brazal:'brazales',
  guantes:'guantes',guante:'guantes',
  cinturon:'cinturon',botas:'botas',bota:'botas',
  escudo:'escudo',arma:'arma',espada:'arma',hacha:'arma',arco:'arma',
  maza:'arma',daga:'arma',dagas:'arma',cuchillo:'arma',baston:'arma',
  collar:'collar',pendientes:'pendientes',pendiente:'pendientes',
  anillo:'anillo',brazalete:'brazaletes',brazaletes:'brazaletes',
  pantalon:'pantalon',pantalones:'pantalon',grimorio:'grimorio',
  artefacto:'artefacto',reliquia:'artefacto'
};
const CC_EQUIP_NUM_SLOT={1:'casco',2:'hombreras',3:'pechera',4:'brazales',
  5:'guantes',6:'cinturon',7:'botas',8:'escudo',9:'arma',10:'collar',
  11:'pendientes',12:'anillo',13:'brazaletes'};
function ccEquipParseName(name){
  const base=String(name||'').split('/').pop().replace(/\.[a-z0-9]+$/i,'')
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const tok=base.split(/[^a-z0-9]+/).filter(Boolean);
  const meta={file:name,race:null,rank:null,num:null,piece:null,slot:null};
  tok.forEach(function(t){
    if(CC_EQUIP_RACES.indexOf(t)>=0) meta.race=t;
    else if(CC_EQUIP_RANKS.indexOf(t)>=0) meta.rank=t;
    else if(/^\d+$/.test(t) && meta.num===null) meta.num=parseInt(t,10);
    else if(CC_EQUIP_PIECE_SLOT[t]){ meta.piece=t; meta.slot=CC_EQUIP_PIECE_SLOT[t]; }
  });
  if(!meta.slot && meta.num!==null) meta.slot=CC_EQUIP_NUM_SLOT[meta.num]||null;
  return meta.slot?meta:null;
}

// PIEZAS RIGGEADAS (2026-12-15): la pieza trae el MISMO esqueleto que
// el personaje (mismos nombres de hueso) y viene ya asentada en pose
// de reposo con sus pesos (rigidas 100% a un hueso; flexibles con
// pesos transferidos del cuerpo). En runtime solo se remapean los
// huesos de su skeleton a los huesos vivos del personaje, conservando
// orden y boneInverses, y la pieza se deforma con la animacion.
// Sin esto habria dos esqueletos y la pieza no seguiria al cuerpo.
// Anti-clipping (consejo externo verificado 2026-12-15): la pieza
// comparte esqueleto y pesos, asi que el roce con ropa/pelo es
// geometrico. Se infla la malla unos mm por la normal en el shader
// (antes del skinning, en pose de reposo) y polygonOffset la dibuja
// delante en contacto superficial. Arco/escudo quedan intactos:
// Yordi verifico que esos dos ya cuadran.
const CC_EQUIP_INFLATE={casco:0.003,hombreras:0.004,pechera:0.006,
  brazales:0.004,guantes:0.003,cinturon:0.004,collar:0.003,
  pendientes:0.0015,anillo:0.0015,brazaletes:0.004};
function ccEquipAntiClip(m, slot, amtOverride){
  const amt=amtOverride||CC_EQUIP_INFLATE[slot]||0;
  if(!amt||m.userData.ccInflate) return;
  m.userData.ccInflate=amt;
  m.polygonOffset=true; m.polygonOffsetFactor=-1; m.polygonOffsetUnits=-1;
  m.onBeforeCompile=function(shader){
    shader.uniforms.uCcInflate={value:amt};
    shader.vertexShader='uniform float uCcInflate;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed += normalize(objectNormal) * uCcInflate;');
  };
  m.customProgramCacheKey=function(){ return 'cc-inflate-'+amt; };
  m.needsUpdate=true;
}
// MASCARA POR VERTEX COLORS (aCcMask): el cuerpo es UNA sola malla
// (pelo y torso fusionados), asi que se genera un atributo propio
// `aCcMask` por vertice en runtime, clasificando por pesos de hueso
// y posicion en pose de reposo normalizada por la altura:
//   canal R = cabello largo (lamina de la espalda y mechones
//             laterales bajo el craneo; la cara y la coronilla no)
//   canal G = torso frente/espalda bajo la pechera (los costados
//             no: la pechera es chaleco abierto y ocultarlos
//             abriria un hueco lateral)
// El material del cuerpo descarta (discard) esos pixeles segun el
// uniform uCcHideMask cuando la pechera esta equipada.
function ccEquipBodyMesh(charRoot){
  let found=null;
  (function walk(o){
    if(found||!o) return;
    if(o!==charRoot && o.name && o.name.indexOf('cc-equip-')===0) return;
    if(o.isSkinnedMesh && o.skeleton){ found=o; return; }
    (o.children||[]).forEach(walk);
  })(charRoot);
  return found;
}
function ccEquipMaskSetup(charRoot){
  const mesh=ccEquipBodyMesh(charRoot);
  if(!mesh) return null;
  if(mesh.userData.ccHideMask) return mesh;
  const geo=mesh.geometry, pos=geo.attributes.position;
  const si=geo.attributes.skinIndex, sw=geo.attributes.skinWeight;
  if(!pos||!si||!sw) return null;
  const boneNames=mesh.skeleton.bones.map(function(b){ return ccBoneKey(b.name); });
  geo.computeBoundingBox();
  const bb=geo.boundingBox, H=Math.max(bb.max.y-bb.min.y,1e-6);
  const cx=(bb.min.x+bb.max.x)/2, cz=(bb.min.z+bb.max.z)/2;
  // Frente = hacia donde apuntan los pies (ball) en reposo.
  let frontSum=0, frontN=0;
  for(let i=0;i<pos.count;i++){
    for(let k=0;k<4;k++){
      if(/^ball/.test(boneNames[si.getComponent(i,k)]||'') && sw.getComponent(i,k)>0.35){
        frontSum+=pos.getZ(i)-cz; frontN++; break;
      }
    }
  }
  const frontSign=(frontN && frontSum<0)?-1:1;
  // Normalizacion por ancho de hombros (mejora Gemini 2026-12-15):
  // nx/fz divididos entre H quedan estrechos en razas anchas y
  // bajas (Enano/Gnomo/Mediano: W/H 0.32-0.36 contra 0.184 del
  // Elfo, medido en los 15 GLB v8). Se divide entre el ancho entre
  // upperarm_l/r en reposo (inversa de boneInverses, espacio de la
  // geometria) y los umbrales se dividen entre la referencia del
  // Elfo (W/H=0.18398) para que su mascara verificada no cambie
  // (pelo 1.401 / torso 3.050). Sin huesos o ancho degenerado se
  // cae a la referencia, que reproduce el comportamiento anterior.
  const CC_MASK_REF=0.18398;
  let shoulderW=0;
  (function(){
    const li=boneNames.indexOf('upperarm_l'), ri=boneNames.indexOf('upperarm_r');
    if(li<0||ri<0||!mesh.skeleton.boneInverses) return;
    const lp=new THREE.Vector3().setFromMatrixPosition(
      new THREE.Matrix4().copy(mesh.skeleton.boneInverses[li]).invert());
    const rp=new THREE.Vector3().setFromMatrixPosition(
      new THREE.Matrix4().copy(mesh.skeleton.boneInverses[ri]).invert());
    shoulderW=Math.abs(lp.x-rp.x);
  })();
  if(!(shoulderW>0.10*H && shoulderW<0.45*H)) shoulderW=CC_MASK_REF*H;
  const colors=new Float32Array(pos.count*3);
  let hairN=0, torsoN=0;
  for(let i=0;i<pos.count;i++){
    let head=0, spine=0, spine03=0, pelvis=0;
    for(let k=0;k<4;k++){
      const n=boneNames[si.getComponent(i,k)]||'', w=sw.getComponent(i,k);
      if(n==='head') head+=w;
      else if(n==='spine_03'){ spine+=w; spine03+=w; }
      else if(n==='spine_01'||n==='spine_02') spine+=w;
      else if(n==='pelvis') pelvis+=w;
    }
    const ny=(pos.getY(i)-bb.min.y)/H;
    // nx/fz en unidades de ancho de hombros; umbrales = los de
    // antes (en unidades de H) divididos entre CC_MASK_REF.
    const nx=(pos.getX(i)-cx)/shoulderW;
    const fz=frontSign*(pos.getZ(i)-cz)/shoulderW; // + frente, - espalda
    // Rango de pelo verificado: el ampliado de Gemini (fz<-0.045,
    // ny>0.28, |nx|<0.16 en unidades de H) marcaba 4.283 vertices y
    // borraba tambien espalda baja/cadera por detras (hueco al
    // girar, proyeccion frente/espalda/lado 2026-12-15); este marca
    // solo la lamina.
    const hair=(fz<-0.064/CC_MASK_REF && ny>0.40 && ny<0.80 &&
                Math.abs(nx)<0.087/CC_MASK_REF &&
                head+spine03+pelvis>0.35) ||
               (head>0.35 && ny>0.55 && ny<0.78 && fz<0.01/CC_MASK_REF &&
                Math.abs(nx)>0.04/CC_MASK_REF);
    // Rango ampliado en el pectoral superior para cubrir pliegues laterales del pecho
    const torso=spine>0.5 && Math.abs(nx)<0.135/CC_MASK_REF &&
                ((fz>0.026/CC_MASK_REF && ny>0.55 && ny<0.76) ||
                 (fz<-0.026/CC_MASK_REF && ny>0.44 && ny<0.72));
    if(hair){ colors[i*3]=1; hairN++; }
    if(torso){ colors[i*3+1]=1; torsoN++; }
  }
  geo.setAttribute('aCcMask',new THREE.BufferAttribute(colors,3));
  const uniform={value:new THREE.Vector3(0,0,0)};
  mesh.userData.ccHideMask=uniform;
  mesh.userData.ccMaskCounts={hair:hairN,torso:torsoN,verts:pos.count,
    shoulderW:shoulderW,height:H};
  // Material propio: si dos personajes compartieran material, la
  // mascara de uno ocultaria el torso del otro.
  const mats=(Array.isArray(mesh.material)?mesh.material:[mesh.material])
    .map(function(m){ return m?m.clone():m; });
  mesh.material=Array.isArray(mesh.material)?mats:mats[0];
  mats.forEach(function(m){
    if(!m) return;
    m.onBeforeCompile=function(shader){
      shader.uniforms.uCcHideMask=uniform;
      shader.vertexShader='attribute vec3 aCcMask;\nvarying vec3 vCcMask;\n'+
        shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nvCcMask=aCcMask;');
      shader.fragmentShader='uniform vec3 uCcHideMask;\nvarying vec3 vCcMask;\n'+
        shader.fragmentShader.replace('#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\n'+
          'if((uCcHideMask.x>0.5 && vCcMask.r>0.5) || '+
          '(uCcHideMask.y>0.5 && vCcMask.g>0.5) || '+
          '(uCcHideMask.z>0.5 && vCcMask.b>0.5)) discard;');
    };
    m.customProgramCacheKey=function(){ return 'cc-hide-mask-v4'; };
    m.needsUpdate=true;
  });
  return mesh;
}
function ccEquipMaskRefresh(charRoot){
  if(!charRoot) return;
  const mesh=ccEquipMaskSetup(charRoot);
  if(!mesh) return;
  let casco=false, pechera=false;
  charRoot.traverse(function(o){
    if(o.name==='cc-equip-casco') casco=true;
    if(o.name==='cc-equip-pechera') pechera=true;
  });
  // Botas sin mascara: la pierna no se borra; la bota riggeada
  // cubre la del traje por su propio tamano.
  mesh.userData.ccHideMask.value.set(casco?1:0,pechera?1:0,0);
}
function ccEquipSkinned(item, charRoot, slot){
  let skinned=null;
  item.traverse(function(o){ if(o.isSkinnedMesh && o.skeleton) skinned=o; });
  if(!skinned) return null;
  let charSkel=null, charMesh=null;
  (function walk(o){
    if(charSkel||!o) return;
    if(o!==charRoot && o.name && o.name.indexOf('cc-equip-')===0) return;
    if(o.isSkinnedMesh && o.skeleton){ charSkel=o.skeleton; charMesh=o; return; }
    (o.children||[]).forEach(walk);
  })(charRoot);
  if(!charSkel) return null;
  const byKey={};
  charSkel.bones.forEach(function(b){ byKey[ccBoneKey(b.name)]=b; });
  ccEquipRemove(charRoot,slot);
  const wrap=new THREE.Group(); wrap.name='cc-equip-'+slot;
  charRoot.updateMatrixWorld(true);
  const meshes=[];
  item.traverse(function(o){ if(o.isMesh) meshes.push(o); });
  meshes.forEach(function(o){
    if(o.parent) o.parent.remove(o);
    o.position.set(0,0,0); o.quaternion.identity(); o.scale.set(1,1,1);
    if(o.isSkinnedMesh && o.skeleton){
      // Micro-ajuste para el casco/corona: despeja los ojos y la nariz en reposo.
      // OJO: la geometria viene en coordenadas del cuerpo (centro y~1.82),
      // asi que rotateX a secas gira sobre el suelo y manda el casco
      // ~14 cm hacia atras; se rota sobre el centro de la propia pieza.
      if(slot==='casco' && o.geometry){
        o.geometry=o.geometry.clone();
        o.geometry.computeBoundingBox();
        const cc=o.geometry.boundingBox.getCenter(new THREE.Vector3());
        o.geometry.translate(-cc.x,-cc.y,-cc.z);
        o.geometry.rotateX(-0.08);
        o.geometry.translate(cc.x,cc.y+0.012,cc.z-0.012);
      }
      const missingBones=[];
      const bones=o.skeleton.bones.map(function(b){
        const match=byKey[ccBoneKey(b.name)];
        if(!match) missingBones.push(b.name);
        return match||b;
      });
      if(missingBones.length && typeof console!=='undefined'){
        console.warn('[ccEquipSkinned]', slot, 'huesos sin coincidir en el personaje:', missingBones);
      }
      const skel=new THREE.Skeleton(bones, o.skeleton.boneInverses);
      o.bind(skel, o.bindMatrix.clone());
      o.frustumCulled=false;
    }
    o.castShadow=true;
    const ms=Array.isArray(o.material)?o.material:[o.material];
    ms.forEach(function(m){ if(m){ if(slot!=='botas') ccEquipAntiClip(m,slot); m.side=THREE.DoubleSide;
      if(!m.map&&m.color){ m.color.set(0xc9ccd4); if(typeof m.roughness==='number')m.roughness=0.6; }
      if(typeof m.metalness==='number') m.metalness=Math.min(m.metalness,0.35); } });
    wrap.add(o);
  });
  (charMesh.parent||charRoot).add(wrap);
  wrap.userData.ccFit={slot:slot,skinned:true};
  ccEquipMaskRefresh(charRoot);
  return wrap;
}

// Carga una pieza por su nombre y la ensambla en su slot.
// cb(envoltorio|null, meta|null). Pares se clonan a ambos lados.
// Fallback por rango (mejora Gemini 2026-12-15): si el archivo no
// existe todavia (404, catalogo de 1.170 piezas incompleto), se
// intenta el rango anterior (legendario->diamante->oro->plata->
// bronce->cobre) sustituyendo el token de rango en el nombre, para
// que el personaje no salga sin pieza en combate. meta.file/rank
// reflejan el archivo realmente cargado y meta.fallbackFrom el
// pedido original.
// Plantilla parseada por archivo (2026-12-24): la Sala carga las
// 13 piezas en el maniqui y al equipar se volvian a descargar y
// parsear las mismas (50k caras + texturas cada una) = pegado de
// ~5 s en el A05 al dar Equipar todo. Ahora el GLB se parsea una
// sola vez y cada uso clona la plantilla (geometria y textura
// compartidas, ya subidas a GPU por el maniqui).
const ccEquipTplCache={}, ccEquipTplWait={};
function ccEquipTemplate(file,cb,errCb){
  if(ccEquipTplCache[file]){cb(ccEquipTplCache[file]);return;}
  if(ccEquipTplWait[file]){ccEquipTplWait[file].push([cb,errCb]);return;}
  ccEquipTplWait[file]=[[cb,errCb]];
  f3dNewLoader().load(file,function(g){
    const meta0=ccEquipParseName(file);
    g.scene.traverse(function(o){ if(o.isMesh){
      if(o.geometry&&!o.geometry.attributes.normal)o.geometry.computeVertexNormals();
      const ms=Array.isArray(o.material)?o.material:[o.material];
      ms.forEach(function(m){ if(m){ if(meta0&&meta0.slot!=='botas')ccEquipAntiClip(m,meta0.slot);
        if(m.side!==THREE.DoubleSide)m.side=THREE.DoubleSide; } }); } });
    ccEquipTplCache[file]=g.scene;
    const w=ccEquipTplWait[file];delete ccEquipTplWait[file];
    w.forEach(function(x){x[0](g.scene);});
  },undefined,function(e){
    const w=ccEquipTplWait[file];delete ccEquipTplWait[file];
    w.forEach(function(x){if(x[1])x[1](e);});
  });
}
// Pre-horneado de botas en idle (2026-12-24): pechera/casco
// equipan clonando la plantilla (0 ms); botas necesitan hornear
// pesos calf/foot/ball una vez. Se hornea por pie en tiempo
// ocioso tras cargar la Sala, para que Equipar todo no congele
// la pantalla; despues equipar es clonar la geometria cacheada,
// igual que el resto. Si el usuario equipa antes, se aborta sin
// tocar su pieza (guarda de generacion del slot).
function ccEquipPrebakeBoots(charRoot,file){
  if(!charRoot||!file) return;
  const genMap=charRoot.userData.ccEquipGen||(charRoot.userData.ccEquipGen={});
  const gen0=genMap.botas||0;
  const idle=window.requestIdleCallback
    ?function(fn){requestIdleCallback(fn,{timeout:3000});}
    :function(fn){setTimeout(fn,60);};
  ccEquipTemplate(file,function(tpl){
    const def=CC_EQUIP_SLOTS.botas, pa=def.pairAnchors||[null,null];
    let scale=null;
    const paso=function(side){
      if((genMap.botas||0)!==gen0) return; // ya equipo/quitaron: no tocar
      if(side>1) return;
      idle(function(){
        if((genMap.botas||0)!==gen0) return;
        const item=ccEquipSplitBoots(tpl.clone(true),side===1);
        const w=ccEquipFit(item,charRoot,'botas',def.pair[side],pa[side],
          false,side===1?scale:null);
        if(side===0&&w&&w.userData.ccFit) scale=w.userData.ccFit.scale;
        if((genMap.botas||0)===gen0) ccEquipRemove(charRoot,'botas');
        paso(side+1);
      });
    };
    paso(0);
  },function(){});
}
function ccEquipLoadByName(charRoot, file, cb){
  const meta=ccEquipParseName(file);
  if(!meta||!charRoot){ if(cb)cb(null,meta); return; }
  ccEquipRemove(charRoot,meta.slot);
  // Token por slot: si otra carga del mismo slot arranca (cruzar de
  // estacion y volver, salir/entrar de la sala) la carga vieja se
  // descarta al llegar; sin esto cada carga en vuelo se ensamblaba
  // encima y quedaban versiones duplicadas de la pieza.
  const genMap=charRoot.userData.ccEquipGen||(charRoot.userData.ccEquipGen={});
  const gen=(genMap[meta.slot]=(genMap[meta.slot]||0)+1);
  (function attempt(current){
    ccEquipTemplate(current,function(tpl){
      if(genMap[meta.slot]!==gen) return; // carga superada: no ensamblar
      ccEquipRemove(charRoot,meta.slot); // una sola version por slot
      const def=CC_EQUIP_SLOTS[meta.slot];
      const item=tpl.clone(true);
      const w=ccEquipSkinned(item,charRoot,meta.slot)
        || (def&&def.pair?ccEquipFitPair(item,charRoot,meta.slot)
                           :ccEquipFit(item,charRoot,meta.slot));
      if(current!==file){
        meta.fallbackFrom=file; meta.file=current;
        meta.rank=ccEquipParseName(current).rank;
      }
      if(cb)cb(w,meta);
    },function(){
      if(genMap[meta.slot]!==gen) return;
      const ri=meta.rank?CC_EQUIP_RANKS.indexOf(
        (ccEquipParseName(current)||{}).rank):-1;
      if(ri>0){
        const prev=CC_EQUIP_RANKS[ri-1];
        const next=current.replace(
          new RegExp('(^|[-_/])'+CC_EQUIP_RANKS[ri]+'(?=[-_/])'),
          '$1'+prev);
        if(next!==current){ attempt(next); return; }
      }
      if(cb)cb(null,meta);
    });
  })(file);
}
// Ensambla un set completo desde la lista de archivos: cada pieza
// va a su slot por nombre. cb(resultados [{file,slot,ok}]).
function ccEquipAssemble(charRoot, files, cb){
  const list=(files||[]).slice(), results=[];
  (function next(){
    if(!list.length){ if(cb)cb(results); return; }
    const file=list.shift();
    ccEquipLoadByName(charRoot,file,function(w,meta){
      results.push({file:file,slot:meta?meta.slot:null,ok:!!w});
      next();
    });
  })();
}
// Casco legendario del Elfo equipado (inventario y combate comparten
// la eleccion; por defecto StableGen, el que Yordi vio mejor).
function ccEquipHelmetKind(){
  try{ const k=localStorage.getItem('cc_equip_casco'); return k==='paint'||k==='stablegen'?k:(k==='none'?null:'stablegen'); }
  catch(e){ return 'stablegen'; }
}
function ccEquipHelmetFile(kind){
  return kind==='paint'?'assets-3d/equipo-rig/elfo-legendario-01-casco-paint-rig-v2.glb'
       :kind==='stablegen'?'assets-3d/equipo-rig/elfo-legendario-01-casco-rig-v2.glb':null;
}
function ccEquipLoadHelmet(charRoot, kind, cb){
  const file=ccEquipHelmetFile(kind);
  if(!file){ ccEquipRemove(charRoot,'casco'); if(cb)cb(null); return; }
  ccEquipLoadByName(charRoot,file,function(w){ if(cb)cb(w); });
}

function f3dEnsureThree(cb) {
  let done = false;
  const finish = function () {
    if (done) return;
    done = true;
    cb();
  };
  if (typeof THREE !== 'undefined') { finish(); return; }
  if (!f3dThreeLoading) {
    f3dThreeLoading = true;
    const s = document.createElement('script');
    s.src = 'assets-3d/three.min.js';
    s.onload = finish;
    s.onerror = function () { f3dInfo('No se pudo cargar el motor 3D (three.min.js).'); f3dRealFail(); };
    document.head.appendChild(s);
  }
  let tries = 0;
  const t = setInterval(function () {
    if (typeof THREE !== 'undefined') { clearInterval(t); finish(); }
    else if (++tries > 120) { clearInterval(t); f3dInfo('No se pudo cargar el motor 3D (three.min.js).'); f3dRealFail(); }
  }, 100);
}

// Arena 3D del Dracónido (modelo Hunyuan multi-imagen, legendaria):
// el GLB mide 1.18 m de ancho y su plataforma central ~0.46 m de
// Arena Cíborg (Cyberpunk), texturizada en Modddif 2K (2026-12-11,
// aprobada por Yordi tal cual, 12 objetos, sin VelaVerde). La
// exportación de Modddif sale achicada ×0.847 y descentrada +0.55 m
// en x, así que la escala es 17/0.847 = 20.06 y se recentra −11.03 m
// (−0.55 × 20.06). Medido en Blender (arenas/ciborg/prueba-juego/
// metricas.txt): con escala 20.06 y TOP_Z=0.100 la plataforma queda
// de Ø 8.16 m con la cara superior justo en y=0 (pies planos) y
// centrada en x=0. Si el GLB no carga, la pelea sigue sobre el
// suelo plano. (La arena Dracónido sigue en el repo como
// assets-3d/draconido-arena-v3.glb por si se quiere volver.)
// Arenas aprobadas por Yordi, una al azar en cada batalla
// (2026-12-12). Constantes medidas en Blender: plataforma Ø~8 m,
// cara superior en y=0, centrada en x=0. Nombres versionados por
// la caché immutable. Si una arena no carga, la pelea sigue 3D
// sobre el suelo plano.
const F3D_ARENAS = [
  // ccArenaHongoSobrePiso (Yordi 2026-12-29 10:36): la arena de
  // hongo SI va, centrada ENCIMA de un piso grande y largo con
  // pasto bonito a izquierda y derecha, y bosque atras. No
  // quitarla ni agregarle nada (ccArenaLimpiaEspesor, Yordi
  // 2026-12-29 13:35). Bbox GLB medido con az=0.82: X 13,31 m,
  // Z 11,20 m, alto total 6,68 m; superficie de pelea y=0,
  // base/espesor bajo la superficie 1,91 m (fondo y=-1,91) y
  // techo/hongos hasta y=4,77. Ese espesor completo va ARRIBA
  // del piso: la cara superior del piso queda en y=-1,91.
  { id:'gnomo-piloto', file:'assets-3d/arenas-min/gnomo-arena-piloto-50k-v2.glb', scale:14.545, topZ:0.160, centerX:0.145, centerZ:1.396 },
];
let f3dArena = null, f3dArenaFailed = false, f3dArenaDef = null;
let f3dArenaTop = null; // {y,z} vertice mas alto real de la arena cargada
const f3dArenaCache = {};
function f3dPickArena() {
  // Al azar, sin repetir la anterior si hay más de una.
  let def = F3D_ARENAS[Math.floor(Math.random() * F3D_ARENAS.length)];
  if (f3dArenaDef && def.id === f3dArenaDef.id && F3D_ARENAS.length > 1) {
    def = F3D_ARENAS[(F3D_ARENAS.indexOf(def) + 1) % F3D_ARENAS.length];
  }
  // T4: ?arena=<raza> prueba la arena de esa raza (js/15-arenas.js).
  const prueba = typeof ccArenaPrueba === 'function' ? ccArenaPrueba(location.search) : null;
  if (prueba) def = prueba;
  f3dArenaDef = def;
  f3dArenaFailed = false;
  if (f3dScene) f3dLoadArena();
  return def;
}
function f3dMeasureArenaTop(root) {
  try {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    let topY = box.max.y, topZ = (box.min.z + box.max.z) / 2;
    const v = new THREE.Vector3();
    root.traverse(function (o) {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        if (v.y >= topY - 0.001) { topY = v.y; topZ = v.z; }
      }
    });
    f3dArenaTop = { y: topY, z: topZ };
  } catch (e) { f3dArenaTop = null; }
  f3dFrameCamera();
}
function f3dShowArenaRoot(root) {
  if (f3dArena && f3dArena !== root) f3dScene.remove(f3dArena);
  if (root.parent !== f3dScene) f3dScene.add(root);
  f3dArena = root;
  ccPisoCache = {}; // ccColisionPiso: superficie nueva, fuera cache de raycast
  ['f3d-ground', 'f3d-ring', 'f3d-grid'].forEach(function (n) {
    const o = f3dScene.getObjectByName(n);
    if (o) o.visible = false;
  });
}

// ccArenaLimpiaEspesor: sin filtrar triangulos ni decorar la arena; se carga tal cual.
function f3dLoadArena() {
  // ccArenaLimpiaEspesor: arena limpia centrada, superficie de
  // pelea en y=0 (pies apoyados) y fondo de su base en y=-1,91,
  // justo sobre la cara superior del piso (sin hundirla).
  if (!f3dScene) return;
  const def = f3dArenaDef || f3dPickArena();
  if (!def) return;
  if (f3dArenaCache[def.id] && f3dArenaCache[def.id] !== 'loading') { f3dShowArenaRoot(f3dArenaCache[def.id]); if (!f3dArenaTop) f3dMeasureArenaTop(f3dArenaCache[def.id]); return; }
  if (f3dArenaCache[def.id] === false) { f3dArenaFailed = true; return; }
  if (f3dArenaCache[def.id] === 'loading') return;
  f3dArenaCache[def.id] = 'loading';
  try {
    const loader = f3dNewLoader();
    ccCargaBatalla(5,'Cargando arena'); loader.load(def.file, function (gltf) { ccCargaBatalla(100);
      const root = gltf.scene;
      root.traverse(function (o) {
        if (o.isMesh) {
          o.castShadow = false; o.receiveShadow = true;
          o.layers.enable(1);
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(function (m) {
            if (!m) return;
            m.side = THREE.DoubleSide;
            if (typeof m.metalness === 'number') m.metalness = 0;
            if (typeof m.envMapIntensity === 'number') m.envMapIntensity = 0.15;
            if (typeof m.roughness === 'number') m.roughness = 0.82;
          });
        }
      });
      const az = 0.82; // ccArenaHongoSobrePiso: arena centrada sobre el piso, pasto visible a izquierda/derecha y bosque atras
      root.rotation.y = def.rotY || 0;
      root.scale.setScalar(def.scale * az);
      root.position.x = -(def.centerX || 0) * az;
      root.position.z = -(def.centerZ || 0) * az;
      root.position.y = -def.topZ * def.scale * az;
      if (def.auto) ccArenaAjustar(root); // T4: solo arenas de prueba
      root.userData.ccArenaMedidas = { anchoX: 13.31, fondoZ: 11.20, alto: 6.68, espesorBase: 1.91, fondoY: -1.91, techoY: 4.77 };
      f3dArenaCache[def.id] = root;
      if (f3dArenaDef && f3dArenaDef.id === def.id) { f3dShowArenaRoot(root); f3dMeasureArenaTop(root); }
    }, ccProgresoCarga('arena'), function () { ccCargaBatalla(100);
      f3dArenaCache[def.id] = false;
      if (f3dArenaDef && f3dArenaDef.id === def.id) {
        f3dArenaFailed = true;
        f3dInfo('La arena 3D no cargó; la pelea sigue sobre el piso.');
      }
    });
  } catch (err) {
    f3dArenaCache[def.id] = false;
    f3dArenaFailed = true;
  }
}
function f3dBuildScene() {
  const stage = document.getElementById('f3-stage');
  if (!stage) return false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14301f);
  // Perspectiva suave, camara lateral con inclinacion leve
  // (Yordi 2026-12-13): arena y luchadores en el mismo eje
  // (plataforma centrada en z=0, pies en z=0); el encuadre se
  // logra moviendo SOLO la camara (posicion/FOV), nunca
  // corriendo la arena hacia atras.
  const camera = new THREE.PerspectiveCamera(17, 1, 0.1, 120);
  const target = new THREE.Vector3(0, 0.85, 0);
  // Cámara LATERAL (Yordi 2026-12-07): de costado, a la altura de los
  // luchadores, los dos en perfil mirándose de frente, como un juego
  // de peleas. Va por el lado del puente de entrada y algo elevada
  // (~16°) para ver por encima de las gradas (1 m de alto): a la
  // altura de los ojos los pies quedarían tapados por la grada.
  camera.position.set(0, 2.4, 15); // ccVistaHorizontalPersonajesGrandes: vista mas horizontal/baja (Yordi 2026-12-29 14:34)
  f3dCamBase = { x: 0, y: 2.4, z: 15 };
  camera.lookAt(target);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !ccEsMovilDebil, powerPreference: 'high-performance', stencil: false }); // ccHitboxesRend20261229 sin MSAA en movil debil, DPR adaptativo manda // ccRendimiento20261229: misma calidad, GPU preferida y sin buffer stencil no usado
  } catch (err) {
    f3dInfo('Este navegador no pudo iniciar WebGL, necesario para ver los personajes en 3D.');
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, CC_REND[ccNivelRend].dpr)); // ccAdaptativo20261229
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // ccRendimiento20261229: sombra 1024 intacta, se redibuja cada 2 cuadros (mitad del pase de ~1M tris)
  renderer.shadowMap.needsUpdate = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12; // Azul 2026-12-26: menos lavado
  stage.appendChild(renderer.domElement);
  // Ambiente de estudio (igual que arena-3d): sin mapa de entorno
  // los materiales PBR se ven casi negros aunque haya luces.
  setTimeout(function () {
    if (ccEsMovilDebil) return; // ccHitboxesRend20261229 sin entorno PMREM en movil: luces bastan
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.3;
    } catch (envErr) { /* sin entorno, las luces reforzadas bastan */ }
  }, 60);
  // Cámara FIJA lateral (Yordi 2026-12-07): sin OrbitControls, la
  // cámara no se mueve durante la pelea real 1v1. El 3v3 necesitará
  // otro encuadre más adelante.
  scene.add(new THREE.HemisphereLight(0xeaf1ff, 0x55432a, 0.75));
  scene.add(new THREE.AmbientLight(0xfff4e0, 0.12));
  const sun = new THREE.DirectionalLight(0xffe3b3, 2.4);
  sun.position.set(3, 6, 4);
  sun.castShadow = true; // ligero: sombra 512, no sin sombra (Azul)
  f3dSun = sun;
  sun.shadow.mapSize.set(CC_REND[ccNivelRend].sombra || 512, CC_REND[ccNivelRend].sombra || 512); sun.castShadow = CC_REND[ccNivelRend].sombra > 0; // ccAdaptativo20261229
  sun.shadow.camera.left = -6.5; sun.shadow.camera.right = 6.5;
  sun.shadow.camera.top = 6.5; sun.shadow.camera.bottom = -6.5;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.5);
  fill.position.set(-4, 2.5, 5);
  scene.add(fill);
  const front = new THREE.DirectionalLight(0xffffff, 0.35);
  front.position.set(0, 2.2, 7);
  scene.add(front);
  const rim = new THREE.DirectionalLight(0x9fc0ff, 0.7);
  rim.position.set(0, 4, -6);
  scene.add(rim);
  // Luz bajita bajita (Yordi 2026-12-26 22:45): relleno muy bajo,
  // desde abajo/frente, SOLO capa 1 (plataforma + pasto), para
  // levantar las sombras de la arena sin tocar personajes ni
  // perder el contraste recien logrado.
  const luzBaja = new THREE.DirectionalLight(0xffe8c8, 0.22);
  luzBaja.position.set(0, 1.0, 9);
  luzBaja.layers.set(1);
  scene.add(luzBaja);
  window.ccLucesExtra = [rim, fill, front, luzBaja]; ccAplicarNivelRend(); // ccAdaptativo20261229: nivel0 todas, lento apaga extras
  // Fondo degradado que llena la pantalla tras la arena (Yordi
  // 2026-12-13): sin lados vacíos en ninguna arena ni pantalla.
  // No se toca el tamaño de la arena; es solo el telón de fondo.
  // Fondo 2.5D bosque Gnomo procedural (Yordi 2026-12-26 22:33):
  // al alejar la camara ya no se ve fondo azul ni piso cortado.
  // Canvas propio, sin assets externos: cielo crepusculo, capas de
  // arboles en silueta y honguitos brillantes.
  try {
    // Fondo bosque de calidad (Yordi 2026-12-29): troncos con ramas,
    // copas en capas con luz, contraste fuerte y sin velo que lave;
    // nada de pinos cono planos. Canvas propio 2048, sin assets externos.
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024;
    const g = cv.getContext('2d');
    // Cielo claro SOLO de fondo; los arboles van en 3D delante,
    // separados, con tronco oscuro y copa propia y cielo entre
    // ellos: nada de textura pared verde (Yordi 2026-12-29).
    const gr = g.createLinearGradient(0, 0, 0, 1024);
    gr.addColorStop(0, '#8fd4ff'); gr.addColorStop(0.45, '#cdeffd');
    gr.addColorStop(0.78, '#e8f7d8'); gr.addColorStop(1, '#b7e3a8');
    g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024);
    const sol = g.createRadialGradient(1580, 150, 10, 1580, 150, 320);
    sol.addColorStop(0, 'rgba(255,250,210,0.98)'); sol.addColorStop(0.3, 'rgba(255,242,190,0.45)'); sol.addColorStop(1, 'rgba(255,242,190,0)');
    g.fillStyle = sol; g.fillRect(1100, 0, 948, 620);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(34, 17),
      new THREE.MeshBasicMaterial({ map: tex, depthWrite: false, toneMapped: false }));
    bg.name = 'f3d-backdrop-cielo'; bg.position.set(0, 2.2, -13); bg.matrixAutoUpdate = false; bg.updateMatrix(); // ccRendimiento20261229 estatico
    scene.add(bg);
    // Arboles 3D (ccArboles3D): dos filas separadas; troncos
    // cilindricos casi negros, ramas y copas de esferas verdes
    // con luz, huecos de cielo entre arbol y arbol.
    const troncoMat = new THREE.MeshStandardMaterial({ color: 0x241105, roughness: 1 });
    const copaMats = [0x1f9d4d, 0x35c759, 0x178a3c, 0x57d977].map(function (c) {
      return new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true, emissive: 0x0a3d18, emissiveIntensity: 0.35 });
    });
    let aseed = 31; const arnd = function () { aseed = (aseed * 16807) % 2147483647; return aseed / 2147483647; };
    // ccRendimiento20261229: mismos 13 arboles/posiciones/colores, pero
    // InstancedMesh: 169 draw calls -> 2 (troncos+ramas y copas).
    const ccTroncos = [], ccCopas = [];
    function arbol3D(x, z, alto) {
      const gy = -0.55;
      ccTroncos.push({ x: x, y: gy + alto * 0.31, z: z, sx: alto * 0.075, sy: alto * 0.62, sz: alto * 0.075, rz: 0 });
      for (let i = 0; i < 4; i++) {
        const dir = i % 2 ? 1 : -1;
        ccTroncos.push({ x: x + dir * alto * 0.11, y: gy + alto * (0.52 + i * 0.07), z: z, sx: alto * 0.03, sy: alto * 0.34, sz: alto * 0.03, rz: dir * 0.85 });
      }
      const cols = [0x1f9d4d, 0x35c759, 0x178a3c, 0x57d977];
      for (let i = 0; i < 7; i++) {
        const r = alto * (0.17 + arnd() * 0.10);
        const ang = (i / 7) * Math.PI * 2;
        ccCopas.push({ x: x + Math.cos(ang) * alto * 0.17, y: gy + alto * (0.78 + arnd() * 0.16), z: z + Math.sin(ang) * alto * 0.10, r: r, c: cols[i % 4] });
      }
      ccCopas.push({ x: x, y: gy + alto * 0.98, z: z, r: alto * 0.24, c: cols[1], sy: 0.85 });
    }
    [-10, -6.5, -3, 0.5, 4, 7.5, 10.5].forEach(function (x) { arbol3D(x, -10.8, 5.4 + arnd() * 0.9); });
    [-9.5, -6.8, -4.2, 4.2, 6.8, 9.5].forEach(function (x) { arbol3D(x, -7.6, 7.0 + arnd() * 1.0); });
    const ccDummy = new THREE.Object3D();
    const ccTroncoIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.467, 1, 1, 8), troncoMat, ccTroncos.length);
    ccTroncos.forEach(function (t, i) { ccDummy.position.set(t.x, t.y, t.z); ccDummy.rotation.set(0, 0, t.rz); ccDummy.scale.set(t.sx, t.sy, t.sz); ccDummy.updateMatrix(); ccTroncoIM.setMatrixAt(i, ccDummy.matrix); });
    ccTroncoIM.name = 'cc-arboles-troncos-instanced'; ccTroncoIM.frustumCulled = false; ccTroncoIM.matrixAutoUpdate = false; scene.add(ccTroncoIM);
    const ccCopaMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true, emissive: 0x0a3d18, emissiveIntensity: 0.35 });
    const ccCopaIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), ccCopaMat, ccCopas.length);
    ccCopas.forEach(function (t, i) { ccDummy.position.set(t.x, t.y, t.z); ccDummy.rotation.set(0, 0, 0); ccDummy.scale.set(t.r, t.r * (t.sy || 0.82), t.r); ccDummy.updateMatrix(); ccCopaIM.setMatrixAt(i, ccDummy.matrix); if (ccCopaIM.setColorAt) ccCopaIM.setColorAt(i, new THREE.Color(t.c)); });
    ccCopaIM.name = 'cc-arboles-copas-instanced'; ccCopaIM.frustumCulled = false; ccCopaIM.matrixAutoUpdate = false; scene.add(ccCopaIM);
  } catch (bgErr) {}
  // Plataforma de piedra de pelea + pasto VERDE abajo/alrededor
  // (Yordi 2026-12-29): cima de piedra sin pasto; anillo, faldon y
  // suelo de pasto verde saturado visibles bajo la plataforma.
  try {
    const pcv = document.createElement('canvas'); pcv.width = pcv.height = 1024;
    const pg = pcv.getContext('2d');
    pg.fillStyle = '#1e8a35'; pg.fillRect(0, 0, 1024, 1024);
    let pseed = 97; const prnd = function () { pseed = (pseed * 16807) % 2147483647; return pseed / 2147483647; };
    for (let i = 0; i < 260; i++) {
      const x = prnd() * 1024, y = prnd() * 1024, r = 30 + prnd() * 110;
      const rg = pg.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(0, prnd() > 0.5 ? 'rgba(92,170,76,0.35)' : 'rgba(24,84,40,0.35)');
      rg.addColorStop(1, 'rgba(0,0,0,0)'); pg.fillStyle = rg;
      pg.beginPath(); pg.arc(x, y, r, 0, 7); pg.fill();
    }
    for (let i = 0; i < 9000; i++) {
      const x = prnd() * 1024, y = prnd() * 1024, h = 7 + prnd() * 16;
      pg.strokeStyle = ['#35c759','#7be382','#1d7a35','#c6ff8a'][i % 4];
      pg.lineWidth = 1.6; pg.beginPath(); pg.moveTo(x, y);
      pg.quadraticCurveTo(x + (prnd() - 0.5) * 6, y - h * 0.6, x + (prnd() - 0.5) * 10, y - h); pg.stroke();
    }
    for (let i = 0; i < 240; i++) {
      pg.fillStyle = ['#fff3a6','#ffb7d5','#ffffff'][i % 3];
      pg.beginPath(); pg.arc(prnd() * 1024, prnd() * 1024, 2 + prnd() * 2.5, 0, 7); pg.fill();
    }
    const ptex = new THREE.CanvasTexture(pcv);
    ptex.colorSpace = THREE.SRGBColorSpace; ptex.anisotropy = 8;
    ptex.wrapS = ptex.wrapT = THREE.RepeatWrapping; ptex.repeat.set(3, 3);
    // Textura de piedra propia: losas grises con juntas oscuras.
    const scv = document.createElement('canvas'); scv.width = scv.height = 1024;
    const sg = scv.getContext('2d');
    sg.fillStyle = '#7d8078'; sg.fillRect(0, 0, 1024, 1024);
    for (let fy = 0; fy < 4; fy++) for (let fx = 0; fx < 4; fx++) {
      sg.fillStyle = ['#8b8e84','#767a70','#94978b','#6e7268'][(fx + fy * 4) % 4];
      sg.fillRect(fx * 256 + 5, fy * 256 + 5, 246, 246);
    }
    for (let i = 0; i < 7000; i++) {
      sg.fillStyle = prnd() > 0.5 ? 'rgba(255,255,240,0.10)' : 'rgba(20,24,20,0.14)';
      sg.fillRect(prnd() * 1024, prnd() * 1024, 2 + prnd() * 5, 2 + prnd() * 5);
    }
    sg.strokeStyle = '#3c4038'; sg.lineWidth = 10;
    for (let i = 0; i <= 4; i++) {
      sg.beginPath(); sg.moveTo(i * 256, 0); sg.lineTo(i * 256, 1024); sg.stroke();
      sg.beginPath(); sg.moveTo(0, i * 256); sg.lineTo(1024, i * 256); sg.stroke();
    }
    const stex = new THREE.CanvasTexture(scv);
    stex.colorSpace = THREE.SRGBColorSpace; stex.anisotropy = 8;
    stex.wrapS = stex.wrapT = THREE.RepeatWrapping; stex.repeat.set(2, 2);
    const pastoMat = new THREE.MeshStandardMaterial({ map: ptex, color: 0x8dff70, emissive: 0x145c22, emissiveIntensity: 0.55, roughness: 1, side: THREE.DoubleSide });
    const tierraMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: 1 });
    const cima = new THREE.MeshStandardMaterial({ map: stex, color: 0xffffff, roughness: 0.95 }); // respaldo piedra SIN pasto si el GLB falla
    // ccPisoGrandePasto (Yordi 2026-12-29 10:36, como el piso del
    // inventario): piso GRANDE y LARGO horizontal, un poco mas
    // grande a la izquierda y a la derecha; encima, centrada, la
    // arena de hongo; en el piso, pasto bonito a izquierda y
    // derecha de la arena. Superficie de pelea sin pasto (y=0).
    const PISO_W = 17.0, PISO_D = 13.0, PISO_TOP = -1.91; // ccArenaLimpiaEspesor: cara superior del piso = fondo de la base de la arena; sobra 1,85 m de pasto a cada lado en X
    const piso = new THREE.Mesh(new THREE.BoxGeometry(PISO_W, 0.55, PISO_D),
      [tierraMat, tierraMat, pastoMat, tierraMat, tierraMat, tierraMat]);
    piso.name = 'cc-piso-grande-pasto';
    piso.position.y = PISO_TOP - 0.275; piso.receiveShadow = true; piso.matrixAutoUpdate = false; piso.updateMatrix(); // ccRendimiento20261229 estatico
    piso.layers.enable(1); scene.add(piso);
    // Borde de madera/tierra del frente del piso, para que se lea
    // como piso y no como suelo infinito.
    const bordePiso = new THREE.Mesh(new THREE.BoxGeometry(PISO_W, 0.18, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x8a6238, roughness: 0.9 }));
    bordePiso.name = 'cc-piso-borde';
    bordePiso.position.set(0, PISO_TOP - 0.09, PISO_D / 2); bordePiso.matrixAutoUpdate = false; bordePiso.updateMatrix(); // ccRendimiento20261229 estatico
    bordePiso.layers.enable(1); scene.add(bordePiso);
    // Respaldo de piedra bajo los pies (solo se ve si el GLB de la
    // arena no carga; con la arena encima queda tapado).
    // Sin disco de piedra: la superficie de pelea es la arena de
    // hongo encima del piso; si el GLB falla, queda el piso.
    // Pasto lejano bajo el piso, hacia el bosque de atras.
    const sueloLejos = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), pastoMat);
    sueloLejos.name = 'cc-pasto-verde-lejos'; sueloLejos.rotation.x = -Math.PI / 2;
    sueloLejos.position.set(0, PISO_TOP - 0.58, -14); sueloLejos.receiveShadow = true; sueloLejos.layers.enable(1); sueloLejos.matrixAutoUpdate = false; sueloLejos.updateMatrix(); // ccRendimiento20261229 estatico
    scene.add(sueloLejos);
    let seed2 = 31; const rnd2 = function () { seed2 = (seed2 * 16807) % 2147483647; return seed2 / 2147483647; };
    const dummy = new THREE.Object3D();
    const M = 900;
    const matas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.055, 0.34, 5),
      new THREE.MeshStandardMaterial({ color: 0x2fd653, emissive: 0x0d5c22, emissiveIntensity: 0.55, roughness: 1 }), M);
    for (let i = 0; i < M; i++) {
      // ccPisoGrandePasto: matas de pasto bonito SOLO a izquierda
      // y derecha de la arena, sobre el piso grande.
      const lado = i % 2 ? 1 : -1;
      const x = lado * (6.85 + rnd2() * 1.35); // fuera de la huella X de la arena (±6,65)
      const z = -5.9 + rnd2() * 11.8;
      dummy.position.set(x, PISO_TOP + 0.14, z);
      dummy.scale.set(1 + rnd2() * 0.7, 0.9 + rnd2() * 0.9, 1 + rnd2() * 0.7);
      dummy.rotation.set((rnd2() - 0.5) * 0.45, rnd2() * 3, (rnd2() - 0.5) * 0.45);
      dummy.updateMatrix(); matas.setMatrixAt(i, dummy.matrix);
    }
    matas.name = 'f3d-matas-pasto'; matas.layers.enable(1); scene.add(matas); matas.matrixAutoUpdate = false; matas.updateMatrix(); // ccRendimiento20261229 estatico
    // Piedras del borde, atras y lados.
    const piedras = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.16, 0),
      new THREE.MeshStandardMaterial({ color: 0x8a8f7d, roughness: 1 }), 70);
    for (let i = 0; i < 70; i++) {
      const ladoP = i % 2 ? 1 : -1;
      dummy.position.set(ladoP * (6.9 + rnd2() * 1.25), PISO_TOP + 0.05, -5.8 + rnd2() * 11.6); // piedras solo en el pasto del piso, fuera de la arena
      dummy.scale.setScalar(0.7 + rnd2() * 1.5);
      dummy.rotation.set(rnd2() * 3, rnd2() * 3, rnd2() * 3);
      dummy.updateMatrix(); piedras.setMatrixAt(i, dummy.matrix);
    }
    piedras.name = 'f3d-piedras-borde'; piedras.layers.enable(1); scene.add(piedras); piedras.matrixAutoUpdate = false; piedras.updateMatrix(); // ccRendimiento20261229 estatico
    // Flores del pasto bonito, izquierda y derecha (ccPisoGrandePasto).
    const flores = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x886622, emissiveIntensity: 0.35, roughness: 0.8 }), 260);
    const florCol = [new THREE.Color(0xffd93b), new THREE.Color(0xff8fc7), new THREE.Color(0xffffff), new THREE.Color(0xb18cff)];
    for (let i = 0; i < 260; i++) {
      const ladoF = i % 2 ? 1 : -1;
      dummy.position.set(ladoF * (6.9 + rnd2() * 1.3), PISO_TOP + 0.09 + rnd2() * 0.1, -5.9 + rnd2() * 11.8);
      dummy.scale.setScalar(0.8 + rnd2() * 1.1);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix(); flores.setMatrixAt(i, dummy.matrix);
      if (flores.setColorAt) flores.setColorAt(i, florCol[i % 4]);
    }
    flores.name = 'cc-flores-pasto'; flores.layers.enable(1); scene.add(flores); flores.matrixAutoUpdate = false; flores.updateMatrix(); // ccRendimiento20261229 estatico
  } catch (pastoErr) {}
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(5.4, 48),
    new THREE.MeshStandardMaterial({ color: 0x39415a, roughness: 0.95 })
  );
  ground.name = 'f3d-ground';
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true; ground.visible = false;
  scene.add(ground);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.68, 4.78, 64),
    new THREE.MeshBasicMaterial({ color: 0xf0a832, side: THREE.DoubleSide })
  );
  ring.name = 'f3d-ring';
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.01; ring.visible = false;
  scene.add(ring);
  const grid = new THREE.GridHelper(10.8, 22, 0x55638a, 0x333d55);
  grid.name = 'f3d-grid';
  grid.position.y = 0.005; grid.visible = false;
  scene.add(grid);
  f3dScene = scene; f3dCamera = camera; f3dRenderer = renderer;
  f3dFrameCamera();
  // Arena 3D del Dracónido (modelo Hunyuan): reemplaza el suelo
  // plano cuando carga; si falla, queda el suelo plano.
  f3dLoadArena();
  f3dSceneReady = true;
  return true;
}

function f3dFrameCamera() {
  if (!f3dCamera) return;
  const stage = document.getElementById('f3-stage');
  const w = (stage && stage.clientWidth) || 560;
  const h = (stage && stage.clientHeight) || 320;
  const aspect = w / h;
  // Encuadre lateral: los dos luchadores en x=±1.2 y la plataforma
  // Cíborg (Ø 8.16 m) tienen que caber completos CON MARGEN (Yordi
  // 2026-12-11: con halfW 3.0 la plataforma llenaba el cuadro y las
  // pantallas se recortaban). Media anchura mínima 5.0 m (radio
  // 4.08 + ~0.9 de margen); media altura 2.7 m (los luchadores,
  // 1.9 m, ocupan ~1/3 del alto en horizontal).
  // Responsive solo con camara (Yordi 2026-12-13): media
  // anchura objetivo 5.0 m en el plano de los luchadores (z=0)
  // para que la plataforma (radio ~4.6 m con el x1.12) y la
  // pared de la arena se aprecien completas llenando el fondo,
  // con los luchadores de buen tamano y aire sobre las cabezas.
  // En vertical se recorta la plataforma por los lados antes que
  // achicar a los luchadores (tope de media altura 2.9).
  let halfH = Math.min(3.30, Math.max(2.75, 5.8 / aspect)); // ccCamaraUnPocoMasLejos (Yordi 2026-12-29 15:01): alejar un poco, personajes siguen grandes
  // Encuadre Azul 2026-12-26: con la caja real de la arena se sube
  // el objetivo a 1.15 y se abre halfH para incluir el techo
  // (+0.3 m), con tope 3.4 y sin achicar luchadores mas de ~15%
  // (el techo real Gnomo mide 6.5 m: incluirlo entero achicaria
  // a los luchadores a la mitad, no se hace).
  let targetY = 0.95; // ccVistaHorizontalPersonajesGrandes: eje casi horizontal a altura luchadores
  if (f3dArenaTop) {
    targetY = 0.95; // espesor frente dentro; no abrir para techo si achica luchadores
    const axisY = f3dCamBase.y + (targetY - f3dCamBase.y) * ((15 - f3dArenaTop.z) / 15);
    const need = Math.max(0, (f3dArenaTop.y + 0.3 - axisY) * 15.5 / Math.max(5, 15 - f3dArenaTop.z));
    halfH = Math.min(3.30, Math.max(halfH, Math.min(need, 3.30))); // ccCamaraUnPocoMasLejos: hongos en lo posible
  }
  // Camara paralela 90 grados a la pared (idea Yordi 22:33): solo
  // con ?cam=paralela para comparar, el angulo principal no cambia.
  const paralela = /[?&]cam=paralela/.test(location.search);
  f3dCamera.position.y = paralela ? targetY : f3dCamBase.y;
  f3dCamera.lookAt(0, targetY, 0);
  // FOV para que la media altura visible en z=0 siga siendo halfH
  // (distancia camara-luchadores ~15.5 m).
  f3dCamera.aspect = aspect;
  f3dCamera.fov = 2 * Math.atan(halfH / 15.5) * 180 / Math.PI;
  f3dCamera.updateProjectionMatrix();
  if (f3dRenderer) f3dRenderer.setSize(w, h, false);
}

function f3dNewFighter(slot, def, maxHp) {
  return {
    slot: slot, def: def, entry: null,
    state: 'Idle', hp: maxHp || F3D_HP, maxHp: maxHp || F3D_HP, ko: false, dead: false,
    x: F3D_HOME_X[slot], vx: 0, z: 0, vz: 0, facing: slot === 0 ? 1 : -1,
    hitstunT: 0, holdUntil: 0, aiNext: 0, aiAlt: false, attack: null,
    // Dirección de marcha en combate libre: 1 hacia el rival, -1
    // alejándose (la pone el jugador o la IA; por defecto, 1).
    moveDir: 1,
    // ccVistaHorizontalPersonajesGrandes (Yordi 2026-12-29 14:34):
    // personajes x1.65 en combate, conservando proporcion entre
    // razas (pequenas 0.68 y Elfo 0.62 siguen mas bajas que altas).
    // groundY tambien se multiplica por f.scale: pies en y=0.
    scale: ((def && def.h) || 1) * 1.65,
  };
}

// Carga la pareja en serie, con caché (f3dCache). `pilot` (solo
// combate libre, kind 'free'): intenta primero el GLB nuevo de
// ActionForge (assets-3d/af/<raza>.glb); si ese GLB falla,
// f3dLoadCharacter reintenta con el GLB viejo (def.file). Los demás
// modos (auto, duelo, demo, replay) pasan pilot=false y usan
// SIEMPRE el GLB viejo. Si la pareja ya está en caché (de una
// batalla anterior en esta sesión), la caché manda y no se vuelve
// a cargar nada, piloto o no. El timeout de 60 s de
// f3dLoadRealPairIfNeeded cubre toda la cadena, reintento incluido.
function f3dLoadPair(pair, cb, pilot) {
  const defs = [F3D_CHARS[pair[0]], F3D_CHARS[pair[1]]];
  let i = 0;
  const next = function () {
    if (i >= defs.length) { cb(); return; }
    const def = defs[i++];
    if (f3dCache[def.id]) { next(); return; }
    f3dLoadCharacter(def, next, def.file); // Elfo nuevo (Yordi 2026-12-25): el anterior se borro
  };
  next();
}


// Pies apoyados (Yordi 2026-12-29: algunos flotaban): medir el
// minimo Y real con skinning en Idle/Guardia y bajar/subir la
// raiz para que la planta quede en y=0 de la arena.
function ccGroundOffset(entry) {
  try {
    const clip = entry.clips.Idle || entry.clips.Guardia;
    let act = null;
    if (clip) { act = entry.mixer.clipAction(clip); act.reset(); act.play(); entry.mixer.update(0); }
    entry.root.updateMatrixWorld(true);
    const ys = [], muestras = [], v = new THREE.Vector3(), tmp = new THREE.Vector3(); // ccColisionPiso
    entry.root.traverse(function (o) {
      if (!o.isSkinnedMesh || !o.skeleton) return;
      const pos = o.geometry.attributes.position, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
      if (!pos || !si || !sw) return;
      o.skeleton.update();
      const boneMats = o.skeleton.bones.map(function (b, i) { return new THREE.Matrix4().fromArray(o.skeleton.boneMatrices, i * 16); });
      for (let i = 0; i < pos.count; i += 6) {
        tmp.fromBufferAttribute(pos, i).applyMatrix4(o.bindMatrix);
        v.set(0, 0, 0);
        for (let k = 0; k < 4; k++) { const wt = sw.getComponent(i, k); if (!wt) continue;
          const e = boneMats[si.getComponent(i, k)].elements;
          v.x += (e[0]*tmp.x+e[4]*tmp.y+e[8]*tmp.z+e[12])*wt;
          v.y += (e[1]*tmp.x+e[5]*tmp.y+e[9]*tmp.z+e[13])*wt;
          v.z += (e[2]*tmp.x+e[6]*tmp.y+e[10]*tmp.z+e[14])*wt; }
        v.applyMatrix4(o.bindMatrixInverse).applyMatrix4(o.matrixWorld);
        ys.push(v.y);
        muestras.push({ o: o, i: i, bx: tmp.x, by: tmp.y, bz: tmp.z, ly: v.y, si: [si.getComponent(i,0),si.getComponent(i,1),si.getComponent(i,2),si.getComponent(i,3)], sw: [sw.getComponent(i,0),sw.getComponent(i,1),sw.getComponent(i,2),sw.getComponent(i,3)] }); // ccRendimiento20261229 pesos precalculados
      }
    });
    if (act) act.stop();
    if (ys.length < 50) return 0;
    ys.sort(function (a, b) { return a - b; });
    const minY = ys[Math.floor(ys.length * 0.001)];
    // ccColisionPiso (Yordi 2026-12-29 15:01): guardar solo la banda
    // baja (planta/tobillo, minY+0,10 m) agrupada por malla, tope
    // 2400 muestras, para medir el punto bajo animado cada cuadro
    // sin recorrer los 500k vertices en el telefono.
    let banda = muestras.filter(function (m) { return m.ly <= minY + 0.10; });
    if (banda.length > 700) { // ccRendimiento20261229: 2400->700 muestras/luchador, misma planta percentil 2
      const paso = banda.length / 700, recorte = [];
      for (let i = 0; i < 700; i++) recorte.push(banda[Math.floor(i * paso)]);
      banda = recorte;
    }
    const grupos = [];
    banda.forEach(function (m) {
      let g = grupos[grupos.length - 1];
      if (!g || g.o !== m.o) { g = { o: m.o, muestras: [] }; grupos.push(g); }
      g.muestras.push(m);
    });
    entry.ccGroundGroups = grupos;
    return Math.max(-0.30, Math.min(0.30, -minY));
  } catch (e) { return 0; }
}

// ccColisionPiso (Yordi 2026-12-29 15:01): fisica/colision con el
// piso de la arena. Cada cuadro se mide el punto bajo ANIMADO de la
// planta (muestras guardadas en ccGroundOffset) y la raiz se ajusta
// para contacto exacto con la superficie real (raycast a la arena,
// cache por celda de 0,25 m): ni flotando ni hundido, en todos los
// modos. Salto/caida/levitacion intencionales NO se fuerzan: en esos
// estados la raiz vuelve suave a su base y la animacion manda.
let ccPisoCache = {};
const ccPisoRay = (typeof THREE !== 'undefined') ? new THREE.Raycaster() : null;
const CC_SIN_PISO = { Levitacion: 1, EsquivaAtras: 1, Roll: 1, BackJump: 1,
  CaidaC: 1, Levantarse: 1, Empujon: 1, Death: 1, Fall: 1, ExplosionPoder: 1 };
function ccPisoArenaY(f) {
  if (!f3dArena || !ccPisoRay) return 0;
  const ccCelda = ccNivelRend >= 2 ? 2 : 4; const clave = Math.round(f.x * ccCelda) + ':' + Math.round((f.z || 0) * ccCelda); // ccAdaptativo20261229 raycast cache mas gruesa si lento
  if (clave in ccPisoCache) return ccPisoCache[clave];
  let y = 0;
  try {
    ccPisoRay.set(new THREE.Vector3(f.x, 3, f.z || 0), new THREE.Vector3(0, -1, 0));
    const hits = ccPisoRay.intersectObject(f3dArena, true);
    for (let i = 0; i < hits.length; i++) {
      // Superficie de pelea: cerca de y=0; hongos/techo quedan fuera.
      if (hits[i].point.y >= -0.6 && hits[i].point.y <= 0.6) { y = hits[i].point.y; break; }
    }
  } catch (e) { y = 0; }
  ccPisoCache[clave] = y;
  return y;
}
function ccEsCaida(f) { return !!(f && (f.state === 'CaidaC' || f.state === 'Levantarse' || f.state === 'Fall' || f.state === 'Death')); } // ccCaidaSinHundir20261229
function ccColisionPiso(f, dt) {
  if (!f || !f.entry || !f.entry.root) return;
  const entry = f.entry, root = entry.root, esc = f.scale || 1;
  const baseY = (entry.groundY || 0) * esc;
  const pasoMax = Math.max(0.001, (dt || 0.016)) * 1.4 * esc;
  const mover = function (destino) {
    const d = destino - root.position.y;
    root.position.y += Math.max(-pasoMax, Math.min(pasoMax, d));
  };
  if (((f.ko || f.dead) && !ccEsCaida(f)) || (CC_SIN_PISO[f.state] && !ccEsCaida(f)) || !entry.ccGroundGroups || !entry.ccGroundGroups.length) { // ccCaidaSinHundir20261229 caida/levantarse si se mide
    mover(baseY); // base intacta; la animacion eleva/cae sola
    return;
  }
  try {
    root.updateMatrixWorld(true);
    if (!entry.ccBajos) entry.ccBajos = new Float32Array(700);
    let nb = 0; const bajos = entry.ccBajos; // ccRendimiento20261229 sin asignar/ordenar objetos cada cuadro
    entry.ccGroundGroups.forEach(function (g) {
      const o = g.o;
      if (!o.skeleton) return;
      o.skeleton.update();
      const bm = o.skeleton.boneMatrices, bi = o.bindMatrixInverse.elements;
      g.muestras.forEach(function (m) {
        let vx = 0, vy = 0, vz = 0;
        for (let k = 0; k < 4; k++) {
          const wt = m.sw[k]; if (!wt) continue;
          const e = m.si[k] * 16;
          vx += (bm[e] * m.bx + bm[e + 4] * m.by + bm[e + 8] * m.bz + bm[e + 12]) * wt;
          vy += (bm[e + 1] * m.bx + bm[e + 5] * m.by + bm[e + 9] * m.bz + bm[e + 13]) * wt;
          vz += (bm[e + 2] * m.bx + bm[e + 6] * m.by + bm[e + 10] * m.bz + bm[e + 14]) * wt;
        }
        bajos[nb++] = bi[1] * vx + bi[5] * vy + bi[9] * vz + bi[13]; // y local raiz
      });
    });
    if (nb < 20) { mover(baseY); return; }
    const orden = bajos.subarray(0, nb); orden.sort();
    // Percentil 2: planta real, sin vertices sueltos bajo la suela.
    const minLocalY = orden[Math.floor(nb * 0.02)];
    const pisoY = ccPisoArenaY(f);
    let destino = pisoY - esc * minLocalY;
    // Tope de correccion: no tirar del cuerpo si la pose despega
    // ambos pies (salto dentro de un clip de suelo) ni hundirlo.
    destino = Math.max(baseY - 0.22 * esc, Math.min(baseY + 0.22 * esc, destino));
    if (ccEsCaida(f)) {
      // ccCaidaSinHundir20261229 (Enano hundido): punto bajo animado
      // NUNCA bajo superficie; si la animacion lo mete, raiz sube ya
      // (sin paso lento). Si va arriba, no se pega: cae natural.
      const minimo = pisoY - esc * minLocalY;
      if (root.position.y < minimo) root.position.y = minimo;
      else if (destino > root.position.y) mover(Math.min(destino, minimo));
      return;
    }
    mover(destino);
  } catch (e) { mover(baseY); }
}

function f3dLoadCharacter(def, done, fileOverride) {
  // fileOverride: GLB piloto (assets-3d/af/<raza>.glb). Si falla, se
  // reintenta UNA vez con el GLB viejo (def.file) antes de rendirse;
  // solo si AMBOS fallan, la pareja queda sin caché y
  // f3dLoadRealPairIfNeeded avisa con REINTENTAR (f3dRealFail).
  const file = fileOverride || def.file;
  const loader = f3dNewLoader();
  ccCargaBatalla(5,'Cargando luchador'); loader.load(file, function (gltf) { ccCargaBatalla(100);
    const root = gltf.scene;
    let hips = null;
    root.traverse(function (o) {
      // Cadera: 'Hips' en el rig viejo de Mixamo, 'pelvis' en el
      // rig nuevo de ActionForge. Con los clips nuevos la pelvis NO
      // se traslada (sin root motion): f3dSetupLocomotion no mide
      // avance y la marcha usa la velocidad de respaldo
      // (F3D_WALK_VMAX en f3dWalkSpeed) y f3dFace su orientación
      // por defecto — comportamiento ya previsto en el código.
      if (o.isBone && /Hips$|pelvis$/.test(o.name)) hips = o;
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = false;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (m) {
          if (!m) return;
          if (typeof m.metalness === 'number') m.metalness = Math.min(m.metalness, 0.15);
          if (typeof m.envMapIntensity === 'number') m.envMapIntensity = 1.0;
        });
      }
    });
    ccCaptureBindPose(root);
    const mixer = new THREE.AnimationMixer(root);
    f3dMixers.push(mixer);
    const clips = {};
    gltf.animations.forEach(function (c) { clips[c.name] = c; });
    // Personajes nuevos 2026-12-28: clips elegidos por Yordi.
    // Alias para la maquinaria existente (sin bloqueo: Blocking
    // usa la pose de Guardia; el bloqueo ya hecho queda pendiente).
    if (clips.Guardia) {
      clips.Idle = clips.Guardia;
      // ccCaminarIgualTodos (Yordi 2026-12-29 10:47): misma forma
      // de caminar para TODOS, sin distincion grandes/pequenas
      // (el Gnomo tenia el caminar de razas grandes). Adelante =
      // paso lateral segun direccion (PasoDerecha/PasoIzquierda
      // en f3dPlayClip), atras CaminarAtras, lateral en
      // profundidad PasoIzquierda/PasoDerecha. Sin trotar y
      // mismas animaciones normales para todos.
      clips.Walking = clips.PasoDerecha || clips.PasoIzquierda || clips.Guardia;
      clips.Blocking = clips.Guardia; clips.Victory = clips.Guardia;
      clips.Punching = clips.PunoDirecto; clips.CrossFlowLeft = clips.PunoDirecto;
      clips.CrossFlow = clips.PunoCruzado; clips.Hook = clips.Gancho;
      clips.HookLeft = clips.Gancho; clips.Uppercut = clips.Gancho;
      clips.Kicking = clips.PatadaLado; clips.KickRight = clips.PatadaLado;
      clips['Hit Reaction'] = clips.GolpePecho;
      clips.Death = clips.CaidaC; clips.Fall = clips.CaidaC;
      clips.Roll = clips.EsquivaAtras; clips.BackJump = clips.EsquivaAtras;
    }
    const entry = {
      id: def.id, root: root, mixer: mixer, clips: clips,
      current: null, act: null, state: 'Idle', dead: false,
      walk: null, fighter: null,
      // Origen del GLB que cargó de verdad: piloto ActionForge
      // (assets-3d/af/) o viejo Mixamo (assets-3d/). f3dStartup
      // elige la tabla de impacto con esto, no con el modo (la
      // caché se comparte entre modos; si el piloto falló y se
      // reintentó con el viejo, file es el viejo y pilot es false).
      pilot: file !== def.file,
    };
    entry.groundY = ccGroundOffset(entry);
    if (clips.Walking && !clips.Guardia) f3dSetupLocomotion(entry, hips, clips.Walking);
    // Al terminar un clip de un solo disparo, vuelve a Idle si
    // nadie tocó otro botón entretanto.
    mixer.addEventListener('finished', function (e) {
      const f = entry.fighter;
      if (!f || f.dead) return;
      const name = e.action.getClip().name;
      // ccComboCaidaC20261229: alias clip->estado (Roll usa clip
      // EsquivaAtras, Hit Reaction usa GolpePecho, Blocking usa
      // Guardia): sin esto el estado nunca salia y el personaje
      // quedaba estatico tras apretar C.
      const ccAliasEstado = { Guardia:['Blocking'], GolpePecho:['Hit Reaction'], CaidaC:['CaidaC','Death','Fall'], EsquivaAtras:['Roll','BackJump'], PunoDirecto:['Punching','CrossFlowLeft'], PunoCruzado:['CrossFlow'], Gancho:['Hook','HookLeft','Uppercut'], PatadaLado:['Kicking','KickRight'] };
      const ccEstados = ccAliasEstado[name] || [name];
      if (ccEstados.indexOf(f.state) >= 0 && F3D_ONESHOT[f.state]) {
        if ((name === 'CaidaC' && f.state === 'CaidaC') && !f.ko && f.hp > 0 && f.entry.clips.Levantarse) f3dPlayClip(f, 'Levantarse');
        else if (name === 'Empujon' && !f.ko && f.hp > 0 && f.entry.clips.CaidaC) f3dPlayClip(f, 'CaidaC');
        else if (!f.ko && f.hp > 0) f3dPlayClip(f, 'Idle');
      }
    });
    f3dCache[def.id] = entry;
    done();
  }, ccProgresoCarga(def.name), function () { ccCargaBatalla(100);
    if (file.indexOf('-nuevo-v2.glb') >= 0 && def.id !== 'elfo') {
      f3dInfo('El modelo nuevo de ' + def.name + ' no cargó; usando el modelo anterior.');
      f3dLoadCharacter(def, done, 'assets-3d/' + def.id + '-min.glb');
      return;
    }
    f3dInfo('No se pudo cargar el modelo de ' + def.name + ' (' + file + ').');
    done();
  });
}

// Locomoción (igual que arena-3d): mide el avance real de la
// cadera en un ciclo de Walking y quita ese avance del clip para
// que el cuerpo no se desplace solo — el que mueve al personaje
// es el motor. thetaFwd es la rotación que pone la marcha hacia +X.
function f3dSetupLocomotion(entry, hips, walkClip) {
  const dur = walkClip.duration;
  if (!hips || !(dur > 0)) return;
  const act = entry.mixer.clipAction(walkClip);
  act.setLoop(THREE.LoopRepeat, Infinity);
  act.play();
  act.time = 0;
  entry.mixer.update(0);
  const p0 = new THREE.Vector3();
  hips.getWorldPosition(p0);
  act.time = dur;
  entry.mixer.update(0);
  const p1 = new THREE.Vector3();
  hips.getWorldPosition(p1);
  act.stop();
  const dx = p1.x - p0.x, dz = p1.z - p0.z;
  const dist = Math.sqrt(dx * dx + dz * dz);
  if (dist < 0.05) return;
  for (let t = 0; t < walkClip.tracks.length; t++) {
    const track = walkClip.tracks[t];
    if (track.name !== hips.name + '.position') continue;
    const vals = track.values, times = track.times, n = times.length;
    let axis = 0, best = -1;
    for (let a = 0; a < 3; a++) {
      const d = Math.abs(vals[(n - 1) * 3 + a] - vals[a]);
      if (d > best) { best = d; axis = a; }
    }
    const first = vals[axis], last = vals[(n - 1) * 3 + axis];
    for (let i = 0; i < n; i++) {
      vals[i * 3 + axis] -= (last - first) * (times[i] / dur);
    }
  }
  entry.walk = { speed: dist / dur, thetaFwd: Math.PI / 2 - Math.atan2(dx, dz) };
}

function f3dPlayClip(f, clipName, fade, tsMul) {
  if (!f.entry) return;
  f.ccHabClip = null; // un clip nuevo (p. ej. un Gancho normal) ya no es la habilidad
  // ccPatadaPiernaAdelante20261229: PatadaLado usa pierna derecha,
  // que es la adelantada en Guardia. Si al salir la patada la
  // adelantada es la izquierda (tras puno), se espeja la raiz
  // (scale.x negativo) para que patee la pierna de adelante.
  if (clipName === 'PatadaLado' && f.entry.clips.PatadaLado && typeof ccHuesosHit === 'function') {
    try {
      const hb = ccHuesosHit(f.entry);
      if (hb && hb.footL && hb.footR && typeof THREE !== 'undefined') {
        f.entry.root.updateMatrixWorld(true);
        const vl = new THREE.Vector3(), vr = new THREE.Vector3();
        hb.footL.getWorldPosition(vl); hb.footR.getWorldPosition(vr);
        const dir = f.facing >= 0 ? 1 : -1;
        const frenteL = (vl.x - f.x) * dir, frenteR = (vr.x - f.x) * dir;
        f.ccPiernaAdelante = frenteL > frenteR ? 'izquierda' : 'derecha';
        f.ccEspejoPatada = frenteL > frenteR + 0.02;
        f.entry.root.scale.x = (f.ccEspejoPatada ? -1 : 1) * Math.abs(f.entry.root.scale.x || f.scale || 1);
      }
    } catch (e) {}
  } else if (f.ccEspejoPatada && clipName !== 'PatadaLado') {
    f.ccEspejoPatada = false;
    if (f.entry.root) f.entry.root.scale.x = Math.abs(f.entry.root.scale.x || f.scale || 1);
  }
  // ccCaminarIgualTodos: caminar adelante es paso lateral segun
  // hacia donde mira (derecha/izquierda), igual para todos; el
  // estado sigue siendo Walking para la maquinaria de marcha.
  if ((clipName === 'Walking' || clipName === 'CaminarGrande') &&
      (f.entry.clips.PasoDerecha || f.entry.clips.PasoIzquierda)) {
    const lat = (f.facing >= 0 && f.entry.clips.PasoDerecha) ? 'PasoDerecha'
      : (f.entry.clips.PasoIzquierda ? 'PasoIzquierda' : 'PasoDerecha');
    const clipLat = f.entry.clips[lat];
    const nextLat = f.entry.mixer.clipAction(clipLat);
    const prevLat = f.entry.act;
    f.entry.act = nextLat; f.entry.current = nextLat;
    const tsLat = F3D_TS[lat] || 1;
    if (prevLat && prevLat !== nextLat) { nextLat.reset().setEffectiveTimeScale(tsLat).setEffectiveWeight(1); nextLat.crossFadeFrom(prevLat, 0.2, true); }
    else nextLat.reset().setEffectiveTimeScale(tsLat);
    nextLat.clampWhenFinished = false;
    nextLat.setLoop(THREE.LoopRepeat, Infinity);
    nextLat.play();
    f.state = 'Walking'; f.entry.state = 'Walking'; f.dead = false;
    return;
  }
  const clip = f.entry.clips[clipName];
  if (!clip) return;
  const next = f.entry.mixer.clipAction(clip);
  const prev = f.entry.act;
  f.entry.act = next;
  f.entry.current = next;
  // tsMul: velocidad de cadena por raza (ver F3D_CHAIN): los golpes
  // de la cadena van más rápido o más lentos según la raza; el resto
  // de clips usan tsMul = 1.
  const ts = (F3D_TS[clipName] || 1) * (tsMul || 1);
  // Transición: 0.2 s por defecto; los golpes usan 0.12 s para que
  // el ataque se lea antes (el impacto medido no cambia: el reloj
  // del clip es independiente del fundido).
  const fd = (typeof fade === 'number') ? fade : 0.2;
  if (prev && prev !== next) {
    next.reset().setEffectiveTimeScale(ts).setEffectiveWeight(1);
    next.crossFadeFrom(prev, fd, true);
  } else {
    next.reset().setEffectiveTimeScale(ts);
  }
  const once = !!F3D_ONESHOT[clipName];
  next.clampWhenFinished = once;
  next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
  next.play();
  f.state = clipName;
  f.entry.state = clipName;
  f.dead = (clipName === 'Death' || clipName === 'Fall'); // Fall: tumbado del KO, se queda en el suelo
}

// Velocidad de marcha medida del clip (pies sincronizados con el
// suelo): avance por ciclo × timeScale, acotada para que el
// acercamiento no se haga eterno ni un sprint.
function f3dWalkSpeed(f) {
  // La velocidad de caminata viene del avance de la cadera en el
  // clip (medido a escala 1): un luchador a 0.68 mueve las piernas
  // 0.68x en el mundo, así que la velocidad se multiplica por su
  // escala o los pies patinan.
  const s = (f && f.scale) || 1;
  if (f.entry && f.entry.walk) {
    return Math.min(Math.max(f.entry.walk.speed * F3D_TS.Walking * s, 0.6 * s), 1.5 * s);
  }
  return F3D_WALK_VMAX * s;
}

// Siempre mirando al rival: la rotación pone la marcha (y la
// cara) hacia el oponente.
function f3dFace(f) {
  if (!f.entry) return;
  const thetaFwd = (f.entry.walk && typeof f.entry.walk.thetaFwd === 'number')
    ? f.entry.walk.thetaFwd : Math.PI / 2;
  // ccGuardiaFrenteCamara20261229: la Guardia viene de perfil
  // (pecho local +30 grados); con la rotacion base el jugador
  // (facing=1) mostraba la espalda a camara y el rival el pecho.
  // En Guardia/Idle se gira suave hacia camara sin dejar de mirar
  // al rival; en ataques vuelve a la orientacion base.
  const enGuardia = (f.state === 'Idle' || f.state === 'Blocking' || f.state === 'Guardia');
  const yawObj = enGuardia && f.facing === 1 ? -0.68 : 0; // solo facing=1 mostraba espalda; rival ya da pecho a camara
  if (typeof f.ccYawGuardia !== 'number') f.ccYawGuardia = yawObj;
  f.ccYawGuardia += (yawObj - f.ccYawGuardia) * 0.12;
  if (Math.abs(yawObj - f.ccYawGuardia) < 0.002) f.ccYawGuardia = yawObj;
  f.entry.root.rotation.y = thetaFwd + (f.facing === 1 ? 0 : Math.PI) + f.ccYawGuardia;
}

function f3dSetFighters() {
  f3dFighters.forEach(function (f) {
    if (f && f.entry) {
      f.entry.fighter = null;
      if (f.entry.root.parent) f.entry.root.parent.remove(f.entry.root);
    }
  });
  f3dFighters = [0, 1].map(function (slot) {
    const def = F3D_CHARS[f3dPair[slot]];
    const entry = f3dCache[def.id];
    const f = f3dNewFighter(slot, def, f3dReal ? (slot === 0 ? f3dReal.p1Max : f3dReal.p2Max) : F3D_HP);
    if (!entry) return f; // aún no cargó: se pone al cargar
    f.entry = entry;
    entry.fighter = f;
    entry.root.position.set(f.x, (entry.groundY || 0) * f.scale, 0); // pies en suelo arena
    // Escala por raza (Enano/Mediano/Gnomo 0.68): se aplica a la
    // raíz de la escena; los pies quedan en y=0 porque la escala
    // es sobre el origen de la raíz.
    entry.root.scale.setScalar(f.scale);
    f3dScene.add(entry.root);
    f3dFace(f);
    f3dPlayClip(f, 'Idle');
    entry.mixer.update(0); ccColisionPiso(f, 10); // ccColisionPiso: nace pegado al piso
    // Equipo en combate: el casco equipado en el inventario aparece
    // puesto en el Elfo del jugador (slot 0), adaptado solo a su
    // cabeza y colgando del hueso Head, asi sigue cada golpe.
    entry.ccEquipToken=(entry.ccEquipToken||0)+1;
    if(slot===0 && def.id==='elfo' && ccEquipHelmetKind()){
      const tok=entry.ccEquipToken, kind=ccEquipHelmetKind();
      ccEquipLoadHelmet(entry.root,kind,function(w){
        if(entry.ccEquipToken!==tok && w && w.parent) w.parent.remove(w);
      });
    } else {
      ccEquipRemove(entry.root,'casco');
    }
    if (f3dReal) {
      // Vida actual del servidor (si los modelos cargaron tarde y la
      // repetición ya empezó, las barras no parten de 100%).
      const sb = serverBattle, db = duelBattle;
      if (sb) f.hp = f3dClamp(slot === 0 ? sb.p1Hp : sb.p2Hp, 0, f.maxHp);
      else if (db) f.hp = f3dClamp(slot === 0 ? db.p1Hp : db.p2Hp, 0, f.maxHp);
      // Se acercan caminando desde el inicio (la primera entrada del
      // log llega ~1 s después en automática).
      f3dPlayClip(f, 'Walking');
    }
    return f;
  });
  f3dUpdateNames();
  f3dUpdateHP();
}

function f3dUpdateNames() {
  const n1 = document.getElementById('f3-p1-name');
  const n2 = document.getElementById('f3-p2-name');
  const s1 = document.getElementById('f3-p1-sub');
  const s2 = document.getElementById('f3-p2-sub');
  const user = ccUserName();
  if (f3dReal) {
    // Arriba de la barra: nombre de usuario. Abajo: raza y rango.
    if (n1) n1.textContent = (user || f3dReal.p1Name || 'TÚ').toUpperCase();
    if (n2) n2.textContent = (f3dReal.p2Name || 'RIVAL').toUpperCase();
    if (s1) s1.textContent = f3dReal.p1Sub || f3dReal.p1Race || '';
    if (s2) s2.textContent = f3dReal.p2Sub || f3dReal.p2Race || '';
    return;
  }
  if (n1) n1.textContent = (user || (f3dPair[0] >= 0 ? f3dCharName(f3dPair[0]) : 'TÚ')).toUpperCase();
  if (n2) n2.textContent = f3dPair[1] >= 0 ? f3dCharName(f3dPair[1]).toUpperCase() : 'RIVAL';
  if (s1) s1.textContent = f3dPair[0] >= 0 ? f3dCharName(f3dPair[0]) : '';
  if (s2) s2.textContent = f3dPair[1] >= 0 ? f3dCharName(f3dPair[1]) : '';
}

function f3dUpdateHP() {
  [0, 1].forEach(function (i) {
    const f = f3dFighters[i];
    const hp = f ? f.hp : F3D_HP;
    const max = (f && f.maxHp) || F3D_HP;
    const bar = document.getElementById('f3-p' + (i + 1) + '-bar');
    const num = document.getElementById('f3-p' + (i + 1) + '-hp');
    if (bar) bar.style.width = Math.max(0, Math.min(100, hp / max * 100)) + '%';
    if (num) num.textContent = Math.round(hp).toLocaleString();
  });
}

function f3dUpdateTimers(f, dtMs) {
  if (f.hitstunT > 0) {
    f.hitstunT -= dtMs;
    if (f.hitstunT <= 0) f.hitstunT = 0;
  }
}

// Un paso fijo de física (1/60 s): la
// velocidad nunca se asigna directamente, se acerca al objetivo.
function f3dStepF(f) {
  const dt = F3D_STEP;
  const other = f3dFighters[1 - f.slot];
  if (!other) return;
  let targetVx = 0, acc = F3D_WALK_FRIC;
  if (f.hitstunT > 0) {
    targetVx = 0; acc = F3D_WALK_FRIC; // deslizamiento del knockback
  } else if (f.state === 'Roll') {
    // Voltereta: avanza hacia el rival a velocidad de esquive (el
    // clip no trae root motion: lo mueve el motor). Se detiene en
    // la separación mínima, como el caminar: no atraviesa al rival.
    targetVx = -f.facing * F3D_ROLL_SPEED * ((f && f.scale) || 1); // ccComboCaidaC20261229: C esquiva hacia atras, como el clip EsquivaAtras
    acc = F3D_WALK_ACC;
  } else if (f.state === 'BackJump') {
    // Salto hacia atras (solo combate libre): se aleja del rival
    // mirandolo; el limite de la arena lo pone el clamp de abajo,
    // asi que pegado a la pared salta en el sitio sin salirse.
    targetVx = -f.facing * F3D_BACKJUMP_SPEED * ((f && f.scale) || 1);
    acc = F3D_WALK_ACC;
  } else if (f.state === 'Walking' || f.state === 'CaminarGrande' ||
             f.state === 'CaminarAtras' || f.state === 'PasoIzquierda' ||
             f.state === 'PasoDerecha') {
    // Caminar de combate (Yordi 2026-12-28): adelante
    // CaminarGrande, atras CaminarAtras, lateral en profundidad
    // PasoIzquierda/PasoDerecha (eje z, lo pone el combate libre
    // en f.strafeDir). Sin moveDir (repeticion) siempre adelante.
    const dir = f.state === 'CaminarAtras' ? -1
      : (f.state === 'PasoIzquierda' || f.state === 'PasoDerecha') ? 0
      : (f.moveDir && f.moveDir < 0) ? -1 : 1;
    targetVx = f.facing * f3dWalkSpeed(f) * dir;
    acc = F3D_WALK_ACC;
    // Caminar hacia el rival se detiene en la separación mínima
    // (según la pareja: dos pequeños se paran más cerca).
    if (dir > 0 && Math.abs(other.x - f.x) <= f3dPairMinSep() && Math.sign(other.x - f.x) === f.facing) targetVx = 0;
  }
  f.vx = f3dApproach(f.vx, targetVx, acc * dt);
  f.x += f.vx * dt;
  // Lateral (paso de lado): velocidad en z acotada a la arena.
  const targetVz = (f.state === 'PasoIzquierda' || f.state === 'PasoDerecha')
    ? (f.strafeDir || 0) * f3dWalkSpeed(f) * 0.8 : 0;
  f.vz = f3dApproach(f.vz || 0, targetVz, F3D_WALK_ACC * dt);
  f.z = f3dClamp((f.z || 0) + f.vz * dt, -0.9, 0.9);
  f.x = f3dClamp(f.x, F3D_MIN_X, F3D_MAX_X);
  if ((f.x === F3D_MIN_X && f.vx < 0) || (f.x === F3D_MAX_X && f.vx > 0)) f.vx = 0;
  // Al llegar a la separación mínima, deja de caminar.
  if ((f.state === 'Walking' || f.state === 'CaminarGrande') && Math.abs(f.vx) < 0.05 && Math.abs(other.x - f.x) <= f3dPairMinSep() + 0.02) {
    f3dPlayClip(f, 'Idle');
  }
  f.facing = other.x >= f.x ? 1 : -1;
  f3dFace(f);
  if (f.entry) { f.entry.root.position.x = f.x; f.entry.root.position.z = f.z || 0; }
}

// Separación mínima entre centros (se resuelve ANTES de
// comprobar golpes).
function f3dSeparate() {
  const a = f3dFighters[0], b = f3dFighters[1];
  if (!a || !b) return;
  const d = b.x - a.x, min = f3dPairMinSep();
  if (Math.abs(d) >= min) return;
  const push = (min - Math.abs(d)) / 2, s = d >= 0 ? 1 : -1;
  a.x = f3dClamp(a.x - s * push, F3D_MIN_X, F3D_MAX_X);
  b.x = f3dClamp(b.x + s * push, F3D_MIN_X, F3D_MAX_X);
}



function f3dTick(t) {
  if (!f3dRunning) return;
  ccFpsProbe(t); // ccAdaptativo20261229 sin tope 30fps: baja costo, no cuadros
  try {
    const dtMs = f3dLastTick ? Math.min(Math.max(t - f3dLastTick, 0), 250) : 16.7;
    f3dLastTick = t;
    if (f3dHitstopT > 0) {
      // Hitstop: congela a AMBOS (física y animación) con reloj real.
      f3dHitstopT -= dtMs;
    } else {
      { // ccHitboxesRend20261229: solo mezcladores de los 2 luchadores en escena, no toda la cache
        const dt = Math.min(dtMs, 50) / 1000;
        const m0 = f3dFighters[0] && f3dFighters[0].entry && f3dFighters[0].entry.mixer;
        const m1 = f3dFighters[1] && f3dFighters[1].entry && f3dFighters[1].entry.mixer;
        if (m0) m0.update(dt);
        if (m1 && m1 !== m0) m1.update(dt);
        if (!m0 && !m1 && f3dMixers.length) for (let i = 0; i < f3dMixers.length; i++) f3dMixers[i].update(dt);
      }
      // Contacto por reloj del clip (ver f3dFireAttack): tras
      // actualizar los mezcladores, el tiempo de cada acción es el
      // de la pose visible, así que el daño cae en el fotograma de
      // impacto aunque el teléfono vaya lento.
      if (f3dFighters[0] && f3dFighters[1]) {
        f3dFighters.forEach(function (f) { f3dCheckClipContact(f); });
      }
      // Paso fijo 1/60 s con acumulador; máx. 5 pasos por frame real.
      f3dAcc += dtMs / 1000;
      let n = 0;
      while (f3dAcc >= F3D_STEP && n < 5) {
        if (f3dFighters[0] && f3dFighters[1]) {
          f3dStepF(f3dFighters[0]);
          f3dStepF(f3dFighters[1]);
          f3dSeparate();
          f3dFighters.forEach(function (f) { f3dUpdateTimers(f, F3D_STEP * 1000); });
        }
        f3dAcc -= F3D_STEP; n++;
      }
      if (n === 5) f3dAcc = 0;
      // Golpe en espera (repetición real): el atacante camina hasta
      // el alcance y el golpe sale al llegar.
      if (f3dReal && f3dReal.pendingQ && f3dReal.pendingQ.length) f3dRealPendingStep();
      // Combate libre: el jugador y la IA actúan en tiempo real
      // (movimiento, bloqueo, enfriamientos, KO).
      if (f3dReal && f3dReal.kind === 'free' && f3dReal.ready) f3dFreeTick();
    }
    // Sacudida de cámara al impacto (ver f3dApplyContact): unas
    // décimas alrededor de la posición base, luego vuelve sola.
    if (f3dCamera) {
      if (f3dShakeT > 0) {
        f3dShakeT -= dtMs;
        f3dCamera.position.x = f3dCamBase.x + (Math.random() - 0.5) * 0.1;
        f3dCamera.position.y = f3dCamBase.y + (Math.random() - 0.5) * 0.08;
      } else if (f3dCamera.position.x !== f3dCamBase.x || f3dCamera.position.y !== f3dCamBase.y) {
        f3dCamera.position.x = f3dCamBase.x;
        f3dCamera.position.y = f3dCamBase.y;
      }
    }
    // ccColisionPiso: contacto exacto planta-arena cada cuadro.
    if (f3dFighters[0] && f3dFighters[1] && f3dHitstopT <= 0 && ((window.ccFrameRend || 0) % CC_REND[ccNivelRend].colisionCada === 0 || ccEsCaida(f3dFighters[0]) || ccEsCaida(f3dFighters[1]))) { // ccAdaptativo20261229 colision menos seguido si lento, caida siempre
      ccColisionPiso(f3dFighters[0], dtMs / 1000 * CC_REND[ccNivelRend].colisionCada);
      ccColisionPiso(f3dFighters[1], dtMs / 1000 * CC_REND[ccNivelRend].colisionCada);
    }
    ccVfxUpdate(dtMs / 1000);
    if (f3dRenderer && f3dScene && f3dCamera) {
      window.ccFrameRend = (window.ccFrameRend || 0) + 1; // ccFixRender20261229: WebGLRenderer no tiene userData, eso lanzaba antes de renderizar
      if (window.ccFrameRend % CC_REND[ccNivelRend].sombraCada === 0) f3dRenderer.shadowMap.needsUpdate = true; // ccAdaptativo20261229
      f3dRenderer.render(f3dScene, f3dCamera);
      if (window.ccFrameRend % 60 === 0) { const ri = f3dRenderer.info.render; window.ccPerfInfo = { calls: ri.calls, triangles: ri.triangles, geometries: f3dRenderer.info.memory.geometries, textures: f3dRenderer.info.memory.textures }; }
    }
  } catch (e) {
    if (e && e.message !== f3dLastErr) { f3dLastErr = e.message; console.error('[fight3d]', e); }
  } finally {
    if (f3dRunning) f3dRAF = requestAnimationFrame(f3dTick);
  }
}

function f3dStart() {
  if (f3dRunning) return;
  f3dRunning = true;
  f3dLastTick = 0; f3dAcc = 0;
  ccFpsReset(); ccPerfFrames = []; ccPerfStart = 0; ccPerfFirst = 0;
  f3dRAF = requestAnimationFrame(f3dTick);
}

function f3dStop() {
  document.body.classList.remove('cc-fight-full');
  f3dExitLandscape();
  // Salir del combate libre: se quitan teclas, joystick y el
  // temporizador de vuelta, y se esconden sus controles.
  if(typeof f3dFreeStop==='function')f3dFreeStop();
  f3dRunning = false; ccPerfSave();
  if (f3dRAF) cancelAnimationFrame(f3dRAF);
  f3dRAF = 0;
  // Salir de la vista 3D durante una batalla real: el 3D deja de
  // reflejar; la simulación sigue su curso y el resultado sale en la Arena.
  f3dReal = null;
  if (f3dReturnTimer) { clearTimeout(f3dReturnTimer); f3dReturnTimer = null; }
  // Al salir de la vista 3D el cartel de KO tampoco queda para la
  // proxima vez (ver f3dStartRealBattle).
  f3dHideKOBanner();
  // Si la pelea fue lenta (<25 fps sostenidos) y el usuario aún no
  // decide, se le ofrece el modo ligero ya fuera de la pelea.
  if (ccPendingLightOffer) { ccPendingLightOffer = false; ccMaybeOfferLight(); }
}

// Horizontal en combate (Yordi 2026-12-12): en teléfono se intenta
// pantalla completa + bloqueo landscape; si el navegador no deja,
// queda el aviso de girar (#f3-rotate-hint) mientras esté vertical.
// No hace el juego más lento: solo acomoda la pantalla.
function f3dEnterLandscape() {
  if (!window.matchMedia || !window.matchMedia('(pointer:coarse)').matches) return;
  document.body.classList.add('cc-fight-landscape');
  try {
    const el = document.documentElement;
    const p = el.requestFullscreen ? el.requestFullscreen() : null;
    const lock = function () {
      try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function(){}); } catch (e) {}
    };
    if (p && p.then) p.then(lock).catch(lock); else lock();
  } catch (e) {}
}
function f3dExitLandscape() {
  document.body.classList.remove('cc-fight-landscape');
  try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
  try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function(){}); } catch (e) {}
}

// Batalla REAL en 3D: los dos luchadores reales (no pareja al azar).
// onReady se llama SOLO cuando los modelos están listos para que
// empiece la pelea. Si el 3D falla, NO se llama: no hay pelea en 2D
// (Orden Yordi 2026-12-10), se muestra el aviso con REINTENTAR.
function f3dStartRealBattle(opts, onReady) {
  // Azul: ofrecer modo ligero ANTES de la primera pelea si el
  // telefono es debil y aun no decide (nunca imponerlo).
  if (!ccLightDecided && !ccLightMode) { try { if (ccDetectWeakPhone()) ccMaybeOfferLight(); } catch (e) {} }
  const i1 = F3D_CHARS.findIndex(function (c) { return c.id === f3dRaceId(opts.p1Race); });
  const i2 = F3D_CHARS.findIndex(function (c) { return c.id === f3dRaceId(opts.p2Race); });
  if (i1 < 0 || i2 < 0) { f3dShowRetry('Esta raza aún no tiene modelo 3D.'); return false; }
  if (f3dReturnTimer) { clearTimeout(f3dReturnTimer); f3dReturnTimer = null; }
  // El cartel de KO de la batalla ANTERIOR no debe seguir visible en
  // la nueva: f3dHideKOBanner no tenia quien lo llamara (el piloto
  // que lo limpiaba se quito) y el cartel quedaba pegado en la Ronda 1.
  f3dHideKOBanner();
  f3dReal = {
    kind: opts.kind, p1Race: opts.p1Race, p2Race: opts.p2Race,
    p1Name: opts.p1Name, p2Name: opts.p2Name, p1Sub: opts.p1Sub, p2Sub: opts.p2Sub, p1Max: opts.p1Max, p2Max: opts.p2Max,
    ready: false, loading: false, pending: null, over: false, onReady: onReady,
    // Ritmo de la repetición (2026-12-07): cada entrada del log
    // tiene su número de secuencia; la vida solo se aplica en el
    // CONTACTO del golpe (ver f3dApplyServerEntry), y animBusyUntil
    // marca hasta cuándo esperar antes de la siguiente entrada: el
    // contacto + 50 ms (ver f3dFireAttack). El aturdimiento lo
    // impone la cola, no el ritmo. contactsPending cuenta los
    // contactos programados sin caer: mientras quede uno, la
    // repetición y el resultado esperan (ver f3dReplayDelay).
    // pendingQ: cola de golpes en espera (ver f3dRealAttack). `pending`
    // es solo la cabeza de la cola, para que el bucle sepa que hay
    // un golpe caminando hacia el alcance.
    seq: 0, hpSeq: 0, animBusyUntil: 0, pendingQ: [], contactsPending: 0,
  };
  f3dPair = [i1, i2];
  document.body.classList.add('cc-fight-full');
  window.scrollTo(0,0); var mc=document.getElementById('main-content'); if(mc) mc.scrollTop=0;
  f3dEnterLandscape();
  setTimeout(function(){ window.scrollTo(0,0); if(mc) mc.scrollTop=0; if(f3dSceneReady) f3dFrameCamera(); },350);
  f3dPickArena();
  // Al entrar, showView llama a f3dInit, que construye la escena,
  // carga la pareja real y avisa con onReady.
  showView('view-fight3d');
  f3dUpdateNames(); f3dUpdateHP();
  f3dInfo('Cargando la arena 3D…');
  return true;
}

// Reintento 3D (Orden Yordi 2026-12-10: sin respaldo 2D). Cuando el
// 3D no carga, f3dRealFail guarda la batalla pendiente (opts + onReady)
// y muestra el aviso con REINTENTAR; el botón vuelve a intentar la
// carga 3D (recarga la escena, no la página). Sin batalla pendiente,
// el botón solo esconde el aviso.
let f3dPendingRetry = null;
function f3dShowRetry(msg) {
  document.body.classList.remove('cc-fight-full');
  const t = document.getElementById('f3d-retry-text');
  if (t && msg) t.textContent = msg;
  const b = document.getElementById('f3d-retry-banner');
  if (b) b.classList.remove('hidden');
  showView('view-arena');
}
function f3dRetry() {
  const p = f3dPendingRetry; f3dPendingRetry = null;
  const b = document.getElementById('f3d-retry-banner');
  if (b) b.classList.add('hidden');
  if (p && p.opts && p.onReady) f3dStartRealBattle(p.opts, p.onReady);
}

// El 3D no se pudo cargar (sin WebGL, sin three.min.js o sin GLB):
// NO hay pelea en 2D. Se guarda la batalla pendiente y se muestra
// el aviso con REINTENTAR en la Arena.
function f3dRealFail() {
  const r = f3dReal; if (!r) return;
  f3dPendingRetry = {opts:{kind:r.kind, p1Race:r.p1Race, p2Race:r.p2Race,
    p1Name:r.p1Name, p2Name:r.p2Name, p1Sub:r.p1Sub, p2Sub:r.p2Sub, p1Max:r.p1Max, p2Max:r.p2Max}, onReady:r.onReady};
  f3dReal = null;
  f3dShowRetry('La arena 3D no cargó. Revisa tu conexión y toca reintentar.');
}

// Carga la pareja REAL (solo si hay una batalla real pendiente).
// Sin batalla real no se carga nada: la entrada de prueba aparte
// se eliminó (Yordi 2026-12-05).
function f3dLoadRealPairIfNeeded() {
  const r = f3dReal; if (!r || r.ready || r.loading) return;
  r.loading = true;
  f3dPairLoading = true;
  f3dInfo('Cargando luchadores…');
  // Si los modelos no llegan en 60 s (datos lentos o corte), no
  // dejar la pantalla colgada en "Cargando…": aviso con REINTENTAR
  // (f3dRealFail). El guarda f3dReal===r evita tumbar una
  // batalla nueva si esta carga ya quedó vieja.
  const to = setTimeout(function () {
    if (!r.ready && f3dReal === r) f3dRealFail();
  }, 60000);
  // Rig nuevo ActionForge en TODOS los modos (Yordi 2026-12-12):
  // auto, táctico, duelo con entrada, coliseo y Libre. Si el GLB
  // nuevo falla, f3dLoadCharacter reintenta con el viejo.
  f3dLoadPair(f3dPair, function () {
    clearTimeout(to);
    f3dPairLoading = false;
    const d0 = F3D_CHARS[f3dPair[0]], d1 = F3D_CHARS[f3dPair[1]];
    if (!f3dCache[d0.id] || !f3dCache[d1.id]) { f3dRealFail(); return; }
    f3dSetFighters();
    r.ready = true;
    f3dShowRealUI();
    const cb = r.onReady; r.onReady = null;
    if (cb) cb();
  }, true);
}

// Botones de la vista 3D según la batalla real: SALTAR solo en
// automática; acciones tácticas solo en duelo (las enciende y
// apaga updateDuelButtons según la ronda); controles libres solo
// en combate libre (los maneja f3dFreeStart/f3dFreeStop).
function f3dShowRealUI() {
  const r = f3dReal; if (!r) return;
  // El 3D cargó bien: un aviso viejo de un intento anterior no
  // tiene nada que hacer aquí.
  const b = document.getElementById('f3d-retry-banner');
  if (b) b.classList.add('hidden');
  const skip = document.getElementById('f3-skip-btn');
  if (skip) skip.classList.toggle('hidden', !(r.kind === 'auto' || r.kind === 'demo'));
  const da = document.getElementById('f3-duel-actions');
  if (da) da.classList.toggle('hidden', r.kind !== 'duel');
  const fc = document.getElementById('f3-free-controls');
  if (fc) fc.classList.toggle('hidden', r.kind !== 'free');
  f3dInfo(r.kind === 'duel'
    ? 'Duelo táctico en 3D · Elige tu acción'
    : r.kind === 'demo'
    ? 'Pelea demo en 3D · ¡Que comience!'
    : r.kind === 'free'
    ? 'Combate libre · muévete y pega cuando quieras'
    : 'Pelea en 3D · El resultado lo decide el servidor');
  // Si la arena 3D falló antes de que la pareja estuviera lista,
  // el aviso de f3dLoadArena ya lo tapó este texto: que quede la
  // nota en la línea de estado (la pelea sigue en 3D, sin arena).
  if (f3dArenaFailed) {
    const st = document.getElementById('f3-status');
    if (st) st.textContent += ' · sin arena 3D';
  }
}

// Duración en ms de un clip a su velocidad de repetición
// (Punching 31f = 1.03 s → 0.37 s a 2.8x; Kicking 66f = 2.20 s
// → 0.79 s a 2.8x; Hit Reaction 14f → 0.19 s a 2.4x).
function f3dClipMs(f, clipName) {
  if (!f || !f.entry || !f.entry.clips) return 700;
  const c = f.entry.clips[clipName];
  if (!c) return 700;
  return (c.duration / (F3D_TS[clipName] || 1)) * 1000;
}

// Cuánto debe esperar el bucle de repetición antes de aplicar la
// siguiente entrada del log (ms). 0 = seguir al ritmo base del
// bucle (120 ms en 3D, 700 ms en 2D). En 2D (sin f3dReal) siempre 0.
// Si el atacante aún camina hacia el alcance, 250 ms para
// re-comprobar. Si hay un contacto pendiente (golpe en el aire o
// esperando a que el clip llegue al impacto), 250 ms: la siguiente
// entrada y el resultado esperan a que caiga. Si no, hasta
// contacto + 50 ms + 50 ms de respiro: el impacto se ve completo,
// pero la cola del clip no frena la pelea — el siguiente ataque
// arranca al caer el contacto y el aturdimiento lo impone la cola.
function f3dReplayDelay() {
  const r = f3dReal; if (!r || !r.ready || r.over) return 0;
  if (r.pendingQ && r.pendingQ.length) return 250;
  if ((r.contactsPending || 0) > 0) return 250;
  const left = r.animBusyUntil - performance.now();
  return left > 0 ? Math.min(2000, left + 50) : 0;
}

// Destello sobre la arena 3D: 'hit' (amarillo, impacto) o 'ability'
// (morado, habilidad). Mismo patrón que stageAnim: se quita y se
// vuelve a poner la clase para reiniciar la animación.
function f3dFlash(kind) {
  if (ccLightMode) return; // modo ligero: sin destellos de impacto
  const el = document.getElementById('f3-impact'); if (!el) return;
  const on = kind === 'hit' ? 'f3d-flash-hit-on' : 'stage-flash-on';
  el.classList.remove('stage-flash-on', 'f3d-flash-hit-on');
  void el.offsetWidth;
  if (kind === 'hit') el.classList.add('f3d-flash-hit'); else el.classList.remove('f3d-flash-hit');
  el.classList.add(on);
  setTimeout(function () { el.classList.remove(on); }, kind === 'hit' ? 400 : 950);
}


// ===== Efectos VFX de combate (Yordi 2026-12-28: «Vamos con los
// efectos») — primera tanda, procedural propio en Three.js, sin
// texturas pesadas: arco de golpe (slash) + chispas de impacto +
// aura/estela de color por raza en habilidad y definitiva.
// Ligero para Galaxy A05: objetos en pool reutilizados, sin crear
// geometrias por golpe; en modo ligero, mitad de particulas.
const CC_VFX_RACE_COLOR = { enano:0xff8c42, draconido:0xff3b30, tiefling:0xb04dff, tabaxi:0xffd23f, minotauro:0xc97b3f, mediano:0x7ee06b, gnomo:0x38e1ff, lagarto:0x3fd97e, forjado:0xffa726, ciborg:0x29b6f6, humano:0xffe082, elfo:0x69f0ae, orco:0x9ccc3c, goblin:0xd4e157, alienigena:0x64ffda };
let ccVfxPool = null;
function ccVfxColor(f) {
  const id = f && f.def && f.def.id;
  return CC_VFX_RACE_COLOR[id] || 0xffd23f;
}
function ccVfxInit() {
  if (ccVfxPool || typeof THREE === 'undefined' || !f3dScene) return ccVfxPool;
  const slashGeo = new THREE.RingGeometry(0.55, 1.0, 24, 1, 0, Math.PI * 0.85);
  const ringGeo = new THREE.RingGeometry(0.42, 0.55, 32);
  const auraGeo = new THREE.CylinderGeometry(0.55, 0.72, 1.9, 20, 1, true);
  function mat(color, op) {
    return new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  }
  const pool = { slashes: [], sparks: [], auras: [], rings: [] };
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(slashGeo, mat(0xffffff, 0));
    m.visible = false; m.renderOrder = 20; f3dScene.add(m);
    pool.slashes.push({ mesh: m, t: 0, dur: 0.22, spin: 0 });
  }
  for (let i = 0; i < 8; i++) {
    const N = 48;
    const pos = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color: 0xffd23f, size: 0.055, transparent: true,
      opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const pts = new THREE.Points(geo, pm);
    pts.visible = false; pts.renderOrder = 21; pts.frustumCulled = false;
    f3dScene.add(pts);
    pool.sparks.push({ pts: pts, pos: pos, vel: new Float32Array(N * 3), n: 0, t: 0, dur: 0.45, grav: -3.2 });
  }
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(auraGeo, mat(0xffffff, 0));
    m.visible = false; m.renderOrder = 19; f3dScene.add(m);
    pool.auras.push({ mesh: m, t: 0, dur: 1.2, fighter: null, big: false, trailT: 0 });
  }
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(ringGeo, mat(0xffffff, 0));
    m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 19;
    f3dScene.add(m);
    pool.rings.push({ mesh: m, t: 0, dur: 0.5 });
  }
  ccVfxPool = pool;
  return pool;
}
function ccVfxNext(list) {
  for (let i = 0; i < list.length; i++) if (list[i].t <= 0) return list[i];
  return list[0];
}
function ccVfxSparks(x, y, z, color, count, speed, up) {
  const pool = ccVfxInit(); if (!pool) return;
  const sp = ccVfxNext(pool.sparks);
  const n = Math.min(48, Math.max(6, Math.round(count * CC_REND[ccNivelRend].particulas)));
  sp.n = n; sp.t = sp.dur = up ? 0.8 : 0.45; sp.grav = up ? 1.6 : -3.2;
  sp.pts.material.color.setHex(color);
  sp.pts.material.size = up ? 0.045 : 0.055;
  for (let i = 0; i < n; i++) {
    sp.pos[i * 3] = x; sp.pos[i * 3 + 1] = y; sp.pos[i * 3 + 2] = z;
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    sp.vel[i * 3] = Math.cos(a) * v;
    sp.vel[i * 3 + 1] = (up ? 0.7 + Math.random() * 0.9 : (Math.random() - 0.25) * 1.4) * speed * 0.55;
    sp.vel[i * 3 + 2] = Math.sin(a) * v * 0.45;
  }
  sp.pts.geometry.setDrawRange(0, n);
  sp.pts.geometry.attributes.position.needsUpdate = true;
  sp.pts.visible = true;
}
// Impacto: arco orientado segun el golpe + chispas en el defensor.
// Gancho/patada girando/critico = arco y chispas mas grandes (ahi
// tambien cae por combo). Color: el de la raza del atacante.
function ccVfxImpact(att, def, kind, crit) { return; // ccSinEfectosCuerpo (Yordi 2026-12-29 10:37): sin chispas ni arco en golpes
  const pool = ccVfxInit(); if (!pool || !def) return;
  const big = crit || kind === 'Gancho' || kind === 'PatadaGirando' || kind === 'Uppercut';
  const kick = kind && (kind.indexOf('Patada') === 0 || kind === 'Kicking' || kind === 'KickRight');
  const sc = def.scale || 1;
  const x = def.x, z = (def.z || 0) + 0.25;
  const y = (kick ? 0.85 : 1.25) * sc;
  const dir = att && att.x > def.x ? -1 : 1;
  const sl = ccVfxNext(pool.slashes);
  sl.t = sl.dur = big ? 0.3 : 0.22;
  sl.spin = (kind === 'PatadaGirando' ? 9 : kind === 'Gancho' ? -7 : 5) * dir;
  sl.mesh.material.color.setHex(ccVfxColor(att));
  sl.mesh.position.set(x, y, z);
  sl.mesh.rotation.set(0, 0, kind === 'Gancho' ? -0.9 * dir : kick ? 0.5 * dir : -0.25 * dir);
  const s0 = (big ? 1.25 : 0.85) * sc;
  sl.mesh.scale.set(s0 * dir, s0, 1);
  sl.mesh.visible = true;
  ccVfxSparks(x, y, z, big ? 0xffffff : ccVfxColor(att), big ? 44 : 24, big ? 2.6 : 1.7, false);
}
// Aura de habilidad/definitiva: cilindro de luz del color de la
// raza + anillo en los pies + chispas que suben; deja estela de
// anillos al moverse. Definitiva (big) = mas grande y duradera.
function ccVfxAura(f, big) { return; // ccSinEfectosCuerpo: sin aura/anillos/columna de luz en el cuerpo; solo efectos de habilidad/definitiva (clip/alce)
  const pool = ccVfxInit(); if (!pool || !f) return;
  const au = ccVfxNext(pool.auras);
  au.t = au.dur = big ? 1.8 : 1.1;
  au.fighter = f; au.big = !!big; au.trailT = 0;
  au.mesh.material.color.setHex(ccVfxColor(f));
  au.mesh.visible = true;
  // ccAlceAcordeLimpio: expiracion por reloj real; con render lento
  // el dt capado dejaba el cilindro del aura como resto visible.
  au._ccToken = (au._ccToken || 0) + 1;
  const ccAuraRef = au, ccAuraDur = au.dur, ccAuraToken = au._ccToken;
  setTimeout(function () {
    if (ccAuraRef._ccToken === ccAuraToken) { ccAuraRef.t = 0; ccAuraRef.mesh.visible = false; ccAuraRef.mesh.material.opacity = 0; ccAuraRef.fighter = null; }
  }, ccAuraDur * 1000);
  ccVfxSparks(f.x, 0.25, (f.z || 0) + 0.15, ccVfxColor(f), big ? 44 : 28, 0.9, true);
}
function ccVfxRing(x, z, color, scale) { return; // ccSinEfectosCuerpo: sin anillos
  const pool = ccVfxInit(); if (!pool) return;
  const r = ccVfxNext(pool.rings);
  r.t = r.dur = 0.5;
  r.mesh.material.color.setHex(color);
  r.mesh.position.set(x, 0.04, z);
  r.mesh.scale.setScalar(scale || 1);
  r.mesh.visible = true;
}
// Definitiva Elfo alce (Yordi 2026-12-29: «Haz uno con cada uno»):
// dos versiones del efecto en atlas WebP de cuadros de video
// (Flow 192 cuadros, Ronin 240 cuadros), alternando en cada uso
// para comparar. Fondo negro + mezcla aditiva = transparencia.
// Carga perezosa: el atlas solo se descarga al usar la definitiva.
const CC_ALCE_VERSIONES = [
  { nombre: 'Flow',  url: 'assets-3d/vfx/elfo-alce-flow-alfa.webp',  cols: 8, rows: 6, frames: 44, dur: 3.6, impacto: 0.80, ratio: 122 / 172, cuadroClaro: 16, centroX: 0.50, inicio: 0, fin: 44 }, // ccAlceAlfaReal atlas transparente recortado al animal, // ccAlceLimpio: solo galope limpio, sin formacion llama ni explosion
  { nombre: 'Ronin', url: 'assets-3d/vfx/elfo-alce-ronin-alfa.webp', cols: 8, rows: 5, frames: 40, dur: 4.2, impacto: 0.60, ratio: 158 / 232, cuadroClaro: 8, centroX: 0.50, inicio: 0, fin: 40 } // ccAlceAlfaReal // ccAlceLimpio
];
let ccAlceTurno = 0;
let ccAlceActivo = null;
const ccAlceTex = {};
function ccPrecargarAlce() {
  if (typeof THREE === 'undefined') return;
  CC_ALCE_VERSIONES.forEach(function (v) {
    if (!ccAlceTex[v.nombre]) {
      const tex = new THREE.TextureLoader().load(v.url);
      tex.colorSpace = THREE.SRGBColorSpace;
      ccAlceTex[v.nombre] = tex;
    }
  });
} // ccBotonDefinitivaGarantizada
function ccAlceUlt(att, def, onImpact) {
  if (typeof THREE === 'undefined' || !f3dScene || !att || !def) return null;
  const v = CC_ALCE_VERSIONES[ccAlceTurno % 2];
  ccAlceTurno++;
  if (!ccAlceTex[v.nombre]) {
    const tex = new THREE.TextureLoader().load(v.url);
    tex.colorSpace = THREE.SRGBColorSpace;
    ccAlceTex[v.nombre] = tex;
  }
  const tex = ccAlceTex[v.nombre];
  // ccAlceUnCuadro: ShaderMaterial NO aplica tex.repeat/tex.offset
  // (eso solo lo hacen los materiales internos de Three). Sin pasar
  // el recorte por uniforms, el shader muestreaba el atlas entero
  // 0..1 y salia el mosaico de siluetas diminutas (navegador
  // 2026-12-29). El recorte de UN cuadro va en uOffset/uRepeat.
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
  // ccAlceSilueta: el atlas trae escena oscura de fondo, no negro
  // puro; con mezcla aditiva y plano gigante se veia masa/rectangulo
  // verde pixelado tapando al rival (navegador 2026-12-29). Shader
  // propio: alfa solo donde hay color saturado/verde del alce, fondo
  // de la escena fuera, bordes del cuadro desvanecidos.
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; // ccAlceUnCuadro: sin mipmaps no sangra el cuadro vecino
  // ccAlceAlfaReal: atlas WebP con alfa real recortado al animal;
  // material basico sin shader de silueta (ese deformaba/estiraba).
  tex.repeat.set(1 / v.cols, 1 / v.rows);
  tex.offset.set(0, 1 - 1 / v.rows); // se ajusta abajo en prueba
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.03,
    depthWrite: false, depthTest: false, side: THREE.DoubleSide }); // ccAlceAlfaReal
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  const dir = def.x >= att.x ? 1 : -1;
  const ccEsPruebaAlce = (typeof ccEsPruebaDefinitiva === 'function' && ccEsPruebaDefinitiva());
  // Tamano acorde a los luchadores (~1,2 m): el alce ocupa parte del
  // cuadro del atlas, plano de 2,7 m de ancho lo deja legible sin
  // tapar al rival ni la arena (antes 4,6 m al frente = masa verde).
  // ccAlceVisible: el alce ocupa solo parte del cuadro del atlas;
  // plano 2,4-3,0 m lo dejaba pequeno (solo cuernos en capturas).
  // Prueba 4,4 m y normal 3,6-4,0 m, al frente z+0,55.
  const ancho = ccEsPruebaAlce ? 1.85 : 1.75; // ccAlceAcordeLimpio: alto ~1,31/1,24 m Flow, algo mayor que luchadores ~1,2 m, no gigante
  mesh.scale.set(ancho * dir, ancho * v.ratio, 1);
  if (ccEsPruebaAlce) { const ccFr0 = v.cuadroClaro || 0; tex.offset.set((ccFr0 % v.cols) / v.cols, 1 - (Math.floor(ccFr0 / v.cols) + 1) / v.rows); } // ccAlceAcordeLimpio: primer render ya en galope claro detenido
  // ccAlceVisible: en Flow el alce ocupa la mitad izquierda del
  // cuadro (centroX 0,27); desplazar el plano para centrar el
  // ANIMAL entre luchadores, no el cuadro vacio.
  mesh.position.set((att.x + def.x) / 2, ancho * v.ratio / 2, Math.max(att.z || 0, def.z || 0) + 0.35); // ccAlceAlfaReal: centrado, pies en suelo
  mesh.renderOrder = 30; // ccAlceVisible
  f3dScene.add(mesh);
  if (ccAlceActivo) { ccAlceLimpiar(ccAlceActivo); } // ccAlceAcordeLimpio: sin restos del anterior
  // En ?prueba=definitiva el alce va lento (x3.5, ~13-15 s) para
  // poder capturarlo/grabarlo; en juego normal dura lo de siempre.
  const ccDurAlce = v.dur * (ccEsPruebaAlce ? 3.5 : 1); // ccAlcePruebaLento
  // ccAlceVisible: reloj REAL, no dt capado a 0,05 en ccVfxUpdate.
  // Con render lento el dt capado dejaba el alce en cuadros de carga
  // (cuernos/arco) cuando el impacto por reloj ya habia caido.
  // En prueba: llega al cuadro claro de galope y se DETIENE 6 s
  // antes del impacto para poder capturarlo/grabarlo.
  const ccHoldAlce = ccEsPruebaAlce ? 6 : 0; // ccAlceDetenidoPrueba
  const ccKClaro = ((v.cuadroClaro || 0) - (v.inicio || 0)) / Math.max(1, (v.fin || v.frames) - (v.inicio || 0)); // ccAlceLimpio
  ccAlceActivo = { mesh: mesh, tex: tex, mat: mat, v: v, dur: ccDurAlce, t: 0, impactoHecho: false, onImpact: onImpact || null,
    inicio: (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(),
    hold: ccHoldAlce, kClaro: ccKClaro, prueba: ccEsPruebaAlce }; // ccAlceVisible
  // Respaldo por reloj: aunque el render vaya lento, el impacto y
  // el dano caen igual (ccBotonDefinitivaGarantizada).
  const ccActivoRef = ccAlceActivo;
  setTimeout(function () {
    if (ccAlceActivo === ccActivoRef && !ccActivoRef.impactoHecho) {
      ccActivoRef.impactoHecho = true;
      if (ccActivoRef.onImpact) ccActivoRef.onImpact();
    }
  }, (ccEsPruebaAlce ? (ccHoldAlce + Math.max(0, v.impacto - ccKClaro) / Math.max(0.01, 1 - ccKClaro) * 2.5) : ccDurAlce * v.impacto) * 1000); // ccAlceAcordeLimpio: impacto tras detencion 6 s desde el inicio
  // ccAlceAcordeLimpio: limpieza garantizada por reloj aunque el
  // render/batalla se detenga (antes quedaba resto de cornamenta).
  setTimeout(function () {
    if (ccAlceActivo === ccActivoRef) { ccAlceLimpiar(ccActivoRef); ccAlceActivo = null; }
  }, (ccEsPruebaAlce ? (ccHoldAlce + 2.5) : ccDurAlce) * 1000 + 100);
  return v.nombre;
}
function ccAlceLimpiar(a) { // ccAlceAcordeLimpio
  if (!a || !a.mesh) return;
  a.mesh.visible = false;
  if (typeof f3dScene !== 'undefined' && f3dScene) f3dScene.remove(a.mesh);
  if (a.mesh.geometry) a.mesh.geometry.dispose();
  if (a.mesh.material) a.mesh.material.dispose();
}
function ccAlceUpdate(dt) {
  const a = ccAlceActivo;
  if (!a) return;
  // ccAlceVisible: avance por reloj real desde inicio (dt solo
  // respaldo si no hay inicio); el cap 0,05 de ccVfxUpdate ya no
  // atrasa el cuadro respecto al impacto por reloj.
  const ahora = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  let transcurrido = a.inicio ? (ahora - a.inicio) / 1000 : (a.t += dt);
  a.t = transcurrido;
  // ccAlceDetenidoPrueba: en prueba, al llegar al cuadro claro de
  // galope se congela hold segundos y luego sigue hasta impacto.
  // ccAlceLimpio: en prueba llega al galope claro en 2,2 s, se
  // DETIENE 6 s de reloj visible y termina en 2,5 s. Antes tardaba
  // 7,9 s en llegar al cuadro claro y la captura lo perdia.
  let k;
  if (a.prueba && a.hold > 0) {
    // ccAlceAcordeLimpio: detenido limpio 6 s reales desde el
    // primer render en el cuadro claro, luego termina en 2,5 s.
    if (transcurrido < a.hold) k = a.kClaro;
    else k = a.kClaro + (1 - a.kClaro) * ((transcurrido - a.hold) / 2.5);
  } else {
    k = transcurrido / (a.dur || a.v.dur);
  }
  if (k >= 1) { ccAlceLimpiar(a); ccAlceActivo = null; return; } // ccAlceAcordeLimpio
  const fr = Math.min((a.v.fin || a.v.frames) - 1, (a.v.inicio || 0) + Math.floor(k * Math.max(1, (a.v.fin || a.v.frames) - (a.v.inicio || 0)))); // ccAlceLimpio: solo rango galope
  const col = fr % a.v.cols, row = Math.floor(fr / a.v.cols);
  a.tex.offset.set(col / a.v.cols, 1 - (row + 1) / a.v.rows); // ccAlceAlfaReal un cuadro
  if (!a.impactoHecho && k >= a.v.impacto) {
    a.impactoHecho = true;
    if (a.onImpact) a.onImpact();
  }
}
function ccVfxUpdate(dt) {
  if (dt > 0) ccAlceUpdate(Math.min(dt, 0.05));
  const pool = ccVfxPool; if (!pool || !(dt > 0)) return;
  dt = Math.min(dt, 0.05);
  pool.slashes.forEach(function (sl) {
    if (sl.t <= 0) return;
    sl.t -= dt;
    if (sl.t <= 0) { sl.mesh.visible = false; sl.mesh.material.opacity = 0; return; }
    const k = sl.t / sl.dur;
    sl.mesh.material.opacity = 0.9 * k;
    sl.mesh.rotation.z += sl.spin * dt;
    const g = 1 + (1 - k) * 0.55;
    sl.mesh.scale.y = Math.abs(sl.mesh.scale.y) / (sl._g || 1) * g;
    sl.mesh.scale.x = Math.sign(sl.mesh.scale.x || 1) * Math.abs(sl.mesh.scale.y);
    sl._g = g;
  });
  pool.sparks.forEach(function (sp) {
    if (sp.t <= 0) return;
    sp.t -= dt;
    if (sp.t <= 0) { sp.pts.visible = false; sp.pts.material.opacity = 0; return; }
    sp.pts.material.opacity = Math.min(1, sp.t / sp.dur * 1.6);
    for (let i = 0; i < sp.n; i++) {
      sp.vel[i * 3 + 1] += sp.grav * dt;
      sp.pos[i * 3] += sp.vel[i * 3] * dt;
      sp.pos[i * 3 + 1] = Math.max(0.03, sp.pos[i * 3 + 1] + sp.vel[i * 3 + 1] * dt);
      sp.pos[i * 3 + 2] += sp.vel[i * 3 + 2] * dt;
    }
    sp.pts.geometry.attributes.position.needsUpdate = true;
  });
  pool.auras.forEach(function (au) {
    if (au.t <= 0) return;
    au.t -= dt;
    if (au.t <= 0 || !au.fighter) { au.mesh.visible = false; au.mesh.material.opacity = 0; au.fighter = null; return; }
    const f = au.fighter, sc = f.scale || 1;
    const k = au.t / au.dur;
    const pulse = 1 + Math.sin(performance.now() / 90) * 0.08;
    au.mesh.position.set(f.x, 0.95 * sc, f.z || 0);
    au.mesh.scale.set(sc * pulse * (au.big ? 1.35 : 1), sc, sc * pulse * (au.big ? 1.35 : 1));
    au.mesh.rotation.y += dt * (au.big ? 5 : 3);
    au.mesh.material.opacity = (au.big ? 0.34 : 0.24) * Math.min(1, k * 2.5);
    au.trailT -= dt;
    if (au.trailT <= 0) { au.trailT = 0.09; ccVfxRing(f.x, f.z || 0, ccVfxColor(f), sc * (au.big ? 1.5 : 1.1)); }
  });
  pool.rings.forEach(function (r) {
    if (r.t <= 0) return;
    r.t -= dt;
    if (r.t <= 0) { r.mesh.visible = false; r.mesh.material.opacity = 0; return; }
    const k = r.t / r.dur;
    r.mesh.material.opacity = 0.55 * k;
    r.mesh.scale.multiplyScalar(1 + dt * 1.8);
  });
}

// Número de daño flotando en 3D, del lado del luchador que lo recibe
// (slot 0 a la izquierda, 1 a la derecha). Reusa .dmg-num y sus
// colores de la escena 2D.
function f3dFloat(slot, text, cls) {
  const layer = document.getElementById('f3-floats'); if (!layer) return;
  const s = document.createElement('span');
  s.className = 'dmg-num ' + cls; s.textContent = text;
  s.style.left = slot === 0 ? '25%' : '75%';
  layer.appendChild(s);
  setTimeout(function () { s.remove(); }, 1420);
}

// El golpe LLEGA: aquí baja la vida, reacciona el que recibe y, si
// la foto marca KO, cae. Solo vale si su foto sigue siendo la más
// nueva (un SALTAR ya aplicó fotos posteriores: entonces no hace
// nada, para no pisar el KO que f3dEndReal ya mostró). El contacto
// aplica SOLO los cambios de vida de SU entrada (ver
// f3dApplyServerEntry): la barra del atacante nunca baja en su
// propio golpe, salvo el reflejo, que se ve aparte.

// ccHitboxes20261229 (Yordi 18:05): cajas/esferas de colision REALES.
// Hitbox = esfera en la mano/pie que mas se extiende hacia el rival
// durante la ventana activa del golpe; hurtbox = capsulas torso
// (pelvis->pecho), cabeza y piernas (pelvis->suelo) del defensor,
// radios por escala/raza. Dano/reaccion SOLO si intersectan de
// verdad; si no, golpe al aire (whiff) sin dano ni reaccion, una
// sola resolucion por golpe. Sin dano por distancia ni temporizador:
// el temporizador de seguridad solo RESUELVE mirando la hitbox.
const CC_HIT_KICK = { Kicking:1, KickRight:1, PatadaLado:1, PatadaFrente:1, PatadaCircular:1, PatadaGirando:1 };
function ccHuesosHit(entry) {
  if (!entry || !entry.root) return null;
  if (entry.ccHitBones) return entry.ccHitBones;
  const B = function (names) { return (typeof ccFindBone === 'function') ? ccFindBone(entry.root, names) : null; };
  const hb = {
    handL: B(['hand_l','LeftHand']), handR: B(['hand_r','RightHand']),
    footL: B(['foot_l','LeftFoot']), footR: B(['foot_r','RightFoot']),
    head: B(['head','Head']), chest: B(['spine_03','spine_02','Chest','chest','Spine2','Spine1']),
    pelvis: B(['pelvis','Hips','hips']),
  };
  entry.ccHitBones = hb;
  return hb;
}
const ccHitV = { a:null, b:null, c:null, d:null };
function ccSegDist2(px,py,pz, ax,ay,az, bx,by,bz) {
  const abx=bx-ax, aby=by-ay, abz=bz-az;
  const den=abx*abx+aby*aby+abz*abz || 1e-9;
  let t=((px-ax)*abx+(py-ay)*aby+(pz-az)*abz)/den; t=t<0?0:(t>1?1:t);
  const dx=px-(ax+abx*t), dy=py-(ay+aby*t), dz=pz-(az+abz*t);
  return dx*dx+dy*dy+dz*dz;
}
// ccHitboxes3-20261229 (Yordi 18:29): elipsoide justo, estrecho en
// lateral z, con alcance frontal y tolerancia vertical conservados.
function ccSegElipsoide(px,py,pz, ax,ay,az, bx,by,bz, rx,ry,rz) {
  const abx=bx-ax, aby=by-ay, abz=bz-az;
  const den=abx*abx+aby*aby+abz*abz || 1e-9;
  let t=((px-ax)*abx+(py-ay)*aby+(pz-az)*abz)/den; t=t<0?0:(t>1?1:t);
  const dx=(px-(ax+abx*t))/rx, dy=(py-(ay+aby*t))/ry, dz=(pz-(az+abz*t))/rz;
  return dx*dx+dy*dy+dz*dz <= 1;
}
// true si la extremidad activa toca el cuerpo del defensor.
// factor>1 expande hurtbox (solo para declarar ESQUIVADO sin dano).
function ccHitboxToca(att, def, kind, factor) {
  try {
    if (!att || !def || !att.entry || !def.entry) return false;
    if (typeof THREE === 'undefined') return false;
    if (!ccHitV.a) { ccHitV.a=new THREE.Vector3(); ccHitV.b=new THREE.Vector3(); ccHitV.c=new THREE.Vector3(); ccHitV.d=new THREE.Vector3(); }
    const ha=ccHuesosHit(att.entry), hd=ccHuesosHit(def.entry);
    if (!ha || !hd) return false;
    att.entry.root.updateMatrixWorld(true); def.entry.root.updateMatrixWorld(true);
    const kick=!!CC_HIT_KICK[kind];
    const limbs=kick?[ha.footL,ha.footR]:[ha.handL,ha.handR];
    // Extremidad que mas se extiende hacia el defensor (la que golpea).
    let best=null, bestProj=-1e9;
    const dir=(def.x-att.x)>=0?1:-1;
    for (let i=0;i<limbs.length;i++) { const b=limbs[i]; if(!b) continue;
      b.getWorldPosition(ccHitV.a);
      // Punta: hijo del hueso (dedos/punta pie) si va mas lejos.
      if (b.children && b.children[0] && b.children[0].isBone) { b.children[0].getWorldPosition(ccHitV.b);
        if ((ccHitV.b.x-att.x)*dir>(ccHitV.a.x-att.x)*dir) ccHitV.a.copy(ccHitV.b); }
      const proj=(ccHitV.a.x-def.x)*dir; // mayor = mas metida hacia el rival
      if (proj>bestProj) { bestProj=proj; best={x:ccHitV.a.x,y:ccHitV.a.y,z:ccHitV.a.z}; }
    }
    if (!best) return false;
    const as=att.scale||1, ds=def.scale||1, fx=factor||1;
    // Radios por eje: frontal x conserva alcance, vertical y conserva
    // tolerancia, lateral z queda apenas sobre el original (justa).
    const hitX=(kick?0.17:0.14)*as, hitY=(kick?0.20:0.17)*as, hitZ=(kick?0.14:0.12)*as;
    best.x += dir*(kick?0.20:0.06)*as; // extension frontal: patada Mediano llega
    const pos=function(bone,fbx,fby,fbz){ if(bone){bone.getWorldPosition(ccHitV.c);return{x:ccHitV.c.x,y:ccHitV.c.y,z:ccHitV.c.z};} return{x:fbx,y:fby,z:fbz}; };
    const pelvis=pos(hd.pelvis,def.x,0.95*ds,def.z||0);
    const chest=pos(hd.chest,def.x,1.35*ds,def.z||0);
    const head=pos(hd.head,def.x,1.72*ds,def.z||0);
    const suelo={x:pelvis.x,y:0.12*ds,z:pelvis.z};
    const caps=[ // [A,B,radioX,radioY,radioZ]
      [pelvis,chest,0.26*ds,0.27*ds,0.25*ds],   // torso justo
      [chest,{x:head.x,y:head.y+0.38*ds,z:head.z},0.21*ds,0.24*ds,0.19*ds], // cabeza + tolerancia vertical
      [pelvis,suelo,0.24*ds,0.24*ds,0.22*ds],   // piernas justas
    ];
    for (let i=0;i<caps.length;i++) {
      const A=caps[i][0], Bp=caps[i][1];
      if (ccSegElipsoide(best.x,best.y,best.z,A.x,A.y,A.z,Bp.x,Bp.y,Bp.z,
        hitX+caps[i][2]*fx, hitY+caps[i][3]*fx, hitZ+caps[i][4]*fx)) return true;
    }
    return false;
  } catch (e) { return false; }
}
window.ccHitboxToca = ccHitboxToca; // ccHitboxes20261229 verificable

function f3dApplyContact(ctx) {
  const r = f3dReal; if (!r || !ctx || ctx.seq <= r.hpSeq) return;
  ctx.applyChanges();
  const def = ctx.def, att = ctx.att;
  if (def && !ctx.blocked && !ctx.dodged && typeof ccCheckMareado === 'function') ccCheckMareado(def);
  if (att && ctx.reflected && typeof ccCheckMareado === 'function') ccCheckMareado(att);
  if (ctx.dodged) {
    // El golpe llega cuando el defensor está en plena voltereta:
    // se esquiva. Sin daño, sin aturdimiento, sin retroceso ni
    // sacudida (como el bloqueo, pero con su propio texto).
    f3dInfo(ctx.text);
    f3dFloat(def ? def.slot : 1, '🌀 ESQUIVADO', 'dmg-block');
    return;
  }
  if (ctx.blocked) {
    // El puño llega a la guardia: el texto y el flotante caen AHORA,
    // en el contacto, no al procesar la entrada (antes salían antes
    // de que el puño llegara). Sin daño, sin aturdimiento, sin
    // retroceso ni sacudida: el defensor ya subió la guardia y aquí
    // se refresca la pose en el momento del impacto.
    f3dInfo(ctx.text);
    f3dFloat(def ? def.slot : 1, '🛡 BLOQUEADO', 'dmg-block');
    if (def && !def.ko && !def.dead) f3dPlayClip(def, 'Blocking');
    return;
  }
  f3dInfo(ctx.text);
  // Colisión visible: el impacto SE VE y SE SIENTE — hitstop breve
  // (congela a ambos), sacudida de cámara, retroceso del que recibe
  // (hitstun + velocidad de knockback, que f3dStepF frena con
  // fricción), destello en el punto de contacto y número flotante.
  // Antes hitstop/hitstun/kb estaban en F3D_ATK pero nadie los usaba:
  // el puño atravesaba al rival sin que nada marcara el impacto.
  const spec = F3D_ATK[ctx.kind] || F3D_ATK.Punching;
  // En Libre el puño congela menos (30 ms, no 70 ms): a ~6 puños/s, 70 ms de congelado por golpe es casi la mitad del ciclo y el puño se ve trabado. La repetición y las patadas siguen a 70/100 ms.
  const isFreePunch = r && r.kind === 'free' && (ctx.kind === 'CrossFlow' || ctx.kind === 'CrossFlowLeft' || ctx.kind === 'Uppercut');
  f3dHitstopT = isFreePunch ? 30 : spec.hitstop;
  f3dShakeT = 130;
  const ccMareadoHold = !!(def && def.ccMareadoUntil && performance.now() < def.ccMareadoUntil);
  if (def && !def.ko && !def.dead) {
    def.hitstunT = Math.max(def.hitstunT || 0, spec.hitstun); // ccComboCaidaC20261229: no pisar hitstun largo de CaidaC/Mareado
    const dir = (def.x - (att ? att.x : 0)) >= 0 ? 1 : -1;
    // Con guardia (el servidor mando guarded:true: daño a la mitad):
    // el retroceso es la mitad; el aturdimiento es el mismo y lo
    // impone la cola (el golpe en espera no sale mientras dura),
    // no el ritmo de la repetición (ver f3dFireAttack).
    def.vx = dir * spec.kb * (ctx.guarded ? 0.5 : 1);
  }
  f3dFlash('hit');
  // Efectos de puño/patada quitados por orden de Yordi 2026-12-29.
  if (ctx.dmg) f3dFloat(def ? def.slot : 1, (ctx.crit ? '💥 CRÍTICO −' : '−') + Math.round(ctx.dmg).toLocaleString() + ' HP', ctx.crit ? 'dmg-crit' : 'dmg-normal');
  if (ctx.reflected) {
    // El reflejo duele al ATACANTE y se ve sobre él, no sobre el
    // defensor: si el reflejo mata, el que cae es el atacante y el
    // cartel lo dice (ver f3dApplyKO).
    f3dFloat(att ? att.slot : 0, '−' + Math.round(ctx.reflected).toLocaleString() + ' HP · REFLEJO', 'dmg-reflect');
    if (att && !att.ko && !att.dead && ctx.koSlot !== (att ? att.slot : -1)) f3dPlayClip(att, 'Hit Reaction');
  }
  if (ctx.koSlot === -1) {
    f3dApplyKO(r, -1, false);
  } else if (ctx.koSlot != null && ctx.koSlot >= 0) {
    f3dApplyKO(r, ctx.koSlot, ctx.reflectKill);
  } else if (def && !def.ko && !def.dead && !ccMareadoHold && def.state !== 'CaidaC' && def.state !== 'Levantarse' && def.state !== 'Mareado') { // ccComboCaidaC20261229: Hit Reaction no pisa la caida del combo
    // Con guardia (el servidor mando guarded:true, daño a la mitad):
    // el defensor BLOQUEA en vez de tambalearse. En Mareado no se
    // pisa su animación (antes Hit Reaction la tapaba al instante).
    f3dPlayClip(def, ctx.guarded ? 'Blocking' : 'Hit Reaction');
  }
}

// Caída del KO (2026-12-14): Fall (cae de espaldas y queda
// tumbado, GLB -min-v3) si el luchador trae el clip; sin clip
// (GLB viejo de respaldo) Death, como antes.
function f3dPlayKOClip(f) {
  if (!f) return;
  const has = f.entry && f.entry.clips && f.entry.clips.Fall;
  f3dPlayClip(f, has ? 'Fall' : 'Death');
}
// Victoria (2026-12-14): el ganador celebra (salto con los brazos
// arriba, 1.6 s) una sola vez por pelea; al terminar el clip el
// mezclador lo devuelve a Idle (F3D_ONESHOT). Sin clip, Idle.
function f3dPlayVictory(f) {
  if (!f || f.dead || f.ko || f.victoryPlayed) return;
  f.victoryPlayed = true;
  const has = f.entry && f.entry.clips && f.entry.clips.Victory;
  f3dPlayClip(f, has ? 'Victory' : 'Idle');
}

// KO por vida a 0: cae el perdedor. `loserSlot` es el que recibió el
// golpe mortal (lo decide el contacto, no un escaneo de la vida: el
// que muere es el defensor de esa entrada, o el atacante si lo mató
// el reflejo). Sin loserSlot se usa el escaneo de antes como respaldo.
// El cartel del ganador final lo pone f3dEndReal con el resultado del servidor.
function f3dApplyKO(r, loserSlot, byReflect) {
  const a = f3dFighters[0], d = f3dFighters[1];
  if (!a || !d) return;
  r.over = true;
  if (loserSlot === -1 || (a.hp <= 0 && d.hp <= 0)) {
    f3dPlayKOClip(a); a.ko = true;
    f3dPlayKOClip(d); d.ko = true;
    f3dInfo('¡Doble KO! Empate');
    f3dShowKOBanner('¡Doble KO! Empate');
  } else {
    const loser = loserSlot === 0 ? a : loserSlot === 1 ? d : (a.hp <= 0 ? a : d);
    const winner = loser === a ? d : a;
    const winnerName = loser === a ? r.p2Name : r.p1Name;
    loser.ko = true;
    f3dPlayKOClip(loser);
    // El ganador NO se corta aquí: acaba de dar el golpe mortal y
    // cortarlo es lo que hacía invisible el KO (el puño o el pie
    // se recogían en el instante del impacto). Su clip termina
    // solo y a los ~0.8 s celebra con Victory. El guarda
    // f3dReal===r evita tocar la entrada compartida si ya empezó
    // otra batalla con la misma raza.
    if (!winner.dead) {
      const wr = r, wf = winner;
      setTimeout(function () { if (f3dReal === wr) f3dPlayVictory(wf); }, 800);
    }
    const msg = '¡KO! Gana: ' + winnerName + ' 🏆' + (byReflect ? ' · ¡por reflejo!' : '');
    f3dInfo(msg);
    f3dShowKOBanner(msg);
  }
}

// Refleja UNA entrada del log del servidor en la arena 3D.
// Solo visual: la vida, el daño y el ganador los manda el servidor
// (applyServerBattleEntry ya aplicó los números a serverBattle;
// aquí solo se copian a las barras 3D y se anima el golpe).
// withStage=false (SALTAR): solo números, sin animar.
// UNA sola fuente de verdad: cada entrada es UNA acción visible y
// lleva sus PROPIOS cambios de vida — a qué luchador y a cuánto —
// calculados de los números que applyServerBattleEntry / battleAtk
// ya aplicaron. Antes la "foto" era la vida acumulada de AMBOS: si
// el contacto de una entrada se perdía (un golpe en espera sustituía
// al anterior), el contacto siguiente bajaba las DOS barras a la vez
// y la del atacante caía en su propio puñetazo — el que moría parecía
// morir por su propio golpe. Ahora cada contacto aplica solo los
// cambios de SU entrada, y el que muere es el defensor de esa
// entrada (o el atacante, solo si lo mató el reflejo).
function f3dApplyServerEntry(e, withStage) {
  const r = f3dReal; if (!r) return;
  // Fuente de vida: la batalla real (serverBattle) o la demo de
  // invitado (battleState, que battleAtk ya actualizó). Sin ninguna,
  // no hay nada que espejar. La demo trae su bando en e.side.
  const sb = serverBattle || (battleState ? { p1Hp: battleState.p1.curHp, p2Hp: battleState.p2.curHp, isP1Hit: function (ev) { return ev.side === 'p1'; } } : null);
  if (!sb) return;
  const a = f3dFighters[0], d = f3dFighters[1];
  const seq = ++r.seq;
  const isP1 = sb.isP1Hit(e);
  const att = isP1 ? a : d, def = isP1 ? d : a;
  const attSlot = isP1 ? 0 : 1, defSlot = isP1 ? 1 : 0;
  // Cambios de vida de ESTA entrada (la vida en sb ya es la de
  // después de aplicarla, y es acumulada: si un contacto viejo se
  // salta, el cambio siguiente ya incluye su daño, así que no se
  // pierde nada). Curar es al atacante; el daño, al defensor; el
  // reflejo, al atacante.
  const changes = [];
  if (e.healed != null) changes.push({ slot: attSlot, hp: Math.max(0, isP1 ? sb.p1Hp : sb.p2Hp) });
  if (e.damage) changes.push({ slot: defSlot, hp: Math.max(0, isP1 ? sb.p2Hp : sb.p1Hp) });
  if (e.reflected) changes.push({ slot: attSlot, hp: Math.max(0, isP1 ? sb.p1Hp : sb.p2Hp) });
  const applyChanges = function () {
    if (f3dReal !== r || seq <= r.hpSeq) return;
    r.hpSeq = seq;
    changes.forEach(function (c) {
      const f = f3dFighters[c.slot];
      if (f) f.hp = c.hp;
    });
    f3dUpdateHP();
  };
  if (!withStage || !r.ready || r.over || !a || !d || !a.entry || !d.entry) { applyChanges(); return; }
  const attName = isP1 ? r.p1Name : r.p2Name;
  const defName = isP1 ? r.p2Name : r.p1Name;
  const rnd = (e.round != null) ? 'RONDA ' + e.round + ' · ' : '';
  const dmgTxt = e.damage ? ' −' + Math.round(e.damage).toLocaleString() + ' HP' : '';
  if (e.type === 'ability') {
    // Habilidad: destello + texto, SIN puñetazo fantasma. Antes las
    // habilidades de daño/crítico jugaban un Punching sin contacto y
    // sin daño: se veía un golpe que no movía la barra y luego otro
    // que sí (2 puños por 1 ataque del log).
    f3dFlash('ability');
    // Habilidad de bloqueo (Muro de Piedra, Escudo de Energía...):
    // el que la dispara sube la guardia (clip Blocking, 7o clip).
    if (e.effect === 'block' && att && !att.ko && !att.dead) f3dPlayClip(att, 'Blocking');
    if (e.healed != null && e.healed > 0) {
      f3dInfo(rnd + '✨ ' + attName + ' usa ' + (e.ability || 'Habilidad') + ' · +' + Math.round(e.healed).toLocaleString() + ' HP');
      f3dFloat(attSlot, '+' + Math.round(e.healed).toLocaleString() + ' HP', 'dmg-heal');
    } else {
      f3dInfo(rnd + '✨ ' + attName + ' usa ' + (e.ability || 'Habilidad'));
    }
    // Habilidad/cura: sin golpe con contacto, la vida se aplica ya
    // (igual que antes).
    applyChanges();
  } else if (e.type === 'block') {
    // Bloqueo: el puño se ve y el DEFENSOR sube la guardia (clip
    // Blocking): sin daño, sin hitstun, sin retroceso, sin sacudida.
    // El texto y el flotante caen en el CONTACTO del puño (ver
    // f3dApplyContact, rama blocked), no al procesar la entrada:
    // antes salían antes de que el puño llegara. La guardia sube ya
    // (el defensor la levanta mientras viene el puño) y se refresca
    // en el contacto. La vida no cambia (changes vacío), pero su
    // secuencia avanza en el contacto para no pisar fotos nuevas.
    const kind = f3dReplayPunchKind(att);
    const contact = { seq: seq, changes: changes, applyChanges: applyChanges, att: att, def: def, kind: kind, text: rnd + attName + ' golpea · 🛡 BLOQUEADO', dmg: 0, reflected: 0, crit: false, koSlot: null, reflectKill: false, guarded: false, blocked: true };
    f3dRealAttack(att, def, kind, contact);
    if (def && !def.ko && !def.dead) f3dPlayClip(def, 'Blocking');
  } else if (e.type === 'defend') {
    // Defensa: el que se defiende sube la guardia.
    if (att && !att.ko && !att.dead) f3dPlayClip(att, 'Blocking');
    f3dInfo(rnd + '🛡 ' + attName + ' se defiende');
    applyChanges();
  } else if (e.type === 'regen') {
    f3dInfo(rnd + '💚 ' + attName + ' regenera +' + Math.round(e.healed || 0).toLocaleString() + ' HP');
    f3dFloat(attSlot, '+' + Math.round(e.healed || 0).toLocaleString() + ' HP', 'dmg-heal');
    applyChanges();
  } else if (e.damage) {
    // normal / crit / reflect: el golpe se ve (patada en crítico)
    // y el que recibe reacciona, salvo que caiga (KO). La vida y el
    // texto bajan en el CONTACTO del puño/pie (ver f3dApplyContact),
    // no al empezar la entrada: primero se ve el golpe, luego baja
    // la vida. Si el atacante está lejos, el contacto espera a que
    // llegue (el golpe en espera lo dispara f3dRealPendingStep).
    att.f3dAlt = !att.f3dAlt;
    const kind = e.type === 'crit' ? 'Kicking' : (att.f3dAlt ? 'Kicking' : f3dReplayPunchKind(att));
    const text = e.type === 'crit' ? rnd + '💥 CRÍTICO · ' + attName + ' → ' + defName + dmgTxt
      : e.type === 'reflect' ? rnd + attName + ' → ' + defName + dmgTxt + ' · refleja −' + Math.round(e.reflected || 0).toLocaleString() + ' HP'
      : rnd + attName + ' → ' + defName + dmgTxt;
    // Quién muere con ESTA entrada: el que llega a 0 en sus cambios.
    // Normalmente el defensor; si el reflejo mata al atacante, él.
    // -1 si caen los dos a la vez.
    let koSlot = null, reflectKill = false;
    changes.forEach(function (c) {
      if (c.hp <= 0) {
        if (koSlot === null) koSlot = c.slot;
        else if (koSlot !== c.slot) koSlot = -1;
        if (c.slot === attSlot && e.reflected) reflectKill = true;
      }
    });
    const contact = { seq: seq, changes: changes, applyChanges: applyChanges, att: att, def: def, kind: kind, text: text, dmg: e.damage, reflected: e.reflected || 0, crit: e.type === 'crit', koSlot: koSlot, reflectKill: reflectKill, guarded: !!e.guarded };
    f3dRealAttack(att, def, kind, contact);
  } else {
    // Tipo desconocido: se aplican sus números, pero no anima nada
    // (la escena nunca se rompe por un tipo nuevo).
    applyChanges();
  }
  // KO por vida a 0: ya no se resuelve aquí, sino en el CONTACTO
  // (f3dApplyContact → f3dApplyKO), cuando el golpe llega de verdad.
}

// Golpe de la repetición real: si el rival está en alcance, el
// clip sale ya; si no, el atacante se acerca caminando y el golpe
// sale al llegar (f3dRealPendingStep, en f3dTick). Devuelve true
// si el golpe salió ya, false si quedó en espera. `contact` (si
// se pasa) es lo que se aplica cuando el puño/pie llega: lo
// dispara el temporizador de contacto de f3dFireAttack, o el paso
// en espera si el golpe sale al llegar. El alcance es el real por
// raza (f3dAtkRange), no el fijo de F3D_ATK.
// COLA, no sustitución: antes un golpe en espera se sustituía por
// el nuevo y el contacto del anterior se perdía — su daño caía
// después, de golpe, en el puño del rival (la barra del atacante
// bajaba en su propio ataque). Ahora cada golpe en espera se
// encola y su contacto dispara en orden, con sus propios cambios
// de vida. El defensor también se acerca (en Idle): con razas
// pequeñas el acercamiento de uno solo a 0.6 m/s tardaba más que
// el tope y el golpe salía al aire.
function f3dRealAttack(att, def, kind, contact) {
  const r = f3dReal; if (!r || !att || !def) return false;
  // Aturdido no ataca ni camina (Yordi 2026-12-08): el golpe queda
  // en espera hasta que se le pasa el hitstun (lo baja
  // f3dUpdateTimers en cada paso fijo; lo dispara f3dRealPendingStep).
  const stunned = att.hitstunT > 0;
  // ccHitboxes20261229: en Libre el golpe sale YA donde estes; si el
  // puno/pie no toca el cuerpo, es al aire. Nada de caminar solo
  // hasta el rival para impactar desde lejos.
  if (!stunned && r.kind === 'free') { f3dFireAttack(att, def, kind, contact); return true; }
  if (!stunned && Math.abs(def.x - att.x) <= f3dAtkRange(kind, att, def)) {
    f3dFireAttack(att, def, kind, contact);
    return true;
  }
  const item = { att: att, def: def, kind: kind, t0: performance.now(), contact: contact || null };
  (r.pendingQ = r.pendingQ || []).push(item);
  if (!r.pending) r.pending = item;
  if (!stunned && att.state !== 'Walking') f3dPlayClip(att, 'Walking');
  // En combate libre el defensor NO se acerca solo: el jugador
  // decide si se acerca o se aleja; la IA ya se mueve sola.
  if (r.kind !== 'free' && def.state === 'Idle' && !def.ko && !def.dead && def.hitstunT <= 0) f3dPlayClip(def, 'Walking');
  return false;
}

// El contacto lo dispara el RELOJ DEL CLIP, no un temporizador de
// pared. En un teléfono lento (A05) el mezclador avanza más despacio
// que el reloj real (f3dTick recorta dt a 50 ms): el temporizador
// disparaba el daño mientras el puño todavía viajaba y la barra
// bajaba antes de que se viera el golpe. Aquí el contacto cae cuando
// la pose VISIBLE llega al fotograma de impacto (f3dStartup):
// action.time es el tiempo del clip, así que va al ritmo de la
// animación a cualquier velocidad de fotogramas. Si el clip se
// interrumpe o el mezclador se atasca, la red de seguridad de
// f3dFireAttack dispara el contacto por temporizador.
function f3dCheckClipContact(f) {
  const atk = f && f.attack;
  if (!atk || !atk.contact || atk.hitDone) return;
  if (!f.entry || !f.entry.act) return;
  if (f.state !== atk.kind) return; // interrumpido: resuelve ccResolverContacto mirando hitbox
  const t = f.entry.act.time;
  if (typeof t !== 'number') return;
  // ccHitboxes20261229: ventana activa alrededor del impacto medido.
  const spec = F3D_ATK[atk.kind] || F3D_ATK.Punching;
  const ini = Math.max(0, atk.impactT - 0.07), fin = atk.impactT + (spec.active || 0.25) * 0.9;
  if (t < ini) return;
  if (t <= fin) {
    const ctx = atk.contact;
    const toca = ccHitboxToca(f, ctx.def, atk.kind, ctx.dodged ? 1.7 : 1);
    if (toca) f3dFireContact(f);
    return;
  }
  ccWhiffContact(f); // paso la ventana sin tocar: al aire, sin dano
}
// ccHitboxes20261229: golpe al aire. No aplica cambios de vida, ni
// reaccion, ni texto de dano; solo cierra el contacto una vez.
function ccWhiffContact(f) {
  const atk = f && f.attack;
  if (!atk || !atk.contact || atk.hitDone) return;
  atk.hitDone = true; atk.contact.ccWhiff = true;
  if (atk.fallbackTo) { clearTimeout(atk.fallbackTo); atk.fallbackTo = null; }
  const r = f3dReal;
  if (r && r.contactsPending) r.contactsPending = Math.max(0, r.contactsPending - 1);
  window.ccUltimoWhiff = { kind: atk.kind, at: performance.now() };
}
// ccHitboxes20261229: resolucion forzada (temporizador/interrupcion)
// SOLO aplica si la extremidad esta tocando el cuerpo ahora mismo.
function ccResolverContacto(f) {
  const atk = f && f.attack;
  if (!atk || !atk.contact || atk.hitDone) return;
  const ctx = atk.contact;
  if (ccHitboxToca(f, ctx.def, atk.kind, ctx.dodged ? 1.7 : 1)) f3dFireContact(f);
  else ccWhiffContact(f);
}

// Dispara el contacto de un golpe (una sola vez): aquí bajan la
// barra, el texto de ronda y el número flotante, nunca antes. Lo
// llama el reloj del clip (f3dCheckClipContact), el temporizador de
// seguridad o el siguiente golpe si este se interrumpió.
function f3dFireContact(f) {
  const atk = f && f.attack;
  if (!atk || !atk.contact || atk.hitDone) return;
  atk.hitDone = true;
  if (atk.fallbackTo) { clearTimeout(atk.fallbackTo); atk.fallbackTo = null; }
  // El contacto es de otra batalla (el usuario saltó o empezó otra):
  // no se aplica nada, ni flotante ni texto, y no se toca el
  // contador de la batalla nueva.
  if (atk.battle && f3dReal !== atk.battle) return;
  const r = f3dReal;
  if (r && r.contactsPending) r.contactsPending = Math.max(0, r.contactsPending - 1);
  f3dApplyContact(atk.contact);
}

// Dispara el clip de ataque y marca hasta cuándo esperar antes de
// la siguiente entrada. Si hay contacto, se dispara en el momento
// en que el puño/pie llega (startup MEDIDO por raza, ver
// F3D_IMPACT_FRAME (Mixamo) o F3D_IMPACT_FRAME_AF (piloto), según
// el GLB que cargó el luchador; ejemplo con el viejo: Patada del
// Enano 1.067/2.8 = 381 ms, Puñetazo 0.333/2.8 = 119 ms — la vida
// cae en el CONTACTO, por el reloj del clip, no por temporizador
// de pared).
// Y la repetición ya no espera a que termine TODO el clip ni al
// aturdimiento: espera hasta contacto + 50 ms (Yordi 2026-12-08:
// que no se vea por turnos — el defensor se recupera y se acerca
// mientras el atacante termina su animación, y el siguiente ataque
// arranca en cuanto el aturdimiento expira). El aturdimiento lo
// impone la cola (el golpe en espera no sale mientras dura, ver
// f3dRealPendingStep), no el ritmo: la cola del clip se cancela con
// el siguiente golpe, como en Mortal Kombat.
function f3dFireAttack(att, def, kind, contact) {
  const r = f3dReal; if (!r) return;
  // Si el golpe anterior aún no había llegado a su contacto (lo
  // interrumpió algo), que caiga ya antes de empezar el nuevo: el
  // daño del log nunca se pierde por un cambio de clip.
  if (att.attack && att.attack.contact && !att.attack.hitDone) ccResolverContacto(att); // ccHitboxes20261229 interrumpido sin tocar = al aire
  // Velocidad de cadena por raza (la pone f3dFreeAttack en
  // att.chainTsMul; 1 fuera de la cadena): el contacto se calcula
  // con esa misma velocidad, así que el daño sigue cayendo en el
  // fotograma de impacto aunque el clip vaya más rápido o lento.
  const tsMul = att.chainTsMul || 1;
  // En Libre el puño entra con fundido corto (0.04 s, no 0.12 s): con el puño a 150 ms de enfriamiento, un fundido de 120 ms se comería casi todo el ciclo y el brazo no llegaría a extenderse. La repetición y las patadas siguen a 0.12 s.
  const isFreePunch = r.kind === 'free' && (kind === 'CrossFlow' || kind === 'CrossFlowLeft' || kind === 'Uppercut');
  f3dPlayClip(att, kind, isFreePunch ? 0.04 : 0.12, tsMul);
  // Paso del remate / de la patada (combate libre, ver
  // f3dFreeAttack): el impulso se pone al salir el golpe y f3dStepF
  // lo frena con fricción, como el knockback (3.5 m/s ≈ 0.5 m,
  // 2.7 m/s ≈ 0.25 m). Si el golpe venía en espera, el paso sale
  // ahora con él, al llegar al alcance. Fuera del combate libre
  // stepVx no se pone nunca, así que la repetición no cambia.
  if (att.stepVx) { att.vx = att.facing * att.stepVx; att.stepVx = 0; }
  att.chainTsMul = 0;
  if (contact) {
    const delay = (f3dStartup(att, kind) / ((F3D_TS[kind] || 1) * tsMul)) * 1000;
    r.animBusyUntil = performance.now() + delay + 50;
    att.attack = { kind: kind, contact: contact, hitDone: false, impactT: f3dStartup(att, kind), fallbackTo: null, battle: r };
    r.contactsPending = (r.contactsPending || 0) + 1;
    // Red de seguridad por temporizador: si el clip se interrumpe
    // (fin de batalla, cambio de clip) o el mezclador se atasca
    // mucho, el contacto cae igual, tarde pero cae. El margen es
    // amplio para que en un teléfono lento gane el reloj del clip.
    const to = setTimeout(function () { ccResolverContacto(att); }, delay + 900); // ccHitboxes20261229 el temporizador solo resuelve mirando la hitbox, nunca dana solo
    att.attack.fallbackTo = to;
  } else {
    att.attack = { kind: kind, contact: null, hitDone: true, impactT: 0, fallbackTo: null, battle: r };
    r.animBusyUntil = performance.now() + f3dClipMs(att, kind);
  }
}

function f3dRealPendingStep() {
  const r = f3dReal; if (!r) return;
  if (r.ccMareadoPauseUntil && performance.now() < r.ccMareadoPauseUntil && r.kind !== 'free') return;
  if (!r.pendingQ || !r.pendingQ.length) { r.pending = null; return; }
  const p = r.pendingQ[0];
  const att = p.att, def = p.def;
  if (!att || !def || !att.entry || att.ko || att.dead) { r.pendingQ.shift(); r.pending = r.pendingQ[0] || null; return; }
  // Aturdido: el golpe NO sale y el luchador NO camina (Yordi
  // 2026-12-08); se espera a que se le pase el hitstun, que baja
  // en cada paso fijo (f3dUpdateTimers). El tope por edad (5 s)
  // sigue siendo solo un seguro: el hitstun dura 400 ms como
  // máximo, así que nunca se llega a él estando aturdido.
  if (att.hitstunT > 0) return;
  const dist = Math.abs(def.x - att.x);
  const age = performance.now() - p.t0;
  // El golpe sale SOLO dentro del alcance. El tope por edad es solo
  // un seguro (5 s, no 1.2 s: con razas pequeñas el acercamiento
  // tarda más y a 1.2 s el puño salía al aire a 0.8 m del rival).
  if (age > 8000 && dist > f3dAtkRange(p.kind, att, def)) {
    // ccHitboxes20261229: atascado lejos = golpe al aire, nunca dano de lejos.
    r.pendingQ.shift(); r.pending = r.pendingQ[0] || null;
    if (p.contact) { p.contact.ccWhiff = true; if (r.contactsPending) r.contactsPending = Math.max(0, r.contactsPending - 1); }
    return;
  }
  if (dist <= f3dAtkRange(p.kind, att, def)) {
    r.pendingQ.shift();
    r.pending = r.pendingQ[0] || null;
    f3dFireAttack(att, def, p.kind, p.contact);
    return;
  }
  // Siguen acercándose (f3dStepF mueve a los que están en Walking).
  if (att.state !== 'Walking') f3dPlayClip(att, 'Walking');
  // En combate libre el defensor NO se acerca solo (ver f3dRealAttack).
  if (r.kind !== 'free' && def.state === 'Idle' && !def.ko && !def.dead && def.hitstunT <= 0) f3dPlayClip(def, 'Walking');
}

// Fin de una batalla real en 3D: el ganador es EL DEL SERVIDOR
// ('p1'/'p2'/'draw'), nunca el de la simulación 3D. Se deja ver el
// KO ~2,6 s y se vuelve a la Arena, donde ya está el resultado.
function f3dEndReal(winner) {
  const r = f3dReal; if (!r) return;
  // El resultado NO se muestra antes de que caiga el último
  // contacto: si el golpe mortal aún no llegó a su impacto, el
  // cartel KO y la caída salían antes que el golpe (el perdedor
  // moría sin que se viera recibirlo). Se espera al contacto (tiene
  // red de seguridad por temporizador, así que no se cuelga; a los
  // 3 s se sigue de todos modos).
  if ((r.contactsPending || 0) > 0) {
    r.endRealRetry = (r.endRealRetry || 0) + 1;
    if (r.endRealRetry <= 20) {
      setTimeout(function () { if (f3dReal === r) f3dEndReal(winner); }, 150);
      return;
    }
  }
  const a = f3dFighters[0], d = f3dFighters[1];
  const winSlot = winner === 'p1' ? 0 : winner === 'p2' ? 1 : -1;
  // Sincroniza las barras 3D con la vida final real: si un contacto
  // llegó tarde o se saltó (SALTAR), la barra no queda vieja detrás
  // del cartel de KO. La fuente es la misma que la repetición
  // (serverBattle, duelBattle o battleState en demo).
  if (a && d) {
    const sb = serverBattle, db = duelBattle;
    if (sb) { a.hp = f3dClamp(sb.p1Hp, 0, a.maxHp); d.hp = f3dClamp(sb.p2Hp, 0, d.maxHp); }
    else if (db) { a.hp = f3dClamp(db.p1Hp, 0, a.maxHp); d.hp = f3dClamp(db.p2Hp, 0, d.maxHp); }
    else if (battleState) { a.hp = f3dClamp(battleState.p1.curHp, 0, a.maxHp); d.hp = f3dClamp(battleState.p2.curHp, 0, d.maxHp); }
    f3dUpdateHP();
  }
  if (r.ready && a && d) {
    [0, 1].forEach(function (i) {
      const f = f3dFighters[i];
      if (!f || !f.entry) return;
      if (winSlot === -1) {
        if (f.hp <= 0 && !f.dead) { f.ko = true; f3dPlayKOClip(f); }
        return;
      }
      if (i === winSlot) {
        // No se corta el clip del ganador (ver f3dApplyKO): si acaba
        // de dar el golpe mortal, su animación termina sola y a los
        // ~0.8 s celebra con Victory (una sola vez: si f3dApplyKO ya
        // la disparó, f3dPlayVictory no la repite).
        if (!f.dead) {
          const wr = r, wf = f;
          setTimeout(function () { if (f3dReal === wr) f3dPlayVictory(wf); }, 800);
        }
      }
      else if (!f.dead) { f.ko = true; f3dPlayKOClip(f); }
    });
    if (winSlot >= 0) {
      const wn = winSlot === 0 ? r.p1Name : r.p2Name;
      f3dShowKOBanner('¡KO! Gana: ' + wn + ' 🏆');
      f3dInfo('¡KO! Gana: ' + wn + ' 🏆');
    } else {
      f3dShowKOBanner('¡Empate!');
      f3dInfo('¡Empate!');
    }
  }
  if (f3dReturnTimer) clearTimeout(f3dReturnTimer);
  f3dReturnTimer = setTimeout(function () {
    f3dReturnTimer = null;
    showView('view-arena');
  }, 2600);
}

