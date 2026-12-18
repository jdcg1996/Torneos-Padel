# Modelo de datos

## V0.3.0

Las nuevas inscripciones se guardan en `torneo.inscripciones` con UUID propio, tournamentId, player1, player2, divisionId, groupId, availability, participationRestrictions, createdAt y updatedAt. Los nombres se guardan en la inscripción. Los documentos antiguos de demostración conservan sus referencias originales y no se migran automáticamente.

El torneo incorpora descripción, estadoGestion, visibilidad, marcas temporales y configuración deportiva y temporal. `estado` conserva la representación compatible con las reglas Firebase existentes. `estadoGestion` distingue las etapas de gestión. La colección privada `tournaments` usa revisiones y la pública `publicTournaments` contiene una proyección limitada.

Los documentos llevan schemaVersion igual a 1. Los identificadores son UUID en nuevas entidades. Los datos de demostración emplean identificadores legibles estables. Fechas de torneo en YYYY-MM-DD y marcas temporales en ISO 8601 UTC.

## Entidades del modelo inicial y referencias deportivas

| Entidad | Campos y relaciones |
|---|---|
| Jugador y pareja global | Modelo histórico de demostración. Las nuevas inscripciones no los utilizan. |
| Inscripción | UUID, nombres player1 y player2, tournamentId, divisionId y groupId opcionales. |
| Torneo | id, nombre, inicio, fin, estado, configuracion y colecciones propias. |
| División | id, nombre, grupos. |
| Grupo | id, nombre, parejaIds. Igual tamaño dentro de la división. |
| Disponibilidad | id, parejaId, fecha, franjas con inicio y fin, indisponible. |
| Pista | id, nombre. |
| Partido | id, divisionId, fase, parejaIds, pistaId, inicio previsto, estado y resultado. |
| Resultado | sets, ganadorId, tipo de derrota administrativa cuando corresponda. |
| Eliminatoria | id, divisionId, rondas y cruces con referencias a partidos o ganadores previos. |
| Aviso | id, partidoId, fecha, mensaje, tipo. |
| Configuración | maxPartidosDiarios, formato, tercerSet, días y fechas excluidos, horarios. |
| Auditoría | id, fecha, accion, actor. Registro administrativo sin credenciales. |

## Organización actual

jugadores.json contiene jugadores y parejas. torneos.json contiene torneos con divisiones, grupos, pistas, inscripciones, disponibilidades, partidos, eliminatorias, avisos y auditoría. configuracion.json contiene preferencias públicas y la ubicación del repositorio.

Los IDs relacionan entidades sin utilizar nombres como claves. Las clasificaciones serán derivadas de resultados. Los formatos previstos son un set o mejor de tres con tercer set completo o super tie-break a diez con diferencia mínima de dos. Los criterios de clasificación incluyen victorias, enfrentamiento directo cuando corresponda, diferencia de sets, diferencia de juegos, juegos ganados y resolución root.

Las entidades de partidos, disponibilidad, avisos y eliminatorias están documentadas para desarrollo posterior. Sus validaciones deportivas aún no están implementadas. Las migraciones deberán comprobar schemaVersion antes de transformar datos.

## Publicación y consentimiento V0.3.0

Cada inscripción admite publicar los dos nombres mediante una autorización explícita. La colección publicTournaments contiene información general, configuración deportiva permitida e identificadores de parejas autorizadas. Los nombres se guardan en publicTournaments/{id}/pairs/{pairId}. La lectura comprueba el consentimiento y la inscripción de origen.

El documento privado conserva publicacion.parejas e índices de las inscripciones como referencia de validación. Al retirar la publicación se eliminan la proyección y sus parejas en la misma transacción. Las revisiones protegen frente a escrituras concurrentes.

Los documentos anteriores a V0.3 se conservan. Al editarlos se completan los campos ausentes y se mantiene la visibilidad privada si no existía una decisión explícita.

## V0.3.1

División contiene id, torneoId, nombre, orden, color, numeroGrupos, configuracion, createdAt, updatedAt y grupos. Cada grupo contiene id, torneoId, divisionId, nombre, orden y marcas temporales. La inscripción contiene divisionId, groupId y fijada. confirmedAt identifica una distribución confirmada. La configuración nula hereda la del torneo.
## V0.4.0 — gestión temporal (candidata)

El documento privado conserva schemaVersion 1. Campos opcionales del torneo: franjasGenerales [{inicio,fin}], horariosEspeciales {YYYY-MM-DD: [{inicio,fin}]}. El horario simple anterior sigue siendo la alternativa si no existen franjasGenerales. Disponibilidades se almacena como lista de registros por inscripcionId (base, fechas, confirmadoEntre y observaciones opcionales), con lectura de registros diarios anteriores. Pistas amplía su estructura con orden, activa, franjas, fechas, bloqueos y marcas de tiempo. El mapa de excepciones utiliza claves locales YYYY-MM-DD. division.pistasIds es opcional; sus referencias se validan. Consulte AVAILABILITY_MANAGEMENT.md, COURT_MANAGEMENT.md y SCHEDULER_CONTRACT.md.

Los datos temporales privados no forman parte de publicTournaments ni de sus documentos de parejas. Las reglas conservan el UID autorizado y la lista explícita de campos públicos. No se cambian credenciales ni se ejecutan despliegues en esta rama.

## V0.5.0

El torneo privado admite `planificacion` con `partidos` y `publicada`. Cada propuesta contiene UUID determinista, división, grupo, parejas, fase, duración, fecha, hora local, pista y marca manual. Los cruces pendientes tienen fecha, hora y pista nulas y un motivo.

La publicación copia los encuentros a `partidos` con estado programado y referencia de planificación. `calendarioPublico` se recalcula al guardar a partir de los partidos publicados y del consentimiento vigente. La proyección pública incluye `calendario` y omite identificadores de parejas sin consentimiento. Los documentos anteriores sin estos campos siguen siendo legibles.

## Resultados de partidos

Cada partido admite `resultado` confirmado y `configuracionAplicada`. El resultado contiene tipo, sets como objetos `{a,b}`, ganador, perdedor, setsGanados, juegos, configuración y fechas ISO. Los tipos excepcionales identifican la pareja afectada. El marcador realmente disputado es opcional y privado. Los cambios se registran en `historialResultados` privado. Los borradores del formulario permanecen en la sesión local del navegador.

La proyección del calendario incorpora el resultado deportivo y el índice del ganador, sin observaciones ni identificadores ocultos. Véase [Gestión de resultados](MATCH_RESULTS.md).
# Clasificaciones V0.5.1

`resolucionesEmpate` almacena decisiones administrativas con ámbito, orden y firma deportiva. `canceladosAceptados` vincula cada autorización de cierre a la revisión del resultado cancelado. `clasificacionesPublicas` es una proyección regenerable que omite motivos y sustituye identificadores privados por referencias anónimas. Los resultados oficiales conservan la autoridad sobre las estadísticas.

## V0.6.0

`eliminatorias` contiene cuadros con rondas, participantes, pases y referencias de partidos. Los partidos del cuadro conservan `cuadroId`, `rondaId`, `origenes` y `parejaIds`. Las plazas pendientes usan valores nulos. `cuadrosPublicos` contiene una proyección deportiva limitada por consentimiento.
