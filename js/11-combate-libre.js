// =============================================
// COMBATE LIBRE (demo, paso 0 — Yordi 2026-12-08): sin rondas, sin
// esperar al otro jugador. Solo frontend, contra la IA, sin
// servidor ni recompensa. Reutiliza la escena 3D, el alcance por
// raza, el contacto por reloj del clip, la guardia, el aturdimiento
// y el KO. El jugador se mueve y ataca cuando quiere; la IA actúa
// por su cuenta en tiempo real. Controles (Yordi 2026-12-08 14:44):
// el juego es web, no solo teléfono — en el teléfono, joystick
// virtual a la izquierda y botones a la derecha, estilo consola,
// que se cargan solos al entrar desde el teléfono; en PC, teclado
// con teclas configurables (botón ⚙ Configurar, se guardan en
// localStorage). La detección es automática, sin elegir nada.
const F3D_FREE_CD = { Punching: 150, Kicking: 550, Roll: 1500, BackJump: 750 }; // Kicking 550: clip real 310 ms y la cadena Kicking->KickRight->remate cabe en su ventana // BackJump: clip 0.60 s + pausa de aterrizaje; mantener atras encadena saltos // ms entre golpes (y entre volteretas). El puño libre a 150 ms sigue el toque (machacar en el teléfono son ~5-7 toques/s): el contacto del puño más lento (CrossFlow pesado, 79 ms al nuevo TS) ya cayó antes de que el siguiente corte el clip. La tecla 'Punching' es el enfriamiento COMPARTIDO del puño; el clip alterna CrossFlowLeft/CrossFlow dentro de f3dFreeAttack.
// Solo Libre (Yordi 2026-12-09): con el puño rápido las peleas machacando duraban 7–13 s; para que duren ~el doble, la vida se duplica y el ataque baja un 15% (golpes para noquear ×2.35). Los stats base globales y battleState NO se tocan: la vida se escala al pasar p1Max/p2Max en la rama libre de runDemoBattle y el ataque al copiar los stats en f3dFreeStart. Auto, duelo, demo y replay no cambian.
// ccPeleaLarga20261229 (Yordi: acaba muy rapido): vida x5 y
// ataque x0.75; frente a x2/x0.85 anterior dura ~2.8x mas.
const F3D_FREE_HP_MUL = 5.0;
const F3D_FREE_ATK_MUL = 0.75;
// ccBarraHabilidad20261229: barra 0-100 por luchador. Se llena
// dando golpes que TOCAN y un poco mas recibiendo; al aire nada.
// Puno dado +8 / recibido +12; patada dada +11 / recibida +15;
// remate combo dado +14 / recibido +18; bloqueado +3/+5.
const CC_ENERGIA = { punoDado: 8, punoRecibido: 12, patadaDada: 11, patadaRecibida: 15, comboDado: 14, comboRecibido: 18, bloqueadoDado: 3, bloqueadoRecibido: 5 };
function ccEnergiaUI() {
  [0, 1].forEach(function (i) {
    const v = (f3dFree && f3dFree.energia) ? Math.round(f3dFree.energia[i]) : 0;
    const bar = document.getElementById('cc-energia-p' + (i + 1) + '-bar');
    const num = document.getElementById('cc-energia-p' + (i + 1) + '-num');
    const wrap = document.getElementById('cc-energia-p' + (i + 1));
    if (bar) bar.style.width = Math.max(0, Math.min(100, v)) + '%';
    if (num) num.textContent = v >= 100 ? 'HABILIDAD LISTA' : v + '%';
    if (wrap) wrap.classList.toggle('lista', v >= 100);
  });
}
function ccCargarEnergia(slot, amt) {
  if (!f3dFree || !f3dFree.energia) return;
  f3dFree.energia[slot] = Math.max(0, Math.min(100, f3dFree.energia[slot] + amt));
  ccEnergiaUI();
}
// Animacion de habilidad por raza (clips que trae cada GLB en
// vivo; efectos despues). Faltan clips especiales en Enano,
// Humano, Elfo (hechizo/arco 10-13 no incrustado), Orco (lodo),
// Goblin, Mediano, Draconido (fuego), Lagarto, Tabaxi y
// Alienigena (explosion dos manos no incrustada): usan el clip
// coherente existente indicado, sin inventar.
const CC_CLIP_HABILIDAD = {
  enano: 'Blocking', humano: 'Gancho', elfo: 'SwordA', orco: 'Gancho',
  goblin: 'PunoDirecto', mediano: 'Blocking', gnomo: 'ConsumirPoder',
  draconido: 'Gancho', tiefling: 'Levitacion', lagarto: 'Blocking',
  tabaxi: 'Gancho', minotauro: 'GolpeSuelo', forjado: 'CargarPoder',
  ciborg: 'ExplosionPoder', alienigena: 'SwordA',
};
function ccClipHabilidad(f) {
  const clip = f && f.def && CC_CLIP_HABILIDAD[f.def.id];
  if (clip && f.entry && f.entry.clips && f.entry.clips[clip]) return clip;
  if (f && f.entry && f.entry.clips && f.entry.clips.Gancho) return 'Gancho';
  if (f && f.entry && f.entry.clips && f.entry.clips.Blocking) return 'Blocking';
  return null;
}
// Velocidad del puño en combate libre (Yordi 2026-12-09 22:42: el puño debe ir a la velocidad del toque): el clip del puño corre 1.5x más rápido SOLO en Libre (jugador e IA), sobre la velocidad de cadena por raza. CrossFlow 1.000 s y CrossFlowLeft 0.867 s (medidos en el GLB piloto) a TS 2.8x1.5 = 4.2x tardan 238/206 ms (normal) y el contacto cae a 71/40 ms. La repetición NO usa esto (F3D_TS intacto, 2.8x) ni las patadas.
const F3D_FREE_PUNCH_TS = 1.5;
const F3D_FREE_AI_CD = { Punching: 350, Kicking: 1100 };
let f3dFree = null;
let f3dFreeBound = false;
let f3dFreeKeyDown = null, f3dFreeKeyUp = null;

// ¿Está el luchador cubriéndose ahora? Guardia mantenida (jugador
// con el botón o IA en guardia) o habilidad de bloqueo armada
// (blockNext, un solo golpe). Se resuelve EN EL CONTACTO, no al
// disparar el golpe: si levanta la guardia mientras viene el puño,
// el golpe se bloquea.
function f3dFreeIsBlocking(f) {
  if (!f3dFree || !f) return false;
  const fl = f3dFree.flags[f.slot];
  if (f.slot === 0 && f3dFree.blockHeld) return true;
  if (f.slot === 1 && f3dFree.aiGuard) return true;
  return !!(fl && fl.blockNext);
}

// Daño de un golpe libre: la misma fórmula de la demo (battleAtk):
// atq con varianza, menos defensa, patada ×1.4, crítico ×2.1.
// Consume los efectos de habilidad del atacante (crit/dmgMult) y
// del defensor (reduceNext). El bloqueo NO se decide aquí: se
// resuelve en el contacto (ver f3dFreeContact).
function f3dFreeDamage(attSlot, defSlot, kind) {
  const fr = f3dFree;
  const a = (fr.stats && fr.stats[attSlot]) || { atq: 100, def: 0 };
  const d = (fr.stats && fr.stats[defSlot]) || { atq: 100, def: 0 };
  const afl = fr.flags[attSlot], dfl = fr.flags[defSlot];
  let dmg = Math.max(5, Math.round((a.atq * (0.80 + Math.random() * 0.45)) - (d.def * 0.55)));
  if (kind === 'Kicking' || kind === 'KickRight' || kind.indexOf('Patada') === 0) dmg = Math.round(dmg * 1.4);
  if (kind === 'Uppercut' || kind === 'Gancho' || kind === 'PatadaGirando') dmg = Math.round(dmg * 1.25);
  let crit = false;
  if (afl.critNext) { crit = true; afl.critNext = false; }
  else if (Math.random() < 0.18) crit = true;
  if (crit) dmg = Math.round(dmg * 2.1);
  if (afl.dmgMult) { dmg = Math.round(dmg * afl.dmgMult); afl.dmgMult = 0; }
  if (dfl.reduceNext) { dmg = Math.max(1, Math.round(dmg * (1 - dfl.reduceNext))); dfl.reduceNext = 0; }
  if (afl.extraNext) {
    // Golpe extra (Goblin/Tabaxi): un puño más, sin enfriamiento,
    // justo después de este. Si la pelea ya terminó, no sale.
    afl.extraNext = false;
    const r = f3dReal;
    setTimeout(function () { if (f3dReal === r && r && !r.over) f3dFreeAttack(attSlot, 'Punching', true); }, 150);
  }
  return { dmg: dmg, crit: crit };
}

