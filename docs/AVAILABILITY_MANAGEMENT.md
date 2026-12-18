# Gestión de disponibilidades V0.4.0

## Flujo administrativo

Desde Administración → Torneos → Disponibilidades se selecciona una inscripción o varias, y se elige una disponibilidad base o una excepción en fechas seleccionadas. La selección por día de semana permite repetir valores. Las excepciones prevalecen sobre la base. Restaurar una excepción vuelve a utilizar la base. Copiar una fecha o la disponibilidad de otra inscripción crea datos independientes. La edición masiva exige confirmación; las excepciones existentes nunca se sustituyen sin marcar la autorización de sobrescritura.

Estados admitidos: pendiente, completa, desde una hora, hasta una hora, entre dos horas, varias franjas y no disponible. Una pareja pendiente no genera ventanas. La disponibilidad completa adapta sus franjas al horario del torneo. Tras ampliar el intervalo temporal, las fechas nuevas quedan pendientes hasta confirmar la base o las excepciones. Las observaciones privadas se actualizan de forma explícita.

La matriz compara fechas y parejas; en pantallas estrechas se ofrece una lista desplegable por pareja. Los filtros se aplican por nombre, división y grupo. El formulario individual carga la base o el valor de la celda seleccionada y facilita pasar a la siguiente pareja.

Aplicar crea un borrador en memoria. Guardar persiste todo el torneo mediante la transacción existente con revisión. Descartar vuelve a los datos previamente guardados. Las advertencias previenen la pérdida de un borrador y muestran restricciones fuera del torneo. El consentimiento de nombres es independiente.

## Modelo

Cada registro privado en torneo.disponibilidades tiene inscripcionId, base, fechas (mapa de fecha local a disponibilidad), confirmadoEntre (intervalo de fechas inicialmente confirmado) y observaciones opcionales. Una disponibilidad incluye tipo y, según el tipo, inicio, fin o franjas {inicio,fin}. No se usan atributos globales de jugador. Los registros diarios históricos con parejaId y fecha se leen como excepciones; al editar la inscripción se transforman en el modelo nuevo manteniendo sus franjas. Los campos anteriores de la inscripción, availability y participationRestrictions, se preservan sin reinterpretarlos automáticamente.

Las preferencias horarias son complementarias y quedan fuera de la interfaz V0.4.0. El módulo admite su validación por separado y nunca las usa para ampliar el tiempo efectivo. Las observaciones no imponen restricciones deportivas.
