# 06 — Herramientas utilizadas y procesos paso a paso

Cómo se hizo cada cosa hasta el 2026-12-31, para que Claude continúe sin
romper el método. Cada proceso: entradas → herramienta → salida →
verificación → veredicto de Yordi en Galaxy A05. Sin veredicto A05, nada se
da por cerrado aunque el render se vea bien.

## A. Personajes: diseño y vistas (Google Flow)
1. Entrada: imagen principal/diseño de la raza aprobado por Yordi.
2. En Flow se generan 6 vistas patrón exactas del MISMO personaje sin
   modificar: pose T, palmas ABAJO, 5 dedos separados también en perfil y
   vista de arriba (en perfil basta un poco separados si arriba están bien).
   Método de Yordi: dos referencias, «misma posición del elfo, solo mover al
   personaje». 8 ranuras volteando en espejo la vista que falte.
3. Verificación: contar dedos y palmas contra el patrón, cabello y ángulo;
   mostrar las 6 vistas a Yordi ANTES de modelar.
4. Si no salen iguales, NO se modela (salvo orden expresa de Yordi asumiendo
   la responsabilidad). Aprobados así: Enano, Humano, Dracónido, Orco v3,
   H. Lagarto v4, Goblin, Mediano, Gnomo, Tiefling, Minotauro, Tabaxi (cola
   mal pero queda así), Forjado v2, Cíborg v2; Elfo como estaba.
5. Salida: pack de 6 vistas por raza listo para modelar. Un ejemplo visual
   vale solo para lo que Yordi señaló (anime = caras, no cuerpos).

## B. Personajes: modelado 3D (Hunyuan3D 2.1 en Kaggle)
1. Entrada: vistas patrón aprobadas. Hunyuan solo para personajes
   (excepciones ordenadas por Yordi: equipo solo-forma, StableGen para
   texturizar, piloto de arena Gnomo).
2. Kaggle siempre con «Guardar y correr todo» (Save & Run All), NUNCA
   borrador interactivo: en borrador los archivos se pierden al expirar la
   sesión (pasó dos veces). Programar descarga/verificación/subida a Drive
   para cuando la sesión deba terminar.
3. Verificar arranque real (logs/GPU), no solo que se lanzó. Verificar que
   la lista impresa de entradas empiece con las piezas correctas: el repo
   clonado trae PNG de prueba que ordenan primero y ya arruinaron un piloto.
4. Antes de corrida larga: verificar versiones del entorno destino y que los
   pines tengan wheels; instalar solo lo que falta y sin pines contra lo que
   Kaggle preinstala; verificar imports DESPUÉS de instalar; celdas
   idempotentes. (Receta que funcionó en Hunyuan3D 2.1: dos pasadas,
   rembg[cpu], scipy junto a numpy, pymeshlab + libopengl0, parche mmap/fp16
   en la carga, transformers<5 + diffusers==0.38.0.)
5. Salida: GLB por personaje. Verificación: parsea con el loader del juego,
   se ve puesto/animado en video (personajes se juzgan animados, no en pose
   fija), proporciones entre razas (pequeñas más pequeñas).
6. Si se acaba la cuota, cambiar de cuenta sin preguntar. Cuotas/horas no se
   afirman sin verificar en la cuenta.

## C. Rig y animación (Mixamo / ActionForge / Blender)
1. Marcadores CENTRADOS en cada articulación (barbilla, hombro centro
   articular no hombrera, codo/muñeca/rodilla/ingle/tobillo centrados), zoom
   y simetría antes de NEXT/Bind, en navegador de escritorio. No diezmar
   como primer arreglo: los fallos venían de marcadores altos.
2. Mixamo v8 en vivo: 16 clips por raza, veredicto A05 pendiente. Caminar
   igual para todos, mismas animaciones laterales normales.
3. Mesh2Motion/ActionForge cerrado 2026-12-24: 241 animaciones útiles, 9
   zombie fuera («No las subas»), Kick_Spin aprobado. Videos grupo por grupo
   ~2 s para veredicto.
4. Blender 5.2.5 local, render Cycles CPU (EEVEE headless no sirve aquí).
   Mixamo FBX: malla escala 100 y armadura 0,01; escalar SOLO la armadura
   multiplicando su escala actual, nunca asignar absoluto ni aplicar escala.
5. Espejar animaciones: pose.paste(flipped=True) NO espeja huesos
   Left/Right; espejar a nivel fcurve. Asignar acción sin su slot es no-op
   silencioso: poner action_slot en acción y tiras NLA.
6. Bloqueo: sin animación válida todavía; bloqueo a mano rechazado, no
   recrearlo sin que Yordi reabra.

## D. Armaduras/equipo 3D (Hunyuan forma + Drive)
1. 1.171 GLB únicos en Drive «CandleClash - Equipo 3D» (Enano 79, resto 78),
   originales sin textura. Esos originales son la ÚNICA fuente del set.
2. Procedencia pieza por pieza (md5/caras) antes de ensamblar/mostrar:
   nunca presentar copias locales de trabajo (-v2, rig, diezmadas) como
   suyas. Soldar duplicados exactos ANTES de diezmar.
3. Para mostrar a Yordi: SIN diezmar ni comprimir, caras/peso originales,
   blanco salvo lo que pida texturizado; auditar proporciones pieza por
   pieza (bbox y escala uniforme por eje) y stills frente/lado.
