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

## Presentación V0.2

js/ui/components.js contiene funciones puras que producen HTML escapado. js/ui/pages.js compone pantallas y js/ui/sports.js organiza datos de presentación. js/ui/demo.js contiene ejemplos aislados. app.js mantiene eventos, sesión y persistencia. Las rutas de detalle incluyen el identificador de torneo y el apartado.


## Divisiones y grupos

js/services/divisions.js contiene las operaciones puras y validaciones. js/division-controller.js mantiene los cambios provisionales y coordina las acciones. js/ui/divisions.js presenta formularios y tarjetas. FirebaseStore guarda la revisión privada y la proyección pública en una transacción.
## Módulos temporales V0.4.0

time-intervals.js contiene utilidades puras. availability.js contiene operaciones inmutables de gestión temporal y cálculos; schedule-validation.js valida los nuevos registros en la escritura. availability-controller.js coordina un borrador privado y usa save del coordinador principal. ui/availability.js y css/availability.css presentan las vistas; no realizan operaciones Firestore. Se mantiene una escritura transaccional por torneo, sin consultas adicionales por pareja o fecha.
# Motor de clasificaciones

El servicio puro de clasificaciones consume inscripciones y resultados. La persistencia existente regenera la proyección pública en la transacción del torneo. El contrato de candidatos queda disponible para el motor de eliminatorias.

## V0.6.0

El motor de eliminatorias y sus validaciones temporales son módulos independientes de la interfaz. La aplicación reconcilia las dependencias antes de guardar en la transacción existente. La proyección pública se actualiza junto con el torneo.
