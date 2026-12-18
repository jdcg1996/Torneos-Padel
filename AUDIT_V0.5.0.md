# Auditoría V0.5.0 — Agente 00

Dictamen: NO aprobado para producción. Candidata b66e6a0, base 12bf115.

## AUD-050-001 (P1) — Calendario incompatible tras cambiar disponibilidad

Tras publicar un plan válido, cambiar la disponibilidad de una pareja a no disponible permite guardar el torneo. La validación del plan publicado falla después. Reproducido con el fixture de scheduling, generatePlan, publishPlan, setAvailability y validateManagedTournament. El guardado fue aceptado y validatePlan devolvió «Horario fuera de la disponibilidad de parejas o pista».

Revisar también cambios de pistas y horarios. Definir una transición explícita para revisar o retirar un calendario incompatible antes de guardarlo. Añadir pruebas de regresión para la proyección pública y el guardado.

## AUD-050-002 (P2) — Edición sin aplicar se pierde al filtrar

En scheduling-controller.js los cambios de los formularios de horario solo validan. Al cambiar un filtro se vuelve a renderizar sin conservar el formulario ni avisar. dirty solo se activa al aplicar el cambio. Con un horario editado y sin pulsar Aplicar cambio, cambiar el filtro de división o grupo descarta los valores.

Conservar la edición pendiente o avisar antes de descartarla al filtrar y salir. Añadir prueba de interfaz.

## Verificación

node tests/run.js: 90/90, sin fallos ni omisiones. git diff --check sin incidencias. Reproducción del P1 ejecutada en Node. El P2 procede de inspección del controlador. Firebase Emulator y operación real siguen pendientes. No se ha integrado ni desplegado la candidata.
