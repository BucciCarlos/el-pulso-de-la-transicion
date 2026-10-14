import {useId,useMemo,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {scaleLinear} from 'd3-scale';
import {area} from 'd3-shape';
import type {Dataset} from '../types';
import {format} from '../domain';
import {deriveNational,pct,signed,stackOrder,type NationalView,type TechId} from './derive';
import {PatternDefs,Swatch,coverColors,patternId,patterns,safeId} from './palette';
import {YearScrubber,nearestYear,useElementWidth} from './shared';

type Unit='share'|'gwh';
const ticksShare=[0,25,50,75,100];

function useLayout(width:number){
 const small=width<520;
 return {small,H:small?330:width<900?420:500,m:{top:32,right:small?12:20,bottom:44,left:small?50:64}};
}

function StackedChart({view,unit,year,setYear,active,prefix,descId}:{view:NationalView;unit:Unit;year:number;setYear:(y:number)=>void;active:string|null;prefix:string;descId:string}){
 const {ref,width}=useElementWidth();
 const {small,H,m}=useLayout(width);
 const svgRef=useRef<SVGSVGElement>(null);
 const first=view.years[0],last=view.years.at(-1)!;
 const x=scaleLinear().domain([first,last]).range([m.left,width-m.right]);
 const y=useMemo(()=>{
  const s=scaleLinear().range([H-m.bottom,m.top]);
  return unit==='share'?s.domain([0,100]):s.domain([0,view.maxGwh]).nice();
 },[unit,H,m.bottom,m.top,view.maxGwh]);
 const yTicks=unit==='share'?ticksShare:y.ticks(4);
 const metric=(r:typeof view.rows[number],id:string)=>unit==='share'?r.values[id].share:r.values[id].gwh;
 // Acumulado por año y tecnología; en porcentaje el borde superior se limita al 100 % (los porcentajes publicados redondean).
 const stacks=useMemo(()=>stackOrder.map((id,i)=>({id,points:view.rows.map(r=>{
  const lower=stackOrder.slice(0,i).reduce((s,k)=>s+metric(r,k),0);
  const top=lower+metric(r,id);
  const cap=unit==='share'?100:Infinity;
  return {year:r.year,lower:Math.min(lower,cap),upper:Math.min(top,cap)};
 })})),[view,unit]); // eslint-disable-line react-hooks/exhaustive-deps
 const draw=area<{year:number;lower:number;upper:number}>().x(d=>x(d.year)).y0(d=>y(d.lower)).y1(d=>y(d.upper));
 const labels=stacks.flatMap(({id,points})=>{
  const best=points.reduce((a,b)=>b.upper-b.lower>a.upper-a.lower?b:a);
  const mid=y((best.lower+best.upper)/2);
  const thick=y(best.lower)-y(best.upper);
  if(thick<22)return [];
  const edge=best.year===last?'end':best.year===first?'start':'middle';
  const dx=edge==='end'?-8:edge==='start'?8:0;
  return [{id,text:view.labels[id],x:x(best.year)+dx,y:mid+5,anchor:edge}];
 });
 const plotH=H-m.bottom-m.top;
 const yearTicks=small?view.years.filter((_,i)=>i%2===0):view.years;
 const pick=(clientX:number)=>{const rect=svgRef.current?.getBoundingClientRect();if(rect)setYear(nearestYear(clientX,rect,x,view.years));};
 return <div ref={ref} className="cover-chart-wrap">
  <svg ref={svgRef} className="cover-chart" width="100%" height={H} viewBox={`0 0 ${width} ${H}`} role="img" aria-describedby={descId} aria-label="Generación eléctrica por fuente, gráfico de áreas apiladas">
   <PatternDefs prefix={prefix}/>
   <clipPath id={`${prefix}-clip`}><rect x={m.left} y={m.top} width={Math.max(0,width-m.left-m.right)} height={plotH}/></clipPath>
   {yTicks.map(v=><g key={v}><line x1={m.left} x2={width-m.right} y1={y(v)} y2={y(v)} className="cover-grid"/><text x={m.left-8} y={y(v)+4} textAnchor="end" className="cover-axis">{unit==='share'?`${v} %`:v.toLocaleString('es-AR')}</text></g>)}
   <g clipPath={`url(#${prefix}-clip)`}>
    {stacks.map(({id,points})=>{
     const d=draw(points)??'';
     const dim=active&&active!==id;
     return <g key={id} opacity={dim?.28:1}>
      <path d={d} fill={coverColors[id]}/>
      {patterns[id].kind!=='solid'&&<path d={d} fill={`url(#${patternId(prefix,id)})`}/>}
      <path d={d} fill="none" stroke={active===id?'#fff':'#0A2A35'} strokeWidth={active===id?2.5:1.2} vectorEffect="non-scaling-stroke"/>
     </g>;
    })}
    {view.revisionYears.filter(r=>view.years.includes(r-1)).map(r=><rect key={r} x={x(r-1)} y={m.top} width={x(r)-x(r-1)} height={plotH} className="cover-veil"/>)}
   </g>
   {view.revisionYears.filter(r=>view.years.includes(r-1)).map(r=><g key={r}>
    <line x1={x(r-1)} x2={x(r-1)} y1={m.top-6} y2={H-m.bottom} className="cover-dash"/>
    <text x={Math.min(x(r),width-m.right)} y={m.top-14} textAnchor="end" className="cover-flag">{small?`${r}: revisión no identificada`:`${r} · valor publicado, revisión no identificada`}</text>
   </g>)}
   {labels.map(l=><text key={l.id} x={l.x} y={l.y} textAnchor={l.anchor as 'start'|'middle'|'end'} className="cover-band-label">{l.text}</text>)}
   {yearTicks.map(t=><text key={t} x={x(t)} y={H-m.bottom+22} textAnchor="middle" className={t===year?'cover-axis cover-axis-on':'cover-axis'}>{t}</text>)}
   {view.years.map(t=><line key={t} x1={x(t)} x2={x(t)} y1={H-m.bottom} y2={H-m.bottom+5} className="cover-tick"/>)}
   <line x1={x(year)} x2={x(year)} y1={m.top} y2={H-m.bottom+8} className="cover-cursor"/>
   <rect x={m.left} y={m.top} width={Math.max(0,width-m.left-m.right)} height={plotH} fill="transparent" style={{touchAction:'pan-y',cursor:'ew-resize'}}
    onPointerDown={e=>pick(e.clientX)} onPointerMove={e=>{if(e.pointerType==='mouse'||e.buttons)pick(e.clientX);}}/>
  </svg>
  <YearScrubber years={view.years} value={year} onChange={setYear} label="Año" left={m.left} right={m.right}
   hint="Arrastrá el control o usá las flechas del teclado. También podés tocar el gráfico."
   valueText={y=>view.revisionYears.includes(y)?`${y}, publicado con revisión no identificada`:String(y)}/>
 </div>;
}

export function NationalChapter({data}:{data:Dataset}){
 const view=useMemo(()=>deriveNational(data.ember!),[data]);
 const [year,setYear]=useState(view.lastYear);
 const [unit,setUnit]=useState<Unit>('share');
 const [pinned,setPinned]=useState<string|null>(null);
 const [hover,setHover]=useState<string|null>(null);
 const prefix=safeId(useId());
 const titleId=`${prefix}-titulo`;
 const row=view.rows.find(r=>r.year===year)!;
 const base=view.rows[0];
 const revised=view.revisionYears.includes(year);
 const active=hover??pinned;
 const unitLabel=unit==='share'?'%':'GWh';
 const value=(r:typeof row,id:string)=>unit==='share'?pct(r.values[id].share):format(r.values[id].gwh,'GWh');
 const change=(id:string)=>unit==='share'?signed(row.values[id].share-base.values[id].share,'pp',1):signed(row.values[id].gwh-base.values[id].gwh,'GWh',0);
 const src=data.source;
 return <section className="cover-chapter cover-national" aria-labelledby={titleId}>
  <div className="cover-grid">
   <div className="cover-main">
    <div className="cover-figure-head">
     <div>
      <p className="cover-eyebrow">Capítulo 1 · El cambio nacional</p>
      <h2 id={titleId}>Generación eléctrica por fuente, {view.baseYear}–{view.lastYear}</h2>
      <p className="cover-sub">Argentina · {unit==='share'?'participación en la generación bruta (%)':'generación bruta anual (GWh)'} · ocho fuentes de Ember, sin importaciones</p>
     </div>
     <fieldset className="cover-seg">
      <legend className="sr-only">Unidad del gráfico</legend>
      <label><input type="radio" name="cover-unit" checked={unit==='share'} onChange={()=>setUnit('share')}/><span>Participación (%)</span></label>
      <label><input type="radio" name="cover-unit" checked={unit==='gwh'} onChange={()=>setUnit('gwh')}/><span>Generación (GWh)</span></label>
     </fieldset>
    </div>
    <StackedChart view={view} unit={unit} year={year} setYear={setYear} active={active} prefix={prefix} descId={`${prefix}-desc`}/>
    <p id={`${prefix}-desc`} className="sr-only">Gráfico de áreas apiladas de la generación eléctrica argentina por fuente, de {view.baseYear} a {view.lastYear}, en {unit==='share'?'porcentaje':'GWh'}. Año seleccionado: {year}. Los valores exactos están en la lectura del año y en la tabla.</p>
    <p className="cover-small">Los datos son anuales; las pendientes entre años solo unen los puntos. Cada fuente tiene color, trama y nombre.</p>
   </div>

   <aside className="cover-readout" aria-label={`Lectura del año ${year}`}>
    <p className="cover-year" aria-hidden="true">{year}</p>
    <p className="sr-only" role="status">Año {year}. Generación bruta total {format(row.totalGwh)}.{revised?' Valor publicado con revisión no identificada.':''}</p>
    {revised&&<p className="cover-chip">Publicado · revisión no identificada</p>}
    <p className="cover-total">Generación bruta total <strong>{format(row.totalGwh)}</strong>{year!==view.baseYear&&<small> {signed(row.totalGwh-base.totalGwh,'GWh',0)} desde {view.baseYear}</small>}</p>
    <ul className="cover-techs">{[...stackOrder].reverse().map(id=><li key={id}>
     <button type="button" aria-pressed={pinned===id} onClick={()=>setPinned(p=>p===id?null:id)} onMouseEnter={()=>setHover(id)} onMouseLeave={()=>setHover(null)}>
      <Swatch prefix={prefix} id={id as TechId}/>
      <span className="name">{view.labels[id]}</span>
      <span className="val">{value(row,id)}</span>
      <span className="chg">{year===view.baseYear?'—':<><span className="sr-only">cambio desde {view.baseYear}: </span>{change(id)}<span aria-hidden="true"> desde {view.baseYear}</span></>}</span>
     </button>
    </li>)}</ul>
    <p className="cover-small">Tocá una fuente para resaltarla en el gráfico. Las diferencias son aritmética entre valores publicados.</p>
    <p className="cover-links">
     <Link to="/matriz">Explorar la matriz en detalle →</Link>
     <Link to="/potencia">¿Y la capacidad instalada? Potencia y generación →</Link>
    </p>
   </aside>
  </div>

  <ul className="cover-stats" aria-label={`Cambios entre ${view.baseYear} y ${view.lastYear}`}>
   <li><span className="k">Eólica y solar</span><strong>{pct(view.windSolar.from)} <b aria-hidden="true">→</b><span className="sr-only"> a </span> {pct(view.windSolar.to)}</strong><span className="d">de la generación bruta · {view.baseYear} → {view.lastYear}</span></li>
   <li><span className="k">Combustibles fósiles</span><strong>{pct(view.fossil.from)} <b aria-hidden="true">→</b><span className="sr-only"> a </span> {pct(view.fossil.to)}</strong><span className="d">de la generación bruta · {view.baseYear} → {view.lastYear}</span></li>
   <li><span className="k">Generación bruta total</span><strong>{format(view.total.from)} <b aria-hidden="true">→</b><span className="sr-only"> a </span> {format(view.total.to)}</strong><span className="d">{view.baseYear} → {view.lastYear}</span></li>
  </ul>

  <div className="cover-notes" role="note">
   <p><strong>{view.revisionYears.join(', ')}: dato publicado por Ember, con revisión no identificada.</strong> No es un valor definitivo y puede cambiar.</p>
   <p>Son categorías de Ember sobre generación bruta. La hidráulica incluye todas las escalas, la nuclear no es renovable y esta clasificación no equivale a la de la Ley 27.191.</p>
  </div>

  <details className="cover-details">
   <summary>Ver todos los valores ({unitLabel}) en una tabla</summary>
   <div className="table-scroll" tabIndex={0} role="region" aria-label="Tabla de generación por fuente y año">
    <table>
     <caption>Generación bruta nacional por fuente, {unit==='share'?'participación publicada por Ember (%)':'GWh'}. Fuente: {src.label}. En pantallas estrechas, desplazá la tabla horizontalmente.</caption>
     <thead><tr><th scope="col">Fuente</th>{view.years.map(y=><th key={y} scope="col">{y}</th>)}</tr></thead>
     <tbody>
      {[...stackOrder].reverse().map(id=><tr key={id}><th scope="row">{view.labels[id]}</th>{view.rows.map(r=><td key={r.year}>{unit==='share'?pct(r.values[id].share).replace(' %',''):format(r.values[id].gwh,'').trim()}</td>)}</tr>)}
      <tr><th scope="row">Total (GWh)</th>{view.rows.map(r=><td key={r.year}>{format(r.totalGwh,'').trim()}</td>)}</tr>
     </tbody>
    </table>
   </div>
  </details>
  <p className="cover-source">Fuente: <a href={src.url}>{src.label}</a> · <a href={src.licenseUrl}>CC BY 4.0</a> · <a href={src.methodologyUrl}>Metodología</a></p>
 </section>;
}
