# Herramientas Claude auditadas — listas para cuando haya cuenta (2026-12-31)

Origen: tanda TikTok de Yordi 2026-12-31, auditoría estática en aislado
(`AUDITORIA-CLAUDE.md`): nada ejecutado ni instalado, clones solo en
`~/workspace/tiktok-audit-2026-12-31/`. Yordi aprobó tenerlas listas para
cuando exista la cuenta de Claude Code. **No instalar nada hasta entonces**,
y al instalar: uno por uno, en aislado, verificando fuente oficial y
licencia en el momento (las versiones cambian), sin meter nada al juego sin
veredicto de Yordi en Galaxy A05.

## Orden de instalación/proueba cuando haya cuenta (uno por uno)

1. **Claude Code Setup (Anthropic)** — configuración base oficial de Claude
   Code. Primero, antes que cualquier plugin de terceros.
2. **frontend-design (Anthropic, Apache)** — solo el `SKILL.md`. Sirve para
   inventario/UI sin aspecto de plantilla; combina con diseno-ui-movil y
   Hallmark ya existentes, no duplicar.
3. **UI UX Pro Max (MIT)** — apoyo diseño UI móvil: inventario, HUD, paneles.
4. **Playwright MCP (Microsoft)** — solo navegador desechable/aislado, nunca
   sesión con cuentas de Yordi. Sirve para probar previews y grabar evidencia
   de que la habilidad/pantalla funciona.
5. **Three.js (MIT)** — ya es el motor del juego; solo actualizar/probar en
   rama si hace falta, nunca migración a ciegas.
6. **GSAP** — animaciones UI/efectos (licencia comercial ok, no usar para
   construir un constructor no-code). Probar en aislado, medir A05.
7. **Theatre core (Apache)** — core solamente, **nunca Theatre Studio**
   (AGPL, no distribuir) ni el monorepo completo. Animación/efectos.
8. **Lottie (MIT)** — solo con JSON propios generados por nosotros, nunca
   assets de terceros sin licencia revisada.
9. **Blender Skills EL4CTEO (MIT)** — skills Blender para armaduras/rig;
   no usar la copia ALANDVO.
10. **AutoRemesher** — compilar desde fuente, nunca binario descargado.
    Retopología de piezas, siempre sobre copias, nunca originales de Drive.
11. **xatlas** — librería desde fuente, **sin sus .exe**. UV de piezas.
12. **meshoptimizer (MIT)** — compresión GLB solo probando que el loader del
    juego parsea y se ve puesto en A05 (ya hubo cascos gltfpack que daban
    200 y no cargaban en el teléfono).
13. **Interfaces (MIT), Animos/Ditther (local)** — diseño web, solo si gratis
    y licencia comercial clara al momento de usar.
14. **Codex plugin (OpenAI, Apache)** — opcional y sabiendo que el código va
    a OpenAI; review-gate apagado. Solo si Yordi lo aprueba expreso.

Roblox (cuando toque, no CandleClash): Studio MCP oficial MIT solo
integrado en Studio (privilegio alto), Rojo/ProfileStore/Selene/StyLua/
Wally/Fusion con licencias ok, fijar paquetes Wally, **nunca dar cookie
ROBLOSECURITY a terceros**.

## Dudoso — no usar sin más revisión o captura de Yordi

- **GameDev-AI**: código MIT pero sus assets conservan licencias originales
  y dependencias sin fijar. Un efecto solo entra si su licencia pieza por
  pieza (CREDITS) permite uso comercial en juego que cobra.
- **Remotion**: licencia paga según equipo, descarga Chrome, telemetría.
- **Blender MCP**: prohibido su instalador curl; ejecuta código por socket,
  telemetría por defecto (apagar con `DISABLE_TELEMETRY=true`), claves de
  terceros y assets con licencia por pieza.
- **Claude-Mem** (hooks + telemetría + token OAuth), **Headroom** (proxy que
  ve credenciales), **Impeccable** (hooks + binario descargado), **SkillUI**
  (escribe skills/rastrea), **Ultramock** gratis no comercial.
- **RoLibrary**: sin código público, privacidad placeholder, posibles
  scripts ocultos en modelos.
- Prompt anti-hackers, listas de plugins 4/20, skill video de lanzamiento
  y método diseño 24: no identificables exactos sin captura; no instalar
  por nombre parecido.

## Prohibido / descartado (no reabrir sin orden expresa de Yordi)

- **OmniRoute**: puente que guarda claves de muchos proveedores; versiones
  viejas con RCE/auth bypass. Si se rompe, roban las claves.
- **PAL MCP** y gateways/proxies de IA sin nombre o sin fuente revisable:
  ven código y claves.
- **Instaladores `curl | sh`** de cualquier herramienta: descargan y
  ejecutan código sin verlo antes.
- **Binarios .exe sueltos** (ej. xatlas .exe): no se puede ver qué traen;
  desde fuente sí.
- **Theatre Studio** para distribuir (AGPL).
- **Assets sin licencia comercial revisada**: el juego cobra; no comercial
  = no entra aunque el asset no se venda.
- **MCP falsos de Roblox** y cualquier cosa que pida cookie/clave de cuenta.

## Reglas al probar cada herramienta

Fuente oficial primero; leer qué instala (scripts install/postinstall,
hooks, permisos, red/telemetría, secretos que pide); escaneo estático
antes de ejecutar; aislado y sobre copias, nunca originales de Drive ni
producción; un cambio por vez; medir rendimiento en Galaxy A05 sin bajar
calidad visual; reporte corto hecho/archivos/prueba/riesgo/siguiente;
veredicto de Yordi antes de que algo entre al juego.
