# Gestión de divisiones

Cada división pertenece a un torneo mediante `torneoId`. Su UUID se conserva al editar el nombre, color u orden. `orden` determina la presentación y permite mover tarjetas con las flechas.

La configuración deportiva puede heredarse del torneo o personalizar competición, formato de partido, tercer set y duración. El máximo diario permanece en el torneo. Liga utiliza un grupo. Eliminación directa utiliza cero.

Las inscripciones conservan sus identificadores y disponibilidad. La asignación masiva valida todo el conjunto antes de devolver cambios. Los traslados eliminan la relación con el grupo anterior después de la confirmación. Se impiden cambios que afecten a referencias deportivas. Eliminar una división con parejas requiere confirmar su desasignación.

No hay límite deportivo de divisiones. El documento privado y las transacciones de Firestore tienen límites técnicos descritos en FIREBASE_DATA_MODEL.md.
