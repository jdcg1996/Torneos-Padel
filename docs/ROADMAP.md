# Hoja de ruta

| Versión | Objetivo |
|---|---|
| 0.1 | Infraestructura, navegación, torneos básicos y persistencia. |
| 0.2 | Diseño definitivo responsive, componentes accesibles y revisión visual. |
| 0.3 | Gestión de torneos y parejas sin registro independiente de jugadores. |
| 0.4 | Disponibilidad y generación de calendarios con validación de restricciones. |
| 0.5 | Registro de resultados y clasificación derivada. |
| 0.6 | Eliminatorias, mejores clasificados y consolación. |
| 0.7 | Aplazamientos, avisos y revisión de seguridad y publicación. |

Antes de producción con datos reales, definir la separación de datos privados, revisar permisos y probar la publicación en un repositorio autorizado.

## Estado V0.2

Diseño adaptable y catálogo visual disponibles. La siguiente versión puede incorporar servicios de jugadores, parejas e inscripciones y conectarlos a los componentes existentes.

# V0.3.0 y siguientes

La gestión de torneos y parejas prepara contratos para división y grupo. El Agente 04 implementará asignación y grupos iguales reutilizando assignPairDivision. El Agente 05 añadirá disponibilidad y pistas. El Agente 06 generará horarios respetando nombres normalizados y máximos por inscripción. La ampliación de la proyección pública requiere coordinación con Firebase.

## V0.3.1

Gestión de divisiones y grupos preparada localmente. La siguiente fase incorpora disponibilidad por inscripción y pistas. El calendario consume la configuración efectiva y las relaciones por identificador.
## V0.4.0 — Agente 05

Candidata para auditoría local en feature/availability-and-courts. Incluye gestión de disponibilidad, pistas y capacidad temporal. Siguiente fase: Agente 06, motor de generación de calendarios con el contrato SCHEDULER_CONTRACT.md. Publicación de V0.4.0 pendiente de auditoría independiente y verificación real de reglas/persistencia.
# V0.5.1

Clasificaciones, desempates y comparación entre grupos. La siguiente fase utilizará el contrato de candidatos para construir eliminatorias.

## V0.6.0

Motor de cuadros y contratos de finalización preparados para el Agente 10. Pendiente verificar reglas y despliegue en el entorno remoto.
