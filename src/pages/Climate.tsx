import {EmberClimateView} from './EmberViews';
import type {Dataset,Query} from '../types';
import {describe,observed} from '../domain';
import {points} from '../composition';
import {LineChart} from '../components/Charts';
import {climateMethods} from '../catalog';
function LegacyClimate({data,query}:{data:Dataset;query:Query}){
  const label=climateMethods[query.method];
  const rows=data.climate.filter(r=>r.method===query.method);
  return <><p className="applied-summary">Ámbito nacional · {query.start}–{query.end} · {label}.</p><p className="climate-note">Factor marginal oficial utilizado en líneas base de proyectos MDL; no es intensidad media observada de la red.</p><LineChart title="Evolución del factor marginal" unit="tCO₂/MWh" max={Math.max(0,...data.climate.filter(observed).map(r=>r.value!))} series={[{label,color:'#005A70',points:points(rows,query.start,query.end)}]}/>{query.method==='bm'&&query.end>=2023&&<p>En BM 2023 cambia el conjunto de unidades considerado. La comparación requiere consultar la metodología oficial; la figura no atribuye una causa.</p>}<section id="tabla" className="data-table"><h3>Factor marginal nacional</h3><div className="table-scroll" tabIndex={0} role="region" aria-label="Tabla climática"><table><caption>{label}; años de cálculo, no fechas de actualización del catálogo.</caption><thead><tr><th scope="col">Año</th><th scope="col">Factor tCO₂/MWh</th><th scope="col">Método</th><th scope="col">Nota</th></tr></thead><tbody>{points(rows,query.start,query.end).map(r=><tr key={r.year}><th scope="row">{r.year}</th><td>{describe(r,'tCO₂/MWh')}</td><td>{label}</td><td>{r.note??'—'}</td></tr>)}</tbody></table></div></section></>;
}

export function Climate(props:Parameters<typeof LegacyClimate>[0]){return props.data.ember?<EmberClimateView {...props}/>:<LegacyClimate {...props}/>;}
