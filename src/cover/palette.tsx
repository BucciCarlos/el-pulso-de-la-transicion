import type {ReactNode} from 'react';
import type {TechId} from './derive';

// Colores de la portada oscura: mismos matices que `emberColors`, aclarados donde hace falta
// para sostener el contraste contra el fondo petróleo. Cada tecnología tiene además un patrón
// y una etiqueta, de modo que el gráfico no dependa del color (aprobación pendiente: PH-R5-02).
export const coverColors:Record<TechId,string>={
 'ember:gas':'#93A6AE','ember:coal':'#6F8189','ember:other_fossil':'#C5D1D6',
 'ember:nuclear':'#D487B3','ember:hydro':'#2F8FCF','ember:bioenergy':'#E8743B',
 'ember:solar':'#EBA91A','ember:wind':'#1FB88C',
};
type Kind='solid'|'grid'|'dots'|'diag-up'|'vert'|'horiz'|'cross'|'diag-down';
const DARK='rgba(4,22,29,.62)',LIGHT='rgba(255,255,255,.6)';
export const patterns:Record<TechId,{kind:Kind;ink:string}>={
 'ember:gas':{kind:'solid',ink:DARK},'ember:coal':{kind:'grid',ink:LIGHT},'ember:other_fossil':{kind:'dots',ink:DARK},
 'ember:nuclear':{kind:'diag-up',ink:DARK},'ember:hydro':{kind:'vert',ink:LIGHT},'ember:bioenergy':{kind:'horiz',ink:DARK},
 'ember:solar':{kind:'cross',ink:DARK},'ember:wind':{kind:'diag-down',ink:DARK},
};
const marks:Record<Exclude<Kind,'solid'>,(ink:string)=>ReactNode>={
 'grid':ink=><path d="M0 2h8M0 6h8M2 0v8M6 0v8" stroke={ink} strokeWidth="1" fill="none"/>,
 'dots':ink=><><circle cx="2" cy="2" r="1.1" fill={ink}/><circle cx="6" cy="6" r="1.1" fill={ink}/></>,
 'diag-up':ink=><path d="M0 8L8 0M-2 2L2-2M6 10L10 6" stroke={ink} strokeWidth="1.2" fill="none"/>,
 'vert':ink=><path d="M2 0v8M6 0v8" stroke={ink} strokeWidth="1.2" fill="none"/>,
 'horiz':ink=><path d="M0 2h8M0 6h8" stroke={ink} strokeWidth="1.2" fill="none"/>,
 'cross':ink=><path d="M4 1v6M1 4h6" stroke={ink} strokeWidth="1.2" fill="none"/>,
 'diag-down':ink=><path d="M0 0L8 8M-2 6L2 10M6-2L10 2" stroke={ink} strokeWidth="1.2" fill="none"/>,
};
/** Identificadores válidos en `url(#…)`: sin los dos puntos que genera useId. */
export const safeId=(raw:string)=>raw.replace(/[^a-zA-Z0-9_-]/g,'');
export const patternId=(prefix:string,id:string)=>`${prefix}-${id.replace('ember:','')}`;

export function PatternDefs({prefix}:{prefix:string}){
 return <defs>{(Object.keys(patterns) as TechId[]).map(id=>{
  const {kind,ink}=patterns[id];
  if(kind==='solid')return null;
  return <pattern key={id} id={patternId(prefix,id)} width="8" height="8" patternUnits="userSpaceOnUse">{marks[kind](ink)}</pattern>;
 })}</defs>;
}
/** Muestra de color + patrón; referencia las definiciones del gráfico principal. */
export function Swatch({prefix,id}:{prefix:string;id:TechId}){
 const solid=patterns[id].kind==='solid';
 return <svg className="cover-swatch" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" focusable="false">
  <rect x=".75" y=".75" width="20.5" height="20.5" rx="3" fill={coverColors[id]} stroke="rgba(255,255,255,.7)" strokeWidth="1.5"/>
  {!solid&&<rect x=".75" y=".75" width="20.5" height="20.5" rx="3" fill={`url(#${patternId(prefix,id)})`}/>}
 </svg>;
}
