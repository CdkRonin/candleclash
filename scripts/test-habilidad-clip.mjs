// T2: la marcha no debe pisar el clip de habilidad/definitiva.
// Uso: node scripts/test-habilidad-clip.mjs (desde la raíz del frontend).
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";

const ctx = vm.createContext({ console, performance, setTimeout,
  window: { addEventListener() {} },
  document: { getElementById: () => null, addEventListener() {} } });
vm.runInContext(readFileSync("js/11-combate-libre.js", "utf8"), ctx);
vm.runInContext(`
  var RACE_ABILITIES = { Gnomo: { nombre: 'Chispa Arcana', kind: 'damage_mult', value: 1.5 } };
  var F3D_TS = { ConsumirPoder: 1.5 };
  var f3dReal = { p1Race: 'Gnomo', p1Name: 'TÚ' };
  var f = { slot: 0, def: { id: 'gnomo' }, state: 'Idle', hitstunT: 0,
            entry: { clips: { ConsumirPoder: { duration: 4 } }, act: { time: 0 } } };
  var f3dFighters = [f, {}];
  function f3dPlayClip(x, name) { x.state = name; x.entry.act = { time: 0 }; }
  function f3dFlash() {} function f3dInfo() {}
  f3dFree = { energia: [100, 0], cd: [{}, {}], flags: [{}, {}] };
`, ctx);
const run = (code) => vm.runInContext(code, ctx);

assert.equal(run("f3dFreeAbility(0)"), true);
assert.equal(run("f.state"), "ConsumirPoder");
assert.equal(run("f3dFreeIsMidAttack(f)"), true, "al salir la habilidad la marcha no la pisa");
run("f.entry.act.time = 1.4"); // 0,93 s reales a 1.5x
assert.equal(run("f3dFreeIsMidAttack(f)"), true, "sigue protegida antes de 1 s");
run("f.entry.act.time = 1.6"); // 1,07 s reales
assert.equal(run("f3dFreeIsMidAttack(f)"), false, "tope de 1 s: el personaje no queda trabado");
run("f.entry.clips.ConsumirPoder.duration = 0.6; f.entry.act.time = 0.6");
assert.equal(run("f3dFreeIsMidAttack(f)"), false, "clip corto terminado: libre");
run("f.entry.act.time = 0; f.state = 'Hit Reaction'");
assert.equal(run("f3dFreeIsMidAttack(f)"), false, "si un golpe la interrumpe, libre");
console.log("habilidad-clip: ok");
