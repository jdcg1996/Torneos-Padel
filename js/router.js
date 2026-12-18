const tabs=['resumen','divisiones','calendario','resultados','clasificaciones','eliminatorias'];
export function route(hash){
 const p=(hash||'#/inicio').replace(/^#\/?/,'').split('/').filter(Boolean);
 if(!p.length)return {name:'inicio'};
 if(p.length===1&&['inicio','torneos','calendario','resultados','clasificaciones','eliminatorias','historico','admin'].includes(p[0]))return {name:p[0]};
 if(p.length===2&&p[0]==='admin'&&p[1]==='torneos')return {name:'adminTorneos'};
 try{
  if(p.length===4&&p[0]==='admin'&&p[1]==='torneos'&&['parejas','configuracion','divisiones','disponibilidades','pistas','horarios','planificacion','resultados','clasificaciones','eliminatorias'].includes(p[3]))return {name:'adminDetalle',id:decodeURIComponent(p[2]),tab:p[3]};
  if(p[0]==='torneos'&&(p.length===2||p.length===3&&tabs.includes(p[2])))return {name:'detalle',id:decodeURIComponent(p[1]),...(p.length===3?{tab:p[2]}:{})};
 }catch{return {name:'404'}}
 return {name:'404'};
}
export function navigate(path){location.hash='#/'+path}
