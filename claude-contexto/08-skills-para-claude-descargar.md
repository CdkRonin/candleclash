# Skills y herramientas para que Claude Code descargue e instale (2026-12-31)

Origen: guardados de Facebook nuevos desde 2026-12-29 (30 entradas, 23
únicos) + tanda TikTok 2026-12-31 auditada estáticamente. Análisis de
Ronin; **nosotros NO descargamos ni instalamos nada ahora** (orden de
Yordi). Esta lista queda para trabajos futuros de Ronin, pero su uso
inmediato es para Claude Code.

## Instrucción expresa para Claude Code

Cuando exista la cuenta de Claude Code, **Claude Code descarga e instala
él mismo** cada skill/herramienta de la lista prioritaria, en este orden,
**uno por uno**, y solo cuando la tarea en curso lo necesite (no instalar
todo de golpe el primer día). Antes de instalar cada una:

1. Verificar fuente oficial (repo/organización del autor, nunca un espejo
   ni un enlace de TikTok/Facebook tal cual) y licencia vigente en ese
   momento; las versiones y licencias cambian.
2. Escaneo estático del repo en carpeta aislada: scripts de instalación,
   `postinstall`, hooks, binarios descargados, red/telemetría, secretos
   que pide, ofuscación, `eval`, descargas externas. Si algo no cuadra,
   se detiene y se reporta; no se instala.
3. Prohibido siempre: `curl | sh`, .exe/binarios sueltos, proxies que
   guardan claves (OmniRoute, PAL MCP, gateways sin nombre), MCP falsos
   de Roblox, dar cookie ROBLOSECURITY a terceros, assets sin licencia
   comercial revisada pieza por pieza (el juego cobra).
4. Probar en aislado/rama/preview, un cambio por vez, con respaldo, sobre
   copias (nunca originales de Drive), rendimiento Galaxy A05 sin bajar
   calidad visual, y **nada entra al juego sin veredicto de Yordi en su
   A05**. Reporte máximo 5 líneas por instalación/prueba.

## Lista final priorizada para CandleClash

### Prioridad 1 — base y seguridad (antes de tocar sistemas)

1. **Claude Code Setup (Anthropic)** — fuente oficial Anthropic.
   Configuración base oficial; primero que cualquier plugin de terceros.
2. **OSV-Scanner (Google, Apache-2.0)** — fuente oficial Google
   (`google/osv-scanner`). Escanea dependencias con fallos de seguridad
   conocidos y licencias riesgosas. Directo para seguridad antes de
   lanzar; correr sobre frontend y backend y reportar hallazgos, no
   "arreglar" a ciegas.
3. **frontend-design (Anthropic, Apache)** — solo el `SKILL.md` oficial.
   Inventario/UI sin aspecto de plantilla; combina con diseno-ui-movil y
   Hallmark existentes, no duplicar reglas.
4. **UI UX Pro Max (MIT)** — diseño UI móvil: inventario, HUD, paneles.
   Verificar repo oficial y licencia al descargar.

### Prioridad 2 — producción del juego (orden de tareas de Yordi)

5. **GameFactory-3A (framework Apache-2.0)** — skills para personajes,
   entornos, animación, VFX, sonido y juego en Three.js/Blender. Ojo:
   usa APIs y assets de terceros que pueden cobrar y traen su propia
   licencia; cada API/asset se verifica antes de usar y nada de pago sin
   decisión de Yordi. Probar en aislado con una pieza, no adoptar todo.
6. **Three.js (MIT)** — ya es el motor; solo actualizar/probar en rama si
   hace falta, nunca migración a ciegas.
7. **GSAP** — animación UI/efectos; licencia comercial ok, no construir
   un constructor no-code con él. Medir en A05.
8. **Theatre core (Apache)** — core solamente; **nunca Theatre Studio**
   (AGPL, no distribuir) ni el monorepo completo.
9. **Lottie (MIT)** — solo con JSON propios generados por nosotros.
10. **Blender Skills EL4CTEO (MIT)** — armaduras/rig en Blender; no usar
    la copia ALANDVO. Respeta el proceso de
    `06-herramientas-y-procesos.md` (procedencia, soldar antes de
    diezmar, marcadores centrados).
11. **AutoRemesher** — compilar desde fuente, nunca binario descargado.
    Retopología solo sobre copias.
12. **xatlas** — librería desde fuente, **sin sus .exe**. UV de piezas.
13. **meshoptimizer (MIT)** — compresión GLB solo si el loader del juego
    parsea y se ve puesto en A05 (ya hubo gltfpack que daba 200 y no
    cargaba en el teléfono).

### Prioridad 3 — apoyo, diseño y verificación

14. **Playwright MCP (Microsoft)** — solo navegador desechable/aislado,
    nunca sesión con cuentas de Yordi. Probar previews y grabar evidencia
    de que pantalla/habilidad funciona.
15. **Open UI** — biblioteca de interacciones reales como referencia para
    no diseñar genérico; referencia sí, copiar diseños de apps ajenas no.
16. **Interfaces (MIT), Animos/Ditther (local)** — diseño web, solo si
    gratis y licencia comercial clara al momento de usar.
