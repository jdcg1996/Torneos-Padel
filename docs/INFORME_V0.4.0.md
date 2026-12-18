# Informe de implementación V0.4.0 — Agente 05

Fecha: 18 de diciembre de 2026
Rama: feature/availability-and-courts
Estado: candidata local para auditoría del Agente 00. Sin publicar.

## Base e integración

- Base inicial de trabajo fdc07c7, V0.3.0 integrada. Su suite completa contiene 38 pruebas. La ejecución inicial de 19 pruebas correspondía al checkout principal anterior, no a esa base.
- Tras la reverificación local de AUD-031-001 y la entrega del bundle de release, se trasladó la implementación sobre 20b19f77c915c8ee5b5ebb16e44abc0defe532df (release/v0.3.1), equivalente en lógica de la corrección a 882d3bf. Se conservaron los módulos de divisiones, rutas, proyección pública y consentimiento, además de las 50 pruebas de V0.3.1.
- La rama se mantuvo aislada; no se modificó main, el checkout de los demás agentes ni producción. El primer commit de esta rama sobre la release es 5f10f19. El commit definitivo se identifica con git rev-parse HEAD al importar el bundle.

## Funcionalidades entregadas

- Días habilitados, fechas excluidas, franjas generales y especiales. Las excepciones no destruyen datos almacenados.
- Disponibilidad base y excepciones de cada inscripción. Tipos completos, parciales, múltiples, desconocidos y no disponibles. Copia de fechas y entre inscripciones, edición masiva confirmada, observaciones privadas, resumen y matriz responsive.
- Creación, edición, ordenación, desactivación y eliminación protegida de pistas. Horario heredado/personalizado, excepciones, bloqueos de día completo o parciales, repetición y aplicación a varias pistas. Operaciones explícitas por ocurrencia o serie en una pista.
- Utilidades puras de fechas, intersección, resta, normalización, duración y capacidad orientativa. Identificación de coincidencias sin generar partidos.
- Borrador en memoria con guardado transaccional, validación de referencias y aviso de cambios pendientes.
- Contrato reutilizable para Agente 06 y fixture local de 24 inscripciones, dos divisiones, cuatro pistas, participantes compartidos, restricciones y horarios especiales.

## Archivos

Nuevos módulos: js/services/time-intervals.js, js/services/availability.js, js/services/schedule-validation.js, js/availability-controller.js, js/ui/availability.js, css/availability.css. Integración en app, router, tournament-admin, pairs, tournament-management, firebase-storage, index y service worker.

Pruebas: tests/availability.test.js, tests/fixtures/availability.js, tests/fixtures/availability-demo.json, tests/fixtures/availability-responsive.html y registro en tests/run.js. Documentación: AVAILABILITY_MANAGEMENT.md, COURT_MANAGEMENT.md, TIME_INTERVALS.md, SCHEDULER_CONTRACT.md y actualizaciones de DATA_MODEL, REQUIREMENTS, ARCHITECTURE, ROADMAP, README y CHANGELOG. Evidencia: docs/capturas/v040/disponibilidades-escritorio.jpg.

## Persistencia y seguridad

Disponibilidades, horarios y pistas se guardan dentro del documento privado del torneo. Se mantiene schemaVersion 1 y fallback del horario simple. Los registros diarios históricos se leen y convierten al editar. Se conservan las disponibilidades tras traslado de división y revocación del consentimiento. La proyección pública y las listas explícitas de campos públicos permanecen aisladas de franjas, motivos, observaciones y bloqueos.

Se añaden comprobaciones de tipo de los nuevos campos opcionales privados a firestore.rules; no se amplían los permisos ni se despliegan reglas. Se valida en los adaptadores local y Firebase y se estima el tamaño JSON antes de enviar a Firestore (aviso/rechazo a partir de 900000 bytes; no constituye una medición exacta del tamaño de Firestore). La revisión evita sobrescrituras concurrentes.

