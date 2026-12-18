# Seguridad Firebase

Firebase Authentication verifica usuario y contraseña. El alias salas se convierte al correo interno. El SDK conserva la sesión en el navegador. El UID autorizado se comprueba en cliente y en firestore.rules. Las reglas deniegan por defecto y son la barrera efectiva de autorización.

Las fichas públicas solo permiten campos básicos y colecciones vacías. Los borradores y datos privados se guardan en tournaments. Las reglas deben publicarse desde la consola antes de usar datos reales. La clave web de Firebase identifica el proyecto y es pública. Nunca incluir contraseñas ni credenciales de servicio.

El cierre de sesión descarta la vista administrativa y vuelve a consultar datos públicos. Firestore no habilita persistencia de disco en esta aplicación. El service worker almacena únicamente una lista de recursos estáticos y excluye llamadas externas.

El acceso local ?local=1 solo funciona en localhost y guarda en el navegador. No concede permisos Firebase. La aplicación requiere conexión a Firebase para autenticarse y confirmar escrituras. No confirma operaciones pendientes sin respuesta del servidor.

Para validar reglas usar Emulator Suite con identidades simuladas y probar acceso público, otro UID, root y documentos privados. Las pruebas actuales son simuladas y no sustituyen esa verificación.

## Identidad administrativa definitiva

El formulario solicita únicamente el usuario salas y su contraseña. La aplicación convierte salas en salas@torneos.example para Firebase Authentication. El único UID administrativo autorizado es ZYqyoNoQo5R0wKsm7KyDhVlYPPV2, tanto en el cliente como en firestore.rules. Las reglas deben publicarse en el proyecto torneos-padel-e06c7. No se guarda la contraseña en el código ni en el repositorio.
