# Informe V0.5.1 · Agente 08

Se incorporan el motor de estadísticas, los desempates, las comparaciones de posiciones y las consultas de candidatos para el futuro motor de eliminatorias. La interfaz incluye clasificación, detalle, progreso y gestión de empates.

Los resultados confirmados del Agente 07 son la fuente de verdad. Las correcciones y reaperturas se reflejan al reconstruir la clasificación. Las resoluciones manuales conservan una firma deportiva y dejan de aplicarse al cambiar los datos relevantes.

La proyección pública se regenera al guardar y respeta el consentimiento. Las reglas Firestore deben desplegarse antes de guardar documentos con la nueva proyección. No se crean servicios adicionales ni lecturas por fila.

## Verificación

La base tenía 100 pruebas. Se añadieron 11 pruebas de clasificación. La ejecución final completó 111 de 111 pruebas sin fallos.

Se comprobó la interfaz con datos ficticios en un navegador y se guardaron capturas en `docs/capturas/v0.5.1`. Se revisaron anchos simulados de 360, 390, 430, 768, 1024, 1366, 1920 y 2560 píxeles. No se usaron dispositivos físicos. El guardado del desempate se verificó en almacenamiento local.

La verificación con Firebase real y el despliegue quedan pendientes de acceso autorizado. El entorno de trabajo denegó la escritura en `.git` y la conexión a GitHub falló. El código local requiere publicar las reglas Firestore antes de guardar nuevas proyecciones.

## Publicación

El punto de partida local fue `fefe361`. Durante el trabajo el repositorio pasó a `8770a20`, que incluye la corrección previa de planificación y parte del motor. El resto de los cambios permanece sin confirmar. GitHub Actions y Pages no se han verificado para V0.5.1.
