// =============================================
// SONIDO DE COMBATE LIBRE (tarea 3, 2026-12-31): reacciones de voz
// por raza sintetizadas con Web Audio. Sin archivos ni licencias de
// terceros y sin descarga extra. La frase hablada en habilidad y
// victoria queda pendiente de voces con licencia; por ahora, grito.
// No toca el combate: envuelve sus funciones y escucha.
// =============================================
// [tono Hz, forma, formante Hz, aspereza 0-1] — fijo por raza.
const CC_VOZ = {
  elfo: [330, 'triangle', 1500, 0.05], enano: [135, 'sawtooth', 620, 0.35],
  humano: [185, 'sawtooth', 950, 0.15], orco: [95, 'sawtooth', 480, 0.6],
  goblin: [390, 'square', 1800, 0.4], mediano: [285, 'triangle', 1250, 0.1],
  gnomo: [430, 'triangle', 1650, 0.15], draconido: [110, 'sawtooth', 700, 0.7],
  tiefling: [230, 'sawtooth', 1150, 0.25], lagarto: [160, 'square', 2100, 0.8],
  tabaxi: [350, 'sawtooth', 2000, 0.3], minotauro: [75, 'sawtooth', 380, 0.5],
  forjado: [120, 'square', 850, 0.1], ciborg: [210, 'square', 1350, 0.05],
  alienigena: [520, 'sine', 2400, 0.2],
};
// Notas: [inicio s, duración s, tono desde, tono hasta, volumen].
const CC_GESTO = {
  ataque: [[0, 0.09, 1.15, 0.95, 0.35]],
  bloqueo: [[0, 0.07, 0.8, 0.75, 0.45]],
  combo: [[0, 0.08, 1.1, 1.3, 0.45], [0.09, 0.16, 1.4, 1.1, 0.55]],
  dano: [[0, 0.17, 1.3, 0.8, 0.5]],
  muerte: [[0, 0.75, 1.2, 0.4, 0.6]],
  habilidad: [[0, 0.14, 1.0, 1.5, 0.55], [0.15, 0.34, 1.5, 1.35, 0.65]],
  victoria: [[0, 0.13, 1.0, 1.0, 0.5], [0.16, 0.13, 1.25, 1.25, 0.55], [0.32, 0.45, 1.5, 1.55, 0.65]],
};
// Pausa mínima (ms) para no amontonar al machacar botones.
const CC_SON_PAUSA = { ataque: 450, bloqueo: 200, dano: 220 };
const CC_SON = { ctx: null, salida: null, ruido: null, btn: null, ultimo: [0, 0], mute: false };
try { CC_SON.mute = localStorage.getItem('ccSonidoMute') === '1'; } catch (e) {}

// Crea el audio una vez y precarga el ruido del combate.
function ccSonidoPreparar() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!CC_SON.ctx) {
    const c = new AC();
    const comp = c.createDynamicsCompressor(); // volumen parejo entre razas
    const master = c.createGain();
    master.gain.value = 0.5;
    comp.connect(master); master.connect(c.destination);
    const ruido = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    CC_SON.ctx = c; CC_SON.salida = comp; CC_SON.ruido = ruido;
  }
  if (CC_SON.ctx.state === 'suspended') CC_SON.ctx.resume();
  return CC_SON.ctx;
}

function ccSonido(slot, tipo) {
  try {
    if (CC_SON.mute) return;
    const f = f3dFighters[slot];
    const voz = CC_VOZ[f && f.def && f.def.id] || CC_VOZ.humano;
    const gesto = CC_GESTO[tipo];
    if (!gesto) return;
    const ahora = performance.now();
    if (CC_SON_PAUSA[tipo] && ahora - CC_SON.ultimo[slot] < CC_SON_PAUSA[tipo]) return;
    const c = ccSonidoPreparar();
    if (!c) return;
    CC_SON.ultimo[slot] = ahora;
    const tono = voz[0], forma = voz[1], formante = voz[2], aspereza = voz[3];
    gesto.forEach(function (n) {
      const t = c.currentTime + n[0], fin = t + n[1];
      const env = c.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(n[4], t + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, fin);
      const filtro = c.createBiquadFilter();
      filtro.type = 'bandpass';
      filtro.frequency.value = formante;
      filtro.Q.value = 1.4;
      filtro.connect(env); env.connect(CC_SON.salida);
      const osc = c.createOscillator();
      osc.type = forma;
      osc.frequency.setValueAtTime(tono * n[2], t);
      osc.frequency.exponentialRampToValueAtTime(tono * n[3], fin);
      osc.connect(filtro);
      osc.start(t); osc.stop(fin);
      if (aspereza > 0) {
        const src = c.createBufferSource();
        src.buffer = CC_SON.ruido;
        const g = c.createGain();
        g.gain.value = aspereza * 0.5;
        src.connect(g); g.connect(filtro);
        src.start(t); src.stop(fin);
      }
    });
  } catch (e) {} // el sonido nunca puede romper la pelea
}