// Mareado (Yordi 2026-12-28/29): al cruzar 30% HP entra una vez
// por personaje, visible, con ventana de serie para definitiva.
// Antes applyChanges ponia Mareado y f3dApplyContact lo pisaba al
// instante con Hit Reaction y hitstun corto: nunca se veia.
let ccMareadoCartelToken = 0; // ccSinCartelMareado20261229
function ccOcultarCartelMareado() {
  ccMareadoCartelToken++;
  try {
    const cartel = document.getElementById('cc-mareado-cartel');
    if (cartel) cartel.style.display = 'none';
    const banner = document.getElementById('f3-ko-banner'); if (banner) banner.style.display='none'; // ccSinCartelMareado20261229 tambien limpia cartel viejo cacheado
  } catch (e) {}
}
function ccCheckMareado(def) {
  const r = f3dReal, fr = f3dFree;
  if (!r || !def || def.ko || def.dead || !(def.hp > 0)) return false;
  if (!r.ccMareadoDone) r.ccMareadoDone = [false, false];
  if (r.ccMareadoDone[def.slot]) return false;
  if (!(def.maxHp > 0) || def.hp > def.maxHp * 0.3) return false;
  r.ccMareadoDone[def.slot] = true;
  const now = performance.now();
  // ccMareo10sCaida (Yordi 2026-12-29): vida baja (<30%, no muerto),
  // mareo dura 10 s; si no se activa la definitiva en ese tiempo,
  // el personaje se cae (CaidaC -> Levantarse automatico en 10).
  const ccMareoMs = 10000;
  if (fr) { fr.mareadoDone = r.ccMareadoDone; fr.mareado = { slot: def.slot, until: now + ccMareoMs, seq: [] }; }
  def.ccMareadoUntil = now + ccMareoMs;
  def.hitstunT = Math.max(def.hitstunT || 0, ccMareoMs);
  r.ccMareadoPauseUntil = now + ccMareoMs;
  r.animBusyUntil = Math.max(r.animBusyUntil || 0, now + ccMareoMs);
  const ccMareoToken = (def.ccMareoToken = (def.ccMareoToken || 0) + 1);
  const ccRepetirMareado = function () {
    if (f3dReal !== r || def.ccMareoToken !== ccMareoToken || r.over || def.ko || def.dead || !(def.hp > 0)) return;
    if (performance.now() >= def.ccMareadoUntil) return;
    if (def.entry && def.entry.clips && def.entry.clips.Mareado) f3dPlayClip(def, 'Mareado');
    setTimeout(ccRepetirMareado, 2375);
  };
  setTimeout(ccRepetirMareado, 2375);
  setTimeout(function () {
    if (f3dReal !== r || def.ccMareoToken !== ccMareoToken || r.over || def.ko || def.dead || !(def.hp > 0)) return;
    if (fr && fr.mareado && fr.mareado.slot === def.slot && performance.now() < fr.mareado.until) return;
    if (fr && fr.mareado && fr.mareado.slot === def.slot) fr.mareado = null;
    def.ccMareadoUntil = 0; def.hitstunT = Math.max(def.hitstunT || 0, 2600);
    r.ccMareadoPauseUntil = 0; r.animBusyUntil = Math.max(r.animBusyUntil || 0, performance.now() + 2600);
    ccOcultarCartelMareado();
    if (def.entry && def.entry.clips && def.entry.clips.CaidaC) f3dPlayClip(def, 'CaidaC');
    else if (typeof f3dPlayKOClip === 'function') f3dPlayKOClip(def);
    /* ccSinCartelMareado20261229 sin aviso */
  }, ccMareoMs);
  if (def.entry && def.entry.clips && def.entry.clips.Mareado) f3dPlayClip(def, 'Mareado');
  else if (def.entry && def.entry.clips && def.entry.clips['Hit Reaction']) f3dPlayClip(def, 'Hit Reaction');
  ccOcultarCartelMareado(); // ccSinCartelMareado20261229: sin cartel grande ni chico; solo estado/clip 10s/caida
  return true;
}
function ccPruebaDefinitiva() {
  if (!/[?&]prueba=definitiva(?:&|$)/.test(location.search)) return false;
  const pf = f3dFighters[0], af = f3dFighters[1];
  if (!pf || !af || !(af.maxHp > 0)) return false;
  af.hp = Math.ceil(af.maxHp * 0.31); pf.hp = pf.maxHp;
  if (f3dFree) { f3dFree.cd[0].Ability = 0; f3dFree.flags[0].critNext = false; f3dFree.energia = [100, 0]; ccEnergiaUI(); } // la barra llena de verdad para probar D
  f3dUpdateHP();
  const ccBtnViejo = document.getElementById('cc-btn-activar-definitiva'); if (ccBtnViejo) ccBtnViejo.remove(); // ccSinAvisos20261229
  f3dInfo('🧪 Prueba definitiva: energía llena, rival al 31% y pausado');
  return true;
}

// Boton SOLO en ?prueba=definitiva (Yordi 2026-12-29): un toque
// deja al rival mareado si aun no lo esta (cruza el 30%) y ejecuta
// solo la serie puno-patada-puno que activa la definitiva (alce en
// el Elfo). En juego normal no se crea nunca.
function ccMostrarBotonPruebaDefinitiva() { return false; // ccSinAvisos20261229: sin aviso ni boton
  if (!/[?&]prueba=definitiva(?:&|$)/.test(location.search)) return false;
  try {
    let btn = document.getElementById('cc-btn-activar-definitiva');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'cc-btn-activar-definitiva';
      btn.type = 'button';
      document.body.appendChild(btn);
    }
    btn.textContent = ''; // ccSinAvisos20261229
    btn.disabled = false;
    btn.style.cssText = 'position:fixed;left:50%;top:13%;transform:translateX(-50%);z-index:99998;display:block;padding:16px 30px;border:3px solid #7a2ea0;border-radius:20px;background:linear-gradient(180deg,#ffe66d,#ffb703);color:#2a1500;font:900 clamp(24px,6.5vw,42px)/1.1 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45);cursor:pointer;pointer-events:auto;white-space:nowrap';
    btn.onclick = function () { ccActivarDefinitivaPrueba(); };
    if (typeof ccPrecargarAlce === 'function') ccPrecargarAlce(); // ccBotonDefinitivaGarantizada
    return true;
  } catch (btnErr) { return false; }
}
function ccActivarDefinitivaPrueba() {
  if (!/[?&]prueba=definitiva(?:&|$)/.test(location.search)) return false;
  const r = f3dReal, fr = f3dFree;
  if (!r || !fr || r.over || fr.ended || fr.paused) return false;
  const pf = f3dFighters[0], af = f3dFighters[1];
  if (!pf || !af || pf.ko || pf.dead || af.ko || af.dead || !(af.hp > 0)) return false;
  if (fr.ccPruebaSerieEnCurso) return false;
  fr.ccPruebaSerieEnCurso = true;
  const btn = document.getElementById('cc-btn-activar-definitiva');
  if (btn) { btn.disabled = true; btn.textContent = ''; }
  // A alcance de golpe y sin cola que meta otro golpe en la serie.
  pf.x = af.x - 1.15; pf.z = af.z || 0; pf.facing = 1; pf.hitstunT = 0;
  if (fr.inputQ) fr.inputQ.length = 0;
  if (r.pendingQ) r.pendingQ = r.pendingQ.filter(function (p) { return p.att !== pf; });
  const golpear = function (kind) { fr.cd[0][kind] = 0; return f3dFreeAttack(0, kind, true, true); };
  const serie = function () {
    if (f3dReal !== r || f3dFree !== fr || r.over) { fr.ccPruebaSerieEnCurso = false; return; }
    // Garantia prueba (Yordi 2026-12-29): si el contacto del puno
    // inicial no dejo Mareado activo, se entra directo; el boton
    // ejecuta TODO solo, sin teclas ni depender del contacto.
    if (!(fr.mareado && fr.mareado.slot === 1 && performance.now() < fr.mareado.until)) {
      if (!r.ccMareadoDone) r.ccMareadoDone = [false, false];
      r.ccMareadoDone[1] = false; fr.mareadoDone = r.ccMareadoDone;
      af.hp = Math.min(af.hp, Math.floor(af.maxHp * 0.295)); f3dUpdateHP();
      ccCheckMareado(af); // ccBotonDefinitivaGarantizada
    }
    if (fr.mareado && fr.mareado.slot === 1) fr.mareado.seq = [];
    golpear('Punching');
    setTimeout(function () { golpear('Kicking'); }, 650);
    setTimeout(function () { golpear('Punching'); }, 1400);
    // Si la serie animada no disparo la definitiva (contacto/latencia),
    // se dispara aqui mismo: alce lento e impacto garantizados.
    setTimeout(function () {
      if (f3dReal === r && f3dFree === fr && !r.over && !fr.ccPruebaUltDone) {
        fr.mareado = { slot: 1, until: performance.now() + 10000, seq: [] }; // ccMareo10sCaida
        f3dFreeAttack(0, 'Punching', true, true);
        f3dFreeAttack(0, 'Kicking', true, true);
        f3dFreeAttack(0, 'Punching', true, true); // ccBotonDefinitivaGarantizada
      }
      fr.ccPruebaSerieEnCurso = false;
      if (btn) btn.style.display = 'none';
    }, 2200);
  };
  if (fr.mareado && fr.mareado.slot === 1 && performance.now() < fr.mareado.until) {
    setTimeout(serie, 150);
  } else {
    // Primero marearlo: rival al 31% y un puno; el contacto de
    // prueba lo deja en 29,5% y entra Mareado. La serie va despues
    // del cartel/clip (2.375 s), con margen.
    if (!r.ccMareadoDone) r.ccMareadoDone = [false, false];
    r.ccMareadoDone[1] = false; fr.mareadoDone = r.ccMareadoDone;
    af.hp = Math.ceil(af.maxHp * 0.31); f3dUpdateHP();
    golpear('Punching');
    setTimeout(serie, 2600);
  }
  return true;
}