17. **find-skills (Vercel)** — busca e instala skills; útil pero es el
    riesgo en sí: cada skill que proponga pasa la misma auditoría de
    arriba antes de instalarse. Nunca instalar a ciegas desde él.
18. **Agent Sprite Forge (MIT)** — sprites 2D animados y mapas con skills;
    Claude dirige pero no pinta, necesita otro modelo al lado. Piloto 2D
    aislado; no cierra el 3D ni entra al juego sin veredicto.
19. **Asset packs 2D+3D "CC0" (itch.io)** — 616 sprites y 80 modelos
    low-poly según publicación; verificar CC0 en itch y por pack antes de
    usar uno en juego que cobra. Referencia/relleno, no identidad propia.
20. **Codex plugin (OpenAI, Apache)** — opcional, solo con aprobación
    expresa de Yordi y sabiendo que el código va a OpenAI.

### Para otros proyectos (no CandleClash ahora)

- **VoxCPM2** — voces Basura Espacial, ya evaluado; misma voz siempre,
  probar 3 generaciones iguales antes de adoptar.
- **raea (FSL-1.1, no open source puro)** — motor video/3D/juegos desde
  código en GPU local, inestable en Linux/Windows; candidato Basura
  Espacial en aislado. Video solo por código ya fue rechazado para la
  serie: no reabrir sin orden.
- **Gemini API CLI** — herramienta gratis, la API puede cobrar según uso;
  nada de pago sin decisión de Yordi.
- **Roblox**: Studio MCP oficial (MIT) solo integrado en Studio,
  Rojo/ProfileStore/Selene/StyLua/Wally/Fusion con paquetes fijados;
  construir igual a la imagen-plano, objeto por objeto.

## Dudoso — no descargar sin más revisión o captura de Yordi

- **GameDev-AI**: código MIT pero assets con licencias originales y
  dependencias sin fijar; un efecto solo entra con licencia comercial
  verificada pieza por pieza (CREDITS).
- **Remotion**: licencia paga según equipo, descarga Chrome, telemetría.
- **Blender MCP**: instalador curl prohibido, ejecuta código por socket,
  telemetría por defecto, claves de terceros.
- **Claude-Mem** (hooks/telemetría/token OAuth), **Headroom** (proxy que
  ve credenciales), **Impeccable** (hooks + binario), **SkillUI**,
  **Ultramock** gratis no comercial, **RoLibrary** sin código público.
- **Bob (3D sin Blender)**: licencia por verificar antes de probar.
- **anime-body**: código Apache pero modelo con atribución y sin
  redistribuir; secundario, nuestros personajes no son anime.
- Prompt anti-hackers, listas de plugins y skill de video de lanzamiento:
  no identificables exactos sin captura; no instalar por nombre parecido.

## Descartado / prohibido (no reabrir sin orden expresa de Yordi)

OmniRoute (claves de muchos proveedores, RCE/auth bypass en versiones
viejas), PAL MCP y gateways sin nombre, `curl | sh`, .exe sueltos,
Theatre Studio para distribuir, assets sin licencia comercial, MCP falsos
de Roblox, campeonato Asmongold (descartado por Yordi), VFX de Godot
(motor no usado), BI Ascendants (pack ajeno), tinyasr (GPL, riesgo al
distribuir), ZGen (pago), Steamac (solo Mac), AnviLLM (Windows/GPU),
APIs de SEO y listas genéricas de IA sin uso directo.

## Revisión 2026-12-31 propuesta otra IA (guizang / openmotion / godot)

- **guizang-game-skill (op7418, AGPL-3.0) — DESCARTADA para CandleClash.**
  Existe, skill Three.js/WebGL juego acción 3D navegador, se clona a
  ~/.claude/skills, Node 18+, scripts de servidor/empaquetado. Riesgo no
  es virus: es licencia. Docs/scripts AGPL-3.0; copiar/modificar su código
  en juego web que cobra y se sirve por red puede obligar a ofrecer el
  código fuente correspondiente. Demo y sus assets © autor, sin uso
  comercial. Además empuja Tripo/Jimeng/Suno (pago/claves). Solo leer
  ideas generales sin copiar código/texto; no instalar para el juego.
- **openmotion-game (nexu-io/openmotion, Apache-2.0) — DUDOSA, no usar
  en CandleClash.** Existe, skill 2D/3D con Cloud MCP, plantillas,
  assets y generación media. Instalación propuesta `npx alyn-cli add`
  es instalador de terceros; repo enorme con install.sh, MCP local/nube,
  OAuth/PAT y BYOK (claves), descarga assets/plantillas cuyas licencias
  hay que verificar pieza por pieza. Superficie de riesgo grande para un
  juego que ya existe. Si algún día se prueba, proyecto desechable
  aislado, sin claves de Yordi, Claude descarga él mismo tras escaneo.
- **godot-gdscript-patterns (wshobson/agents, MIT) — SEGURA pero NO
  APLICA.** Solo texto/patrones GDScript Godot 4, sin herramientas ni
  setup. Motor Godot no decidido y Godot MCP cerrado: no instalar ahora.
  Queda guardada para futuro solo si Yordi decide Godot; entonces Claude
  la descarga él mismo de la fuente oficial.