function ccSonidoBotonTexto() {
  if (CC_SON.btn) {
    CC_SON.btn.textContent = CC_SON.mute ? '🔇' : '🔊';
    CC_SON.btn.setAttribute('aria-pressed', String(CC_SON.mute));
  }
}

function ccSonidoMute() {
  CC_SON.mute = !CC_SON.mute;
  try { localStorage.setItem('ccSonidoMute', CC_SON.mute ? '1' : '0'); } catch (e) {}
  ccSonidoBotonTexto();
  return CC_SON.mute;
}

function ccSonidoBoton(visible) {
  if (!CC_SON.btn) {
    if (!visible) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Silenciar sonido');
    b.style.cssText = 'position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:99990;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.4);background:rgba(20,20,30,.55);font-size:18px;';
    b.onclick = function () { ccSonidoMute(); b.blur(); };
    document.body.appendChild(b);
    CC_SON.btn = b;
    ccSonidoBotonTexto();
  }
  CC_SON.btn.style.display = visible ? 'block' : 'none';
}

// Enganches: se envuelve cada función del combate, sin editarla.
(function () {
  // El navegador solo deja sonar después de un toque o tecla.
  const desbloquear = function () { try { ccSonidoPreparar(); } catch (e) {} };
  addEventListener('pointerdown', desbloquear);
  addEventListener('keydown', desbloquear);

  const inicio = f3dFreeStart;
  f3dFreeStart = function () {
    const res = inicio.apply(this, arguments);
    if (f3dFree) { CC_SON.ultimo = [0, 0]; ccSonidoBoton(true); }
    return res;
  };
  const parar = f3dFreeStop;
  f3dFreeStop = function () {
    ccSonidoBoton(false);
    return parar.apply(this, arguments);
  };
  const atacar = f3dFreeAttack;
  f3dFreeAttack = function (slot) {
    const habiaMareado = !!(f3dFree && f3dFree.mareado);
    const salio = atacar.apply(this, arguments);
    if (salio) ccSonido(slot, habiaMareado && !f3dFree.mareado ? 'habilidad' : 'ataque');
    return salio;
  };
  const habilidad = f3dFreeAbility;
  f3dFreeAbility = function (slot) {
    const salio = habilidad.apply(this, arguments);
    if (salio) ccSonido(slot, 'habilidad');
    return salio;
  };
  const contacto = f3dFreeContact;
  f3dFreeContact = function (att, def, kind) {
    const golpe = contacto.apply(this, arguments);
    const aplicar = golpe.applyChanges;
    let sonado = false;
    golpe.applyChanges = function () {
      const antes = def.hp;
      const res = aplicar.apply(this, arguments);
      if (sonado) return res;
      sonado = true;
      if (golpe.blocked) ccSonido(def.slot, 'bloqueo');
      else if (def.hp < antes) {
        if (kind === 'Gancho' || kind === 'PatadaGirando') ccSonido(att.slot, 'combo');
        if (def.hp > 0) ccSonido(def.slot, 'dano'); // si muere, suena la muerte
      }
      return res;
    };
    return golpe;
  };
  const ko = f3dApplyKO;
  f3dApplyKO = function (r, loserSlot) {
    const res = ko.apply(this, arguments);
    if (!r || r.kind !== 'free') return res;
    if (loserSlot === 0 || loserSlot === 1) {
      ccSonido(loserSlot, 'muerte');
      const pelea = f3dReal;
      setTimeout(function () { if (f3dReal === pelea) ccSonido(1 - loserSlot, 'victoria'); }, 900);
    } else { ccSonido(0, 'muerte'); ccSonido(1, 'muerte'); }
    return res;
  };
})();
