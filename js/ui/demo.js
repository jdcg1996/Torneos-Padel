// Ejemplos exclusivamente visuales. Nunca se guardan ni intervienen en cálculos.
export const demoNames={a:'Pareja A · Ana / Luis',b:'Pareja B · Eva / Dani',c:'Pareja C · Marta / Pablo',d:'Pareja D · Sara / Alex'};
export const demoMatches=[
 {fecha:'2027-01-16',hora:'17:00',pistaId:'demo-pista-1',divisionId:'demo-division',fase:'Grupo A',parejaIds:['a','b'],estado:'programado'},
 {fecha:'2027-01-16',hora:'18:00',pistaId:'demo-pista-2',divisionId:'demo-division',fase:'Grupo A',parejaIds:['c','d'],estado:'finalizado',ganadorId:'c',sets:[[6,3],[6,4]]}
];
export const demoContext={pistas:[{id:'demo-pista-1',nombre:'Pista 1'},{id:'demo-pista-2',nombre:'Pista 2'}],divisiones:[{id:'demo-division',nombre:'División de ejemplo'}]};
export const demoStandings=[{pos:1,pareja:demoNames.a,pj:2,pg:2,pp:0,sg:4,sp:1,ds:3,jg:28,jp:16,dj:12,estado:'Clasificación directa'},{pos:2,pareja:demoNames.c,pj:2,pg:1,pp:1,sg:3,sp:2,ds:1,jg:24,jp:20,dj:4,estado:'Posible clasificación'}];
export const demoRounds=[{nombre:'Semifinales',partidos:[{a:demoNames.a,b:demoNames.b,ganador:demoNames.a},{a:demoNames.c,b:demoNames.d}]},{nombre:'Final',partidos:[{a:demoNames.a,b:'Pendiente'}]}];
export const demoNotice='<p class="notice">Vista de ejemplo visual. Estos datos ficticios no son resultados del torneo.</p>';
