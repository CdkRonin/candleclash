// Prueba de js/14-sonido.js sin navegador. Uso: node scripts/test-sonido.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";

const code = readFileSync(new URL("../js/14-sonido.js", import.meta.url), "utf8");
const RAZAS = ["elfo", "enano", "humano", "orco", "goblin", "mediano", "gnomo", "draconido",
  "tiefling", "lagarto", "tabaxi", "minotauro", "forjado", "ciborg", "alienigena"];

function mundo() {
  const osc = [];
  const param = () => ({ value: 0, setValueAtTime(v) { this.value ||= v; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = () => ({ connect(n) { return n; }, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), threshold: param(), ratio: param() });
  class AudioContext {
    constructor() { this.currentTime = 0; this.sampleRate = 8000; this.state = "running"; this.destination = node(); }
    createOscillator() { const o = node(); osc.push(o); return o; }
    createGain() { return node(); }
    createBiquadFilter() { return node(); }
    createDynamicsCompressor() { return node(); }
    createBufferSource() { return node(); }
    createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
    resume() {}
  }
  const store = {};
  const ctx = {
    console, AudioContext, performance: { now: () => ctx.t }, t: 1000,
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
    document: { getElementById: () => null, createElement: () => ({ style: {}, setAttribute() {} }), body: { appendChild() {} } },
    addEventListener() {}, setTimeout: (fn) => fn(),
    f3dFree: null, f3dReal: null, f3dFighters: [],
  };
  ctx.window = ctx;
  // Dobles de las funciones del juego que el sonido envuelve.
  ctx.f3dFreeStart = () => {};
  ctx.f3dFreeStop = () => {};
  ctx.f3dFreeAttack = () => true;
  ctx.f3dFreeAbility = () => true;
  ctx.f3dFreeContact = (att, def, kind, dmg) => ({ blocked: false, applyChanges() { if (this.blocked) return; def.hp -= dmg; } });
  ctx.f3dApplyKO = () => {};
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return { ctx, osc, store };
}

const luchador = (slot, id) => ({ slot, def: { id }, hp: 100 });

// Cada raza tiene su voz, distinta y siempre igual.
{
  const { ctx, osc } = mundo();
  const voz = (id) => {
    osc.length = 0; ctx.t += 5000;
    ctx.f3dFighters = [luchador(0, id)];
    ctx.ccSonido(0, "dano");
    assert.ok(osc.length, id + " no suena");
    return osc.map((o) => o.type + ":" + o.frequency.value.toFixed(2)).join();
  };
  const primeras = RAZAS.map(voz);
  assert.equal(new Set(primeras).size, 15, "voces repetidas entre razas");
  assert.deepEqual(RAZAS.map(voz), primeras, "la voz de una raza cambia");
}

// Mute: no suena y se recuerda.
{
  const { ctx, osc, store } = mundo();
  ctx.f3dFighters = [luchador(0, "orco")];
  assert.equal(ctx.ccSonidoMute(), true);
  ctx.ccSonido(0, "dano");
  assert.equal(osc.length, 0);
  assert.equal(store.ccSonidoMute, "1");
}

// Cada momento del combate dispara su reacción.
{
  const { ctx } = mundo();
  const oido = [];
  ctx.ccSonido = (slot, tipo) => oido.push(slot + ":" + tipo);
  const a = luchador(0, "elfo"), d = luchador(1, "orco");
  ctx.f3dFighters = [a, d];
  ctx.f3dReal = { kind: "free" };
  ctx.f3dFree = {};
  const toma = () => oido.splice(0);

  ctx.f3dFreeAttack(0, "Punching");
  assert.deepEqual(toma(), ["0:ataque"]);
  ctx.f3dFreeContact(a, d, "PunoDirecto", 10).applyChanges();
  assert.deepEqual(toma(), ["1:dano"]);
  ctx.f3dFreeContact(a, d, "Gancho", 10).applyChanges();
  assert.deepEqual(toma(), ["0:combo", "1:dano"]);
  const b = ctx.f3dFreeContact(a, d, "PunoDirecto", 10); b.blocked = true; b.applyChanges();
  assert.deepEqual(toma(), ["1:bloqueo"]);
  ctx.f3dFreeContact(a, d, "PunoDirecto", 0).applyChanges();
  assert.deepEqual(toma(), [], "golpe sin daño no suena");
  ctx.f3dFreeAbility(0);
  assert.deepEqual(toma(), ["0:habilidad"]);

  // Definitiva: la ventana de mareado se consume.
  ctx.f3dFree = { mareado: { slot: 1 } };
  const orig = ctx.f3dFree;
  Object.defineProperty(orig, "mareado", { configurable: true, get: (() => { let n = 0; return () => (n++ ? null : { slot: 1 }); })() });
  ctx.f3dFreeAttack(0, "Punching");
  assert.deepEqual(toma(), ["0:habilidad"]);

  ctx.f3dFree = {};
  ctx.f3dApplyKO({ kind: "free" }, 1);
  assert.deepEqual(toma(), ["1:muerte", "0:victoria"]);
  ctx.f3dApplyKO({ kind: "free" }, -1);
  assert.deepEqual(toma(), ["0:muerte", "1:muerte"]);
  ctx.f3dApplyKO({ kind: "replay" }, 1);
  assert.deepEqual(toma(), [], "fuera de combate libre no suena");
}

console.log("sonido: ok");