4. 13 piezas reales por set: casco, hombreras, pechera, brazales, guantes,
   cinturón, botas, escudo, arma, collar, pendientes, anillo, brazalete.
   SIN capa y SIN pantalón/faldón.
5. Ajuste al cuerpo: medir antes, un cambio por vez, criterio numérico
   previo, revertir si no cumple; parte por parte, criterio de Yordi al
   final. Los números no cierran veredicto: identidad contra la carta y
   fluidez mandan. Conexiones por código (diámetro/área/punto medio) y
   volver a medir el GLB final exportado.
6. Robust Weight Transfer exige limpieza después (botas solo su lado, pares
   sin huesos contrarios, fuera Head de pechera/collar/hombreras,
   normalizar) hasta 0 vértices sin peso.

## E. Texturizado (StableGen; Kaggle y Google Colab)
1. StableGen sobre Paint (decisión de Yordi). Estado 2026-12-30: 638 piezas
   texturizadas, faltan 533 de 1.171. Lotes de 78, ~7 h por lote.
2. Kaggle: «Guardar y correr todo» siempre. Lote Tiefling Diamante-Cobre +
   Lagarto Legendario (78) en cola desde 2026-12-25/30 sin arrancar al
   2026-12-31; no relanzar una corrida viva.
3. Colab: si el navegador se cierra, se desconecta INMEDIATAMENTE; mantener
   el navegador abierto con el notebook durante toda la corrida y revisar/
   reanudar sin cerrarlo. Lote Lagarto+Tabaxi (78) se desconectó en la pieza
   40; 27 GLB buenos en Drive, faltan 51; Yordi ordenó cerrar y esperar una
   semana, retomar el 2027-01-07 desde la pieza 40 con resume sin borrar
   salida. Colab niega GPU por límite de uso: no conectar sin GPU y no
   afirmar horas libres sin verificar.
4. Verificación: el GLB debe PARSEAR con el loader del juego y verse puesto,
   no solo responder 200 con el tamaño exacto. Los cascos comprimidos con
   gltfpack (meshopt+WebP+cuantización) daban 200 y no cargaban en el
   teléfono; sin compresión sí parsea. StableGen exporta sin soldar
   (150k vértices para 50k caras): por eso pesa más que Paint.
5. Elfo Legendario sg-v1 en vivo en Sala, veredicto A05 pendiente. No subir
   más sets sin verificar pieza por pieza contra la lámina original.

## F. Arenas (Three.js en el juego; piloto Hunyuan)
1. Arenas viejas: muy mala calidad según Yordi. Piloto arena Gnomo con
   Hunyuan salió de buena calidad, pero el diseño final en vivo es la arena
   de hongo aprobada 2026-12-29 (ver doc 01): repetir la descripción
   espacial de Yordi en sus términos antes de tocarla.
2. Pasto bonito en el piso a ambos lados, NUNCA en la arena; bosque atrás;
   cámara alejada y un poco más horizontal; pies pegados por colisión.
3. Optimización sin diezmar personajes ni bajar calidad visual: InstancedMesh
   en árboles, sombras contenidas, rendimiento adaptativo por FPS. Modo
   ligero solo ofrecido.
4. Arenas futuras: 15 razas en 6 bandas de rareza, bonitas a Legendario.

## G. Sprites 2D de inventario (generación de imágenes + recorte por código)
1. Hojas por grupo: materiales por raza, gemas EXP por raza, gemas de
   atributos por pieza, pergaminos, consumibles, iconos. Cuadrícula 3×2,
   fondo oscuro, sin texto, diseño original por rareza SIN recolorear.
2. Recorte por código a 543 sprites separados por tipo/raza/pieza/rareza en
   la rama sprites-inventario-2026-12-31 (doc 03). Si un recorte queda mal,
   se regenera solo ese individual.
3. Errores ya cometidos y a no repetir: hoja de estilo v1 rechazada; mismo
   diseño recoloreado en 6 rarezas; inventar capa/pantalón; agrupar por
   atributo y olvidar piezas (eran 13, no 7).

## H. Plataforma y despliegue
- Frontend Three.js modular en Vercel (previews primero); backend Python en
  Render Free (duerme); MongoDB Atlas M0; GitHub CdkRonin/candleclash y
  CdkRonin/Candleclash-backend. Bajar remoto antes de editar; fuente viva
  modular js/ (doc 01).
- Skills propias en ~/workspace/custom-skills/ (verificacion-certeza-100,
  ajuste-armaduras, actionforge-animacion, diseno-ui-movil, etc.): adaptar
  las existentes, no duplicar. Repos MIT revisados: game-ui-ux,
  threejs-game-skills; no ejecutar install.sh sin revisión.
- Licencias una por una en fuente antes de usar cualquier asset, voz,
  animación o librería: no comercial bloquea un juego que cobra.

## I. Errores a no repetir (resumen)
Capa/pantalón inventados · recolorear el mismo diseño por rareza · mostrar
piezas diezmadas/comprimidas o copias locales como originales · GLB que da
200 pero no parsea (gltfpack) · Kaggle en borrador sin guardar · cerrar el
navegador de Colab durante la corrida · afirmar cuota/cola/arranque sin
evidencia · editar frontend/index.html obsoleto o deploy-combinado ·
prometer vigilancia sin mantener el navegador abierto y revisar · bajar
calidad visual por rendimiento sin decisión de Yordi · cartel de Mareado
reemplazado por otro aviso (quitar es quitar).
