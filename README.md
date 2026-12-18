# Torneos Salas Pádel — V0.3.1

Aplicación estática en HTML, CSS y módulos JavaScript para gestionar torneos, parejas, divisiones y grupos. Firebase Authentication y Firestore proporcionan la sesión administrativa y la persistencia compartida.

## Desarrollo

Se requiere Node.js 22 o posterior.

```powershell
node tools/serve.js
node tests/run.js
```

Abre http://localhost:8080 para utilizar Firebase. Para pruebas locales aisladas, abre http://localhost:8080/?local=1. Esta opción permite una sesión de desarrollo y guarda exclusivamente en el navegador.

## Administración

Inicia sesión con la cuenta administrativa configurada. En Administración → Gestionar torneos puedes crear un borrador, configurar sus fechas y formato, añadir parejas y gestionar su visibilidad. Las parejas se crean directamente con dos nombres. En Divisiones puedes ordenarlas, asignar parejas y organizar grupos. Para probar datos ficticios en local usa http://localhost:8080/?local=1&divisions=1.

## Firebase y publicación

Consulta docs/FIREBASE_SETUP.md y docs/FIREBASE_SECURITY.md. La configuración pública del SDK no concede permisos administrativos. Las reglas de Firestore deben estar desplegadas y restringen las escrituras a la cuenta autorizada. Mantén el plan Spark y evita activar facturación.

GitHub Pages aloja los archivos estáticos. Publicar código y publicar un torneo son operaciones distintas. La proyección V0.3.1 incluye divisiones, grupos y nombres autorizados. Publica primero firestore.rules y verifica las operaciones autorizadas antes de desplegar esta versión.

## Documentación

Consulta docs/TOURNAMENT_MANAGEMENT.md, docs/PAIR_MANAGEMENT.md, docs/PARTICIPATION_RULES.md y docs/INFORME_V0.3.0.md. Consulta también docs/DIVISION_MANAGEMENT.md, docs/GROUP_MANAGEMENT.md y docs/INFORME_V0.3.1.md. La disponibilidad, el calendario y los resultados siguen pendientes.

### V0.4.0 (rama de desarrollo)

Prueba aislada con Node 22: ejecutar node tests/run.js. Para la demo administrativa, ejecutar node tools/serve.js y abrir http://localhost:8080/?local=1&availability=1#/admin/torneos. Iniciar sesión local, seleccionar Prueba local y entrar en Disponibilidades, Pistas u Horarios. Los fixtures se mantienen fuera del artefacto de Pages y las modificaciones locales de esta demo usan un prefijo de almacenamiento independiente.

El Agente 06 dispone de docs/SCHEDULER_CONTRACT.md. No se generan partidos en esta fase. Consulte docs/INFORME_V0.4.0.md para el estado y las limitaciones de verificación.

### Gestión de resultados

En Administración → Gestionar torneos, abre Resultados del torneo con calendario publicado. Consulta [docs/MATCH_RESULTS.md](docs/MATCH_RESULTS.md) para las reglas, el historial y la privacidad.
# Clasificaciones V0.5.1

Abre Clasificaciones desde un torneo para consultar estadísticas y progreso. La administración permite resolver empates absolutos y comparar posiciones entre grupos. Consulta [el motor](docs/STANDINGS_ENGINE.md) y [el contrato](docs/QUALIFICATION_CONTRACT.md).

## Eliminatorias V0.6.0

Desde Administración → torneo → Eliminatorias se configuran plazas, generación, programación y cuadros. Consulta [el informe](docs/INFORME_V0.6.0.md) y [el motor](docs/KNOCKOUT_ENGINE.md).
