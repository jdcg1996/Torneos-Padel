# Seguridad

## Modelo

Público consulta información. Root administra tras iniciar sesión. En localhost la sesión de desarrollo es deliberadamente abierta y solo permite guardar en el navegador. No utilizar ese modo como servicio compartido.

En producción, GitHub verifica las credenciales y los permisos de escritura. El cliente comprueba permissions.push y el acceso a la rama antes de abrir la sesión. Contents API aplica los permisos y las protecciones reales al escribir. La interfaz y las comprobaciones JavaScript pueden manipularse desde el navegador y no son una frontera de seguridad.

## Token

Usar un token de acceso personal de permisos específicos, restringido al repositorio, con Contents lectura y escritura y una caducidad breve. El token se mantiene en memoria de la página y se envía por HTTPS a api.github.com. Cerrar sesión o recargar lo elimina de la aplicación. Una respuesta 401 durante la escritura cierra la sesión. Revocar el token desde GitHub si se sospecha exposición.

Un script malicioso ejecutado en el mismo origen o una extensión con acceso a la página podría capturarlo. Evitar scripts externos y proteger la rama y el acceso al repositorio. OAuth con un intermediario seguro o una GitHub App requerirían infraestructura adicional para custodiar secretos. No incluir secretos de cliente en JavaScript.

## Datos públicos

Todo JSON publicado en un repositorio público puede leerse directamente, incluidos borradores y auditoría. El filtro visual de estados no proporciona confidencialidad. No guardar datos personales privados, contraseñas, tokens ni restricciones sensibles en estos archivos. Para gestionar borradores privados se necesita un almacén y una autorización separados antes de incorporar esos datos.

## Conflictos y publicación

La escritura incluye el SHA leído. Un conflicto exige recargar y reconciliar cambios. El registro de auditoría local es informativo y no constituye una prueba de identidad. Un commit correcto no garantiza la publicación en Pages. El service worker excluye datos y peticiones externas de su caché.
