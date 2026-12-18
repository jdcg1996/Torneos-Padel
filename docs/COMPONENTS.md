# Catálogo de componentes

Los componentes son funciones de presentación que devuelven HTML. No realizan peticiones ni escrituras.

| Componente | Entrada |
|---|---|
| TournamentCard | Torneo validado |
| DivisionCard | División y torneo |
| MatchCard | Partido de presentación, nombres opcionales y variante compacta |
| StatusBadge | Estado |
| ProgressBar | Porcentaje o null |
| StatCard | Etiqueta y valor |
| StandingsTable | Filas ya calculadas |
| BracketMatch | Cruce con a, b, ganador y pase |
| Modal, ConfirmDialog | Título y contenido, o mensaje |
| Toast | Nodo y mensaje |
| EmptyState, LoadingState, ErrorState | Mensaje de presentación |
| FormField, DateSelector | Etiqueta y control, o fecha |
| FilterBar | Opciones y valor activo |
| AdminToolbar | Controles de navegación root |

## Vistas deportivas

chronological y courts reciben partidos y contexto de torneo. standingsView y bracketView reciben datos preparados. No calculan resultados ni generan cruces. demo.js contiene ejemplos aislados que nunca se guardan.

## Ejemplo

```js
import {TournamentCard} from '../ui/components.js';
const html = TournamentCard(torneo);
```

La autorización y la validación permanecen en la capa de servicios y persistencia.

