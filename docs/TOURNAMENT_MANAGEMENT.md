# Gestión de torneos V0.3.0

Administración → Gestionar torneos permite crear borradores privados, editar configuración, duplicar, cambiar estado y visibilidad, y gestionar parejas. La eliminación de borradores exige que no tengan referencias deportivas. Cada torneo conserva su configuración y sus inscripciones.

El formato deportivo es independiente del formato del partido. El máximo diario se aplica por inscripción. La duración es estimada y modificable. Los días habilitados incluyen inicialmente toda la semana. Las fechas YYYY-MM-DD y horas HH:mm representan días y horas locales de competición en Europe/Madrid. Las marcas de auditoría usan ISO 8601 UTC. No se convierten fechas de competición a UTC para mostrarlas.

La publicación crea una proyección independiente mediante transacción. La visibilidad privada elimina la proyección pública. Las reglas existentes restringen la proyección a datos básicos. La descripción, formato y parejas públicas requieren ampliar el contrato de proyección y las reglas con el responsable de Firebase antes de habilitarlos.

Las transiciones a programado, activo y finalizado requieren referencias deportivas válidas según las comprobaciones actuales. Los motores posteriores deberán ampliar estas comprobaciones.
