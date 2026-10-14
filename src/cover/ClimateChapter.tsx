import {useId,useMemo,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {scaleLinear} from 'd3-scale';
import {line} from 'd3-shape';
import type {Dataset} from '../types';
import {emberIndicators} from '../ember';
import {format} from '../domain';
import {deriveClimate} from './derive';
import {safeId} from './palette';
import {YearScrubber,nearestYear,useElementWidth} from './shared';

export function ClimateChapter({data}:{data:Dataset}){
 const view=useMemo(()=>deriveClimate(data.ember!),[data]);
 const first=view.rows[0],last=view.rows.at(-1)!;
 const years=view.rows.map(r=>r.year);
 const [year,setYear]=useState(last.year);
 const titleId=`${safeId(useId())}-clima`;
 const {ref,width}=useElementWidth(560);
 const svgRef=useRef<SVGSVGElement>(null);
 const small=width<520,H=small?260:300,m={top:44,right:small?14:24,bottom:42,left:small?46:58};
 const x=scaleLinear().domain([first.year,last.year]).range([m.left,width-m.right]);
 const y=scaleLinear().domain([0,view.maxIntensity]).nice().range([H-m.bottom,m.top]);
 const path=line<typeof view.rows[number]>().x(r=>x(r.year)).y(r=>y(r.intensity));
 const row=view.rows.find(r=>r.year===year)!;
 const unit=emberIndicators.ember_intensity.unit;
 const revised=view.revisionYears.includes(year);
 const pick=(clientX:number)=>{const rect=svgRef.current?.getBoundingClientRect();if(rect)setYear(nearestYear(clientX,rect,x,years));};
 const ticks=small?years.filter((_,i)=>i%2===0):years;
 const index=years.indexOf(year);
 const segmentStart=view.revisionYears.filter(r=>years.includes(r-1));
 return <section className="cover-chapter cover-climate" aria-labelledby={titleId}>
  <div className="cover-inner">
   <header className="cover-chapter-head">
    <p className="cover-eyebrow">Capítulo 3 · La huella climática</p>
    <h2 id={titleId}>La intensidad de las emisiones de la electricidad, estimada</h2>
    <p className="cover-sub">Gramos de CO₂ equivalente por kWh generado, en todo el ciclo de vida de cada fuente. Es una estimación de Ember, no una medición.</p>
   </header>
   <div className="cover-climate-grid">
    <div className="cover-main">
     <div ref={ref}>
      <svg ref={svgRef} className="cover-line" width="100%" height={H} viewBox={`0 0 ${width} ${H}`} role="img" aria-label={`Intensidad estimada de emisiones de ciclo de vida, de ${first.year} a ${last.year}, en gramos de CO₂ equivalente por kWh`}>
       {y.ticks(4).map(v=><g key={v}><line x1={m.left} x2={width-m.right} y1={y(v)} y2={y(v)} className="cover-grid-l"/><text x={m.left-8} y={y(v)+4} textAnchor="end" className="cover-axis-l">{v.toLocaleString('es-AR')}</text></g>)}
       <text x={m.left} y={14} className="cover-axis-l">{unit}</text>
       {ticks.map(t=><text key={t} x={x(t)} y={H-m.bottom+22} textAnchor="middle" className={t===year?'cover-axis-l cover-axis-on-l':'cover-axis-l'}>{t}</text>)}
       {segmentStart.map(r=><line key={r} x1={x(r-1)} x2={x(r-1)} y1={m.top-8} y2={H-m.bottom} className="cover-dash-l"/>)}
       <path d={path(view.rows)??''} className="cover-line-halo"/>
       <path d={path(view.rows)??''} className="cover-line-main"/>
       {view.rows.map(r=><circle key={r.year} cx={x(r.year)} cy={y(r.intensity)} r={r.year===year?7:4.5} className={r.year===year?'cover-dot cover-dot-on':'cover-dot'}/>)}
       {[first,last].map(r=><text key={r.year} x={x(r.year)+(r===first?6:-6)} y={y(r.intensity)-14} textAnchor={r===first?'start':'end'} className="cover-end-label">{format(r.intensity,unit,1)}</text>)}
       <line x1={x(year)} x2={x(year)} y1={H-m.bottom} y2={H-m.bottom+8} className="cover-cursor-l"/>
       <rect x={m.left} y={m.top} width={Math.max(0,width-m.left-m.right)} height={H-m.bottom-m.top} fill="transparent" style={{touchAction:'pan-y',cursor:'ew-resize'}}
        onPointerDown={e=>pick(e.clientX)} onPointerMove={e=>{if(e.pointerType==='mouse'||e.buttons)pick(e.clientX);}}/>
      </svg>
      <YearScrubber years={years} value={year} onChange={setYear} label="Año" left={m.left} right={m.right}
       valueText={v=>view.revisionYears.includes(v)?`${v}, estimación con generación publicada con revisión no identificada`:String(v)}/>
     </div>
     <p className="cover-small">Marcadores huecos: valores estimados, no observaciones. La escala empieza en cero.{index>=0&&view.revisionYears.length>0&&` ${view.revisionYears.join(', ')}: se apoya en generación publicada con revisión no identificada.`}</p>
    </div>
    <aside className="cover-readout cover-readout-light" aria-label={`Lectura del año ${year}`}>
     <p className="cover-year" aria-hidden="true">{year}</p>
     <p className="sr-only" role="status">Año {year}. Intensidad estimada {format(row.intensity,unit,3)}. Emisiones estimadas {format(row.emissions,'Mt CO₂e',3)}.</p>
     {revised&&<p className="cover-chip">Generación publicada · revisión no identificada</p>}
     <dl className="cover-values">
      <dt>Intensidad media estimada</dt><dd>{format(row.intensity,unit,3)}</dd>
      <dt>Emisiones estimadas de ciclo de vida</dt><dd>{format(row.emissions,'Mt CO₂e',3)}</dd>
     </dl>
     <p className="cover-compare">{first.year}: {format(first.intensity,unit,1)} · {last.year}: {format(last.intensity,unit,1)}</p>
     <Link className="cover-cta" to="/clima">Explorar la huella climática</Link>
    </aside>
   </div>
   <div className="cover-notes" role="note">
    <p><strong>Estimación de ciclo de vida, no emisiones medidas.</strong> {view.methodology.scope} Incluye fuentes fósiles, nuclear y renovables.</p>
    <p>El gráfico muestra cómo cambió la serie estimada; no atribuye esos cambios a ninguna causa. Tampoco es el factor marginal de emisión (MDL).</p>
   </div>
   <p className="cover-source">Fuente: <a href={data.source.url}>{data.source.label}</a> · <a href={data.source.licenseUrl}>CC BY 4.0</a> · <a href={data.source.methodologyUrl}>{view.methodology.title}</a></p>
  </div>
 </section>;
}
