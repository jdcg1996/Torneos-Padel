# Contrato de clasificación

- `groupStandings(t, divisionId, groupId)` devuelve la clasificación de grupo. Para liga se utiliza `groupId = null`.
- `compareGroups(t, divisionId, position)` devuelve filas con procedencia, empates, advertencias y estado definitivo.
- `qualificationCandidates(t, divisionId, position, limit)` limita la consulta a los primeros candidatos de esa posición. `candidatosDefinitivos` contiene identificadores de inscripción únicamente cuando la comparación es definitiva y el corte está resuelto.
- `resolveStandingTie` valida ámbito, conjunto, firma y orden antes de guardar una decisión.

Una posición inválida o división inexistente produce un error. Los candidatos provisionales no autorizan la generación de cruces. La construcción del cuadro corresponde al Agente 09.
