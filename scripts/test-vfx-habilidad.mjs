// Prueba de js/16-vfx-habilidad.js sin navegador. Uso: node scripts/test-vfx-habilidad.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";

const code = readFileSync(new URL("../js/16-vfx-habilidad.js", import.meta.url), "utf8");

function mundo() {
  const escena = [];
  const vec = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } });
  class Obj { constructor() { this.position = vec(); this.scale = vec(); } }
  const THREE = {
    AdditiveBlending: 2, DoubleSide: 2, SRGBColorSpace: "srgb",
    CanvasTexture: class {}, PlaneGeometry: class { dispose() {} },
    MeshBasicMaterial: class { constructor(o) { Object.assign(this, o); } dispose() {} },
    Mesh: class extends Obj { constructor(g, m) { super(); this.geometry = g; this.material = m; } },
  };
  const g = { addColorStop() {} };
  const pincel = new Proxy({}, { get: (_, k) => (k === "createLinearGradient" ? () => g : () => {}), set: () => true });
  const ctx = {
    console, THREE, t: 1000, performance: { now: () => ctx.t },
    document: { createElement: () => ({ getContext: () => pincel }) },
    f3dScene: { add: (m) => escena.push(m), remove: (m) => escena.splice(escena.indexOf(m), 1) },
    f3dFighters: [
      { x: -2, z: 0, scale: 1, def: { id: "elfo" } },
      { x: 2, z: 0, scale: 1, def: { id: "orco" } },
    ],
    sale: true, updates: 0, paradas: 0,
  };
  ctx.f3dFreeAbility = () => ctx.sale;
  ctx.f3dFreeStop = () => { ctx.paradas++; };
  ctx.ccVfxUpdate = () => { ctx.updates++; };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return { ctx, escena, usa: (s) => ctx.f3dFreeAbility(s), cuadro: (ms) => { ctx.t += ms; ctx.ccVfxUpdate(0.016); } };
}

let m = mundo();
assert.equal(m.usa(0), true);
assert.equal(m.escena.length, 1, "el Elfo lanza una flecha");
const f = m.escena[0];
assert.ok(f.position.y >= 1.5, "pasa por encima de los cuerpos");
const x0 = f.position.x;
m.cuadro(250);
assert.ok(f.position.x > x0, "viaja hacia el rival");
m.cuadro(400);
assert.equal(m.escena.length, 0, "desaparece sola");
assert.equal(m.ctx.updates, 2, "el update original sigue corriendo");

m = mundo();
m.ctx.sale = false;
assert.equal(m.usa(0), false);
assert.equal(m.escena.length, 0, "sin habilidad no hay efecto");

m = mundo();
assert.equal(m.usa(1), true);
assert.equal(m.escena.length, 0, "otras razas todavía sin efecto");
m.ctx.f3dFighters[1].def.id = "elfo";
m.usa(1);
assert.ok(m.escena[0].scale.x < 0, "el Elfo de la derecha dispara hacia la izquierda");
m.ctx.f3dFreeStop();
assert.equal(m.escena.length, 0, "salir de la pelea limpia la flecha");
assert.equal(m.ctx.paradas, 1);

m = mundo();
m.usa(0); m.usa(0);
assert.equal(m.escena.length, 1, "no se acumulan");

m = mundo();
m.ctx.THREE.CanvasTexture = class { constructor() { throw new Error("x"); } };
assert.equal(m.usa(0), true, "un fallo del efecto no rompe la habilidad");
console.log("vfx-habilidad: ok");
