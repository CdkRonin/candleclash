// Revisa la sintaxis de todo el JS propio de CandleClash con node --check:
// los bloques <script> sin src de index.html (si quedan) y cada archivo
// local js/*.js y vistas/*.js que index.html carga con src.
// Uso: node scripts/check-inline-scripts.mjs (desde la raíz del frontend).
import { readFileSync, writeFileSync, mkdtempSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

// Rutas separadas (2026-12-24): cada pagina es su documento.
const pages = readdirSync(".").filter((f) => f.endsWith(".html"));
const html = pages.map((f) => readFileSync(f, "utf8")).join("\n");
let checked = 0;
let failed = 0;

function check(name, file) {
  try {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
    console.log(`${name}: ok`);
    checked++;
  } catch (e) {
    console.error(`${name}: SYNTAX ERROR`);
    console.error(String(e.stderr || e.message));
    failed++;
  }
}

// Archivos propios cargados con src (js/ y vistas/); assets-3d es de terceros.
const srcs = [...new Set([...html.matchAll(/<script[^>]*\bsrc="\/?((?:js|vistas)\/[^"]+\.js)(?:\?[^"]*)?"/g)].map((m) => m[1]))];
for (const src of srcs) {
  if (!existsSync(src)) {
    console.error(`${src}: MISSING (una pagina lo carga y no existe)`);
    failed++;
    continue;
  }
  check(src, src);
}

// Bloques inline sin src, por si vuelve alguno.
const blocks = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
  .map((m) => m[1])
  .filter((code) => code.trim().length > 0);
if (blocks.length) {
  const dir = mkdtempSync(join(tmpdir(), "cc-scripts-"));
  blocks.forEach((code, i) => {
    const file = join(dir, `script-${i}.js`);
    writeFileSync(file, code);
    check(`inline script ${i}`, file);
  });
}

if (!checked && !failed) {
  console.error("no scripts found to check");
  process.exit(1);
}
if (failed) {
  console.error(`${failed} file(s) failed, ${checked} ok`);
  process.exit(1);
}
console.log(`all ${checked} scripts pass node --check`);
