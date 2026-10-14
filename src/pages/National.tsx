import {EmberNational} from './EmberViews';
import {useState} from 'react';
import type {Dataset,Query} from '../types';
import {technologies} from '../catalog';
import {describe,format,observed,empty} from '../domain';
import {nationalComposition,matrixOrder,matrixLabels,matrixColors,points} from '../composition';
import {LineChart,StackedChart} from '../components/Charts';

function LegacyNational({data,query,update}:{data:Dataset;query:Query;update:(q:Query)=>void}){
  const composition=nationalComposition(data.energy);
  const window=composition.filter(r=>r.year>=query.start&&r.year<=query.end);
  const [reading,setReading]=useState(query.end);
  const readYear=window.some(r=>r.year===reading)?reading:query.end;
  const at=window.find(r=>r.year===readYear);
  const key=query.measure==='gwh'?'values':'shares';
  const selected=data.energy.filter(r=>r.technology===query.technology);
  const series=points(selected.map(r=>({...r,value:query.measure==='gwh'?r.value:r.share,quality:query.measure==='aporte'&&r.share===null?'missing':r.quality})),query.start,query.end);
  const unit=query.measure==='gwh'?'GWh':'%';
  const title=query.start===query.end?`Composición en ${query.start}`:'Cómo se compone la generación nacional';
  const complete=window.every(r=>r.total!==null&&(query.measure==='gwh'||r.total>0));
  return <>
    <p className="applied-summary">Generación neta nacional · {query.start}–{query.end}. Las importaciones no forman parte del denominador. Las hidráulicas se separan por su pertenencia al régimen Ley 27.191.</p>
    <fieldset className="year-toggle"><legend>Representación</legend>
      <label><input type="radio" name="matrix-view" checked={query.view==='area'} onChange={()=>update({...query,view:'area'})}/>Composición completa</label>
      <label><input type="radio" name="matrix-view" checked={query.view==='linea'} disabled={query.technology==='todas'} onChange={()=>update({...query,view:'linea'})}/>Serie de la tecnología destacada</label>
    </fieldset>
    {query.technology==='todas'&&<p className="small">Para investigar una serie pequeña, destacá una tecnología en la banda de consulta.</p>}
    {!complete&&<p className="state">Hay años sin un total completo o con denominador cero. Esos años no se apilan ni se convierten a porcentajes.</p>}
    {query.view==='linea'&&query.technology!=='todas'?<LineChart title={technologies[query.technology]?.label??query.technology} unit={unit} max={query.measure==='aporte'?100:Math.max(0,...selected.filter(observed).map(r=>r.value!))} series={[{label:technologies[query.technology]?.label??query.technology,color:technologies[query.technology]?.color??'#005A70',points:series}]}/>:<>
      <StackedChart title={title} unit={unit} max={query.measure==='aporte'?100:Math.max(0,...composition.map(r=>r.total??0))} rows={window.map(r=>({year:r.year,values:r[key]}))} keys={matrixOrder} labels={matrixLabels} colors={matrixColors} highlight={thermalHighlight(query.technology)} onYear={setReading}/>
      <label className="read-year">Consultar año<select value={readYear} onChange={e=>setReading(Number(e.target.value))}>{window.map(r=><option key={r.year}>{r.year}</option>)}</select></label>
      <section className="point-reading" aria-label={`Lectura de ${readYear}`}><p>Total {readYear}: <strong>{format(at?.total??null)}</strong></p>{matrixOrder.map(k=><p key={k}>{matrixLabels[k]}: <strong>{format(at?.[key][k]??null,unit)}</strong></p>)}</section>
    </>}
    <section id="tabla" className="data-table"><h3>Datos nacionales · {query.start}–{query.end}</h3><div className="table-scroll" tabIndex={0} role="region" aria-label="Tabla nacional desplazable"><table><caption>Detalle de las once tecnologías originales. La composición agrupa cuatro categorías térmicas sin duplicar generación.</caption><thead><tr><th scope="col">Año</th><th scope="col">Tecnología</th><th scope="col">Generación GWh</th><th scope="col">Participación %</th><th scope="col">Total nacional GWh</th><th scope="col">Fuente</th></tr></thead><tbody>{window.flatMap(c=>Object.keys(technologies).filter(t=>t!=='total').map(t=>{const r=data.energy.find(r=>r.year===c.year&&r.technology===t);return <tr key={`${c.year}-${t}`}><th scope="row">{c.year}</th><td>{technologies[t].label}</td><td>{describe(r)}</td><td>{observed(r)&&c.total!==null&&c.total>0?format(100*r.value/c.total,'%'):describe(empty,'%')}</td><td>{format(c.total)}</td><td>{r?.source??'Sin información'}</td></tr>;}))}</tbody></table></div></section>
    <p className="small">Térmica: ciclo combinado, turbina de gas, turbovapor y motor diésel. Las categorías pequeñas permanecen en la leyenda y en la tabla; destacar una no cambia el universo ni reordena el área.</p>
  </>;
}
function thermalHighlight(t:string){return ['ciclo_combinado','turbina_gas','turbovapor','motor_diesel'].includes(t)?'termica':t;}

export function National(props:Parameters<typeof LegacyNational>[0]){return props.data.ember?<EmberNational {...props}/>:<LegacyNational {...props}/>;}
