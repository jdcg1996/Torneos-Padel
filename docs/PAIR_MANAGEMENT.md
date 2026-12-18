# Gestión de parejas

Cada inscripción recibe un UUID y contiene dos nombres, tournamentId, divisionId y groupId opcionales, availability, participationRestrictions y fechas de creación y actualización. No existe un registro independiente de jugadores para nuevas inscripciones.

El formulario permite altas sucesivas y sugerencias obtenidas de las parejas cargadas. La búsqueda y comparación eliminan tildes, espacios redundantes y diferencias de mayúsculas. Se conservan los nombres visibles. Las coincidencias aproximadas no identifican personas. Dos personas con el mismo nombre deben distinguirse mediante un apellido, inicial u otro elemento.

Las inscripciones provisionales pueden compartir nombres. Al asignar división, assignPairDivision valida duplicados invertidos y miembros compartidos. Las referencias a grupos, partidos, eliminatorias y disponibilidad impiden cambios o eliminaciones que invaliden datos. La asignación visual corresponde al Agente 04.
