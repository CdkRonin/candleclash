# 01 — Qué es CandleClash, estado y reglas

## El juego
Auto-battler/combate Web3 en español. 15 razas × 15 linajes cripto = 225
combinaciones. Rarezas Cobre, Bronce, Plata, Oro, Diamante, Legendario.
Oráculo: variación 24 h (Binance, CoinGecko respaldo), multiplicador ±20 %,
refresco 4 h. En código BTC = ataque físico, ETH = vida; cada raza sube 2
stats y baja 1 (RACE_MODIFIERS en backend/config.py del repo backend).
Objetivo: definir lanzamiento a mitad de enero 2027, máximo tercera semana.

Razas: Elfo, Enano, Humano, Orco, Dracónido, Goblin, Mediano, Gnomo,
Tiefling, Minotauro, Tabaxi, Forjado, Cíborg, Hombre Lagarto, Alienígena.
Razas pequeñas (Enano, Mediano, Gnomo, Goblin) se ven MÁS PEQUEÑAS que las
altas en combate; el Enano ni del tamaño del Elfo ni más ancho.

## Economía (desplegada, no reinventar)
- 1 USDT = 10 $TICK; 10 $TICK = 0,80 USDT. Operador cobra 10 %.
- Energía: 1 $TICK por batalla. Saldos comprado/ganado separados.
- No habrá jugadores gratis: todos pagan. Recluta gratis aprobado sin aplicar:
  Gnomo Cobre Lv1 AVAX al registrarse, solo batallas gratis, máx. Nv10,
  0,1 $TICK locked/victoria, tope 0,5/día.
- Balance meta: cada raza gana 7 y pierde 7 contra las demás; quien invierte
  tiene un poco de ventaja y puede ganar $TICK, sin ballena invencible.
- Testnet futuro: Polygon Amoy, multisig Safe 2-de-3, hot wallet 1 día de
  retiros. Direcciones solo 0x al final; nunca frase secreta ni clave privada.

## Estado al 2026-12-31 (veredicto A05 pendiente salvo lo dicho)
- Producción modular/rutas separadas en vivo desde 2026-12-24:
  /login /lobby /barracas /forja /inventario /arena /mercado, con culling.
- Combate horizontal aprobado: joystick cristal sin flechas; botones
  A verde, B azul, C amarilla, D roja, cristal, pequeños/adaptables.
- 15/15 razas con modelo 3D animado; 14 nuevos + Elfo en vivo 2026-12-28,
  caminar igual para todos (2026-12-29). Sin bloqueo válido todavía: no crear
  bloqueo a mano, conseguir animación con licencia.
- Combos: puños solo tras recibir 3 directos (directo→cruzado→gancho, caída);
  patadas solo tras recibir 2 de lado (lado, lado, frente, circular, girando,
  caída). Mareado bajo 30 % de vida ~10 s abre ventana a definitiva con serie
  de teclas; sin carteles de Mareado/«Activar definitiva»/«Batalla lista».
- Efectos SOLO de habilidad: nada de efectos en el cuerpo ni chispas de
  puño/patada (quitado 2026-12-29). Barra de habilidad en cada esquina, se
  llena dando/recibiendo golpes, D la activa a 100.
- Arena de hongo aprobada 2026-12-29 («Listo ya quedó», solo alejar un poco
  más y corregir flotación): arena limpia con espesor completo arriba de un
  piso grande y largo tipo inventario, pasto en el piso a ambos lados NUNCA
  en la arena, bosque atrás, cámara alejada y un poco más horizontal, pies
  pegados por colisión sin flotar ni hundirse.
- Sala/inventario en vivo: solo set Elfo Legendario servido; equipar/giro/
  botas «quedó perfecto» en A05. No subir más sets sin verificar pieza a pieza.
- Velocidad «rápida» aprobada 2026-12-29 tras optimizar sin diezmar.

## Fuente viva y cómo trabajar el repo
- Frontend: repo CdkRonin/candleclash, https://candleclash.vercel.app/
  Backend: CdkRonin/Candleclash-backend (Python, Render Free, duerme),
  MongoDB Atlas M0. Dominio candleclash.online al final.
- Fuente viva modular: js/09-init.js, js/10-combate3d.js,
  js/11-combate-libre.js, js/12-heroe.js, js/13-sala.js.
  NO editar frontend/index.html (copia obsoleta) ni deploy-combinado/
  (copia vieja 2026-12-22): editarlos revertiría el sitio.
- Bajar el remoto antes de editar. Rama separada + preview de Vercel primero;
  producción solo con orden de Yordi, respaldo y verificación. Si se rompe,
  se vuelve atrás.
- sprites2d/ y nfts/ no se usan ni se borran sin decisión de Yordi.
- Diff chico por tarea; reporte máximo 5 líneas; una sesión por objetivo.

## Reglas de Yordi que mandan sobre todo
- Español corto y directo. Su Galaxy A05 es su computadora: todo se juzga en
  esa pantalla, cerrando Muse primero al probar.
- Nada entra al juego sin su visto bueno; ningún veredicto visual se cierra
  sin su prueba en el teléfono. Su veredicto de los sprites/sistemas queda
  para cuando Claude haga todo lo pedido.
- «Déjalo así», «me sirve», «me gusta», «ya quedó» = decisión cerrada; lo que
  ya quedó bien no se toca al corregir el resto.
- No bajar calidad visual por rendimiento sin que él lo decida; modo ligero
  solo ofrecido, nunca impuesto. No diezmar personajes/piezas como primer
  arreglo.
- Verificación certeza 100: nada se afirma sin evidencia directa + segunda
  vía + contraejemplo; un render no prueba cómo se ve en el juego; un GLB
  debe parsear con el loader del juego y verse puesto, no solo responder 200.
- Licencias una por una antes de usar: no comercial = no usar en juego que
  cobra, aunque no se venda el asset. Sin aclarar, no se usa.
- Todo gratis salvo decisión expresa de Yordi.

## Permiso de iniciativa (Yordi, 2026-12-31 12:13)
Si Claude piensa que debe mejorar algo del juego, puede hacerlo sin romper
nada: en rama/preview, un cambio por vez, con respaldo, sin tocar lo aprobado
ni lo cerrado con «déjalo así», sin bajar calidad visual por rendimiento,
verificando y esperando veredicto A05 antes de producción. Mejoras que toquen
economía, balance, precios o diseño cerrado: proponer, no aplicar.
Alcance: desde lo más mínimo hasta lo más grande. Solo si la mejora
contradice algo aprobado/cerrado (incluido economía/balance/precios/diseño
cerrado) se propone en vez de aplicarse.
