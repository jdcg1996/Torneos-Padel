# Informe V0.5.0 — Agente 06

## Correcciones tras auditoría

- AUD-050-001: validación del calendario publicado en el guardado y retirada explícita con confirmación. Se impide retirar partidos iniciados o con resultados.
- AUD-050-002: conservación de campos pendientes al filtrar, protección de salida y bloqueo de acciones que descartarían ediciones sin aplicar.
- Regresiones de disponibilidad, pistas, horarios, proyección pública y controlador añadidas.

## Estado

Candidata para auditoría del Agente 00. Rama `feature/match-scheduling` en la copia independiente `.agent06-work`, basada en la corrección `12bf115` del Agente 05. No se ha integrado en main ni desplegado.

## Implementación

- Cruces de liga y grupos con identificadores deterministas.
- Planificación privada con restricciones, edición, regeneración y publicación confirmada.
- Persistencia mediante el almacén existente, control de sesión y revisión.
- Calendario público limitado por consentimiento y reglas actualizadas.

## Verificación

- `node tests/run.js` superó 93 pruebas.
- Vista previa generada en navegador a 390 y 1100 píxeles con datos ficticios.
- Firebase se ha probado mediante simulaciones. Queda pendiente ejecutar Firestore Emulator con las reglas nuevas y verificar una operación real autorizada antes de producción.

## Limitaciones

La búsqueda es voraz, utiliza pasos de 15 minutos y no garantiza encontrar una solución global. Los cuadros de eliminatorias y la gestión de resultados quedan fuera de esta versión. Los cambios manuales incompatibles requieren revisión antes de regenerar.

No se han generado archivos bundle ni realizado despliegues.
