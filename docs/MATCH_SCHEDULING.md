# Planificación de partidos

En Administración → Torneos → Planificación se genera una vista previa privada. Los filtros limitan la lista visible. Cada partido permite editar fecha, hora y pista. Los conflictos se muestran al completar los campos y se vuelven a comprobar al aplicar y guardar.

## Motor

`js/services/match-scheduling.js` contiene funciones puras para generar cruces, calcular propuestas, validar posiciones y publicar. Liga genera todos los cruces de la división. Grupos genera los cruces internos de cada grupo. La generación de cuadros de eliminatorias queda fuera de esta versión.

Se consideran ventanas comunes de ambas parejas y la pista, restricciones de pistas de división, fechas, bloqueos y límites diarios. Los nombres normalizados permiten detectar integrantes compartidos entre divisiones. Los candidatos se prueban cada 15 minutos desde el inicio de cada ventana. Se procesan primero los cruces con menos candidatos y se favorece repartir la carga diaria.

La búsqueda es voraz y determinista para los mismos datos. Puede dejar partidos sin horario aunque exista una solución global. Se muestran los motivos y se permite asignar un horario manual. La regeneración conserva cambios manuales compatibles y avisa si dejan de ser válidos.

## Guardado y publicación

Guardar borrador conserva la propuesta privada. Publicar requiere confirmación y un horario válido para cada cruce. Sustituye únicamente partidos programados creados por este motor. Los torneos privados siguen siendo privados. En torneos publicados se proyectan fecha, hora, pista y referencias deportivas de parejas con consentimiento. Los nombres no autorizados se muestran como pendientes.

El guardado utiliza la sesión y la revisión del almacén existente. Ante un conflicto de revisión se debe recargar y revisar la propuesta. La publicación del calendario no cambia la visibilidad del torneo.

Los cambios que invaliden un calendario publicado se rechazan al guardar. Para revisarlo se utiliza «Retirar calendario publicado» en Planificación. La retirada requiere confirmación, conserva el borrador guardado y devuelve a inscripciones un torneo programado. Los partidos iniciados o con resultados impiden la retirada.

Los campos de edición sin aplicar se conservan al cambiar filtros. Para guardar, publicar o regenerar se deben aplicar primero las ediciones pendientes. Al salir se solicita confirmación si quedan cambios.

## Prueba local

Ejecutar `node tools/serve.js` y abrir `http://localhost:8080/tests/fixtures/scheduling-preview.html`. La sesión local de desarrollo y los datos de ejemplo están aislados de producción. Ejecutar `node tests/run.js` para las pruebas automatizadas.