// Contacto de un golpe libre, para la maquinaria de la repetición
// (f3dFireAttack → f3dCheckClipContact → f3dFireContact →
// f3dApplyContact): la vida, el texto y el flotante caen en el
// fotograma de impacto, como en la repetición. El bloqueo y el KO
// se resuelven EN EL CONTACTO (getters): si el defensor se cubre
// después de que salió el puño, el golpe se bloquea; si la vida
// llega a 0 con este golpe, muere el defensor. La vida se RESTA
// (no es la foto del servidor), así que dos contactos fuera de
// orden no se pisan: applyChanges no toca r.hpSeq.
function f3dFreeContact(att, def, kind, dmg, crit) {
  const r = f3dReal, fr = f3dFree;
  const seq = ++r.seq;
  const ctx = {
    seq: seq, att: att, def: def, kind: kind, crit: !!crit,
    reflected: 0, reflectKill: false, guarded: false, _blocked: undefined, _applied: false,
    get blocked() {
      if (this._blocked !== undefined) return this._blocked;
      return f3dFreeIsBlocking(def);
    },
    // Esquivado: el defensor está en plena voltereta cuando el
    // golpe llega. Se resuelve en el contacto, como el bloqueo.
    get dodged() { return f3dFreeIsRolling(def); },
    get dmg() { return (this.blocked || this.dodged) ? 0 : dmg; },
    get text() {
      const an = att.slot === 0 ? r.p1Name : r.p2Name;
      const dn = def.slot === 0 ? r.p1Name : r.p2Name;
      if (this.dodged) return an + ' golpea · 🌀 ESQUIVADO';
      if (this.blocked) return an + ' golpea · 🛡 BLOQUEADO';
      return (this.crit ? '💥 CRÍTICO · ' : '') + an + ' → ' + dn + ' −' + Math.round(this.dmg).toLocaleString() + ' HP';
    },
    get koSlot() { return (!this.blocked && !this.dodged && def.hp <= 0) ? def.slot : null; },
    applyChanges: function () {
      if (f3dReal !== r || ctx._applied) return;
      ctx._applied = true;
      // El bloqueo se fija aquí (en el contacto) y se consume la
      // habilidad de bloqueo si era ella y no la guardia mantenida.
      ctx._blocked = f3dFreeIsBlocking(def);
      if (ctx._blocked) {
        ccCargarEnergia(att.slot, CC_ENERGIA.bloqueadoDado);
        ccCargarEnergia(def.slot, CC_ENERGIA.bloqueadoRecibido);
        if (fr.flags[def.slot].blockNext) fr.flags[def.slot].blockNext = false;
      } else if (dmg > 0 && !f3dFreeIsRolling(def)) {
        def.hp = Math.max(0, def.hp - dmg);
        if (typeof ccEsPruebaDefinitiva === 'function' && ccEsPruebaDefinitiva() && att.slot === 0 && def.slot === 1 && def.hp > def.maxHp * 0.3) def.hp = Math.floor(def.maxHp * 0.295);
        // Prueba (Yordi 2026-12-29): el rival NO muere durante la
        // serie puno-patada-puno; vida minima 15% hasta el impacto
        // de la definitiva, para que el alce se vea salir e impactar.
        if (typeof ccEsPruebaDefinitiva === 'function' && ccEsPruebaDefinitiva() && att.slot === 0 && def.slot === 1 && !(fr && fr.ccPruebaUltImpacto)) def.hp = Math.max(def.hp, Math.ceil(def.maxHp * 0.15)); // ccPruebaVidaMinima
        // Combos Yordi 2026-12-28: contar lo RECIBIDO.
        fr.combo = fr.combo || [{p:0,k:0,ps:0,ks:0},{p:0,k:0,ps:0,ks:0}];
        const cb = fr.combo[att.slot];
        // ccComboCaidaC20261229: la etapa avanza SOLO si toco de
        // verdad (applyChanges = contacto hitbox). Si el golpe del
        // combo va al aire, se reintenta la misma etapa, no se pierde.
        if (kind === 'PunoDirecto' && cb.ps === 0) { if (cb.p >= 3) { cb.ps = 1; cb.p = 0; } else cb.p++; }
        else if (kind === 'PunoCruzado' && cb.ps === 1) cb.ps = 2;
        if (kind === 'PatadaLado' && !cb.ks) cb.k++;
        else if (kind === 'PatadaFrente' && cb.ks === 0 && cb.k >= 2) { cb.ks = 2; cb.k = 0; }
        else if (kind === 'PatadaCircular' && cb.ks === 2) cb.ks = 3;
        const finalCombo = (kind === 'Gancho' && cb.ps === 2) || (kind === 'PatadaGirando' && cb.ks === 3);
        const esPatada = kind.indexOf('Patada') === 0 || kind === 'Kicking' || kind === 'KickRight';
        ccCargarEnergia(att.slot, finalCombo ? CC_ENERGIA.comboDado : esPatada ? CC_ENERGIA.patadaDada : CC_ENERGIA.punoDado);
        ccCargarEnergia(def.slot, finalCombo ? CC_ENERGIA.comboRecibido : esPatada ? CC_ENERGIA.patadaRecibida : CC_ENERGIA.punoRecibido);
        if (def.hp > 0 && !def.ko) {
          const ccEntraMareado = !((fr.mareadoDone || [])[def.slot]) && def.maxHp > 0 && def.hp <= def.maxHp * 0.3;
          if (ccEntraMareado) {
            // Mareado manda sobre GolpePecho/CaidaC en este golpe.
          } else if (finalCombo) {
            cb.ps = 0; cb.ks = 0; cb.p = 0; cb.k = 0;
            def.hitstunT = Math.max(def.hitstunT, 2200);
            if (def.entry && def.entry.clips.CaidaC) f3dPlayClip(def, 'CaidaC');
          } else if (def.entry && def.entry.clips.GolpePecho) {
            f3dPlayClip(def, 'GolpePecho');
          }
          ccCheckMareado(def);
        }
      }
      f3dUpdateHP();
    },
  };
  return ctx;
}

// Cadenas de golpes (Yordi 2026-12-09): cada pulsación del botón es
// el SIGUIENTE golpe de la cadena, no el mismo. Puños: CrossFlowLeft
// → CrossFlow → CrossFlowLeft (remate con paso hacia adelante).
// Patadas: Kicking → KickRight → Kicking con paso (remate, mismo
// clip). La ventana se mide desde el CONTACTO del golpe anterior
// (no desde que se aprieta: el contacto cae 48 ms después de salir
// el golpe); si se espera más, la cadena vuelve a la etapa 1.
// Solo el jugador encadena: la IA alterna CrossFlowLeft/CrossFlow
// y Kicking. (2026-12-09: JabFlow era pistola de dedos y Hook un
// martillo desde atrás; los dos fuera del combate libre.)
// Sabor por raza: rápidas (elfo, gnomo, tabaxi, mediano) cadena más
// rápida y paso corto; pesadas (orco, minotauro, dracónido, forjado)
// paso más largo y remate más lento; el resto, normal. Sin clips
// nuevos por raza: la velocidad es un multiplicador del TS del clip.
const F3D_CHAIN = {
  rapido: { window: 800, finStep: 0.35, kickStep: 0.20, speed: 1.15 },
  normal: { window: 700, finStep: 0.50, kickStep: 0.25, speed: 1.0 },
  pesado: { window: 600, finStep: 0.65, kickStep: 0.30, speed: 0.9 },
};
const F3D_CHAIN_RACE = {
  elfo: 'rapido', gnomo: 'rapido', tabaxi: 'rapido', mediano: 'rapido',
  orco: 'pesado', minotauro: 'pesado', draconido: 'pesado', forjado: 'pesado',
};
function f3dChainSpec(slot) {
  const r = f3dReal; if (!r) return F3D_CHAIN.normal;
  const race = slot === 0 ? r.p1Race : r.p2Race;
  return F3D_CHAIN[F3D_CHAIN_RACE[(race || '').toLowerCase()] || 'normal'];
}
// Impulso (m/s) que recorre ~dist con la fricción de f3dStepF
// (12/s, deceleración lineal): dist = v² / (2·12) = v²/24.
function f3dStepSpeed(dist) { return Math.sqrt(Math.max(0, dist) * 24); }

// Cadena de puños del jugador: etapa 0 CrossFlowLeft, 1 CrossFlow,
// 2 remate Uppercut con paso (2026-12-14; sin clip Uppercut en el
// GLB, remate CrossFlowLeft como antes).
// Devuelve el clip, el paso (m) y la velocidad de cadena (x TS).
// La etapa solo avanza si la pulsación cae dentro de la ventana
// desde el contacto del golpe anterior; si no, vuelve a la 1.
// Se llama SOLO dentro de f3dFreeAttack, cuando el golpe sale de
// verdad: apretar en enfriamiento no avanza ni rompe la cadena,
// igual que la alternancia de brazos.
function f3dFreePunchChain(slot, att) {
  const fr = f3dFree; if (!fr) return { kind: 'PunoDirecto', step: 0, tsMul: 1 };
  const spec = f3dChainSpec(slot);
  fr.combo = fr.combo || [{p:0,k:0,ps:0,ks:0},{p:0,k:0,ps:0,ks:0}];
  const cb = fr.combo[slot];
  const hasNew = att && att.entry && att.entry.clips && att.entry.clips.PunoDirecto;
  if (!hasNew) return { kind: 'CrossFlowLeft', step: 0, tsMul: spec.speed * F3D_FREE_PUNCH_TS };
  // Combo puños (Yordi): solo si el rival recibió 3 directos;
  // entonces directo -> cruzado -> gancho y el rival cae.
  let kind = 'PunoDirecto', step = 0;
  if (cb.ps === 1) { kind = 'PunoCruzado'; step = 0.28; }
  else if (cb.ps === 2) { kind = 'Gancho'; step = spec.finStep; }
  else if (cb.p >= 3) { kind = 'PunoDirecto'; step = 0.28; } // ccComboCaidaC20261229 paso para no perder alcance por knockback
  return { kind: kind, step: step, tsMul: spec.speed * F3D_FREE_PUNCH_TS };
}

// Cadena de patadas del jugador: Kicking (izquierda) → KickRight
// (derecha) → Kicking con paso (remate). Cada patada avanza un
// poco; el remate, más. Misma ventana que los puños.
function f3dFreeKickChain(slot, att) {
  const fr = f3dFree; if (!fr) return { kind: 'PatadaLado', step: 0, tsMul: 1 };
  const spec = f3dChainSpec(slot);
  fr.combo = fr.combo || [{p:0,k:0,ps:0,ks:0},{p:0,k:0,ps:0,ks:0}];
  const cb = fr.combo[slot];
  const hasNew = att && att.entry && att.entry.clips && att.entry.clips.PatadaLado;
  if (!hasNew) return { kind: 'Kicking', step: spec.kickStep, tsMul: spec.speed };
  // Combo patadas (Yordi): lado -> lado (recibidas) -> frente ->
  // circular -> girando y el rival cae. Sin 2 de lado no se activa.
  let kind = 'PatadaLado', step = spec.kickStep;
  if (cb.ks === 2) { kind = 'PatadaCircular'; step = spec.kickStep + 0.15; }
  else if (cb.ks === 3) { kind = 'PatadaGirando'; step = spec.finStep; }
  else if (cb.k >= 2) { kind = 'PatadaFrente'; step = spec.kickStep + 0.15; }
  return { kind: kind, step: step, tsMul: spec.speed };
}

