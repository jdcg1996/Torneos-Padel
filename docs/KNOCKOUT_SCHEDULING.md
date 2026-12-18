# Programación de eliminatorias

`validateKnockoutPlacement` comprueba ventanas de pista y parejas, integrantes compartidos, máximo diario por inscripción y orden temporal de dependencias. Los horarios de plazas desconocidas se identifican como provisionales.

`scheduleKnockout` cambia un encuentro y `scheduleKnockoutBatch` programa una selección sin horario en una fecha. La búsqueda utiliza pasos de 15 minutos. La revalidación conserva los horarios existentes y marca conflictos cuando se resuelven plazas. No se desplazan partidos automáticamente.
