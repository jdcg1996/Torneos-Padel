# Informe V0.3.0 — Agente 03

## Alcance y estado

1. Se implementó la gestión de torneos y parejas en la interfaz administrativa.
2. Se crearon los servicios de parejas y gestión de torneos, la interfaz administrativa, pruebas, documentación y capturas locales.
3. Se modificaron app.js, router.js, storage.js, firebase-storage.js, estilos administrativos, entrada HTML, service worker, pruebas y documentación.
4. Rama utilizada: `feature/tournament-management`, en una copia Git aislada basada en `origin/main` (a88a608). El directorio principal tenía una fusión pendiente y se conservó intacto.
5. Se incluyen creación, edición, duplicación, estados, visibilidad, eliminación de borradores sin referencias, alta rápida, búsqueda, edición y eliminación protegida de parejas.

## Modelo y reglas

6. La inscripción contiene UUID, tournamentId, player1, player2, divisionId, groupId, availability, participationRestrictions y fechas ISO.
7. Los nombres pueden repetirse entre divisiones y torneos. Una división rechaza composiciones invertidas e integrantes compartidos.
8. Se validan fechas, franjas, duración, máximo diario, formato, sets, referencias y transiciones.
9. La comparación elimina tildes, espacios redundantes y diferencias de mayúsculas. Los homónimos exactos requieren diferenciación manual.
10. La persistencia reutiliza el adaptador local y las transacciones Firestore con revisión.
11. Firebase conserva su autenticación y reglas existentes. No se hicieron escrituras reales ni se desplegaron reglas.

## Verificación

12. Se ejecutó `node tests/run.js` y se comprobaron sintaxis de módulos y diferencias Git.
13. Resultado de la última ejecución documentada: 33 pruebas superadas y 0 fallidas. La prueba adicional utiliza 25 inscripciones sintéticas en dos torneos.
14. Las pruebas Firebase son simuladas. Se verificaron localmente creación, alta, búsqueda, edición, cambio de visibilidad y cierre de sesión en navegador. No se utilizó un emulador ni una cuenta real de Firebase.
15. Captura de escritorio en `capturas/parejas-escritorio.svg`.
16. Captura móvil en `capturas/parejas-movil.svg`, con viewport simulado de 390 px.

## Decisiones y pendientes

17. Se corrigió un error de sintaxis en la ruta y el recorte de acciones en móvil detectados durante la prueba.
18. Se mantiene la versión de esquema 1 y se añaden campos a nuevas inscripciones. Los datos antiguos de demostración se conservan.
19. La proyección pública está limitada por las reglas vigentes. Mostrar descripción, formato real y nombres autorizados requiere coordinar una ampliación de reglas y proyección con el Agente 01B. Las inscripciones privadas nunca se incluyen en la proyección actual. La publicación muestra los datos básicos compatibles.
20. Quedan pendientes divisiones y grupos, disponibilidad y pistas, calendario, resultados, clasificación y eliminatorias. La validación completa de transiciones deportivas requiere esos motores.
21. El Agente 04 debe reutilizar assignPairDivision; el 05 debe mantener disponibilidad por inscripción; el 06 debe detectar solapamientos por nombres normalizados y aplicar máximos por pareja sin descanso obligatorio.
22. Preparación para publicar: pruebas locales correctas. Antes de publicar se requiere revisar la integración con la rama principal, verificar Firebase real y completar el contrato público indicado. No se desplegó la versión.

Las pruebas de dimensiones usan un navegador con viewport simulado. No se probaron dispositivos físicos. El conjunto de datos usado en navegador es local y ficticio.
