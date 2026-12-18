# Gestión de pistas V0.4.0

Administración → Torneos → Pistas. Cada pista tiene UUID, torneoId, nombre único normalizado, orden manual, activa, franjas (null hereda el torneo), fechas (excepciones locales), bloqueos, createdAt y updatedAt. Una excepción vacía cierra ese día. Las ventanas se intersectan con el horario de competición y se restan bloqueos incluso si se solapan. Desactivar conserva referencias, horarios y bloqueos.

Crear, editar, ordenar y eliminar son operaciones sobre un borrador. El borrado se impide si hay partidos o restricciones de división que referencian la pista. Los bloqueos tienen id, serieId, fecha, diaCompleto, inicio y fin si son parciales, motivo privado, createdAt y updatedAt. Una serie puede afectar varias fechas y pistas. La edición o eliminación de serie se limita a la pista indicada, de forma explícita. Los motivos nunca se publican.

La vista temporal permite seleccionar un día y compara franjas efectivas, bloqueadas, fuera del horario de cada pista e inactivas. No crea partidos. La capacidad permite una duración orientativa seleccionable, cuenta ventanas independientes y distingue minutos bloqueados de los minutos fuera del horario propio. No garantiza viabilidad deportiva.

El campo opcional division.pistasIds está preparado para el motor posterior, validando referencias. Por defecto todas las pistas activas están disponibles para todas las divisiones. No se añade todavía un editor específico de esa restricción.
