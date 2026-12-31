// T4: prueba de arenas por raza con ?arena=<raza>. Sin el parámetro
// no cambia nada (sigue la arena de hongo aprobada).
// Uso: node scripts/test-arenas.mjs (desde la raíz del frontend).
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";

const ctx = vm.createContext({ console });
vm.runInContext(readFileSync("assets-3d/three.min.js", "utf8"), ctx);
vm.runInContext(readFileSync("js/15-arenas.js", "utf8"), ctx);
const run = (code) => vm.runInContext(code, ctx);

for (const q of ["", "?cam=paralela", "?arena=", "?arena=nada", "?arena=gnomo", "?arena=constructor"])
  assert.equal(run(`ccArenaPrueba(${JSON.stringify(q)})`), null, `'${q}' deja la arena de hongo`);
assert.equal(run("ccArenaPrueba('?cam=paralela&arena=elfo').id"), "prueba-elfo");

const razas = run("Object.keys(CC_ARENAS_PRUEBA)");
assert.equal(razas.length, 14, "14 razas; Gnomo es la de hongo ya en vivo");
for (const r of razas) {
  const def = run(`ccArenaPrueba('?arena=${r}')`);
  const glb = readFileSync(def.file);
  assert.equal(glb.toString("ascii", 0, 4), "glTF", def.file);
  assert.equal(glb.readUInt32LE(8), glb.length, `${def.file} completo`);
}

// Ajuste: plataforma descentrada + poste alto a un lado.
const alto = run(`
  var root = new THREE.Group();
  var plat = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 2), new THREE.MeshBasicMaterial());
  plat.position.set(5, 3, 7);
  var poste = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2, 0.2), new THREE.MeshBasicMaterial());
  poste.position.set(5.9, 4, 6.1);
  root.add(plat, poste);
  ccArenaAjustar(root);
  var box = new THREE.Box3().setFromObject(root);
  var hit = new THREE.Raycaster(new THREE.Vector3(0, 50, 0), new THREE.Vector3(0, -1, 0)).intersectObject(root, true)[0];
  ({ ancho: box.max.x - box.min.x, cx: (box.max.x + box.min.x) / 2, cz: (box.max.z + box.min.z) / 2, piso: hit.point.y });
`);
const cerca = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-3, `${m}: ${a} != ${b}`);
cerca(alto.ancho, 13.31, "mismo ancho que la de hongo");
cerca(alto.cx, 0, "centrada en x");
cerca(alto.cz, 0, "centrada en z");
cerca(alto.piso, 0, "superficie de pelea en y=0");
console.log("arenas: ok");
