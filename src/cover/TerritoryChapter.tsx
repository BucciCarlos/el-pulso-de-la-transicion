import {useId,useMemo,useState} from 'react';
import {Link} from 'react-router-dom';
import {geoConicEqualArea,geoPath} from 'd3-geo';
import type {Dataset,EnergyRow,ProvincesGeo} from '../types';
import {atlasStateLabel} from '../atlasOpen';
import {forD3} from '../geometry';
import {format} from '../domain';
import {deriveTerritory,type TerritoryView} from './derive';
import {safeId} from './palette';
import {useElementWidth} from './shared';

const reading=(row:EnergyRow|undefined)=>!row||row.value===null?'Sin registro (no es cero)':`${format(row.value,'GWh',1)} · ${atlasStateLabel(row)}`;

function MiniMap({geometry,view,year,selected,onSelect}:{geometry:ProvincesGeo;view:TerritoryView;year:number;selected:string;onSelect:(id:string)=>void}){
 const {ref,width}=useElementWidth(280,100);
 const hatch=`${safeId(useId())}-sin-registro`;
 const rows=view.rows[year];
 const {features,path,height,project,radius}=useMemo(()=>{
  const main=forD3(geometry);
  const w=Math.max(100,width);
  const projection=geoConicEqualArea().parallels([-25,-45]).rotate([64,0]).fitWidth(w-16,main);
  const bounds=geoPath(projection).bounds(main);
  const [tx,ty]=projection.translate();
  projection.translate([tx-bounds[0][0]+8,ty-bounds[0][1]+8]);
  return {features:main.features,path:geoPath(projection),height:Math.ceil(bounds[1][1]-bounds[0][1]+16),project:projection,radius:Math.max(9,w*.105)};
 },[geometry,width]);
 const leader=[...rows.values()].find(r=>r.validatedRank===1);
 return <div ref={ref} className="cover-minimap">
  <svg width="100%" height={height} viewBox={`0 0 ${Math.max(100,width)} ${height}`} aria-hidden="true" focusable="false">
   <defs><pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#EEF3F4"/><path d="M0 6L6 0" stroke="#455A64" strokeWidth=".7"/></pattern></defs>
   {features.map(f=>{
    const row=rows.get(f.properties.provinceId);
    const fill=!row||row.atlasState==='sin_registro'?`url(#${hatch})`:row.atlasState==='cero_reportado'?'#fff':'#E7EEF0';
    return <path key={f.properties.provinceId} d={path(f)??''} fill={fill} stroke="#455A64" strokeWidth=".8" vectorEffect="non-scaling-stroke" className="cover-prov" onClick={()=>onSelect(f.properties.provinceId)}/>;
   })}
   {features.map(f=>{
    const row=rows.get(f.properties.provinceId),anchor=f.properties.anchor;
    if(!row||row.value===null||row.value<=0||!anchor)return null;
    const p=project(anchor);
    if(!p)return null;
    return <circle key={f.properties.provinceId} cx={p[0]} cy={p[1]} r={radius*Math.sqrt(row.value/view.maxGwh)} className="cover-bubble" onClick={()=>onSelect(f.properties.provinceId)}/>;
   })}
   {features.filter(f=>f.properties.provinceId===selected).map(f=><g key="sel"><path d={path(f)??''} fill="none" stroke="#fff" strokeWidth="5" vectorEffect="non-scaling-stroke"/><path d={path(f)??''} fill="none" stroke="#172F38" strokeWidth="2.2" vectorEffect="non-scaling-stroke"/></g>)}
   {width>=200&&leader&&(()=>{
    const f=features.find(f=>f.properties.provinceId===leader.provinceId),anchor=f?.properties.anchor,p=anchor?project(anchor):null;
    return p&&leader.value?<text x={p[0]} y={p[1]+radius*Math.sqrt(leader.value/view.maxGwh)+15} textAnchor="middle" className="cover-map-label">{leader.province}</text>:null;
   })()}
  </svg>
 </div>;
}

