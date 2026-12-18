import {validDate} from '../validators.js';
export function minutes(value){
 if(typeof value!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))throw Error('Hora inválida');
 return Number(value.slice(0,2))*60+Number(value.slice(3));
}
export function timeString(n){if(!Number.isInteger(n)||n<0||n>1439)throw Error('Minutos inválidos');return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
export function interval(start,end){const a=minutes(start),b=minutes(end);if(a>=b)throw Error('La hora final debe ser posterior al inicio');return [a,b]}
export function normalize(ranges){
 const sorted=ranges.map(([a,b])=>{if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b>1440||a>=b)throw Error('Intervalo inválido');return [a,b]}).sort((a,b)=>a[0]-b[0]);
 const result=[];for(const [a,b] of sorted){const last=result.at(-1);if(last&&a<=last[1])last[1]=Math.max(last[1],b);else result.push([a,b])}return result;
}
export function intersect(a,b){const x=normalize(a),y=normalize(b),out=[];let i=0,j=0;while(i<x.length&&j<y.length){const l=Math.max(x[i][0],y[j][0]),r=Math.min(x[i][1],y[j][1]);if(l<r)out.push([l,r]);if(x[i][1]<y[j][1])i++;else j++}return normalize(out)}
export function subtract(a,b){let out=normalize(a);for(const [l,r] of normalize(b)){out=out.flatMap(([x,y])=>y<=l||x>=r?[[x,y]]:[...(x<l?[[x,l]]:[]),...(y>r?[[r,y]]:[])])}return out}
export const duration=r=>normalize(r).reduce((n,[a,b])=>n+b-a,0);
export function fits(r,d){if(!Number.isInteger(d)||d<1)throw Error('Duración inválida');return normalize(r).some(([a,b])=>b-a>=d)}
export function dates(start,end){
 if(!validDate(start)||!validDate(end)||end<start)throw Error('Intervalo de fechas inválido');
 const out=[];const d=new Date(start+'T00:00:00Z');while(d.toISOString().slice(0,10)<=end){out.push(d.toISOString().slice(0,10));d.setUTCDate(d.getUTCDate()+1)}return out;
}
export const weekday=d=>{if(!validDate(d))throw Error('Fecha inválida');return new Date(d+'T00:00:00Z').getUTCDay()};
export const parseRanges=r=>normalize(r.map(x=>interval(x.inicio,x.fin)));
export const formatRanges=r=>r.map(([a,b])=>({inicio:timeString(a),fin:timeString(b)}));
