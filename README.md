# Torneos Salas Pádel — V0.3.0

Aplicación estática en HTML, CSS y módulos JavaScript para gestionar torneos y parejas. Firebase Authentication y Firestore proporcionan la sesión administrativa y la persistencia compartida.

## Desarrollo

Se requiere Node.js 22 o posterior.

```powershell
node tools/serve.js
node tests/run.js
```

Abre http://localhost:8080 para utilizar Firebase. Para pruebas locales aisladas, abre http://localhost:8080/?local=1. Esta opción permite una sesión de desarrollo y guarda exclusivamente en el navegador.

## Administración

Inicia sesión con la cuenta administrativa configurada. En Administración → Gestionar torneos puedes crear un borrador, configurar sus fechas y formato, añadir parejas y gestionar su visibilidad. Las parejas se crean directamente con dos nombres.

## Firebase y publicación

Consulta docs/FIREBASE_SETUP.md y docs/FIREBASE_SECURITY.md. La configuración pública del SDK no concede permisos administrativos. Las reglas de Firestore deben estar desplegadas y restringen las escrituras a la cuenta autorizada. Mantén el plan Spark y evita activar facturación.

GitHub Pages aloja los archivos estáticos. Publicar código y publicar un torneo son operaciones distintas. La proyección pública actual contiene información básica según las reglas vigentes. La ampliación de campos públicos requiere coordinación con el responsable de Firebase.

## Documentación

Consulta docs/TOURNAMENT_MANAGEMENT.md, docs/PAIR_MANAGEMENT.md, docs/PARTICIPATION_RULES.md y docs/INFORME_V0.3.0.md. Los motores de divisiones, disponibilidad, calendario y resultados siguen pendientes.
