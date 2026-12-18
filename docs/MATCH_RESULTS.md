# Gestión de partidos y resultados

Los resultados pertenecen a los partidos publicados por la planificación. La sección Resultados de cada torneo permite registrar, corregir, aplazar, reprogramar, cancelar y reabrir encuentros.

## Reglas deportivas

El motor valida sets convencionales hasta 6 con diferencia suficiente, 7-5 y 7-6. En el super tie-break decisivo se requieren al menos 10 puntos y dos de diferencia, con un marcador final alcanzable. El super tie-break suma un set y un juego a la pareja ganadora. No suma sus puntos como juegos.

Por decisión provisional, una incomparecencia o abandono supone 0-6, 0-6 para la pareja afectada en mejor de tres, o 0-6 a un set. El marcador realmente disputado puede conservarse por separado. Una doble ausencia queda pendiente de resolución sin ganador. La cancelación no genera victoria ni derrota.

La configuración se obtiene de torneo, división y fase, en ese orden de precedencia creciente. Cada resultado confirmado conserva una copia para evitar reinterpretaciones posteriores. Las correcciones mantienen la configuración original y dejan historial privado. La reapertura retira el resultado vigente y conserva el anterior en el historial.

## Persistencia y privacidad

Los borradores de marcador guardados expresamente permanecen en la sesión del navegador y nunca se publican. Los resultados confirmados se guardan en el partido privado mediante la transacción existente con revisión. Los sets se representan como objetos `{a,b}` para permitir su almacenamiento en Firestore.

La proyección pública contiene únicamente el marcador confirmado, tipo, cómputos y posición del ganador. Los identificadores de parejas se ocultan si no hay consentimiento. Las observaciones, la configuración histórica y el historial quedan privados. Los resultados recientes se ordenan por fecha y hora deportivas y se limitan a cuatro de los torneos públicos ya cargados.

La reprogramación utiliza las validaciones del calendario. La clasificación y las eliminatorias quedan para sus motores correspondientes.
