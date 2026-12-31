# 04 — Tarjetas de tarea para Claude

Formato obligatorio por tarea: objetivo, archivos permitidos, qué NO tocar,
criterio de éxito, prueba en Galaxy A05, límite de diff. Una tarea a la vez,
en el orden del doc 02. Reporte máximo 5 líneas al cerrar cada una.

## T1. Armaduras (primero)
- Objetivo: armaduras por pieza/raza/rareza funcionando en Sala/inventario
  con las 13 piezas reales, mejora +1..+15 y gemas según doc 02, usando los
  sprites de la rama y los PNG de diseño para iconos de pieza.
- Permitido: módulos js/ de Sala/inventario y datos de items; servidor para
  validación/RNG.
- No tocar: combate aprobado, arena aprobada, frontend/index.html obsoleto,
  deploy-combinado/, sprites2d/, nfts/.
- Éxito: equipar/comparar/mejorar se entiende en A05 sin zoom; probabilidades
  mostradas = reales; GLB que parsea con el loader y se ve puesto.
- Prueba: preview en A05 de Yordi; sin su veredicto no pasa a producción.

## T2. Habilidades
- Objetivo: habilidad por raza según su arma, barra en esquinas, D a 100,
  mareado/ventana a definitiva según doc 01. Solo Gnomo, Tiefling, Minotauro,
  Forjado y Cíborg tienen clip especial propio; al resto le falta clip.
- No tocar: combos aprobados ni controles; sin bloqueo a mano.
- Éxito: se lee en pelea horizontal en A05, sin carteles prohibidos.

## T3. Sonido y voces
- Objetivo: banco de reacciones por raza + frase en habilidad/victoria,
  volumen normalizado, mute, precarga por combate.
- Éxito: misma voz siempre por raza; licencia comercial de cada clip
  verificada y anotada.

## T4. Arenas
- Objetivo: 15 arenas repartidas en 6 bandas de rareza (bonitas a
  Legendario), nivel desbloquea, CP empareja, drops de crafteables por
  raza/rareza. La arena de hongo aprobada no se rediseña.
- Éxito: pies pegados, pasto nunca en la arena, fluidez A05 sin bajar
  calidad visual.

## T5. Efectos de habilidades
- Objetivo: efectos SOLO de habilidad, un personaje a la vez empezando por
  el Elfo, continuidad dominada antes de cantidad; definitiva mínimo doble
  de 64 sprites si va por sprites.
- No tocar: nada de efectos en el cuerpo ni chispas de puño/patada.
- Éxito: video de Ronin probando en la página que funciona, no recreación.

## T6. Mecánicas e inventario/crafteo/gemas/torres
- Objetivo: inventario por pestañas, panel de crafteo con recetas secretas
  en servidor, drops 3v3 por personaje, torres 50/10, consumibles
  universales, whitepaper por períodos. Números del doc 02; lo PROPUESTO se
  confirma con Yordi antes de fijarlo.
- Éxito: servidor valida todo; cliente solo muestra; anti-ballena y
  anti-farmeo revisados; prueba A05.

## Siempre
- Seguridad/QA y rendimiento A05 en cada entrega. Diff chico, rama y preview
  primero, respaldo antes de producción, revertir si se rompe.
