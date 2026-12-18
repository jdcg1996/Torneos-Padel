# Informe del Agente 09 — V0.6.0

Base local y remota observada al inicio: `2bd10860db59af23c3e78f671edefbfb7a54fcb8`.

## Alcance

Se incorporan cuadros principales y de consolación, tercer puesto, plazas de grupo y comparación, generación automática, aleatoria y manual, pases directos, dependencias, programación y reconocimientos. La interfaz administrativa utiliza la ruta Eliminatorias del torneo. La vista pública consume una proyección limitada por consentimiento.

## Persistencia y correcciones

El torneo conserva cuadros en `eliminatorias` y partidos en `partidos`. La transacción existente guarda ambos junto con las proyecciones. Los cambios de ganador se propagan a encuentros pendientes conservando sus identificadores. Si un encuentro afectado ya comenzó o terminó, la corrección ordinaria se bloquea. La reapertura controlada retira resultados con confirmación y mantiene su historial.

## Verificación

La base inicial superó 111 pruebas. La suite ampliada incluye cuadros regulares e irregulares, progresión, correcciones, programación y consentimiento. Consultar la ejecución final registrada en este informe.

## Firebase y despliegue

Las reglas locales incorporan la proyección `cuadros` y comprueban su igualdad con la proyección preparada del torneo. La autenticación existente se conserva. Las pruebas automatizadas simulan la persistencia. La verificación de Firebase real requiere acceso administrativo autorizado y reglas desplegadas.

## Rendimiento y límites

Las vistas reutilizan el documento de torneo cargado. La proyección añade tamaño al documento público y privado. La transacción conserva el límite preventivo de 900 kB. La búsqueda de horarios trabaja en memoria con pasos de 15 minutos. La selección de restricciones preferentes usa intercambios locales.

## Contrato del Agente 10

`divisionCompletion` devuelve campeón, subcampeón, tercer puesto y reconocimientos de consolación cuando existen. `tournamentCompletion` devuelve el resumen por división y si el cierre está preparado. `groupStandings` devuelve clasificaciones definitivas. El cierre se confirma mediante la transición administrativa.

## Resultado final

131/131 pruebas superadas. Se verificaron vistas a 360, 390, 430, 768, 1024, 1366, 1920 y 2560 píxeles. Las capturas en docs/screenshots usan datos sintéticos. Las dependencias se muestran mediante referencias al partido de origen.

Se publicaron las reglas desde la consola de Firebase y se comprobó su publicación. GitHub Pages mostró V0.6.0 y la ejecución 17 de Actions terminó correctamente. No se verificó un torneo real autenticado en Firebase.

## Resultado final

131/131 pruebas superadas. Se verificaron vistas a 360, 390, 430, 768, 1024, 1366, 1920 y 2560 píxeles. Las capturas en docs/screenshots usan datos sintéticos. Las dependencias se muestran mediante referencias al partido de origen.

Se publicaron las reglas desde la consola de Firebase y se comprobó su publicación. GitHub Pages mostró V0.6.0 y la ejecución 17 de Actions terminó correctamente. No se verificó un torneo real autenticado en Firebase.