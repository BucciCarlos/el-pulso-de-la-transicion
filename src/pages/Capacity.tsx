import {EmberCapacity} from './EmberViews';
import {useState} from 'react';
import type {Dataset,Query,Datum} from '../types';
import {technologies} from '../catalog';
import {delta,describe,format,observed} from '../domain';
import {points} from '../composition';
import {LineChart} from '../components/Charts';
import {Panel} from '../components/Common';
const methods:Record<string,string>={mensual_c1_habilitada:'Potencia habilitada mensual (C1)',mensual_a4_instalada:'Potencia instalada mensual (A4)',estable_dic_prev_dic:'Capacidad estable entre cierres anuales',no_determinable:'Denominador no determinable'};
const percent=(d:Datum):Datum=>({...d,value:d.value===null?null:100*d.value});
function LegacyCapacity({data,query}:{data:Dataset;query:Query}){
  const rows=data.capacity.filter(r=>r.technology===query.technology);
  const window=rows.filter(r=>r.year>=query.start&&r.year<=query.end);
  const label=technologies[query.technology]?.label??query.technology,color=technologies[query.technology]?.color??'#005A70';
  const [park,setPark]=useState('');
  const parks=[...new Map(data.parks.filter(r=>r.technology===query.technology).map(r=>[r.id,r.name])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'es'));
  const parkId=parks.some(p=>p[0]===park)?park:parks[0]?.[0];
  const parkRows=data.parks.filter(r=>r.id===parkId);
  const start=rows.find(r=>r.year===query.start),end=rows.find(r=>r.year===query.end);
  return <>
    <p className="applied-summary">{label} · {query.start}–{query.end}. Una serie describe un stock a diciembre; la otra, un flujo anual. Sus alturas no expresan un cociente.</p>
    <div className="aligned-charts">{(['installed','generation'] as const).map(key=>{const unit=key==='installed'?'MW':'GWh';return <LineChart key={key} title={key==='installed'?'Potencia instalada bruta a diciembre':'Generación neta anual'} unit={unit} max={Math.max(0,...rows.map(r=>observed(r[key])?r[key].value:0))} series={[{label, color,points:points(rows.map(r=>({...r[key],year:r.year})),query.start,query.end)}]}/>;})}</div>
    <Panel title={`Comparación ${query.start}–${query.end}`}><dl><dt>Potencia a diciembre · diferencia</dt><dd>{query.start===query.end?'No corresponde':format(delta(start?.installed,end?.installed).absolute,'MW')}</dd><dt>Generación anual · diferencia</dt><dd>{query.start===query.end?'No corresponde':format(delta(start?.generation,end?.generation).absolute)}</dd></dl><p>No se divide la generación por la potencia de cierre para calcular un factor de carga.</p></Panel>
    <section id="tabla" className="data-table"><h3>Potencia y generación · {label}</h3><div className="table-scroll" tabIndex={0} role="region" aria-label="Tabla de potencia y generación"><table><caption>Unidades separadas; el método identifica el denominador del factor procesado.</caption><thead><tr><th scope="col">Año</th><th scope="col">Instalada a diciembre MW</th><th scope="col">Generación GWh</th><th scope="col">Factor de carga %</th><th scope="col">Método del denominador</th></tr></thead><tbody>{window.map(r=><tr key={r.year}><th scope="row">{r.year}</th><td>{describe(r.installed,'MW')}</td><td>{describe(r.generation)}</td><td>{describe(percent(r.factor),'%')}{r.factor.quality==='anomaly'&&<small> · original: {format(r.factor.value===null?null:r.factor.value*100,'%')}</small>}</td><td>{methods[r.method]??r.method}</td></tr>)}</tbody></table></div></section>
    <p className="small">Los factores de tecnología proceden del artefacto auditado con potencia media. No son eficiencia; combinan disponibilidad, recurso y restricciones de despacho. No determinable y dato anómalo no se representan como cero.</p>
    <section className="park-section"><h3>Factor de carga por parque · eólica y solar</h3>{!parks.length?<p>Esta tecnología no tiene un panel de parques compatible. No se ofrece un filtro provincial.</p>:<><label className="read-year">Parque<select value={parkId} onChange={e=>setPark(e.target.value)}>{parks.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><p>Agregados anuales auditados de C1, 2022–2025. La potencia media habilitada pondera las horas de los meses; el factor anual no es el promedio simple de factores mensuales.</p><LineChart title={parks.find(p=>p[0]===parkId)?.[1]??'Parque'} unit="%" max={100} series={[{label:'Factor de carga anual válido',color,points:points(parkRows.map(r=>({...percent(r.factor),year:r.year})),Math.min(...parkRows.map(r=>r.year)),Math.max(...parkRows.map(r=>r.year)))}]}/><p className="small">La cobertura de parques es independiente del período nacional seleccionado. Parciales y anomalías interrumpen la línea y permanecen en la tabla.</p><div className="table-scroll" tabIndex={0} role="region" aria-label="Tabla del parque"><table><caption>Potencia habilitada media y generación neta del parque. No representa potencia instalada provincial.</caption><thead><tr><th scope="col">Año</th><th scope="col">Habilitada media MW</th><th scope="col">Generación MWh</th><th scope="col">Factor % y estado</th><th scope="col">Fuente</th></tr></thead><tbody>{parkRows.map(r=><tr key={r.year}><th scope="row">{r.year}</th><td>{describe(r.capacity,'MW')}</td><td>{describe(r.generation,'MWh')}{r.generation.quality==='partial'&&<small> · valor parcial: {format(r.generation.value,'MWh')}</small>}</td><td>{describe(percent(r.factor),'%')}{r.factor.quality==='anomaly'&&<small> · original: {format(r.factor.value===null?null:r.factor.value*100,'%')}</small>}</td><td>{r.source}</td></tr>)}</tbody></table></div></>}</section>
  </>;
}

export function Capacity(props:Parameters<typeof LegacyCapacity>[0]){return props.data.ember?<EmberCapacity {...props}/>:<LegacyCapacity {...props}/>;}
