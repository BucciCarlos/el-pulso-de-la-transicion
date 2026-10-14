import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

export const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const readJson=(path:string)=>JSON.parse(readFileSync(resolve(root,'public/data',path),'utf8'));

/** `fetch` de prueba: sirve los archivos públicos reales por su ruta `data/...`; registra cada pedido. */
export function publicFetch(requests:string[]=[]){
 return async(input:string|URL|Request)=>{
  const url=String(input);requests.push(url);
  const match=url.match(/data\/(.+)$/);
  if(!match)return {ok:false,status:404,json:async()=>({})};
  try{return {ok:true,status:200,json:async()=>JSON.parse(readFileSync(resolve(root,'public/data',match[1]),'utf8'))};}
  catch{return {ok:false,status:404,json:async()=>({})};}
 };
}

/** Todos los números que la portada puede mostrar: valores publicados y diferencias entre ellos. */
export function allowedNumbers():number[]{
 const matrix=readJson('ember/matriz-nacional.json'),climate=readJson('ember/huella-climatica.json');
 const atlas=readJson('atlas-abierto/atlas-abierto-provincial.json');
 const out:number[]=[];
 const years=[2015,2019,2025];
 const rows=[...matrix.tecnologias,...matrix.agregados,...matrix.totales];
 for(const r of rows)out.push(r.generacion_gwh,r.participacion_pct);
 const base=(r:any)=>rows.find((b:any)=>b.anio===2015&&b.technologyId===r.technologyId&&b.aggregateId===r.aggregateId);
 for(const r of matrix.tecnologias){const b=base(r);out.push(r.generacion_gwh-b.generacion_gwh,r.participacion_pct-b.participacion_pct);}
 const t15=matrix.totales.find((r:any)=>r.anio===2015);
 for(const r of matrix.totales)out.push(r.generacion_gwh-t15.generacion_gwh);
 for(const r of climate.serie)out.push(r.intensidad_estimada_gco2e_kwh,r.emisiones_ciclo_vida_mtco2e);
 for(const r of atlas.totales)out.push(r.generacion_gwh??0,r.aporte_nacional_pct??0);
 for(const r of atlas.cobertura_nacional)out.push(r.universo_gwh);
 const max=Math.ceil(atlas.dominios_fijos.total.V_gwh);
 for(const f of [.25,.5,1])out.push(max*f);
 for(const y of [2015,2019]){
  const t=atlas.totales.filter((r:any)=>r.anio===y);
  out.push(t.filter((r:any)=>r.estado_dato!=='sin_registro').length,t.length);
 }
 out.push(...years,...Array.from({length:14},(_,i)=>2013+i),27191,100,75,50,25,0);
 out.push(...Array.from({length:6},(_,i)=>i*100),...Array.from({length:17},(_,i)=>i*10000));
 return out;
}

/** Números que aparecen en un texto en formato es-AR (punto de miles, coma decimal). */
export function numberTokens(text:string):{raw:string;value:number;decimals:number}[]{
 return [...text.matchAll(/\d[\d.]*(?:,\d+)?/g)].map(m=>{
  const raw=m[0].replace(/\.$/,'');
  const [int,dec=''] =raw.split(',');
  return {raw,value:Number(int.replace(/\./g,'')+(dec?`.${dec}`:'')),decimals:dec.length};
 });
}

/** Cifras del texto que no corresponden a ningún valor permitido (enteros pequeños: capítulos, conteos, versiones). */
export function visibleText(node:Node):string{
 const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);const parts:string[]=[];
 for(let n=walker.nextNode();n;n=walker.nextNode()){const el=n.parentElement;if(el&&!['SCRIPT','STYLE'].includes(el.tagName))parts.push(n.textContent??'');}
 return parts.join(' ');
}
export function unexplained(text:string,allowed:number[]):string[]{
 text=text.replace(/(CC[- ]BY[- ])?4\.0/g,'').replace(/v1\.6/g,'');
 return numberTokens(text).filter(({value,decimals})=>{
  if(Number.isInteger(value)&&value<=30&&decimals===0)return false;
  const tolerance=0.5*10**-decimals+1e-9;
  return !allowed.some(a=>Math.abs(a-value)<=tolerance||Math.abs(Math.abs(a)-value)<=tolerance);
 }).map(t=>t.raw);
}
