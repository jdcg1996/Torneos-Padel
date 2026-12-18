# Motor de clasificaciones

El servicio `js/services/standings.js` reconstruye las estadísticas a partir de las inscripciones y los partidos de Liga o Grupos. `calculateStandings` recibe parejas, partidos, ámbito, configuración y resoluciones. Devuelve filas, empates, advertencias, progreso y estado definitivo. `groupStandings` adapta el documento del torneo.

Solo cuentan resultados confirmados y finalizados con ganador y perdedor válidos. Se consumen los sets y juegos oficiales del Agente 07. El super tie-break aporta un juego al ganador. Los partidos duplicados o con referencias inválidas se señalan y no se cuentan. Una cancelación necesita autorización explícita para cerrar el encuentro sin estadísticas.

La fase es definitiva cuando están resueltos todos los cruces obligatorios, la composición es válida y no hay empates pendientes. Los formatos actuales generan una vuelta. Los resultados se recalculan tras cada modificación o retirada.

## Persistencia y coste

Los resultados son la fuente de verdad. Al guardar se regenera una proyección pública compacta dentro de la misma transacción del torneo. Las inscripciones privadas reciben identificadores anónimos en esa proyección. No se publican motivos ni firmas administrativas.

Las pantallas reutilizan los documentos de torneo ya cargados. La clasificación pública no requiere lecturas por fila. La lectura pública existente carga el documento del torneo, las parejas autorizadas, las divisiones y sus grupos. La proyección aumenta el tamaño del documento público y el cálculo de escritura. Se mantiene el límite de tamaño de la transacción existente.
