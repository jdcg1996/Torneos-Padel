# Modelo Firestore

- tournaments/{id}: documento privado canónico con revision y torneo. Solo root puede leer y escribir. Un documento por torneo.
- publicTournaments/{id}: proyección pública de la ficha con revision y torneo. Se crea al guardar un estado distinto de borrador y se elimina al volver a borrador. Solo contiene metadatos básicos en esta versión.
- privateData/{ruta}: espacio privado reservado para jugadores, parejas, configuración y disponibilidad. Aún no tiene operaciones de interfaz.
- Subcolecciones futuras por torneo para divisiones, grupos, pistas, partidos, resultados y eliminatorias cuando el tamaño lo requiera. Las clasificaciones se calculan a partir de resultados. Diseñar proyecciones públicas explícitas para cada entidad antes de habilitar lecturas.

La transacción compara revision y escribe la ficha privada y su proyección conjuntamente. Las consultas ordenan por ID y cargan 25 documentos por página. Las listas y el histórico permiten cargar más. La ficha pública actual omite parejas, resultados y datos privados hasta definir sus proyecciones seguras. No hay listeners permanentes. Recargar para ver cambios de otros dispositivos.

Firestore limita el tamaño de cada documento. Dividir colecciones deportivas antes de acercarse al límite. El borrado de documentos padre no elimina subcolecciones. Los históricos nunca se eliminan automáticamente.

## Consumo

Una visita lee hasta 25 documentos por página solicitada. Una modificación lee el documento privado en una transacción y escribe el privado y el público, o elimina la proyección si es borrador. Los reintentos y lecturas adicionales pueden aumentar el consumo. Por ejemplo, 100 visitas a una página de 10 fichas y 20 ediciones representan aproximadamente 1.020 lecturas y hasta 40 escrituras, sin contar reintentos. Revisar las cuotas vigentes y el panel Usage.

## Proyección V0.3.1

publicTournaments/{id}/divisions/{divisionId} contiene metadatos deportivos y referencias a grupos. Los grupos se guardan en la subcolección groups. Los documentos pairs incluyen las referencias de división y grupo con consentimiento del nombre. Las reglas contrastan los documentos con el torneo privado. Las cuentas públicas son totales, sin nombres privados.

Las actualizaciones se preparan en memoria y se confirman por revisión. Se rechazan transacciones de más de 450 operaciones. Firestore también aplica límites de tamaño y accesos de reglas que deben verificarse con el emulador y en el entorno autorizado.