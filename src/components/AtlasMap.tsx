import type {OpenPlant} from '../atlasOpen';
import {technologies} from '../catalog';
import {geoConicEqualArea,geoAzimuthalEqualArea,geoPath} from 'd3-geo';
import {useState,useEffect,useLayoutEffect,useRef} from 'react';
import type {ProvincesGeo,EnergyRow,Query} from '../types';
import {blues} from '../catalog';
import {describe,observed,rowValue,scaleBounds,format} from '../domain';
import {forD3} from '../geometry';

export function AtlasMap({geometry,insets,rows,query,allRows,select,boundsOverride,plants=[]}:{geometry:ProvincesGeo;insets?:ProvincesGeo;rows:EnergyRow[];allRows:EnergyRow[];query:Query;select:(id:string)=>void;boundsOverride?:ReturnType<typeof scaleBounds>;plants?:OpenPlant[]}){
  const [hover,setHover]=useState<string|null>(null);const [plantHover,setPlantHover]=useState<OpenPlant|null>(null);const [anchor,setAnchor]=useState<{x:number;y:number}|null>(null);
  const ref=useRef<HTMLDivElement>(null);
  const tooltipRef=useRef<HTMLDivElement>(null);
  const [width,setWidth]=useState(760);
  const placeTooltip=(clientX:number,clientY:number)=>{
    const map=ref.current,tip=tooltipRef.current;if(!map||!tip)return;
    const mapRect=map.getBoundingClientRect(),tipRect=tip.getBoundingClientRect();
    const viewportWidth=window.innerWidth,viewportHeight=window.innerHeight,gap=14,pad=8;
    const minX=Math.max(pad,pad-mapRect.left),maxX=Math.min(mapRect.width-tipRect.width-pad,viewportWidth-mapRect.left-tipRect.width-pad);
    const minY=Math.max(pad,pad-mapRect.top),maxY=Math.min(mapRect.height-tipRect.height-pad,viewportHeight-mapRect.top-tipRect.height-pad);
    const localX=clientX-mapRect.left,localY=clientY-mapRect.top;
    const desiredX=localX+tipRect.width+gap<=mapRect.width?localX+gap:localX-tipRect.width-gap;
    const desiredY=localY+tipRect.height+gap<=mapRect.height?localY+gap:localY-tipRect.height-gap;
    const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(value,Math.max(min,max)));
    tip.style.left=`${clamp(desiredX,minX,maxX)}px`;tip.style.top=`${clamp(desiredY,minY,maxY)}px`;
  };
  useLayoutEffect(()=>{if(anchor&&(hover||plantHover))placeTooltip(anchor.x,anchor.y);},[anchor,hover,plantHover,width,query.technology,query.measure,query.start,query.end,query.visible]);
  useEffect(()=>{const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setHover(null);setPlantHover(null);setAnchor(null);}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[]);
  useEffect(()=>{if(!ref.current||typeof ResizeObserver==='undefined')return;const ro=new ResizeObserver(([e])=>setWidth(Math.max(240,e.contentRect.width)));ro.observe(ref.current);return()=>ro.disconnect();},[]);
  const bounds=boundsOverride??scaleBounds(allRows,query.technology);
  if(query.measure==='gwh'&&geometry.features.some(f=>!f.properties.anchor))return <p className="state">No se pueden ubicar algunos símbolos con la geometría disponible. Usá el ranking territorial.</p>;
  const main=forD3(geometry);
  const projection=geoConicEqualArea().parallels([-25,-45]).rotate([64,0]).fitExtent([[24,20],[736,720]],main);
  const path=geoPath(projection);
  const fill=(row:EnergyRow|undefined)=>{
    const d=rowValue(row,query.measure);
    if(!observed(d))return 'url(#missing)';
    if(query.measure==='gwh')return '#EEF3F4';
    if(d.value===0)return 'white';
    const bin=bounds.cuts.findIndex(c=>d.value<=c);
    return bin<0?'url(#missing)':blues[bin];
  };
  const year=query.visible==='antes'?query.start:query.end;
  const hovered=rows.find(r=>r.provinceId===hover);
  const maxRadius=window.innerWidth<768?24:window.innerWidth<1200?28:36;
  const radius=maxRadius*760/width;
  const clearTooltip=()=>{setHover(null);setPlantHover(null);setAnchor(null);};
  return <div className="map-body" ref={ref} onPointerLeave={clearTooltip} onPointerDown={e=>{if(e.pointerType==='touch')clearTooltip();}}>
    <svg viewBox="0 0 760 740" className="atlas-map" aria-hidden="true">
      <defs><pattern id="missing" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#EEF3F4"/><path d="M0 6L6 0" stroke="#455A64" strokeWidth=".7"/></pattern></defs>
      {main.features.map(f=>{
        const id=f.properties.provinceId,row=rows.find(r=>r.provinceId===id),selected=query.provinces.indexOf(id);
        const point=f.properties.anchor?projection(f.properties.anchor):null;
        return <g key={id} data-province={id} onPointerEnter={e=>{if(e.pointerType==='touch')return;setHover(id);setPlantHover(null);setAnchor({x:e.clientX,y:e.clientY});}} onPointerMove={e=>{if(e.pointerType!=='touch'&&hover===id)placeTooltip(e.clientX,e.clientY);}} onPointerLeave={e=>{if(e.pointerType!=='touch'){setHover(null);setAnchor(null);}}} onClick={()=>select(id)} className="map-province">
          <path d={path(f)??''} fill={fill(row)} stroke="#455A64" strokeWidth={.8} vectorEffect="non-scaling-stroke"/>
          {selected>=0&&<><path d={path(f)??''} fill="none" stroke="white" strokeWidth={5} vectorEffect="non-scaling-stroke"/><path d={path(f)??''} fill="none" stroke="#172F38" strokeWidth={2} strokeDasharray={selected?'5 3':undefined} vectorEffect="non-scaling-stroke"/></>}
          {query.measure==='gwh'&&point&&observed(row)&&(row.value===0?<text x={point[0]} y={point[1]}>0</text>:<circle cx={point[0]} cy={point[1]} r={bounds.maxGwh?radius*Math.sqrt(row.value/bounds.maxGwh):0} fill="#005A70" fillOpacity={.8} stroke="#172F38"/>)}
          {f.properties.selector_puntual&&point&&<g><circle cx={point[0]} cy={point[1]} r={22*760/width} fill="transparent"/><circle cx={point[0]} cy={point[1]} r={4*760/width} fill="white" stroke="#172F38"/><text x={point[0]+8*760/width} y={point[1]} fontSize={14*760/width}>CABA</text></g>}
        </g>;
      })}
      {plants.map(plant=>{const point=projection([plant.lon,plant.lat]);if(!point)return null;const r=4*760/width;return <g className="plant-marker" data-central={plant.central} key={plant.central} onPointerEnter={e=>{if(e.pointerType==='touch')return;setPlantHover(plant);setHover(null);setAnchor({x:e.clientX,y:e.clientY});}} onPointerMove={e=>{if(e.pointerType!=='touch'&&plantHover?.central===plant.central)placeTooltip(e.clientX,e.clientY);}} onPointerLeave={e=>{if(e.pointerType!=='touch'){setPlantHover(null);setAnchor(null);}}} onClick={()=>select(plant.provinceId)}><circle cx={point[0]} cy={point[1]} r={9*760/width} fill="transparent"/><path d={`M${point[0]} ${point[1]-r}l${r} ${r}l${-r} ${r}l${-r} ${-r}Z`} fill="white" stroke="#172F38" vectorEffect="non-scaling-stroke"/><title>{plant.nombre} · {plant.central} · {technologies[plant.tecnologia].label} · ubicación D1 validada; inventario sin fecha, no operación en el año visible.</title></g>;})}
    </svg>
    {query.measure==='gwh'&&bounds.maxGwh>0&&<div className="size-legend" aria-label="Leyenda de áreas proporcionales">{[.25,.5,1].map(f=><span key={f}><svg width="80" height="80" aria-hidden="true"><circle cx="40" cy="40" r={maxRadius*Math.sqrt(f)} fill="none" stroke="#005A70"/></svg>{format(bounds.maxGwh*f)}</span>)}</div>}
    {bounds.maxGwh===0&&<p>No hay generación positiva registrada. Los ceros no se convierten en áreas ficticias.</p>}
    {insets&&<div className="map-insets">{forD3(insets).features.map(f=>{
      const south=f.properties.grupo_representacion==='antartida';
      const insetProjection=south?geoAzimuthalEqualArea().rotate([64,90]).fitExtent([[8,8],[232,132]],f):geoConicEqualArea().parallels([-25,-45]).rotate([64,0]).fitExtent([[8,8],[232,132]],f);
      return <figure key={f.properties.grupo_representacion}><figcaption>{south?'Antártida Argentina':'Islas del Atlántico Sur'}</figcaption><svg viewBox="0 0 240 140" aria-hidden="true" onClick={()=>select(f.properties.provinceId)}><path d={geoPath(insetProjection)(f)??''} fill="#EEF3F4" stroke="#455A64" vectorEffect="non-scaling-stroke"/></svg></figure>;
    })}<p>Recuadros a distinta escala. Partes de Tierra del Fuego, Antártida e Islas del Atlántico Sur; referencia territorial sin asignación de generación a cada parte.</p></div>}
    {plantHover&&plants.some(p=>p.central===plantHover.central)&&<div ref={tooltipRef} className="map-tooltip" role="tooltip"><strong>{plantHover.nombre}</strong><p>{geometry.features.find(f=>f.properties.provinceId===plantHover.provinceId)?.properties.name} · {technologies[plantHover.tecnologia].label}.</p><p>Ubicación D1 validada con Georef. Inventario sin fecha; no indica operación en {year}. Fuente: Secretaría de Energía.</p></div>}
    {hover&&<div ref={tooltipRef} className="map-tooltip" role="tooltip"><strong>{hovered?.province??geometry.features.find(f=>f.properties.provinceId===hover)?.properties.name}</strong><p>{year} · {technologies[query.technology].label}: {describe(hovered)} · aporte al mismo conjunto: {describe(rowValue(hovered,'aporte'),'%')}</p><p className="small">{boundsOverride&&'Fuente: Secretaría de Energía · A3 + D1. '}{hovered?.note??'Registro anual del universo Ley 27.191.'}</p></div>}
  </div>;
}
