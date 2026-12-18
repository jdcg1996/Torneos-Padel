# Contrato de planificación — Agente 06

Importar js/services/availability.js y js/services/time-intervals.js. Son servicios de cálculo independientes del DOM y Firebase. Reciben el torneo privado ya validado. No escriben partidas ni generan horarios deportivos.

| Función | Entrada | Salida |
|---|---|---|
| schedulingInput | torneo | zonaHoraria, dias, pistas activas ordenadas, maxPartidosDiarios e inscripciones con identificadores de división/grupo, integrantes normalizados, duración, máximo diario y pistasIds opcionales |
| competitionDates | torneo | fechas civiles habilitadas, sin excluidas |
| tournamentHours | torneo, fecha | intervalos generales o especiales en minutos |
| availabilityFor | torneo, inscripciónId, fecha | disponibilidad explícita o pendiente |
| effectivePair | torneo, inscripciónId, fecha | intervalos utilizables de esa inscripción |
| effectiveCourt | torneo, objeto pista, fecha | intervalos tras horario propio, excepciones y bloqueos |
| matchDuration | torneo, inscripción | duración de la configuración de división, o general |
| commonWindow | torneo, inscripción A, inscripción B, pista, fecha | intersección de las tres disponibilidades |
| fits | intervalos, duración | booleano si existe al menos una franja continua suficiente |
| capacity | torneo, duración | minutos totales, bloqueados, fuera de horario, efectivos y estimación de partidos |

Los IDs de inscripciones son independientes entre divisiones. Para detectar conflictos entre integrantes usar normalizeName de pairs.js: tildes, espacios, mayúsculas y minúsculas se normalizan. No aplicar disponibilidad global por nombre. Los valores desconocidos no producen ventanas. No hay descanso mínimo obligatorio. El futuro motor debe aplicar los límites diarios por pareja, verificar conflictos de integrantes compartidos, respetar pistasIds si existe, impedir dos partidos simultáneos de una pista y decidir la granularidad de inicio. commonWindow no comprueba esas restricciones globales ni genera candidatos deportivos.

Ejemplo: A 18:00–22:00, B 16:00–20:00, pista 17:00–21:00, fecha habilitada. commonWindow devuelve [[1080,1200]]. fits permite 60 o 120 minutos y rechaza 121. Si existen intervalos separados no se suman para completar un partido.

Si una fecha sale del torneo, las ventanas quedan vacías pero la información se conserva. Los horarios de bloqueo tienen prioridad. Los datos permanecen privados.
