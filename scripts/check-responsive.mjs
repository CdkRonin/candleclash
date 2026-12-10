// Verificación RESPONSIVO fase 3 — por análisis del CSS (sin navegador
// headless en esta VM: no hay chromium/firefox instalado).
// Lee el <style> de index.html, resuelve la cascada con las media
// queries y reporta el ANCHO EFECTIVO de los contenedores clave a
// 390 / 768 / 1280 / 1920 px. Además comprueba: viewport estándar,
// que no quede columna fija de ~315 px, width:100% en los escenarios
// (sin él el max-width no manda: son ítems flex con margin auto),
// que en teléfono (<768 px) todo quede como la base, que las
// tarjetas no se recorten (minmax(0,1fr) y ancho >= 150 px) y que
// todos los ids que referencia el JS existan en el HTML.
// Uso: node scripts/check-responsive.mjs (desde la raíz del frontend).
import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
let failures = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`);
  if (!cond) failures++;
};

// ---------- 1. Extraer y parsear el <style> ----------
const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
if (!styleMatch) { console.error("FAIL  no hay <style> en index.html"); process.exit(1); }
const css = styleMatch[1].replace(/\/\*[\s\S]*?\*\//g, ""); // sin comentarios

// Reglas en orden de aparición: {media: null|{min,max}, sel, decls}
const rules = [];
function parseRules(text, media) {
  for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const decls = {};
    for (const d of m[2].split(";")) {
      const i = d.indexOf(":");
      if (i > 0) decls[d.slice(0, i).trim()] = d.slice(i + 1).trim();
    }
    for (const sel of m[1].split(",")) rules.push({ media, sel: sel.trim(), decls });
  }
}
{
  let rest = css, i = 0;
  while (true) {
    const at = rest.indexOf("@media", i);
    if (at < 0) { parseRules(rest.slice(i), null); break; }
    parseRules(rest.slice(i, at), null);
    const open = rest.indexOf("{", at);
    const cond = rest.slice(at + 6, open);
    const min = cond.match(/min-width:\s*(\d+)px/)?.[1];
    const max = cond.match(/max-width:\s*(\d+)px/)?.[1];
    let depth = 0, j = open;
    for (; j < rest.length; j++) {
      if (rest[j] === "{") depth++;
      if (rest[j] === "}") { depth--; if (!depth) break; }
    }
    parseRules(rest.slice(open + 1, j), { min: min ? +min : null, max: max ? +max : null });
    i = j + 1;
  }
}
const mediaApplies = (m, vw) =>
  !m || ((m.min === null || vw >= m.min) && (m.max === null || vw <= m.max));

// Valor de una propiedad para un selector a un ancho dado (cascada).
function cascaded(sel, prop, vw) {
  let v;
  for (const r of rules) {
    if (r.sel === sel && mediaApplies(r.media, vw) && r.decls[prop] !== undefined) v = r.decls[prop];
  }
  return v;
}
// Evalúa longitudes: Npx | Nvw | min(A,B) | none(=sin tope). vh necesita alto.
function evalLen(v, vw, vh) {
  if (v === undefined || v === "none") return Infinity;
  const m = v.match(/^min\((.+),\s*(.+)\)$/);
  if (m) return Math.min(evalLen(m[1], vw, vh), evalLen(m[2], vw, vh));
  const n = v.match(/^([\d.]+)(px|vw|vh)$/);
  if (!n) return NaN;
  return +n[1] * (n[2] === "px" ? 1 : n[2] === "vw" ? vw / 100 : vh / 100);
}
const colsOf = (v) => +(v?.match(/repeat\((\d+),/)?.[1] ?? NaN);

// ---------- 2. Modelo de layout (medido del HTML/CSS) ----------
// Tailwind Play CDN: max-w-xs=320px, max-w-md=448px (base, <768px).
// #view-login px-6 (48), bento wrapper px-1 (8); #view-fight3d px-4,
// #view-arena p-4, #view-barracks p-4 (32 c/u). Gap de parrillas 12px.
// Altos supuestos para vh: 390x844, 768x1024, 1280x800, 1920x1080.
const VH = { 390: 844, 768: 1024, 1280: 800, 1920: 1080 };
const TICKER_CHROME = 278; // avatar 40 + gap 8 + col trofeos ~55 + col saldos ~127 + header px-3 24 + ticker mx-3 24
function measure(vw) {
  const vh = VH[vw];
  const loginCard = Math.min(vw - 48, evalLen(cascaded("#view-login>.w-full.max-w-xs", "max-width", vw) ?? "320px", vw, vh));
  const bentoWrap = Math.min(vw - 48, evalLen(cascaded("#view-login>.w-full.max-w-md", "max-width", vw) ?? "448px", vw, vh));
  const bentoCols = colsOf(cascaded("#view-login .cc-bento", "grid-template-columns", vw) ?? cascaded(".cc-bento", "grid-template-columns", vw));
  const bentoTile = ((bentoWrap - 8) - 12 * (bentoCols - 1)) / bentoCols;
  const fightView = Math.min(vw, evalLen(cascaded("#view-fight3d", "max-width", vw), vw, vh));
  const fightContent = fightView - 32;
  const stage = Math.min(fightContent, evalLen(cascaded(".f3d-stage", "max-width", vw) ?? "560px", vw, vh));
  const stageH = evalLen(cascaded(".f3d-stage", "height", vw) ?? "min(52vh,420px)", vw, vh);
  const arenaView = Math.min(vw, evalLen(cascaded("#view-arena", "max-width", vw), vw, vh));
  const arenaContent = arenaView - 32;
  const battleStage = Math.min(arenaContent, evalLen(cascaded(".battle-stage", "max-width", vw) ?? "560px", vw, vh));
  const arenaCols = colsOf(cascaded("#arena-fighter-grid", "grid-template-columns", vw));
  const arenaCard = (arenaContent - 12 * (arenaCols - 1)) / arenaCols;
  const barrCols = colsOf(cascaded("#barracks-grid", "grid-template-columns", vw));
  const barrCard = ((vw - 32) - 12 * (barrCols - 1)) / barrCols;
  // Ticker: único tope max-width es la regla <=400px (84px); si no aplica, flex-1.
  const tickerCap = evalLen(cascaded("#app-header .ticker-wrap", "max-width", vw), vw, vh);
  const ticker = Number.isFinite(tickerCap) ? Math.min(vw - TICKER_CHROME, tickerCap) : vw - TICKER_CHROME;
  return { loginCard, bentoWrap, bentoCols, bentoTile, fightView, stage, stageH, arenaView, battleStage, arenaCols, arenaCard, barrCols, barrCard, ticker };
}

// ---------- 3. Tabla de anchos efectivos ----------
console.log("Anchos efectivos (px) — viewport x alto supuesto:");
console.log("vw    | portada | bento (cols/tile) | lienzo3D (ancho x alto) | arena (parrilla/tarjeta) | barracas (cols/tarjeta) | ticker~");
for (const vw of [390, 768, 1280, 1920]) {
  const m = measure(vw);
  const r = (n) => Math.round(n);
  console.log(`${vw} | ${r(m.loginCard)} | ${r(m.bentoWrap)} (${m.bentoCols}/${r(m.bentoTile)}) | ${r(m.stage)} x ${r(m.stageH)} | ${r(m.arenaView)} (${m.arenaCols}/${r(m.arenaCard)}) | ${m.barrCols}/${r(m.barrCard)} | ${r(m.ticker)}`);
}

// ---------- 4. Aserciones ----------
// 4a. Viewport estándar.
ok(html.includes('<meta name="viewport" content="width=device-width, initial-scale=1">'),
  "viewport estándar width=device-width, initial-scale=1");
// 4b. Sin columna fija de ~315 px en ningún sitio.
ok(!html.includes("315"), "sin '315' en todo index.html (columna fija eliminada)");
// 4c. width:100% en los escenarios (sin él el max-width no manda).
for (const sel of [".f3d-stage", ".battle-stage"]) {
  const base = rules.find((r) => r.sel === sel && !r.media);
  ok(base?.decls["width"] === "100%", `${sel} base tiene width:100%`);
}
// 4d. Teléfono idéntico a la base: a 390 px la cascada completa debe
// dar lo mismo que solo las reglas base (ninguna media >=768 aplica).
{
  const full = measure(390);
  // "Antes" = sin las bandas nuevas (min-width >= 768); la regla
  // preexistente <=400px del ticker sí estaba antes y se conserva.
  const baseOnly = (() => {
    const keep = rules.filter((r) => !(r.media && r.media.min !== null && r.media.min >= 768));
    const saved = rules.splice(0, rules.length, ...keep);
    const m = measure(390);
    rules.splice(0, rules.length, ...saved);
    return m;
  })();
  const same = Object.keys(full).every((k) => Math.abs(full[k] - baseOnly[k]) < 0.01);
  ok(same, "a 390 px los valores con cascada completa = solo reglas base (teléfono intacto)");
}
// 4e. El lienzo 3D crece con el ancho (sin bandas negras en TV).
{
  const s = [390, 768, 1280, 1920].map((vw) => measure(vw).stage);
  ok(s[0] < s[1] && s[1] < s[2] && s[2] < s[3],
    `lienzo 3D crece: ${s.map(Math.round).join(" < ")} px`);
  const tv = measure(1920);
  ok(tv.stage >= 1700, `lienzo 3D en TV >= 1700 px (es ${Math.round(tv.stage)})`);
}
// 4f. Tarjetas sin recorte: minmax(0,1fr) y ancho >= 150 px en todo tamaño.
for (const vw of [390, 768, 1280, 1920]) {
  const m = measure(vw);
  ok(m.arenaCard >= 150 && m.barrCard >= 150 && m.bentoTile >= 150,
    `tarjetas >= 150 px a ${vw} px (arena ${Math.round(m.arenaCard)}, barracas ${Math.round(m.barrCard)}, bento ${Math.round(m.bentoTile)})`);
}
const CARD_GRIDS = ["arena-fighter-grid", "barracks-grid", "cc-bento", "p2p-my-nfts", "forge-select-grid", "create-race-grid", "create-lineage-grid"];
ok(rules.filter((r) => r.decls["grid-template-columns"] !== undefined && CARD_GRIDS.some((g) => r.sel.includes(g)))
  .every((r) => /minmax\(0,1fr\)/.test(r.decls["grid-template-columns"])),
  "las parrillas de luchadores y el bento usan minmax(0,1fr) (nada se recorta)");
// 4g. Ticker sin tope a partir de 401 px.
ok(!Number.isFinite(evalLen(cascaded("#app-header .ticker-wrap", "max-width", 768), 768, 1024)),
  "ticker sin max-width a >=401 px (flex-1, se estira con la pantalla)");
// 4h. Todos los ids que referencia el JS existen (o se crean por JS).
{
  const defined = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  // Solo código: fuera comentarios HTML, /* */ y líneas // completas
  // (una línea 2550 menciona getElementById('main') en un comentario).
  const code = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^[ \t]*\/\/.*$/gm, "");
  const refs = new Map(); // id -> dinámico (concatenado con +)
  for (const m of code.matchAll(/getElementById\(\s*['"]([^'"]+)['"]\s*(\+)?/g)) refs.set(m[1], !!m[2]);
  for (const m of code.matchAll(/showView\(\s*['"]([^'"]+)['"]/g)) refs.set(m[1], false);
  for (const m of code.matchAll(/querySelector\(\s*['"]#([^'"]+)['"]/g)) refs.set(m[1], false);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const missing = [...refs.entries()].filter(([id, dyn]) =>
    dyn
      ? !new RegExp(`id=[\\\\"']?${esc(id)}`).test(html) // prefijo: id estático o plantilla `id="prefijo-${...}"`
      : !defined.has(id));
  ok(missing.length === 0,
    `ids referenciados por JS: ${refs.size} únicos, ${missing.length} inexistentes${missing.length ? ": " + missing.map(([id]) => id).join(", ") : ""}`);
}

console.log(failures === 0 ? "\nTODAS LAS COMPROBACIONES PASAN" : `\n${failures} COMPROBACIÓN(ES) FALLIDA(S)`);
process.exit(failures === 0 ? 0 : 1);
