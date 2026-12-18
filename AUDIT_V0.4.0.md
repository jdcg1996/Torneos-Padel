# Auditoría V0.4.0 — Agente 00

Fecha 18 de diciembre de 2026

## Dictamen

**Pendiente de corrección y validación. No aprobado para producción.**

## Evidencia

- Bundle verificado en copia aislada `.audit-040`, commit `08ddf049ce3503fc5f77b99606cc960c6d87708f` sobre `20b19f7`.
- `node tests/run.js` terminó con 80/80 pruebas correctas.
- Chrome local mostró V0.4.0 y la matriz ficticia de 24 parejas. Se creó una pista, se guardó, se recargó y se comprobó su persistencia tras iniciar sesión de nuevo.
- Se comprobó por revisión de código que la proyección pública excluye horarios, bloqueos y disponibilidades privadas. Las pruebas Firebase son simuladas.

## AUD-040-001 — P2 — Pérdida silenciosa de formulario sin aplicar

En Pistas, escribir un nombre en Crear pista sin pulsar Crear pista y después pulsar Bajar en una pista existente. El reordenamiento vuelve a dibujar la pantalla y borra el nombre escrito sin aviso. Reproducido en Chrome local.

En `js/availability-controller.js`, `stage()` limpia `formDirty` y llama a `render()`. Las acciones de ordenación y eliminación llegan a `stage()` sin comprobar el formulario pendiente. Revisar también los cambios de duración, edición de excepciones y restablecimientos que llaman a `refresh()` o `stage()`.

Conservar los valores sin aplicar o solicitar confirmación antes de descartarlos. Añadir una prueba de interacción que cubra el caso.

## Verificaciones pendientes

- Ejecutar reglas con Firestore Emulator para identidades pública, administrativa y no autorizada, incluidas proyecciones y revocación del consentimiento.
- Completar la revisión responsive de las tres pantallas en 360, 390, 430, 768, 1024, 1366, 1920 y 2560 píxeles. En esta auditoría solo se verificó la interacción de escritorio.
- Coordinar la publicación de reglas y una operación real autorizada antes de habilitar producción.

No se modificaron `main`, las reglas desplegadas ni los datos reales. La auditoría no autoriza la publicación.