// Alternancia de brazos del puño libre (Yordi 2026-12-08): cada
// puñetazo cambia de brazo — CrossFlow (cross de derecha) y
// CrossFlowLeft (su espejo). Se llama SOLO dentro de f3dFreeAttack,
// cuando el golpe sale de verdad: si se resolviera en el boton,
// cada pulsacion en enfriamiento cambiaria de brazo y la
// alternancia se perderia al machacar el boton.
function f3dFreePunchKind(slot) {
  const fr = f3dFree; if (!fr) return 'CrossFlowLeft';
  const att = f3dFighters[slot];
  if (att && att.entry && att.entry.clips && att.entry.clips.PunoDirecto) return 'PunoDirecto';
  const k = fr.punchAlt[slot] ? 'CrossFlow' : 'CrossFlowLeft';
  fr.punchAlt[slot] = fr.punchAlt[slot] ? 0 : 1;
  return k;
}

// Alternancia de brazos del puño del REPLAY (2026-12-09): igual que
// el libre, cada puño del servidor alterna CrossFlowLeft/CrossFlow,
// pero el estado vive en el LUCHADOR (att.f3dPunchAlt), no en
// f3dFree: el replay no tiene f3dFree y cada luchador lleva su
// propia alternancia, independiente del otro. JabFlow NUNCA: se ve
// como pistola de dedos en las razas de mano abierta. Se llama solo
// cuando el puño sale de verdad (rama de daño con hueco de puño y
// rama de bloqueo), así la alternancia no se pierde con entradas
// que no llegan a golpe.
function f3dReplayPunchKind(att) {
  const k = att.f3dPunchAlt ? 'CrossFlow' : 'CrossFlowLeft';
  att.f3dPunchAlt = !att.f3dPunchAlt;
  return k;
}

// Un golpe (jugador o IA): con enfriamiento, sin atacar aturdido
// ni con la guardia arriba, y un solo golpe en espera por
// luchador. Si el rival está lejos, el golpe queda en espera y el
// luchador camina hasta el alcance (lo hace f3dRealAttack). `force`
// salta el enfriamiento (golpe extra de habilidad).
function f3dFreeAttack(slot, kind, force, fromQueue) {
  const r = f3dReal, fr = f3dFree;
  // Ventana Mareado: serie puño-patada-puño = definitiva.
  if (slot === 0 && fr && fr.mareado && fr.mareado.slot === 1 && performance.now() < fr.mareado.until) {
    fr.mareado.seq.push(kind);
    const seq = fr.mareado.seq.join(',');
    if (seq === 'Punching,Kicking,Punching') {
      fr.mareado = null; fr.ccPruebaUltDone = true; ccOcultarCartelMareado(); if (f3dFighters[1]) { f3dFighters[1].ccMareoToken = (f3dFighters[1].ccMareoToken || 0) + 1; f3dFighters[1].ccMareadoUntil = 0; } if (r) r.ccMareadoPauseUntil = 0; // ccMareo10sCaida definitiva cancela caida
      const att0 = f3dFighters[0], def0 = f3dFighters[1];
      const clipEsp = ccClipHabilidad(att0);
      const esElfo = !!(att0 && att0.def && att0.def.id === 'elfo' && typeof ccAlceUlt === 'function');
      if (att0 && clipEsp && att0.entry && att0.entry.clips[clipEsp]) f3dPlayClip(att0, clipEsp);
      else if (att0 && att0.entry && att0.entry.clips.Gancho) f3dPlayClip(att0, 'Gancho');
      // ccClipHabilidadVisible: solo si de verdad salió un clip
      if (att0 && att0.entry && (att0.entry.clips[clipEsp] || att0.entry.clips.Gancho)) att0.ccHabClip = att0.state;
      const aplicarDanoDef = function () {
        if (fr) fr.ccPruebaUltImpacto = true; // ccPruebaVidaMinima: desde el impacto ya puede morir
        if (def0 && def0.hp > 0) {
          const ccDanoUlt = Math.round(def0.maxHp * 0.12);
          def0.hp = Math.max(1, def0.hp - ccDanoUlt);
          if (typeof f3dFloat === 'function') f3dFloat(def0.slot, '🌟 −' + ccDanoUlt.toLocaleString() + ' HP', 'dmg-crit'); // dano del impacto visible
          def0.hitstunT = Math.max(def0.hitstunT, 2600);
          if (def0.entry && def0.entry.clips.Empujon) f3dPlayClip(def0, 'Empujon');
          f3dUpdateHP();
        }
      };
      if (typeof ccVfxAura === 'function') ccVfxAura(att0, true);
      if (esElfo) {
        const versionAlce = ccAlceUlt(att0, def0, aplicarDanoDef);
        f3dInfo('🌟 Definitiva Elfo: ' + versionAlce);
      } else if (att0 && def0 && Math.abs(def0.x - att0.x) <= f3dAtkRange('Gancho', att0, def0) + 0.35 && Math.abs((def0.z||0) - (att0.z||0)) <= 0.8) {
        aplicarDanoDef(); // ccHitboxes20261229 definitiva melee solo pegado al cuerpo
        f3dInfo('🌟 ¡Habilidad definitiva!');
      } else {
        f3dInfo('🌟 Definitiva al aire: no tocó el cuerpo'); // ccHitboxes20261229 sin dano de lejos
      }
      return true;
    }
    if (fr.mareado.seq.length >= 3) fr.mareado.seq = [];
  }
  if (!r || !fr || r.over || fr.ended || fr.paused) return false;
  const att = f3dFighters[slot], def = f3dFighters[1 - slot];
  if (!att || !def || att.ko || att.dead || def.ko) return false;
  if (att.hitstunT > 0) { // aturdido: no ataca, pero el toque del jugador se encola (el aturdimiento dura 300 ms y la cola caduca a 600 ms): machacar mientras te pegan ya no pierde toques
    if (slot === 0) f3dFreeQueueInput(kind);
    return false;
  }
  if (att.state === 'Roll' || att.state === 'BackJump') { if (slot === 0 && att.state === 'BackJump') f3dFreeQueueInput(kind); return false; } // rodando/en el salto: no ataca (el toque del jugador sale al aterrizar)
  if (slot === 0 && fr.blockHeld) return false; // con la guardia arriba no se pega
  if (slot === 1 && fr.aiGuard) return false;
  const now = performance.now();
  const cd = slot === 0 ? F3D_FREE_CD : F3D_FREE_AI_CD;
  if (!force && now < fr.cd[slot][kind]) { // enfriamiento: el toque del jugador se encola, no se pierde
    if (slot === 0 && !fromQueue) f3dFreeQueueInput(kind);
    return false;
  }
  // Un solo golpe en espera por luchador: si ya camina hacia el
  // alcance, no se encola otro. El toque del jugador no se pierde:
  // va a la cola de entradas y sale al llegar al alcance.
  if (r.pendingQ && r.pendingQ.some(function (p) { return p.att === att; })) {
    if (slot === 0 && !fromQueue) f3dFreeQueueInput(kind);
    return false;
  }
  // La guardia baja al atacar.
  if (slot === 0) fr.blockHeld = false;
  if (slot === 1) fr.aiGuard = false;
  fr.cd[slot][kind] = now + cd[kind];
  // Cadenas (Yordi 2026-12-09): solo el jugador encadena; la IA
  // sigue alternando CrossFlowLeft/CrossFlow y Kicking. La etapa se resuelve AQUI,
  // solo cuando el golpe sale de verdad: si se resolviera en el
  // botón, cada pulsación en enfriamiento avanzaría la cadena y se
  // perdería al machacar el botón (igual que la alternancia).
  // El paso y la velocidad se guardan en el luchador y se consumen
  // al salir el golpe (f3dFireAttack): si el golpe queda en espera,
  // el paso sale con él al llegar al alcance.
  let stepVx = 0, tsMul = 1;
  if (slot === 0 && kind === 'Punching') {
    const c = f3dFreePunchChain(slot, att);
    kind = c.kind; stepVx = f3dStepSpeed(c.step); tsMul = c.tsMul;
  } else if (slot === 0 && kind === 'Kicking') {
    const c = f3dFreeKickChain(slot, att);
    kind = c.kind; stepVx = f3dStepSpeed(c.step); tsMul = c.tsMul;
  } else if (kind === 'Punching') {
    kind = f3dFreePunchKind(slot);
    tsMul = F3D_FREE_PUNCH_TS; // la IA pega a la misma velocidad de clip que el jugador (su ritmo sigue en F3D_FREE_AI_CD, 350 ms)
  } else if (kind === 'Kicking' && att.entry && att.entry.clips && att.entry.clips.PatadaLado) {
    kind = 'PatadaLado';
  } else if (kind === 'Kicking' && att.entry && att.entry.clips && att.entry.clips.KickRight) {
    // La IA alterna pierna (patadas reales 2026-12-14).
    kind = fr.kickAlt[slot] ? 'KickRight' : 'Kicking';
    fr.kickAlt[slot] = fr.kickAlt[slot] ? 0 : 1;
  }
  att.stepVx = stepVx || 0;
  att.chainTsMul = tsMul || 1;
  const res = f3dFreeDamage(slot, 1 - slot, kind);
  const contact = f3dFreeContact(att, def, kind, res.dmg, res.crit);
  f3dRealAttack(att, def, kind, contact);
  return true;
}

