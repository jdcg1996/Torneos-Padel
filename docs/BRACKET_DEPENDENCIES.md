# Dependencias

Cada encuentro conserva sus dos orígenes, que pueden ser plazas de inscripción, grupo, comparación, ganador o perdedor. Las referencias entre partidos utilizan identificadores. `validateDependencies` detecta ciclos y referencias inexistentes dentro del cuadro.

La corrección de un marcador sin cambio de ganador conserva los destinos. Un cambio de ganador actualiza encuentros pendientes y bloquea la corrección ordinaria cuando afectaría a encuentros iniciados o finalizados. La reapertura controlada registra las retiradas mediante el servicio de resultados.
