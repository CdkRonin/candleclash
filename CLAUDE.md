# CandleClash — instrucciones para Claude Code

Juego web en español de Yordi. Antes de tocar código, lee COMPLETOS, en orden:
`claude-contexto/01-estado-y-reglas.md`, `02-sistemas-2026-12-31.md`,
`03-sprites-inventario.md`, `04-tareas-claude.md`, `05-seguridad-y-limites.md`,
`06-herramientas-y-procesos.md`, `07-herramientas-claude-auditadas.md`
(seguro/dudoso/prohibido de la auditoría TikTok 2026-12-31) y
`08-skills-para-claude-descargar.md` (lista final priorizada de skills:
**Claude Code las descarga e instala él mismo**, uno por uno en aislado
con escaneo estático previo, solo cuando la tarea lo necesite; Ronin no
las descarga ahora. OmniRoute, PAL MCP, curl|sh, .exe sueltos y MCP
falsos están prohibidos). Lo marcado PROPUESTO no es decisión; lo
APROBADO no se cambia sin visto bueno de Yordi.

Reglas duras: español corto; una tarea a la vez con tarjeta cerrada; rama y
preview primero, nada directo a producción; diff chico, no reescribir archivos
enteros si basta parche; no leer el repo entero (si Graphify está instalado,
úsalo solo sobre código/configs de texto, excluye GLB/imágenes/video/PDF, y
lee solo los archivos que el grafo señale); reporte máximo 5 líneas (hecho,
archivos, prueba, riesgo, siguiente). Nada entra al juego sin veredicto de
Yordi en su Galaxy A05. Rendimiento A05 es puerta en cada entrega y nunca se
baja calidad visual por rendimiento sin decisión de Yordi.

Permiso de Yordi (2026-12-31): si Claude piensa que debe mejorar algo del
juego, puede hacerlo sin romper nada. Iniciativa permitida solo en rama/
preview, un cambio por vez, con respaldo, sin tocar lo aprobado ni lo que
Yordi dijo «déjalo así», sin bajar calidad visual por rendimiento, verificando
y con veredicto A05 antes de producción. Si la mejora toca economía, balance,
precios o un diseño cerrado, se propone, no se aplica.
Alcance del permiso: desde lo más mínimo hasta lo más grande, si Claude cree
o piensa que puede mejorarlo, que lo haga, con las guardas de arriba. Solo si
la mejora contradice algo aprobado/cerrado, se propone en vez de aplicarse.