// Habilidad de la raza (tabla espejo RACE_ABILITIES). El
// enfriamiento viene en "rondas" en la demo: aquí 1 ronda ≈ 2 s.
// El tajo: al usarla, el jugador hace el tajo de espada 'SwordA'
// (clip 11 de ActionForge, 13f, impacto f7; Yordi 2026-12-08:
// el botón de Habilidad reproduce el tajo para probar cómo se
// ve). Solo el jugador: la IA sigue con el efecto sin tajo.
function f3dFreeAbility(slot) {
  const r = f3dReal, fr = f3dFree;
  if (!r || !fr || r.over || fr.ended || fr.paused) return false;
  const f = f3dFighters[slot];
  if (!f || f.ko || f.dead || f.hitstunT > 0) return false;
  if (f.state === 'Roll' || f.state === 'BackJump') return false; // rodando/en el salto: no se usa habilidad
  if (f.attack && !f.attack.hitDone) return false; // en pleno golpe no se usa habilidad (no romper el contacto pendiente)
  const now = performance.now();
  fr.energia = fr.energia || [0, 0];
  if (fr.energia[slot] < 100) { if (slot === 0) f3dInfo('Habilidad ' + Math.round(fr.energia[slot]) + '% · pega y recibe para llenarla'); return false; }
  const race = slot === 0 ? r.p1Race : r.p2Race;
  const ab = RACE_ABILITIES[race] || RACE_ABILITIES['Humano'];
  fr.energia[slot] = 0; ccEnergiaUI();
  fr.cd[slot].Ability = now + 800; // respiro corto; manda la barra
  const fl = fr.flags[slot];
  f3dFlash('ability');
  if (typeof ccVfxAura === 'function') ccVfxAura(f, false);
  f3dInfo('✨ ' + (slot === 0 ? r.p1Name : r.p2Name) + ' usa ' + ab.nombre);
  // Tajo de espada (jugador, GLB con SwordA): la habilidad se VE
  // como un tajo. En las razas de bloqueo ('block') el tajo
  // sustituye a la pose de guardia; el efecto (blockNext) sigue
  // funcionando igual. Sin el clip (GLB viejo), la habilidad
  // sigue con su efecto y su pose de siempre.
  const clipEsp = ccClipHabilidad(f);
  const hasEsp = !!clipEsp;
  if (hasEsp) { f3dPlayClip(f, clipEsp); f.ccHabClip = clipEsp; }
  const hasSwordA = clipEsp === 'SwordA';
  if (ab.kind === 'heal') {
    const amount = Math.min(Math.floor(f.maxHp * ab.value), f.maxHp - f.hp);
    if (amount > 0) { f.hp += amount; f3dUpdateHP(); f3dFloat(slot, '+' + amount.toLocaleString() + ' HP', 'dmg-heal'); }
  } else if (ab.kind === 'block') { fl.blockNext = true; if (!hasSwordA && !hasEsp && !f.ko && !f.dead) f3dPlayClip(f, 'Blocking'); }
  else if (ab.kind === 'reduce') { fl.reduceNext = ab.value || 0.5; }
  else if (ab.kind === 'crit') { fl.critNext = true; }
  else if (ab.kind === 'damage_mult') { fl.dmgMult = ab.value || 1.4; }
  else if (ab.kind === 'extra_attack') { fl.extraNext = true; }
  return true;
}

// ¿Está el luchador en plena voltereta? Durante el Roll los
// golpes que le llegan se esquivan (se resuelve en el contacto,
// como el bloqueo) y él no puede pegar ni cubrirse.
function f3dFreeIsRolling(f) {
  return !!f && f.state === 'Roll' && !f.ko && !f.dead;
}

// ¿Está el luchador en pleno golpe (el clip de ataque sigue
// sonando)? El reloj es el del clip, no el de pared: en un teléfono
// lento el mezclador avanza más despacio, así que se mide con
// act.time contra la duración del clip. Cuando el clip termina (o
// lo interrumpe otra cosa: reacción al golpe, KO), ya no está en
// pleno golpe y la marcha puede retomar.
// ccClipHabilidadVisible: la marcha (joystick o IA) pisaba el clip
// de habilidad/definitiva al cuadro siguiente. Mientras suena, con
// tope de 1 s reales, cuenta como pleno golpe. Un golpe recibido,
// un ataque o la voltereta lo cortan igual (cambian f.state).
const CC_HAB_MAX_S = 1.0;
function ccEnClipHabilidad(f) {
  if (!f || !f.ccHabClip || f.state !== f.ccHabClip || !f.entry || !f.entry.act) return false;
  const clip = f.entry.clips && f.entry.clips[f.state];
  if (!clip) return false;
  const ts = (typeof F3D_TS !== 'undefined' && F3D_TS[f.state]) || 1;
  return f.entry.act.time < Math.min(clip.duration, CC_HAB_MAX_S * ts);
}

function f3dFreeIsMidAttack(f) {
  if (ccEnClipHabilidad(f)) return true;
  if (!f || !f.attack || f.state !== f.attack.kind) return false;
  if (!f.entry || !f.entry.act) return false;
  const clip = f.entry.clips && f.entry.clips[f.state];
  if (!clip || !(clip.duration > 0)) return false;
  return f.entry.act.time < clip.duration;
}

// Cola de entradas del jugador (máx. 2): un toque de puño/patada
// que cae en enfriamiento o con golpe en espera no se descarta —
// se guarda y f3dFreeDrainQueue lo dispara al terminar la acción
// en curso. Sin esto, al machacar el botón se perdían toques: el
// puño tiene 150 ms de enfriamiento (el clip dura 206-238 ms a la velocidad nueva) y fuera
// de alcance solo cabe un golpe en espera, así que el jugador daba
// más golpes que los que salían. La cola no cambia el ritmo: cada
// golpe sigue respetando su enfriamiento; solo no se pierde el toque.
function f3dFreeQueueInput(kind) {
  const fr = f3dFree; if (!fr) return;
  if (fr.inputQ.length >= 2) return;
  fr.inputQ.push({ kind: kind, at: performance.now() });
  f3dFreeShowQueued();
}

// Vacía la cola de entradas (lo llama f3dFreeTick cada cuadro).
// Solo se dispara si el luchador puede pegar ahora; si no, la
// entrada se queda en cola hasta que caduque (600 ms, la ventana
// de cadena): un toque viejo no sale de sorpresa después de
// caminar, cubrirse o rodar. Solo se saca de la cola el toque que
// salió de verdad; si f3dFreeAttack lo rechaza (enfriamiento o
// golpe en espera), se reintenta en el cuadro siguiente.
function f3dFreeDrainQueue(now) {
  const fr = f3dFree; if (!fr || !fr.inputQ.length) return;
  const r = f3dReal;
  if (!r || r.over || fr.ended || fr.paused) { fr.inputQ.length = 0; f3dFreeShowQueued(); return; }
  while (fr.inputQ.length && now - fr.inputQ[0].at > 600) fr.inputQ.shift();
  if (!fr.inputQ.length) { f3dFreeShowQueued(); return; }
  const pf = f3dFighters[0];
  if (!pf || pf.ko || pf.dead || pf.hitstunT > 0 || pf.state === 'Roll' || pf.state === 'BackJump' || fr.blockHeld) return;
  const next = fr.inputQ[0];
  if (f3dFreeAttack(0, next.kind, false, true)) fr.inputQ.shift();
  f3dFreeShowQueued();
}

// Feedback visual de la cola: el botón del golpe en espera lleva
// borde dorado (.q) mientras su toque está guardado, así el toque
// se ve registrado aunque el golpe aún no haya salido.
function f3dFreeShowQueued() {
  const fr = f3dFree;
  const q = fr ? fr.inputQ : [];
  const pb = document.getElementById('f3-btn-punch');
  if (pb) pb.classList.toggle('q', q.some(function (e) { return e.kind === 'Punching'; }));
  const kb = document.getElementById('f3-btn-kick');
  if (kb) kb.classList.toggle('q', q.some(function (e) { return e.kind === 'Kicking'; }));
}

// Voltereta evasiva (clip Roll de ActionForge, 8o clip): avanza
// hacia el rival mientras rueda y esquiva los golpes que le llegan
// en ese momento. Con enfriamiento; no se rueda aturdido, en pleno
// golpe ni con la guardia arriba (la guardia baja al rodar).
function f3dFreeRoll(slot) {
  const r = f3dReal, fr = f3dFree;
  if (!r || !fr || r.over || fr.ended || fr.paused) return false;
  const f = f3dFighters[slot];
  if (!f || f.ko || f.dead || f.hitstunT > 0) return false;
  if (f.state === 'Roll' || f.state === 'BackJump') return false;
  if (f.attack && !f.attack.hitDone) return false; // en pleno golpe no se rueda
  if (!f.entry || !f.entry.clips || !f.entry.clips.Roll) return false; // GLB viejo sin Roll
  const now = performance.now();
  if (now < fr.cd[slot].Roll) return false; // enfriamiento
  if (slot === 0) fr.blockHeld = false;
  if (slot === 1) fr.aiGuard = false;
  f3dFreeCancelQueued(slot);
  // Al rodar se descarta la cola de entradas del jugador.
  if (slot === 0 && fr.inputQ) { fr.inputQ.length = 0; f3dFreeShowQueued(); }
  fr.cd[slot].Roll = now + F3D_FREE_CD.Roll;
  f3dPlayClip(f, 'Roll');
  return true;
}

// Salto hacia atras (Yordi 2026-12-14): sustituye a caminar hacia
// atras en combate libre, para el jugador (joystick/tecla atras) y
// para la retirada de la IA. Sin clip BackJump (GLB viejo de
// respaldo) devuelve false y el que llama camina hacia atras como
// antes. No da esquiva (eso es el Roll): si le pegan en el aire,
// la reaccion al golpe corta el salto. Al terminar el clip, el
// mezclador lo devuelve a Idle (F3D_ONESHOT) y mantener atras
// encadena otro salto tras la pausa de aterrizaje.
function f3dFreeBackJump(slot) {
  const r = f3dReal, fr = f3dFree;
  if (!r || !fr || r.over || fr.ended || fr.paused) return false;
  const f = f3dFighters[slot];
  if (!f || f.ko || f.dead || f.hitstunT > 0) return false;
  if (f.state === 'BackJump' || f.state === 'Roll') return false;
  if (f3dFreeIsMidAttack(f)) return false; // en pleno golpe no se salta
  if (!f.entry || !f.entry.clips || !f.entry.clips.BackJump) return false;
  const now = performance.now();
  if (now < fr.cd[slot].BackJump) return false; // pausa de aterrizaje
  fr.cd[slot].BackJump = now + F3D_FREE_CD.BackJump;
  f.moveDir = -1;
  f3dPlayClip(f, 'BackJump', 0.08);
  return true;
}
function f3dFreeHasBackJump(f) {
  return !!(f && f.entry && f.entry.clips && f.entry.clips.BackJump);
}

