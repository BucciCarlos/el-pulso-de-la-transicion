import {useEffect,useRef,useState,type CSSProperties} from 'react';

export function useElementWidth(initial=720,min=240){
 const ref=useRef<HTMLDivElement>(null);
 const [width,setWidth]=useState(initial);
 useEffect(()=>{
  const node=ref.current;
  if(!node)return;
  setWidth(Math.max(min,Math.round(node.getBoundingClientRect().width||initial)));
  if(typeof ResizeObserver==='undefined')return;
  const ro=new ResizeObserver(([e])=>setWidth(Math.max(min,Math.round(e.contentRect.width))));
  ro.observe(node);
  return()=>ro.disconnect();
 },[initial,min]);
 return {ref,width};
}

const THUMB=28;
/**
 * Control nativo de año (input range): flechas, Inicio/Fin y arrastre sin código adicional.
 * `left`/`right` alinean el centro del pulgar con el área de trazado del gráfico contiguo.
 */
export function YearScrubber({years,value,onChange,label,hint,left,right,valueText}:{
 years:number[];value:number;onChange:(year:number)=>void;label:string;hint?:string;left:number;right:number;valueText?:(year:number)=>string;
}){
 const style={'--pad-left':`${Math.max(0,left-THUMB/2)}px`,'--pad-right':`${Math.max(0,right-THUMB/2)}px`} as CSSProperties;
 const id=`scrub-${label.replace(/\W+/g,'').toLowerCase()}`;
 return <div className="cover-scrubber" style={style}>
  <label htmlFor={id}>{label} <strong>{value}</strong></label>
  <input id={id} type="range" min={years[0]} max={years.at(-1)} step={1} value={value}
   aria-valuetext={valueText?.(value)??String(value)} onChange={e=>onChange(Number(e.target.value))}/>
  {hint&&<p className="cover-hint">{hint}</p>}
 </div>;
}

/** Cercanía horizontal al año más próximo de una escala lineal. */
export function nearestYear(clientX:number,rect:DOMRect,x:(year:number)=>number,years:number[]){
 const px=clientX-rect.left;
 return years.reduce((best,y)=>Math.abs(x(y)-px)<Math.abs(x(best)-px)?y:best,years[0]);
}