export function TerritoryChapter({data,retry}:{data:Dataset;retry:()=>void}){
 const view=useMemo(()=>deriveTerritory(data),[data]);
 const [a,b]=view.pair;
 const [selected,setSelected]=useState(view.leaders[0]?.id??'');
 const titleId=`${safeId(useId())}-territorio`;
 const name=(id:string)=>view.names.get(id)??id;
 const leaderOf=(year:number)=>[...view.rows[year].values()].find(r=>r.validatedRank===1);
 const la=leaderOf(a),lb=leaderOf(b);
 const ordered=[...view.rows[b].values()].sort((x,y)=>(x.validatedRank??99)-(y.validatedRank??99)||name(x.provinceId!).localeCompare(name(y.provinceId!),'es-AR'));
 const geometryUrl=data.geometrySource;
 const legend=[.25,.5,1];
 return <section className="cover-chapter cover-territory" aria-labelledby={titleId}>
  <div className="cover-inner">
   <header className="cover-chapter-head">
    <p className="cover-eyebrow">Capítulo 2 · El territorio</p>
    <h2 id={titleId}>Dónde comenzó el despegue renovable</h2>
    <p className="cover-period"><strong>2013–2019</strong><span>comparación entre {a} y {b}</span></p>
   </header>
   <div className="cover-territory-grid">
    <div className="cover-maps">
     {data.geometry?<>
      <div className="cover-map-pair">{view.pair.map(year=>{
       const y=view.byYear[year];
       return <figure key={year}>
        <figcaption><strong>{year}</strong><span>{y.withRecords} de {y.jurisdictions} jurisdicciones con generación registrada</span></figcaption>
        <MiniMap geometry={data.geometry!} view={view} year={year} selected={selected} onSelect={setSelected}/>
       </figure>;
      })}</div>
      <div className="cover-bubble-legend" aria-label="Leyenda del mapa"><p>Área del círculo proporcional a la generación del conjunto Ley 27.191 en cada provincia, con la misma escala en ambos años.</p>
       <p className="cover-hatch-key"><svg width="26" height="18" aria-hidden="true"><defs><pattern id="cover-key-hatch" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#EEF3F4"/><path d="M0 6L6 0" stroke="#455A64" strokeWidth=".7"/></pattern></defs><rect x=".5" y=".5" width="25" height="17" fill="url(#cover-key-hatch)" stroke="#455A64"/></svg>Tramado: sin registro (no es cero).</p>
       <ul>{legend.map(f=><li key={f}><svg width={64} height={64} aria-hidden="true"><circle cx="32" cy="32" r={Math.sqrt(f)*30} className="cover-bubble-ref"/></svg>{format(view.maxGwh*f,'GWh',0)}</li>)}</ul>
      </div>
     </>:<div className="state cover-state" role="status"><h3>No se pudo mostrar el mapa</h3><p>{data.geometryMessage??'La cartografía no está disponible.'} Las cifras siguen disponibles en la tabla.</p><button type="button" onClick={retry}>Reintentar</button></div>}
    </div>
    <div className="cover-side">
     <ul className="cover-facts">
      <li><span className="k">Conjunto Ley 27.191 (total nacional)</span><strong>{format(view.byYear[a].universeGwh,'GWh',0)} → {format(view.byYear[b].universeGwh,'GWh',0)}</strong><span className="d">{a} → {b} · generación neta del MEM</span></li>
      <li><span className="k">Jurisdicciones con generación registrada</span><strong>{view.byYear[a].withRecords} → {view.byYear[b].withRecords} de {view.byYear[b].jurisdictions}</strong><span className="d">{a} → {b}</span></li>
      {la&&lb&&<li><span className="k">Mayor generación del conjunto</span><strong>{la.province===lb.province?`${la.province} en ambos años`:`${la.province} → ${lb.province}`}</strong><span className="d">{format(la.value,'GWh',0)} en {a} · {format(lb.value,'GWh',0)} en {b}</span></li>}
     </ul>
     <div className="cover-chips" role="group" aria-label="Provincias con mayor generación">
      <p>Mayores generaciones en {b}</p>
      {view.leaders.slice(0,5).map(l=><button key={l.id} type="button" aria-pressed={selected===l.id} onClick={()=>setSelected(l.id)}>{l.name}</button>)}
     </div>
     {selected&&<div className="cover-province" role="status" aria-live="polite">
      <h3>{name(selected)}</h3>
      <dl><dt>{a}</dt><dd>{reading(view.rows[a].get(selected))}</dd><dt>{b}</dt><dd>{reading(view.rows[b].get(selected))}</dd></dl>
      <Link to={`/atlas?provincias=${selected}`}>Ver {name(selected)} en el Atlas →</Link>
     </div>}
     <Link className="cover-cta" to="/atlas">Abrir el Atlas completo</Link>
    </div>
   </div>
   <div className="cover-notes" role="note">
    <p><strong>{b} es el último año con cobertura provincial en este módulo: no describe la situación actual.</strong> La cobertura del Atlas termina en 2019.</p>
    <p>Fuente: Secretaría de Energía, generación neta del MEM de las renovables de la Ley 27.191, ubicada según la instalación. No es consumo provincial ni es comparable con la generación bruta de Ember. «Sin registro» no significa cero.</p>
   </div>
   <details className="cover-details">
    <summary>Ver las 24 jurisdicciones en una tabla</summary>
    <div className="table-scroll" tabIndex={0} role="region" aria-label="Tabla de generación por jurisdicción">
     <table>
      <caption>Generación del conjunto Ley 27.191 por jurisdicción, en GWh. Ordenada por el ranking de {b}. Las jurisdicciones sin registro no se ordenan. En pantallas estrechas, desplazá la tabla horizontalmente.</caption>
      <thead><tr><th scope="col">Jurisdicción</th><th scope="col">{a}</th><th scope="col">{b}</th><th scope="col">Atlas</th></tr></thead>
      <tbody>{ordered.map(r=><tr key={r.provinceId}>
       <th scope="row">{name(r.provinceId!)}</th>
       <td>{reading(view.rows[a].get(r.provinceId!))}</td><td>{reading(r)}</td>
       <td><Link to={`/atlas?provincias=${r.provinceId}`}>Abrir<span className="sr-only"> {name(r.provinceId!)} en el Atlas</span></Link></td>
      </tr>)}</tbody>
     </table>
    </div>
   </details>
   <p className="cover-source">Fuente: <a href={data.source.url}>{data.source.label}</a> · <a href={data.source.licenseUrl}>CC BY 4.0</a>{geometryUrl&&<> · Cartografía: <a href={geometryUrl.url}>Georef/IGN</a>. Vista resumida: no incluye los recuadros de Antártida e Islas del Atlántico Sur.</>}</p>
  </div>
 </section>;
}