// Guardia mantenida del jugador (botón Defender o L/S). En pleno
// golpe no se cubre: el puño ya salió.
function f3dFreeSetBlock(on) {
  const fr = f3dFree;
  if (!fr || fr.ended || fr.paused) return;
  const pf = f3dFighters[0];
  if (!pf || pf.ko || pf.dead) return;
  if (pf.state === 'Roll' || pf.state === 'BackJump') return; // rodando/en el salto: no se cubre
  if (on && pf.attack && !pf.attack.hitDone) return;
  if (on) f3dFreeCancelQueued(0);
  // Al cubrirse se descarta la cola de entradas: el puño guardado
  // no sale de sorpresa al bajar la guardia.
  if (on && fr.inputQ) { fr.inputQ.length = 0; f3dFreeShowQueued(); }
  fr.blockHeld = on;
  if (on && pf.hitstunT <= 0 && pf.state !== 'Blocking') f3dPlayClip(pf, 'Blocking');
  if (!on && pf.state === 'Blocking') f3dPlayClip(pf, 'Idle');
}

// Quita los golpes en espera de un luchador (al retroceder o al
// cubrirse: el puño que caminaba hacia el alcance ya no sale).
function f3dFreeCancelQueued(slot) {
  const r = f3dReal;
  if (!r || !r.pendingQ) return;
  const f = f3dFighters[slot];
  // Sin golpe en espera no hay paso que dar: se limpia el impulso
  // y la velocidad de cadena que dejó el golpe cancelado, para que
  // no se apliquen al siguiente golpe que salga.
  if (f) { f.stepVx = 0; f.chainTsMul = 0; }
  r.pendingQ = r.pendingQ.filter(function (p) { return p.att !== f; });
  if (r.pending && r.pending.att === f) r.pending = r.pendingQ[0] || null;
}

// Teclas de PC (configurables, botón ⚙): una tecla por acción.
// Las flechas ←/→ siempre son alias de moverse. Se guardan en
// localStorage ('cc_free_keys') para que persistan.
function f3dFreeDefaultKeys() { return { forward: 'KeyD', back: 'KeyA', punch: 'KeyJ', kick: 'KeyK', block: 'KeyL', ability: 'Space', roll: 'ShiftLeft' }; }
function f3dFreeLoadKeys() {
  const d = f3dFreeDefaultKeys();
  try {
    const raw = localStorage.getItem('cc_free_keys');
    if (!raw) return d;
    const o = JSON.parse(raw);
    ['forward', 'back', 'punch', 'kick', 'block', 'ability', 'roll'].forEach(function (k) { if (typeof o[k] === 'string' && o[k]) d[k] = o[k]; });
  } catch (e) {}
  return d;
}
function f3dFreeSaveKeys(bind) {
  try { localStorage.setItem('cc_free_keys', JSON.stringify(bind)); } catch (e) {}
}
function f3dFreeKeyName(code) {
  if (!code) return '—';
  if (code.indexOf('Key') === 0) return code.slice(3);
  if (code.indexOf('Digit') === 0) return code.slice(5);
  const names = { Space: 'Espacio', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', AltLeft: 'Alt', AltRight: 'Alt', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab' };
  return names[code] || code;
}
// ¿Entra desde el teléfono? Joystick de consola; si no, teclado de
// PC. Automático: el jugador no elige nada al entrar.
function f3dFreeIsTouch() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
  if (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) return true;
  return 'ontouchstart' in window;
}

// Empieza el combate libre (lo llama el onReady de
// f3dStartRealBattle cuando la escena está lista). Las stats son
// las de la demo local (battleState, como la automática).
function f3dFreeStart() {
  const r = f3dReal;
  if (!r || r.kind !== 'free' || !r.ready) return;
  const s1 = (battleState && battleState.p1) ? battleState.p1.stats : { atq: 100, def: 0 };
  const s2 = (battleState && battleState.p2) ? battleState.p2.stats : { atq: 100, def: 0 };
  // Solo Libre: ataque ×0.85 (ver F3D_FREE_ATK_MUL). Se COPIAN los stats: battleState y los stats base globales no se tocan (la demo y los demás modos usan los reales).
  const fs1 = Object.assign({}, s1, { atq: Math.round(s1.atq * F3D_FREE_ATK_MUL) });
  const fs2 = Object.assign({}, s2, { atq: Math.round(s2.atq * F3D_FREE_ATK_MUL) });
  f3dFree = {
    stats: [fs1, fs2],
    flags: [{}, {}],
    cd: [{ Punching: 0, Kicking: 0, Ability: 0, Roll: 0, BackJump: 0 }, { Punching: 0, Kicking: 0, Ability: 0, Roll: 0, BackJump: 0 }],
    energia: [0, 0], // ccBarraHabilidad20261229
    punchAlt: [0, 0], // alternancia de brazos (Yordi 2026-12-08): 0 = CrossFlowLeft (izquierda), 1 = CrossFlow (derecha)
    kickAlt: [0, 0], // alternancia de pierna de la IA: 0 = Kicking, 1 = KickRight
    punchChain: [0, 0], punchChainAt: [0, 0], // cadena de puños (Yordi 2026-12-09): etapa 0..2 y contacto esperado del último golpe
    kickChain: [0, 0], kickChainAt: [0, 0], // cadena de patadas: etapa 0..2 y contacto esperado del último golpe
    move: 0, blockHeld: false, keys: {}, joyActive: false,
    inputQ: [], // cola de entradas del jugador (máx. 2): el toque que cae en enfriamiento o con golpe en espera sale al terminar la acción en curso, no se pierde (ver f3dFreeQueueInput/f3dFreeDrainQueue)
    ai: { nextAtk: performance.now() + 1200, retreatUntil: 0, guardUntil: 0, abilityAt: 0 },
    aiGuard: false, ended: false, returnTimer: 0,
    // Controles: teclas de PC (localStorage o valores por defecto),
    // pausa al abrir la configuración y captura de tecla.
    bind: f3dFreeLoadKeys(), paused: false, capturing: null, pausedAt: 0,
    onKeyDown: f3dFreeKeyDown, onKeyUp: f3dFreeKeyUp,
  };
  // Nombre de la habilidad en el botón.
  const ab = RACE_ABILITIES[r.p1Race] || RACE_ABILITIES['Humano'];
  const abBtn = document.getElementById('f3-btn-ability');
  if (abBtn) { abBtn.textContent = 'D'; abBtn.title = 'D · ' + ab.nombre; }
  // Detección automática del dispositivo: teléfono → joystick de
  // consola; PC → teclado con botón de configuración. Sin elegir nada.
  const touch = f3dFreeIsTouch();
  const tEl = document.getElementById('f3-free-touch');
  if (tEl) tEl.classList.toggle('hidden', !touch);
  const kEl = document.getElementById('f3-free-kb');
  if (kEl) kEl.classList.toggle('hidden', touch);
  if (!touch) f3dFreeUpdateKbHints();
  ccEnergiaUI();
  f3dInfo('Combate libre · muévete y pega cuando quieras');
  ccPruebaDefinitiva();
  f3dFreeBind();
  f3dFree.onKeyDown = f3dFreeKeyDown;
  f3dFree.onKeyUp = f3dFreeKeyUp;
}

// Teclas y controles táctiles. Se enlazan UNA sola vez (los
// manejadores leen el f3dFree actual y no hacen nada sin pelea
// libre activa); f3dFreeStop solo limpia el estado, no los
// listeners, para no duplicarlos en la siguiente pelea.
function f3dFreeBind() {
  if (f3dFreeBound) return;
  f3dFreeBound = true;
  // Teclado de PC con las teclas configuradas (fr.bind). Si se
  // está capturando una tecla para la configuración, esa pulsación
  // se guarda y no juega; si la pelea está en pausa, no se juega.
  f3dFreeKeyDown = function (e) {
    if (!f3dFree) return;
    const fr = f3dFree;
    if (fr.capturing) {
      e.preventDefault();
      if (e.code === 'Escape') { fr.capturing = null; }
      else { fr.bind[fr.capturing] = e.code; f3dFreeSaveKeys(fr.bind); fr.capturing = null; }
      f3dFreeRenderKeysModal();
      f3dFreeUpdateKbHints();
      return;
    }
    if (fr.paused) return;
    const c = e.code, b = fr.bind;
    if (c === 'ArrowUp') { fr.keys.up = true; e.preventDefault(); }
    else if (c === 'ArrowDown') { fr.keys.down = true; e.preventDefault(); }
    else if (c === 'ArrowLeft' || c === b.back) { fr.keys.left = true; e.preventDefault(); }
    else if (c === 'ArrowRight' || c === b.forward) { fr.keys.right = true; e.preventDefault(); }
    else if (c === b.punch) { if (!e.repeat) f3dFreeAttack(0, 'Punching'); e.preventDefault(); }
    else if (c === b.kick) { if (!e.repeat) f3dFreeAttack(0, 'Kicking'); e.preventDefault(); }
    else if (c === b.block) { if (!e.repeat) f3dFreeSetBlock(true); e.preventDefault(); }
    else if (c === b.roll) { if (!e.repeat) f3dFreeRoll(0); e.preventDefault(); }
    else if (c === b.ability) { if (!e.repeat) f3dFreeAbility(0); e.preventDefault(); }
  };
  f3dFreeKeyUp = function (e) {
    if (!f3dFree) return;
    const fr = f3dFree, c = e.code, b = fr.bind;
    if (c === 'ArrowUp') fr.keys.up = false;
    else if (c === 'ArrowDown') fr.keys.down = false;
    else if (c === 'ArrowLeft' || c === b.back) fr.keys.left = false;
    else if (c === 'ArrowRight' || c === b.forward) fr.keys.right = false;
    else if (c === b.block) f3dFreeSetBlock(false);
  };
  window.addEventListener('keydown', f3dFreeKeyDown);
  window.addEventListener('keyup', f3dFreeKeyUp);
  // Joystick horizontal (adelante/atrás): la perilla sigue al dedo.
  const joy = document.getElementById('f3-joy');
  if (joy) {
    joy.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { joy.setPointerCapture(e.pointerId); } catch (err) {}
      if (!f3dFree) return;
      f3dFree.joyActive = true;
      f3dFreeJoyMove(e.clientX, e.clientY);
    });
    joy.addEventListener('pointermove', function (e) {
      if (f3dFree && f3dFree.joyActive) f3dFreeJoyMove(e.clientX, e.clientY);
    });
    const joyEnd = function () {
      if (!f3dFree) return;
      f3dFree.joyActive = false;
      f3dFreeJoyEnd();
    };
    joy.addEventListener('pointerup', joyEnd);
    joy.addEventListener('pointercancel', joyEnd);
  }
  const bindBtn = function (id, down, up) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); if (f3dFree) down(); });
    if (up) {
      el.addEventListener('pointerup', function () { if (f3dFree) up(); });
      el.addEventListener('pointercancel', function () { if (f3dFree) up(); });
      el.addEventListener('pointerleave', function () { if (f3dFree) up(); });
    }
  };
  bindBtn('f3-btn-punch', function () { f3dFreeAttack(0, 'Punching'); });
  bindBtn('f3-btn-kick', function () { f3dFreeAttack(0, 'Kicking'); });
  bindBtn('f3-btn-block', function () { f3dFreeSetBlock(true); }, function () { f3dFreeSetBlock(false); });
  bindBtn('f3-btn-ability', function () { f3dFreeAbility(0); });
  bindBtn('f3-btn-roll', function () { f3dFreeRoll(0); });
}

