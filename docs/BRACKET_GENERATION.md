# Generación de cuadros

La generación automática prioriza posiciones de grupo y distribuye pases directos según el orden de siembra. El sorteo usa Fisher–Yates. La edición manual asigna posiciones mediante selectores. Se pueden fijar posiciones antes de generar.

La restricción de grupo puede ser preferente, obligatoria o desactivada. El motor intenta reducir los cruces iniciales del mismo grupo mediante intercambios sin mover las fijaciones. Una restricción obligatoria incumplida produce un error.

El tamaño interno es la siguiente potencia de dos. Los pases directos se registran como metadatos y no crean partidos ni resultados. `replaceBracket` exige confirmación y rechaza cuadros iniciados o con dependencias externas.
