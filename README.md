# Torneos Salas Pádel · V0.2.0

Aplicación estática en HTML, CSS y módulos JavaScript. Consulta torneos y permite crear y editar sus datos básicos como root.

## Ejecutar

Se requiere Node.js 22 o posterior para las herramientas locales. No hay dependencias que instalar.

```powershell
node tools/serve.js
```

Abre http://localhost:8080. También puedes ejecutar `npm start`. El servidor escucha solo en la interfaz local. Los módulos requieren HTTP, por lo que abrir index.html con doble clic no funciona.

En localhost, «Acceso root» inicia una sesión de desarrollo sin contraseña. Los cambios se guardan en localStorage de ese navegador. No modifican los JSON del proyecto y no se comparten con otros dispositivos. Para restablecerlos, elimina la clave `salas:v1:torneos` desde las herramientas de almacenamiento del navegador.

## Pruebas

```powershell
node tests/run.js
```

También se admite `npm test`. Las pruebas de GitHub usan respuestas simuladas.

## GitHub Pages

1. Sube estos archivos a un repositorio GitHub. En `data/configuracion.json`, indica `github.owner`, `github.repo` y `github.branch` con los datos del repositorio y su rama de publicación.
2. En Settings → Pages, selecciona «Deploy from a branch», la rama configurada y la carpeta raíz. El sitio debe poder leer los datos públicamente.
3. Abre la URL HTTPS de Pages. Para administrar, crea en GitHub un token de acceso personal de permisos específicos, limitado al repositorio y con Contents en lectura y escritura. La cuenta también debe tener permiso de escritura. Las reglas de protección de rama pueden impedir la operación.
4. Introduce el token en «Acceso root». Se verifica el permiso de escritura del repositorio y el acceso a la rama. Se conserva en memoria hasta cerrar sesión o recargar.
5. Crea o edita un torneo. «Preparar guardado» conserva una copia en memoria. «Publicar en GitHub» escribe el JSON con su SHA previo. Comprueba después el despliegue en Pages y abre el sitio desde otro navegador.

El guardado remoto es un commit. Pages despliega de forma asíncrona según su configuración. La comprobación de checks es orientativa y puede requerir permisos adicionales. Consulta Actions y la URL pública para confirmar el despliegue. Los borradores incluidos en el JSON del repositorio son accesibles a quien pueda leer el repositorio. Revisa SECURITY.md antes de introducir datos reales.

## Alcance

El torneo de demostración es ficticio. Los grupos y parejas ilustran el modelo. Calendarios, resultados deportivos y cuadros quedan para versiones posteriores. La instalación PWA es inicial y depende del navegador.

## Documentación

Consulta `docs/` y AGENTS.md para continuar el desarrollo.
# Torneos-Padel

## Interfaz V0.2.0

La portada, los filtros, el detalle contextual y la administración comparten un sistema visual adaptable. En el torneo de demostración se pueden explorar ejemplos ficticios de calendario, resultados, clasificación y eliminatorias. Los motores deportivos siguen pendientes. Consulta docs/DESIGN_SYSTEM.md, docs/COMPONENTS.md y docs/INFORME_V0.2.0.md.

# Integración Firebase V0.1.1

La autenticación y el guardado utilizan Firebase Authentication y Firestore. Consulta [Configuración](docs/FIREBASE_SETUP.md), [Seguridad](docs/FIREBASE_SECURITY.md) y [Modelo de datos](docs/FIREBASE_DATA_MODEL.md).

Publica `firestore.rules` en la consola del proyecto Firebase antes de usar datos reales. Las instrucciones antiguas sobre tokens de GitHub que figuren más abajo corresponden a V0.1.0.

