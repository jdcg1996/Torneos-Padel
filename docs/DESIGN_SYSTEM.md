# Sistema de diseño V0.2.0

## Identidad
Interfaz deportiva oscura con verde y lima, inspirada en pistas de pádel. El emblema SVG es provisional y no representa el logotipo oficial de SALAS. La ilustración de pista es un recurso vectorial propio.

## Tokens
Las variables viven en css/variables.css.

| Uso | Valor |
|---|---|
| Fondo | #0B1120 |
| Superficie | #111827 |
| Tarjeta | #172033 |
| Verde | #22C55E |
| Lima | #BEF264 |
| Texto | #F8FAFC |
| Texto secundario | #A3B2C7 |
| Borde | #263449 |
| Error | #EF4444 |
| Advertencia | #F59E0B |
| Información | #38BDF8 |

Tipografía de sistema sin descargas externas. Títulos con espaciado reducido y tamaño adaptable. Espaciado de 8–36 px con --space para márgenes de página. Radios de 10 y 18 px, 24 px en portada. Sombra suave en diálogos. Iconos SVG de trazo uniforme en js/ui/icons.js.

## Convenciones
Botón verde para acción principal y superficie oscura para acciones secundarias. Estados con texto y color. Las divisiones aceptan color hexadecimal opcional y usan verde por defecto. El foco es visible. Los diálogos nativos gestionan el foco y permiten cerrar con Escape. Se respetan las preferencias de movimiento reducido.

## Adaptación
Hasta 1000 px la navegación principal pasa a la parte inferior y el menú Más reúne apartados secundarios. Las tarjetas se reorganizan con CSS Grid. Hasta 600 px las tablas de clasificación priorizan columnas y los cuadros se presentan por rondas. Las tablas anchas tienen desplazamiento dentro de su contenedor.

## Reutilización
Importar TournamentCard o DivisionCard desde js/ui/components.js y generar HTML a partir de datos validados. Escapar texto dinámico mediante escapeHtml. Usar js/ui/sports.js para vistas de calendario y cuadros. Los ejemplos de js/ui/demo.js son exclusivamente visuales.