## Pruebas y evidencias

80/80 pruebas superadas, 0 fallidas, 0 omitidas. 50 de la base V0.3.1 y 30 nuevas de esta fase. Se comprobaron casos límite temporales, cambio de fechas y división, revocación mediante el servicio real de dominio, privacidad, persistencia local en memoria y transacciones Firebase simuladas. El rendimiento de la suite completa en Node 22 fue aproximadamente 0,22 s, sin presupuesto de lecturas real medido. No se realiza ninguna lectura adicional por pareja o fecha.

Verificación visual: Chrome en Windows a 2560 píxeles de anchura de escritorio; sesión administrativa local, torneo ficticio y pantalla de disponibilidades cargada correctamente con 24 parejas, cuatro pistas, fechas y estadísticas. Captura de esa revisión incluida; corresponde a una iteración previa a la ampliación definitiva del fixture y a los últimos ajustes de controles. No identifica torneos reales. La interacción posterior se interrumpió por actividad del usuario/otro agente en la misma ventana. No se completaron las otras nueve capturas ni todos los tamaños solicitados. El archivo tests/fixtures/availability-responsive.html permite revisar las tres pantallas con los ocho anchos exactos y detectar desbordamientos de página; no equivale a una verificación ya ejecutada ni a dispositivos físicos.

## Reproducción

1. Importar el bundle en una copia aislada y seleccionar feature/availability-and-courts.
2. Ejecutar node tests/run.js.
3. Ejecutar node tools/serve.js. Si el puerto 8080 está ocupado, establecer PORT a otro puerto.
4. Abrir http://localhost:8080/?local=1&availability=1#/admin/torneos e iniciar sesión local. Abrir Prueba local.
5. Editar y aplicar una base o excepción; guardar, recargar, iniciar sesión de nuevo y confirmar datos. Revisar Pistas, Horarios y los avisos.
6. Abrir http://localhost:8080/tests/fixtures/availability-responsive.html y comprobar cada ancho: 360, 390, 430, 768, 1024, 1366, 1920 y 2560 px.

## Limitaciones y decisiones

- No se ejecutó el motor de reglas Firestore ni se escribió en el proyecto real. Se necesita el emulador o acceso administrativo autorizado y coordinación con el Agente 00. No se han utilizado contraseñas ni datos reales.
- No se generaron partidos, clasificaciones, eliminatorias ni un calendario deportivo. La estimación de capacidad es orientativa.
- Las preferencias horarias son opcionales en el plan y se mantienen fuera del editor. Se prepara el campo opcional pistasIds para el Agente 06, sin interfaz de restricción por división. La edición de bloqueos repetitivos opera sobre una pista para evitar cambios accidentales en otras.
- La validación heredada de configuración exige como mínimo un día efectivo y una franja general que admita duración deportiva. Se conserva esa regla y sus pruebas. Los avisos temporales cubren ausencia de días efectivos en cálculos y datos históricos.
- Para fechas ampliadas, una base ya confirmada exige nueva confirmación fuera del intervalo original. Las excepciones guardadas tienen prioridad y fechas excluidas no producen ventanas.
- La comprobación de intersección es un contrato para el Agente 06; no resuelve solapamientos de integrantes, máximos diarios ni restricciones globales de asignación.

## Dictamen de entrega

Desarrollo local preparado para revisión independiente. El Agente 00 debe decidir la integración final tras revisar los cambios, resolver verificaciones responsive y Firebase pendientes y confirmar ausencia de bloqueos críticos. La versión V0.4.0 no está aprobada para producción.

## Corrección AUD-040-001

Se solicita confirmación antes de reordenar pistas, eliminar pistas o bloqueos, restaurar horarios o editar excepciones cuando hay formularios sin aplicar. Cancelar conserva el formulario. Se añade una prueba unitaria de la decisión de descarte. Suite actualizada a 81/81. La verificación visual específica del flujo y Firebase Emulator siguen pendientes.