function f3dFreeJoyMove(clientX, clientY) {
  const joy = document.getElementById('f3-joy');
  if (!joy || !f3dFree) return;
  const rect = joy.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const max = rect.width / 2;
  let dx = Math.max(-max, Math.min(max, clientX - cx));
  let dy = Math.max(-max, Math.min(max, (clientY || cy) - cy));
  const knob = document.getElementById('f3-joy-knob');
  if (knob) knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
  f3dFree.move = dx > 12 ? 1 : dx < -12 ? -1 : 0;
  // Lateral: joystick arriba/abajo = paso de lado (Yordi 2026-12-28).
  f3dFree.strafe = dy < -12 ? -1 : dy > 12 ? 1 : 0;
}

function f3dFreeJoyEnd() {
  const knob = document.getElementById('f3-joy-knob');
  if (knob) knob.style.transform = 'translate(-50%,-50%)';
  if (f3dFree) { f3dFree.move = 0; f3dFree.strafe = 0; }
}

// Un cuadro del combate libre (lo llama f3dTick): movimiento del
// jugador, IA, enfriamientos en los botones y fin por KO.
function f3dFreeTick() {
  const r = f3dReal, fr = f3dFree;
  if (!r || !fr || r.kind !== 'free' || !r.ready) return;
  // En pausa (configurando teclas) no se mueve nadie ni ataca la IA.
  if (fr.paused) return;
  const pf = f3dFighters[0], af = f3dFighters[1];
  if (!pf || !af) return;
  ccCheckMareado(pf); ccCheckMareado(af);
  const now = performance.now();
  // Fin: el KO lo marcó el contacto (f3dApplyKO → r.over) y el
  // cartel ya está visible. A los 2,6 s se vuelve a la Arena, sin
  // recompensa (demo) y sin pasar por showBattleResult.
  if (r.over) {
    if (!fr.ended) {
      fr.ended = true;
      f3dFreeHideControls();
      fr.returnTimer = setTimeout(function () {
        if (f3dReal !== r) return;
        f3dFreeStop();
        resetArena();
        showView('view-arena');
      }, 2600);
    }
    return;
  }
  // ---- Jugador: movimiento ----
  let mv = fr.move;
  if (fr.keys.left) mv = -1; else if (fr.keys.right) mv = 1;
  let strafe = fr.strafe || 0;
  if (fr.keys.up) strafe = -1; else if (fr.keys.down) strafe = 1;
  const hasQueued = r.pendingQ && r.pendingQ.some(function (p) { return p.att === pf; });
  if (pf.hitstunT <= 0 && !pf.ko && !pf.dead && pf.state !== 'Roll' && pf.state !== 'BackJump') {
    if (fr.blockHeld) {
      // Con la guardia arriba no se camina; se refresca la pose.
      pf.moveDir = 1;
      if (pf.state !== 'Blocking') f3dPlayClip(pf, 'Blocking');
    } else if (strafe !== 0 && mv === 0 && pf.entry && pf.entry.clips &&
               (strafe < 0 ? pf.entry.clips.PasoIzquierda : pf.entry.clips.PasoDerecha)) {
      // Paso lateral (4/5 de Yordi): arriba/izquierda y
      // abajo/derecha mueven en profundidad sin bajar la guardia.
      pf.strafeDir = strafe;
      const clipLat = strafe < 0 ? 'PasoIzquierda' : 'PasoDerecha';
      if (pf.state !== clipLat && !f3dFreeIsMidAttack(pf)) f3dPlayClip(pf, clipLat);
    } else if (mv < 0 && pf.entry && pf.entry.clips && pf.entry.clips.CaminarAtras) {
      // Atras caminando (eleccion Yordi 2026-12-28), ya no salto.
      f3dFreeCancelQueued(0);
      pf.moveDir = -1;
      if (pf.state !== 'CaminarAtras' && !f3dFreeIsMidAttack(pf)) f3dPlayClip(pf, 'CaminarAtras');
    } else if (mv < 0 && f3dFreeHasBackJump(pf)) {
      // Atras = salto hacia atras (Yordi 2026-12-14), no caminar
      // con el clip de adelante. Al retroceder se cancela el golpe
      // en espera. En pleno golpe o en la pausa de aterrizaje se
      // queda en Idle: nunca se ve la caminata hacia adelante.
      f3dFreeCancelQueued(0);
      pf.moveDir = -1;
      if (!f3dFreeBackJump(0) && pf.state === 'Walking' && !f3dFreeIsMidAttack(pf)) f3dPlayClip(pf, 'Idle');
    } else if (mv !== 0) {
      // Al retroceder se cancela el golpe en espera (ya no sale).
      if (mv < 0) f3dFreeCancelQueued(0);
      pf.moveDir = mv;
      const dist = Math.abs(af.x - pf.x);
      // En la separación mínima no se vuelve a poner Walking (el
      // paso fijo ya lo pasa a Idle): así no parpadea la animación.
      if (mv < 0 || dist > f3dPairMinSep() + 0.05) {
        // En pleno golpe no se cambia a Walking: el clip del puño
        // se cortaba a 1 cuadro de salir (el daño caía igual por
        // la red de seguridad del contacto) y el personaje se veía
        // caminar en vez de pegar — el jugador daba más golpes que
        // los que se veían. Al terminar el clip, la marcha retoma sola.
        if (pf.state !== 'Walking' && !f3dFreeIsMidAttack(pf)) f3dPlayClip(pf, 'Walking');
      }
    } else if (!hasQueued && (pf.state === 'Walking' || pf.state === 'CaminarGrande' ||
               pf.state === 'CaminarAtras' || pf.state === 'PasoIzquierda' ||
               pf.state === 'PasoDerecha')) {
      pf.moveDir = 1; pf.strafeDir = 0;
      f3dPlayClip(pf, 'Idle');
    }
  }
  // ---- IA ----
  f3dFreeAI(now);
  // ---- Entradas en cola (jugador): el toque que cayó en
  // enfriamiento o con golpe en espera sale ahora, sin perderse.
  f3dFreeDrainQueue(now);
  // ---- Enfriamientos en los botones ----
  const pb = document.getElementById('f3-btn-punch');
  if (pb) pb.classList.toggle('cd', now < fr.cd[0].Punching);
  const kb = document.getElementById('f3-btn-kick');
  if (kb) kb.classList.toggle('cd', now < fr.cd[0].Kicking);
  const ab = document.getElementById('f3-btn-ability');
  if (ab) ab.classList.toggle('cd', !fr.energia || fr.energia[0] < 100);
  const rb = document.getElementById('f3-btn-roll');
  if (rb) rb.classList.toggle('cd', now < fr.cd[0].Roll);
}

