# Informe V0.1.1

## Entrega

Integración de Firebase Authentication y Firestore mediante SDK modular CDN 12.11.0. GitHub Pages mantiene el alojamiento. La rama feature/firebase-integration está en una copia Git independiente dentro de .firebase-worktree por restricciones de escritura del worktree original. No se fusionó ni publicó ninguna rama. La copia incluye los cambios visuales existentes al crearla.

## Archivos

Nuevos: js/firebase.js, js/services/firebase-storage.js, js/services/firebase-import.js, firestore.rules, firestore.indexes.json, firebase.json, tests/firebase/, docs/FIREBASE_SETUP.md, docs/FIREBASE_DATA_MODEL.md, docs/FIREBASE_SECURITY.md y este informe.

Adaptados: js/auth.js, js/app.js, sw.js y tests/run.js. Se conservan los módulos antiguos de GitHub como referencia sin uso en el flujo de producción. La interfaz visual y sus componentes permanecen intactos salvo el formulario de acceso y controles de guardado.

## Arquitectura

Autenticación por alias salas y UID autorizado. Firestore almacena un documento privado por torneo y una proyección pública separada. Las transacciones comparan revisiones y guardan ambas versiones. Las reglas restringen todas las escrituras al UID root. La interfaz guarda al aplicar el formulario. La proyección pública inicial incluye solo metadatos básicos.

## Pruebas

node tests/run.js: 17 superadas, 0 fallidas en la ejecución inicial. Pruebas unitarias y simuladas de permisos de cliente, alias, validación, proyección, transacciones, conflictos y almacenamiento local, además de interfaz. No se ejecutó Emulator Suite ni se verificaron las reglas desplegadas, credenciales reales, dispositivos o sincronización real. No se solicitó ni almacenó la contraseña.

## Límites

Las reglas requieren publicación y verificación. La vista pública aún no proyecta resultados ni divisiones reales. Los módulos deportivos y listeners quedan para fases posteriores. El consumo está documentado en FIREBASE_DATA_MODEL.md. La publicación y la prueba real requieren acceso autorizado del propietario.

## Integración

Revisar la rama en .firebase-worktree y trasladarla al repositorio principal mediante una revisión normal de Git. Coordinar con el Agente 02 los cambios de login en js/app.js. Seguir FIREBASE_SETUP.md para reglas, despliegue y prueba de aceptación. No habilitar facturación.

## Verificación final

19 pruebas superadas y 0 fallidas. Se añadieron pruebas simuladas de restauración, acceso y cierre de sesión. tests/auth.test.js y tests/storage.test.js ahora delegan en las pruebas Firebase.
