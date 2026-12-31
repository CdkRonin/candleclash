// T6: pestaña Todo, buscar y panel de crafteo del catálogo.
// Uso: node scripts/test-catalogo.mjs (desde la raíz del frontend).
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";

const ctx = vm.createContext({ console });
vm.runInContext(`
  const INV_RACES=[['Elfo','elfo'],['Enano','enano']];
  const INV_PIECES=[['casco','Casco'],['botas','Botas']];
  const INV_ICONS={'elfo-legendario':{casco:'c.webp',botas:'b.webp'}};
`, ctx);
vm.runInContext(readFileSync("js/14-catalogo.js", "utf8"), ctx);
const run = (code) => vm.runInContext(code, ctx);
const sprites = JSON.parse(readFileSync("sprites-inventario/manifest.json", "utf8")).sprites;
ctx.sprites = sprites;
run("cat.items=sprites");
const lista = (estado) => {
  run(`Object.assign(cat,{tab:'todo',rareza:'',grupo:'',texto:''},${JSON.stringify(estado)})`);
  return run("catLista()");
};

assert.ok(run("CAT_TABS.some(t=>t[0]==='todo')"), "falta la pestaña Todo");
const todo = lista({});
// 2 armaduras del stub + 543 sprites - 2 iconos de HUD
assert.equal(todo.length, 2 + 541, "Todo = armaduras + objetos, sin iconos de HUD");

const cristal = lista({ tab: "material", texto: "CRISTAL" });
assert.ok(cristal.length > 0, "buscar sin importar mayúsculas");
assert.ok(cristal.every((x) => run(`catNombre(${JSON.stringify(x)})`).toLowerCase().includes("cristal")));
assert.equal(lista({ texto: "zzzz" }).length, 0);
assert.ok(lista({ texto: "fusion" }).length > 0, "buscar sin tildes");

const craft = lista({ tab: "crafteo", grupo: "enano", rareza: "oro" });
assert.equal(craft.length, 4, "4 materiales por raza y rareza");
assert.ok(craft.every((x) => x.tipo === "material" && x.raza === "enano" && x.rareza === "oro"));
assert.equal(lista({ tab: "crafteo" }).length, 4, "sin elegir: Elfo Cobre");

console.log("OK catálogo");
