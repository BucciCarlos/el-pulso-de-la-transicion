import {useEffect,useRef,useState} from 'react';
import type {LoadState,ModuleId,Query,Dataset} from './types';
import {loadModule} from './data';
import {decodeQuery,defaults,encodeQuery} from './domain';
import {useLocation,useSearchParams} from 'react-router-dom';
export function useDataset(module:ModuleId){const [state,setState]=useState<LoadState>({status:'loading'});const [attempt,retry]=useState(0);useEffect(()=>{const c=new AbortController();setState({status:'loading'});loadModule(module,c.signal).then(result=>{if(!c.signal.aborted)setState('message' in result?{status:'unavailable',message:result.message}:{status:'ready',data:result});}).catch(()=>{if(!c.signal.aborted)setState({status:'error',message:'No se pudieron cargar los datos. Revisá la conexión o reintentá.'});});return()=>c.abort();},[module,attempt]);return {state,retry:()=>retry(x=>x+1)};}
export function validateQuery(q:Query,data:Dataset){if(q.start>q.end)return 'El año inicial debe ser anterior o igual al final.';const years=[...data.energy.map(x=>x.year),...data.capacity.map(x=>x.year),...data.climate.map(x=>x.year)];if(!years.includes(q.start)||!years.includes(q.end))return 'Uno de los años no está disponible. Elegí años válidos.';const techs=data.module==='atlas'?data.energy.map(x=>x.technology):data.module==='potencia'?data.capacity.map(x=>x.technology):data.energy.map(x=>x.technology);if(data.module!=='clima'&&(q.technology==='todas'?data.module!=='matriz':!techs.includes(q.technology)))return 'La tecnología solicitada no está disponible.';if(data.atlasOpen&&q.start!==q.end&&!data.atlasOpen.provincial.pares_antes_ahora.admisibles.some(([a,b])=>a===q.start&&b===q.end))return 'El par de años no pertenece a la cobertura validada 2013–2019.';if(data.module==='atlas'){const ids=new Set(data.energy.map(r=>r.provinceId));if(q.provinces.some(id=>!ids.has(id)))return 'El enlace incluye una provincia desconocida.';}else if(q.provinces.length)return 'Este indicador no admite filtros provinciales.';if(data.ember&&data.module==='clima'&&q.technology!=='todas')return 'El indicador climático nacional no admite filtros tecnológicos.';if(data.module==='clima'&&!data.climate.some(r=>r.method===q.method))return 'El método solicitado no está aprobado.';return '';}
export function useQuery(module:ModuleId,data?:Dataset){
 const [params,setParams]=useSearchParams();const location=useLocation();const [message,setMessage]=useState('');
 const base={...defaults(module),...(module==='atlas'?{start:2015,end:2019}:{}),...(data?.ember?{start:2015,end:2025,technology:module==='potencia'?'ember:wind':'todas',method:module==='clima'?'ember_intensity':''}:{})};
 let parsed=base;let invalid='';
 try{parsed=decodeQuery(params,parsed);if(data&&module==='clima'&&!parsed.method)parsed.method=data.defaultMethod??'';if(data)invalid=validateQuery(parsed,data);if(data&&params.get('v')&&params.get('v')!==data.releaseId)invalid='La versión solicitada ya no está disponible. Restablecé para abrir la actual.';}catch(e){invalid=(e as Error).message;}
 const [draft,setDraft]=useState<Query>(parsed);
 const pendingDraft=useRef<{pathname:string;search:string;draft:Query}|null>(null);
 useEffect(()=>{
  const pending=pendingDraft.current;
  setDraft(pending?.pathname===location.pathname&&pending.search===location.search?pending.draft:parsed);
  pendingDraft.current=null;setMessage('');
 },[location.search,location.pathname,data]);
 const apply=(q:Query,preserveDraft=false)=>{
  const error=data?validateQuery(q,data):'Los datos todavía no están disponibles.';
  if(error){setMessage(error);return false;}
  // Immediate controls update the applied view, without applying draft filters.
  const nextDraft=preserveDraft?{...draft,visible:q.visible,provinces:q.provinces,view:q.view}:q;
  const nextParams=encodeQuery(q,data?.releaseId),search=`?${nextParams.toString()}`;
  pendingDraft.current=search===location.search?null:{pathname:location.pathname,search,draft:nextDraft};
  setDraft(nextDraft);setMessage('Consulta actualizada.');setParams(nextParams);return true;
 };
 const dirty=JSON.stringify(draft)!==JSON.stringify(parsed);
 return {query:parsed,draft,setDraft,apply:(q:Query)=>apply(q),updateApplied:(q:Query)=>apply(q,true),invalid,
  message:dirty&&(!message||message==='Consulta actualizada.')?'Hay cambios sin aplicar. La vista y la selección usan los filtros de la consulta aplicada.':message,
  setMessage,reset:()=>{pendingDraft.current=null;setParams({});setDraft(base);setMessage('Consulta restablecida.');},dirty};
}