// IA simple: acercarse, pegar en alcance, cubrirse a veces del
// golpe que viene y retroceder de vez en cuando. Actúa por su
// cuenta, sin rondas ni turnos.
function f3dFreeAI(now) {
  const r = f3dReal, fr = f3dFree;
  if (!r || !fr || r.over || fr.ended) return;
  const af = f3dFighters[1], pf = f3dFighters[0];
  if (!af || !pf || af.ko || af.dead) return;
  if (af.hitstunT > 0) return; // aturdida: ni se mueve ni pega
  if (r.ccMareadoPauseUntil && now < r.ccMareadoPauseUntil) return; // pausa Mareado visible
  if (typeof ccEsPruebaDefinitiva === 'function' && ccEsPruebaDefinitiva()) {
    // Prueba definitiva: rival pausado hasta el Mareado y durante
    // la ventana, para poder hacer la serie sin latencia en contra.
    if (!fr.ccPruebaUltDone) { af.moveDir = 0; fr.aiGuard = false; f3dFreeCancelQueued(1); fr.ai.nextAtk = now + 60000; fr.ai.guardUntil = 0; fr.ai.retreatUntil = 0; if (af.state !== 'Idle' && !f3dFreeIsMidAttack(af) && !(fr.mareado && fr.mareado.slot === 1)) f3dPlayClip(af, 'Idle'); return; }
  }
  const ai = fr.ai;
  if (af.state === 'BackJump') { fr.aiGuard = false; return; } // en el aire: aterriza primero
  const dist = Math.abs(pf.x - af.x);
  const punchRange = f3dAtkRange('Punching', af, pf);
  const aiQueued = r.pendingQ && r.pendingQ.some(function (p) { return p.att === af; });
  // Guardia: se mantiene mientras dura y se refresca la pose.
  if (now < ai.guardUntil) {
    fr.aiGuard = true;
    af.moveDir = 1;
    if (af.state !== 'Blocking') f3dPlayClip(af, 'Blocking');
    return;
  }
  fr.aiGuard = false;
  // Retirada: salta hacia atras (Yordi 2026-12-14; cancela su
  // golpe en espera). Sin clip BackJump camina hacia atras como
  // antes; en la pausa de aterrizaje se queda en Idle.
  if (now < ai.retreatUntil) {
    af.moveDir = -1;
    f3dFreeCancelQueued(1);
    if (af.entry && af.entry.clips && af.entry.clips.CaminarAtras) {
      if (af.state !== 'CaminarAtras' && !f3dFreeIsMidAttack(af)) f3dPlayClip(af, 'CaminarAtras');
    } else if (f3dFreeHasBackJump(af)) {
      if (!f3dFreeBackJump(1) && af.state === 'Walking' && !f3dFreeIsMidAttack(af)) f3dPlayClip(af, 'Idle');
    } else if (af.state !== 'Walking' && !f3dFreeIsMidAttack(af)) f3dPlayClip(af, 'Walking');
    return;
  }
  // Lejos: acercarse. Si el jugador está en pleno golpe y cerca,
  // a veces levanta la guardia en vez de acercarse.
  if (dist > punchRange) {
    af.moveDir = 1;
    if (pf.attack && !pf.attack.hitDone && dist < 1.8 && Math.random() < 0.25) {
      ai.guardUntil = now + 500;
      return;
    }
    if (af.state !== 'Walking' && !f3dFreeIsMidAttack(af)) f3dPlayClip(af, 'Walking');
    return;
  }
  // En alcance: atacar, cubrirse o retroceder.
  af.moveDir = 1;
  if (now >= ai.nextAtk) {
    const roll = Math.random();
    if (roll < 0.12) { // retrocede un poco
      ai.retreatUntil = now + 600;
      ai.nextAtk = now + 1200;
    } else if (roll < 0.30 && pf.attack && !pf.attack.hitDone) { // se cubre del golpe que viene
      ai.guardUntil = now + 550;
      ai.nextAtk = now + 900;
    } else {
      const kind = (roll < 0.72 || now < fr.cd[1].Kicking) ? 'Punching' : 'Kicking';
      if (f3dFreeAttack(1, kind)) ai.nextAtk = now + 700 + Math.random() * 600;
      else ai.nextAtk = now + 300; // no pudo (enfriamiento): reintenta pronto
    }
  } else if ((af.state === 'Walking' || af.state === 'CaminarGrande' || af.state === 'CaminarAtras') && !aiQueued) {
    // Esperando el siguiente golpe: quieta, salvo que camine hacia
    // el alcance por un golpe en espera.
    f3dPlayClip(af, 'Idle');
  }
  // Habilidad de la IA cuando le conviene (cura con poca vida, o
  // de vez en cuando). Se revisa cada medio segundo, no cada cuadro.
  if (now >= ai.abilityAt) {
    ai.abilityAt = now + 500;
    if (fr.energia && fr.energia[1] >= 100) f3dFreeAbility(1); // ccBarraHabilidad20261229 IA usa al llenar
  }
}

// ---- Configuración de teclas (PC) ----
const F3D_FREE_KEY_LABELS = { forward: 'Adelante', back: 'Atrás', punch: 'Puño', kick: 'Patada', block: 'Defender', ability: 'Habilidad', roll: 'Esquivar' };

// Texto de ayuda en PC con las teclas actuales.
function f3dFreeUpdateKbHints() {
  const fr = f3dFree; if (!fr) return;
  const el = document.getElementById('f3-free-kb-hint');
  if (!el) return;
  const b = fr.bind, n = f3dFreeKeyName;
  el.textContent = n(b.back) + '/' + n(b.forward) + ' o ←/→ moverse · ' + n(b.punch) + ' puño · ' + n(b.kick) + ' patada · ' + n(b.block) + ' defender · ' + n(b.roll) + ' esquivar · ' + n(b.ability) + ' habilidad';
}

// Filas del modal de teclas (una por acción, con su tecla actual).
function f3dFreeRenderKeysModal() {
  const fr = f3dFree;
  const box = document.getElementById('f3-keys-rows');
  if (!box) return;
  box.innerHTML = '';
  if (!fr) return;
  Object.keys(F3D_FREE_KEY_LABELS).forEach(function (act) {
    const row = document.createElement('div');
    row.className = 'flex justify-between items-center w-full max-w-xs bg-panel2 rounded-xl px-3 py-2 mb-2';
    const lab = document.createElement('span');
    lab.className = 'text-xs font-bold';
    lab.textContent = F3D_FREE_KEY_LABELS[act];
    const btn = document.createElement('button');
    btn.className = 'bg-panel border border-gray-500 text-white font-bold py-1 px-4 rounded-lg text-xs';
    btn.textContent = fr.capturing === act ? 'Pulsa una tecla…' : f3dFreeKeyName(fr.bind[act]);
    btn.onclick = function () { if (f3dFree) { f3dFree.capturing = act; f3dFreeRenderKeysModal(); } };
    row.appendChild(lab);
    row.appendChild(btn);
    box.appendChild(row);
  });
}

// Abrir la configuración (botón ⚙ en PC): la pelea se PAUSA — se
// cancelan los golpes en espera, los que ya iban en el aire se
// resuelven ahora (no a mitad de la pausa) y los dos quedan quietos.
function f3dFreeOpenKeys() {
  const fr = f3dFree;
  if (!fr || fr.ended) return;
  const now = performance.now();
  fr.paused = true;
  fr.pausedAt = now;
  fr.capturing = null;
  fr.blockHeld = false;
  fr.aiGuard = false;
  fr.move = 0;
  fr.keys.left = false; fr.keys.right = false;
  f3dFreeCancelQueued(0);
  f3dFreeCancelQueued(1);
  if (fr.inputQ) { fr.inputQ.length = 0; f3dFreeShowQueued(); }
  [0, 1].forEach(function (i) {
    const f = f3dFighters[i];
    if (f && f.attack && !f.attack.hitDone) f3dFireContact(f);
    if (f && !f.ko && !f.dead && f.state !== 'Idle') f3dPlayClip(f, 'Idle');
  });
  f3dInfo('⏸ Pausa · configura tus teclas');
  f3dFreeRenderKeysModal();
  const m = document.getElementById('f3-keys-modal');
  if (m) m.classList.remove('hidden');
}

// Cerrar la configuración: la pausa NO cuenta en los enfriamientos
// ni en la IA (se les suma el tiempo pausado).
function f3dFreeCloseKeys() {
  const fr = f3dFree;
  const m = document.getElementById('f3-keys-modal');
  if (m) m.classList.add('hidden');
  if (!fr) return;
  if (fr.paused) {
    const shift = performance.now() - (fr.pausedAt || performance.now());
    if (shift > 0) {
      fr.ai.nextAtk += shift; fr.ai.retreatUntil += shift; fr.ai.guardUntil += shift; fr.ai.abilityAt += shift;
      [0, 1].forEach(function (s) {
        ['Punching', 'Kicking', 'Ability', 'Roll', 'BackJump'].forEach(function (k) { if (fr.cd[s][k]) fr.cd[s][k] += shift; });
      });
    }
    fr.paused = false;
    fr.capturing = null;
    f3dInfo('Combate libre · muévete y pega cuando quieras');
  }
}

function f3dFreeResetKeys() {
  if (!f3dFree) return;
  f3dFree.bind = f3dFreeDefaultKeys();
  f3dFreeSaveKeys(f3dFree.bind);
  f3dFree.capturing = null;
  f3dFreeRenderKeysModal();
  f3dFreeUpdateKbHints();
}

function f3dFreeHideControls() {
  const c = document.getElementById('f3-free-controls');
  if (c) c.classList.add('hidden');
}

// Salir del combate libre: limpia el estado y el temporizador de
// vuelta (los listeners se enlazaron una sola vez y no hacen nada
// sin pelea activa). También cierra el modal de teclas si quedó abierto.
function f3dFreeStop() {
  const fr = f3dFree;
  f3dFree = null;
  if (fr && fr.returnTimer) clearTimeout(fr.returnTimer);
  f3dFreeShowQueued(); // quita el borde dorado de la cola si quedó
  const ccBtnDef = document.getElementById('cc-btn-activar-definitiva');
  if (ccBtnDef) ccBtnDef.style.display = 'none';
  f3dFreeHideControls();
  const m = document.getElementById('f3-keys-modal');
  if (m) m.classList.add('hidden');
  const knob = document.getElementById('f3-joy-knob');
  if (knob) knob.style.transform = 'translate(-50%,-50%)';
}

function f3dInit() {
  if (f3dSceneReady) { f3dStart(); f3dLoadRealPairIfNeeded(); return; }
  f3dEnsureThree(function () {
    if (typeof THREE === 'undefined') { f3dRealFail(); return; }
    if (!f3dSceneReady && !f3dBuildScene()) { f3dRealFail(); return; }
    f3dLoadRealPairIfNeeded();
    f3dStart();
  });
}

window.addEventListener('resize', function () {
  if (document.body.classList.contains('cc-fight-full')) { window.scrollTo(0,0); var mc=document.getElementById('main-content'); if(mc) mc.scrollTop=0; }
  if (f3dSceneReady) f3dFrameCamera();
});
document.addEventListener('fullscreenchange', function(){ setTimeout(function(){ window.scrollTo(0,0); if(f3dSceneReady) f3dFrameCamera(); },120); });
