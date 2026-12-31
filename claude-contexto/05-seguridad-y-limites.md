# 05 — Seguridad y límites

- Base de datos de producción SIN acceso total: esquema, datos de prueba y
  lectura limitada; migraciones revisadas y reversibles. Nada de credenciales
  en chat, repo o contexto: secretos fuera siempre.
- Login de Yordi en navegador seguro, nunca clave en chat. Permisos por
  tarea, rama separada, diff revisado por Ronin.
- Vercel: previews primero; producción solo con orden de Yordi, respaldo y
  verificación en su Galaxy A05. Vigilar no acumular despliegues.
- Kill switch existente: VALUE_ROUTES_ENABLED=OFF (mercado/cajas/forja/
  duelos pagos/coliseo/premios). Diseño aprobado: detectar entrada, congelar
  retiros/valor antes de un robo, banner/comunicado a usuarios, apagado sin
  que el atacante impida apagar. Faltan alertas externas/detección
  automática; 2FA/backups sin verificar.
- SHA-256 probado solo en aislado (2026-12-30): falta manifiesto real desde
  remoto fresco guardado fuera del servidor antes de darlo por producción.
- RNG, drops, recetas y saldos siempre en servidor; el cliente solo muestra.
  Idempotencia y rate limits ya existen en rutas de valor: no quitarlos.
- No instalar herramientas de hacking de origen dudoso ni probar contra
  sistemas ajenos. Licencias de todo asset/voz verificadas una por una.
- Contexto anti-desperdicio: CLAUDE.md corto + estos docs; Graphify solo
  sobre código/configs si se instala (excluir GLB/imágenes/video/PDF);
  Sonnet diario, Opus solo en atascos; una sesión por objetivo; subagentes
  solo para buscar/resumir; reporte máximo 5 líneas.
