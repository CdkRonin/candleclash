# Sprites de inventario CandleClash (2026-12-31)

Recortados de las hojas aprobadas por Yordi, separados por tipo y raza para que Claude los una por código y les agregue función. Fondo oscuro de inventario (no transparente; para drops en arena hará falta quitar fondo). WebP, lado mayor ≤533 px. `manifest.json` lista cada archivo con id, tipo, raza/pieza, rareza y ruta.

## Mapa de carpetas y conteos (543 sprites)

- `materiales/<raza>/` — 15 razas × 4 materiales × 6 rarezas = **360**. Nombre: `material-<raza>-<material>-<rareza>.webp`. Los 4 objetos de cada celda se sub-recortaron separados (cuadrantes en la mayoría de hojas; cuadrícula 4×6 en cíborg y lagarto; tiras verticales en minotauro). Nada quedó sin sub-recortar.
- `gemas-exp/<raza>/` — 15 razas × 6 rarezas = **90**. `gema-exp-<raza>-<rareza>.webp`.
- `gemas-atributos/<pieza>/` — 13 piezas × 6 rarezas = **78**. `gema-atributo-<pieza>-<rareza>.webp`. Piezas reales: casco, pechera, hombreras, guantes, botas, collar, brazalete, cinturon, escudo, arma, anillo, pendientes, brazales.
- `pergaminos/` — probabilidad 6 rarezas + fusión segura 1 = **7**.
- `consumibles/` — 6 rarezas = **6**.
- `iconos/` — energía y $TICK = **2**.

Rarezas en orden: cobre, bronce, plata, oro, diamante, legendario. Cada rareza es diseño original, no recoloreado.

## Decisiones de Yordi (no cambiar sin su visto bueno)

- **Sin capa y sin pantalón**: ningún personaje los tiene; esas hojas se descartaron.
- **Consumibles universales**, iguales para todas las razas, hoja tal cual. Sin poción de vida extra (quedan energía, ataque/defensa temporal, EXP y botín).
- **Fusión segura**: solo el sexto diseño.
- **Icono de energía**: la piedra/cristal. **Icono $TICK**: la segunda moneda, centro abajo con vela.
- **Sin marcos de rareza** como sprite: la rareza se lee por material/diseño; si acaso borde fino por código.
- **Recetas de crafteo secretas y distintas por raza**: no están en este repo ni se dan al jugador.
- Iconos de piezas de armadura: salen de los PNG/hoja de diseño base, no de los GLB (no todos están texturizados).
- Nada entra al juego sin visto bueno de Yordi en su Galaxy A05.
