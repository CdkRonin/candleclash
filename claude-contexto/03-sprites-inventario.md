# 03 — Sprites de inventario: qué hay y cómo unirlos

Rama: `sprites-inventario-2026-12-31` del repo CdkRonin/candleclash,
carpeta `sprites-inventario/`. 543 sprites recortados + README.md +
manifest.json (545 archivos verificados en remoto). Fondo oscuro de
inventario, WebP, lado mayor ≤533 px. Para drops en arena hará falta fondo
transparente: no está hecho.

## Mapa (conteos verificados)
- `materiales/<raza>/` 360 = 15 razas × 4 materiales × 6 rarezas.
  Nombre: `material-<raza>-<material>-<rareza>.webp`.
- `gemas-exp/<raza>/` 90 = 15 × 6. `gema-exp-<raza>-<rareza>.webp`.
- `gemas-atributos/<pieza>/` 78 = 13 piezas × 6.
  `gema-atributo-<pieza>-<rareza>.webp`.
- `pergaminos/` 7 = probabilidad 6 rarezas + fusión segura 1.
- `consumibles/` 6 = 6 rarezas, universales sin raza.
- `iconos/` 2 = energía y $TICK.
Rarezas en orden: cobre, bronce, plata, oro, diamante, legendario.
Cada rareza es diseño ORIGINAL distinto, nunca el mismo dibujo recoloreado
(regla de Yordi, como las armaduras). La hoja de estilo v1 fue RECHAZADA.

## Las 13 piezas reales (sin capa, sin pantalón)
casco, hombreras, pechera, brazales, guantes, cinturón, botas, escudo, arma,
collar, pendientes, anillo, brazalete. Ningún personaje tiene capa ni
pantalón/faldón: esas hojas se descartaron. Brazales y brazalete son piezas
distintas. Iconos de piezas de armadura: salen de los PNG/hoja de diseño
base, no de los GLB (no todos están texturizados).

## Decisiones de Yordi sobre estos sprites
- Icono de energía: la piedra/cristal. Icono $TICK: la segunda moneda
  (centro abajo, con vela). Fijos para todo el juego: HUD arriba, tienda,
  precios, recompensas.
- Fusión segura: solo el sexto diseño.
- Sin marcos de rareza como sprite.
- Consumibles iguales para todos; sin poción de vida extra.
- Recetas secretas por raza: no están en el repo ni se dan al jugador.

## Cómo unirlos por código
1. Lee `sprites-inventario/manifest.json`: cada sprite trae id, tipo,
   raza/pieza, rareza y ruta. No adivines rutas por nombre sin cotejar el
   manifiesto.
2. Construye el catálogo de items desde el manifiesto (id estable por
   tipo+raza/pieza+rareza) y deja la función/stats en datos del servidor;
   el cliente solo muestra. RNG y validación siempre en servidor.
3. Inventario por pestañas del doc 02; celda con icono grande y cantidad.
4. No metas los 543 en el bundle inicial: carga por pestaña/raza y atlas o
   lazy-load para no castigar el Galaxy A05.
5. Nada de esto entra a producción sin veredicto de Yordi en su A05: su
   veredicto queda para cuando Claude haga todo lo pedido.
