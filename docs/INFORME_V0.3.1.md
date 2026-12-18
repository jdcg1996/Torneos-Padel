# Informe V0.3.1

## Alcance

Divisiones editables y ordenables, asignación individual y masiva, traslados, eliminación protegida, grupos iguales, cálculo de configuraciones, distribución manual y aleatoria con vista previa, fijaciones, intercambios y confirmación. La estrategia por fijaciones prepara el contrato para futuras preferencias.

## Archivos

Servicios nuevos en js/services/divisions.js, controlador en js/division-controller.js y presentación en js/ui/divisions.js. Se modifican la aplicación, rutas, gestión de parejas y torneos, proyección Firebase, reglas, caché, estilos y documentación. Las pruebas nuevas están en tests/divisions.test.js y tests/fixtures/divisions-demo.json.

## Modelo y seguridad

Divisiones y grupos se almacenan dentro del torneo privado. Las inscripciones conservan divisionId y groupId. La proyección pública contiene identificadores de divisiones y documentos derivados para divisiones, grupos y parejas con consentimiento. Las reglas verifican sus campos contra el documento privado mediante índices de publicación. Las disponibilidades y la auditoría permanecen privadas.

## Verificación

Se ejecutó node tests/run.js. Las pruebas Firebase son simuladas. Se verificaron en navegador local las vistas y el sorteo con datos ficticios. Se comprobaron viewports simulados de 360, 390, 430, 768, 1024, 1366, 1920 y 2560 píxeles. No se utilizaron dispositivos físicos. Las capturas están en docs/capturas.

No se verificaron las reglas contra un emulador ni se realizaron escrituras reales en Firebase. La publicación requiere desplegar las reglas y verificar una operación real autorizada. No se ha confirmado un despliegue V0.3.1 en GitHub Pages.

## Límites y siguiente fase

La organización provisional reside en memoria. Una publicación que supere 450 operaciones de transacción se rechaza para preservar atomicidad. Los documentos de Firestore tienen límites de tamaño. Para mayor volumen se requiere dividir el almacenamiento por torneo.

El Agente 05 puede incorporar disponibilidad por inscripción y pistas. El Agente 06 podrá consumir divisiones, grupos, orden, configuración efectiva y parejas por groupId.

## Capturas

- [Divisiones en escritorio](capturas/divisiones-escritorio.jpg)
- [Divisiones en móvil](capturas/divisiones-movil.jpg)
- [Grupos en escritorio](capturas/grupos-escritorio.jpg)
- [Grupos en móvil](capturas/grupos-movil.jpg)
- [Parejas pendientes](capturas/parejas-pendientes.jpg)
- [Configuración de grupos](capturas/configuracion-grupos.jpg)
- [Vista previa del sorteo](capturas/sorteo-previa.jpg)
- [Distribución confirmada](capturas/distribucion-confirmada.jpg)
- [Visualización pública](capturas/visualizacion-publica.jpg)

## Integración

La rama local contiene el desarrollo. El acceso Git a GitHub está bloqueado por la configuración de red del entorno. No se creó el pull request ni se publicó. Se requiere publicar las reglas y verificar Firebase antes de integrar en producción.
## Corrección AUD-031-001

El consentimiento dispone de una acción independiente en la lista de parejas. Puede retirarse con grupos o competición activa sin modificar nombres, división, grupo ni disponibilidad. Los cambios deportivos y la eliminación siguen protegidos. La transacción elimina la proyección pública de la pareja y su identificador de la lista pública.

La suite incluye 50 pruebas correctas, con dos regresiones específicas de revocación y persistencia simulada. La validación de reglas y la escritura real en Firebase siguen pendientes.