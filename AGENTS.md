# Torneos Salas Pádel

## Objetivo

Aplicación web estática en español para gestionar varios torneos de pádel. Mantener HTML5, CSS3 y JavaScript ES modules sin frameworks ni servicios permanentes.

## Estructura

- index.html contiene la entrada única.
- css separa variables, estilos generales, componentes, adaptación y administración.
- js/app.js coordina pantallas y eventos. router.js interpreta rutas hash.
- js/services contiene operaciones de negocio. storage.js y github.js implementan persistencia.
- auth.js gestiona la sesión temporal. validators.js valida los documentos.
- data contiene JSON versionado. docs describe decisiones y requisitos. tests usa node:test.
- Los futuros motores de competición deben ser funciones puras independientes de la interfaz.

## Reglas

Un jugador mantiene su identidad entre torneos y puede tener distintos compañeros. Cada torneo es independiente. Los grupos de una división tienen igual número de parejas. Los días y fechas excluidos, pistas y horarios pertenecen al torneo. El máximo diario predeterminado es dos. El formato admite un set o mejor de tres, con tercer set completo o super tie-break a diez y diferencia de dos. Los aplazamientos son manuales y requieren aviso. Incomparecencias y abandonos suponen derrota administrativa para el afectado. La clasificación deriva de resultados. El root resuelve empates pendientes. Se contemplan liga, grupos con eliminatorias, eliminación directa y consolación, mejores segundos o siguientes y pases directos.

No implementar grupos desiguales, descanso mínimo obligatorio, ranking histórico acumulativo ni registro obligatorio de participantes.

## Convenciones

Usar UUID inmutables, fechas ISO y texto de interfaz en español. Escapar texto antes de insertarlo en HTML. No guardar tokens en archivos ni almacenamiento persistente. Los componentes visuales no llaman directamente a GitHub. Toda escritura debe validar datos y comprobar la sesión. Usar revisiones SHA para evitar sobrescrituras. Un commit no confirma el despliegue.

## Ejecutar y probar

Ejecutar `node tools/serve.js` y abrir localhost:8080. Ejecutar `node tests/run.js`. Las pruebas remotas son simuladas.

## Nuevos módulos

Añadir servicios o motores con entradas y salidas explícitas. Registrar rutas en router.js y conectar la presentación desde app.js. Añadir pruebas y actualizar DATA_MODEL.md y CHANGELOG.md cuando cambie el esquema. Mantener compatibilidad con los documentos existentes o implementar una migración versionada.

## Decisiones pendientes

Separación de datos privados y públicos, despliegue verificable, autenticación sin token manual y almacenamiento por torneo cuando crezca el volumen. Consultar SECURITY.md antes de publicar datos reales.

## Presentación V0.2

Usar las funciones de js/ui/components.js y js/ui/sports.js para nuevas pantallas. Los ejemplos visuales de demo.js quedan aislados de la persistencia. Consultar docs/DESIGN_SYSTEM.md y docs/COMPONENTS.md antes de ampliar la interfaz.

