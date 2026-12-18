# Intervalos temporales

Las fechas son locales, YYYY-MM-DD. La zona horaria del torneo se registra en configuracion.zonaHoraria (predeterminada Europe/Madrid). Las horas se serializan como HH:mm con precisión de un minuto. No hay conversiones a fechas UTC en las horas de competición. Para iterar días civiles se emplea aritmética de fecha UTC a medianoche sin interpretar esos instantes como horarios de partido.

js/services/time-intervals.js exporta minutes, timeString, interval, normalize, intersect, subtract, duration, fits, dates, weekday, parseRanges y formatRanges. Las funciones internas trabajan con pares [inicio, fin) en minutos, de 0 a 1440. Las horas introducidas admiten 00:00 a 23:59; 1440 es un límite interno cuando se representa el día completo. Un partido que termina a las 19:00 no se solapa con uno que empieza a esa hora. No se admiten intervalos invertidos, vacíos ni nocturnos.

normalize fusiona intervalos solapados o contiguos. intersect obtiene intersecciones. subtract descuenta la unión de todos los bloques. duration devuelve el total en minutos sin doble cómputo. fits comprueba que al menos un intervalo continuo alcance una duración positiva entera; no suma ventanas separadas. Las franjas especiales sustituyen las generales para esa fecha. Las pistas y parejas se limitan al horario efectivo.
