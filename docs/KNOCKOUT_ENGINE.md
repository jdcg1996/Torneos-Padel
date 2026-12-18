# Motor de eliminatorias

`js/services/knockout.js` contiene funciones sin acceso a la interfaz ni a Firebase. `generateBracket` recibe plazas, método y restricciones y devuelve un cuadro y sus partidos. `addBracket` valida e incorpora el conjunto. `reconcileBrackets` resuelve plazas en orden de ronda después de cada modificación.

Las correcciones conservan los identificadores de partidos. Si cambia un participante de un encuentro iniciado o finalizado, la operación se bloquea. `dependentMatches` identifica los descendientes y `reopenAffected` permite retirar resultados con confirmación explícita. Los partidos en juego requieren detenerse antes de la reapertura.

El guardado de la aplicación reconcilia antes de preparar la proyección pública y utiliza la transacción y revisión existentes.
