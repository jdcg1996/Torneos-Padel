# Configuración Firebase V0.1.1

Proyecto existente torneos-padel-e06c7. Mantener Spark sin facturación. No crear aplicaciones ni usuarios adicionales.

1. En Authentication → Sign-in method, comprobar Email/Password. En Settings → Authorized domains, comprobar jdcg1996.github.io.
2. En Firestore Database → Rules, pegar firestore.rules y publicar. Revisar la confirmación de la consola. También se puede usar Firebase CLI autenticado con permisos sobre el proyecto y ejecutar `firebase deploy --only firestore:rules,firestore:indexes --project torneos-padel-e06c7`.
3. Integrar la rama feature/firebase-integration tras revisar los cambios del Agente 02. Publicar el código en la rama de GitHub Pages. URL prevista https://jdcg1996.github.io/Torneos-Padel/.
4. Abrir la web, entrar con usuario salas y la contraseña ya configurada. Crear un torneo borrador. Editar el estado a Próximo, En curso o Finalizado para publicar su ficha. Cada aplicación de formulario guarda automáticamente.
5. Abrir una ventana privada y comprobar la ficha pública. Editarla desde otra sesión root y recargar la vista pública.

La contraseña se administra en Authentication → Users → usuario salas → menú de acciones → restablecer/cambiar contraseña según las opciones disponibles en la consola. Si la consola solo ofrece restablecimiento por correo, el propietario con permisos puede usar Firebase Admin SDK en un entorno administrativo seguro para cambiarla. El correo interno podría no recibir mensajes. Nunca incluir la contraseña en el repositorio.

## Desarrollo

`node tools/serve.js` y abrir http://localhost:8080 para Firebase. Para pruebas sin conexión usar http://localhost:8080/?local=1. Este modo es provisional y almacena datos únicamente en el navegador. No utiliza Firebase.

`node tests/run.js` ejecuta pruebas unitarias y simuladas. El emulador es opcional y requiere Firebase CLI y Java. Configurar los emuladores Auth y Firestore con un proyecto de demostración antes de probar reglas. No conectar pruebas destructivas al proyecto real.

## Datos y migración

Consultar Firestore Database → Data. Los documentos privados están en tournaments y los públicos en publicTournaments. Revisar los JSON originales antes de importar. El módulo js/services/firebase-import.js expone importTournaments(store, documento, opciones) para una sesión root autenticada. Omite demostraciones por defecto y rechaza IDs existentes por revisión. No ejecutar importaciones sin autorización. Los JSON originales se conservan.

## Diagnóstico

permission-denied requiere comprobar UID, reglas publicadas y proyecto. Unavailable indica falta de conexión. Un conflicto exige recargar y revisar los cambios. Comprobar el consumo en Firestore → Usage y el plan en la consola. No habilitar facturación. Ver cuotas actuales de Spark en https://firebase.google.com/docs/firestore/quotas.

<<<<<<< HEAD
=======
## Despliegue V0.3.0

Publicar firestore.rules en el proyecto torneos-padel-e06c7 antes de habilitar la versión de la aplicación. Solo el UID administrativo configurado puede escribir. Las reglas requieren que las proyecciones y las revisiones coincidan con el documento privado.

En GitHub Pages seleccionar GitHub Actions como origen. El flujo .github/workflows/pages.yml ejecuta las pruebas y publica una lista limitada de recursos. Las pruebas, los datos de demostración y los archivos de desarrollo quedan fuera del artefacto.

Las pruebas de Node simulan Firestore. Para verificar las reglas y la conexión real se necesita el emulador o la consola y una sesión administrativa autorizada.

>>>>>>> d309e5a52727cf1b307f9df46fbb8536fba7a6cf
## Identidad administrativa definitiva

El formulario solicita únicamente el usuario salas y su contraseña. La aplicación convierte salas en salas@torneos.example para Firebase Authentication. El único UID administrativo autorizado es ZYqyoNoQo5R0wKsm7KyDhVlYPPV2, tanto en el cliente como en firestore.rules. Las reglas deben publicarse en el proyecto torneos-padel-e06c7. No se guarda la contraseña en el código ni en el repositorio.
