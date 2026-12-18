# Cambios

## 0.1.0

- Aplicación estática responsive con rutas hash y navegación pública.
- Sesión root de desarrollo y sesión temporal con permisos GitHub.
- Creación, edición, guardado local y publicación mediante Contents API.
- Demostración con dos divisiones, cuatro grupos y doce parejas.
- Manifest y service worker iniciales.
- Pruebas automatizadas y documentación técnica.

## 0.2.0

- Identidad deportiva, navegación contextual y móvil.
- Tarjetas y componentes deportivos reutilizables con ejemplos visuales separados.
- Pruebas de presentación y documentación del sistema de diseño.

# V0.3.0

- Gestión administrativa de torneos, configuración, duplicación y visibilidad.
- Inscripciones directas de parejas, búsqueda, sugerencias y protección de referencias.
- Validaciones deportivas y temporales, pruebas y documentación.
- Caché de la aplicación actualizada.

## Cierre de publicación V0.3.0

- La proyección pública contiene una lista explícita de campos generales y deportivos.
- Cada inscripción requiere autorización individual para publicar sus nombres.
- El torneo privado, su proyección y las parejas públicas se actualizan en una transacción con revisión.
- Las reglas comprueban los nombres contra la inscripción autorizada y deniegan el acceso a borradores y datos privados.
- Los ejemplos se conservan en tests/fixtures y solo se cargan en desarrollo local.
- El despliegue de Pages incluye únicamente la aplicación y sus recursos estáticos.
