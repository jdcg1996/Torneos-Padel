# Arquitectura

Una aplicación estática con módulos ES. index.html carga CSS y js/app.js. El router interpreta rutas hash compatibles con subdirectorios de GitHub Pages.

## Capas

- Presentación: app.js, HTML y CSS. Formularios y navegación con elementos nativos.
- Servicios: services/tournaments.js crea y actualiza entidades de torneo de forma inmutable.
- Persistencia: LocalStore y GitHubStore comparten read y write, con documentos y revisiones. El primero usa almacenamiento provisional del navegador. El segundo usa GitHub Contents API.
- Seguridad: Session mantiene la sesión en memoria. GitHub verifica los permisos y aplica las restricciones reales al escribir.
- Motores futuros: grupos, calendario, clasificación y eliminatorias. Deben recibir datos y devolver resultados sin acceder al DOM.

## Flujo de publicación

La edición modifica el estado en memoria. Preparar guardado crea una copia. Publicar escribe data/torneos.json con el SHA leído. Si otro usuario lo modificó, GitHub rechaza la revisión antigua. Recargar y reconciliar los cambios manualmente. El despliegue de Pages es independiente del commit.

El esquema inicial guarda los torneos en un documento para publicar una modificación de forma atómica. data/torneos queda reservado para una futura partición con estrategia de migración.
