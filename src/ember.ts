import type { Dataset, ModuleId, Source, Datum } from './types';

export interface Provenance { fuente_id:string; registro_id:string }
export interface EmberRecord { anio:number; estado_dato:string; procedencia:Provenance }
export interface EmberEnergy extends EmberRecord { technologyId:string; clasificacion_ember:string; generacion_gwh:number; unidad_generacion:'GWh'; participacion_pct:number; unidad_participacion:'%'; denominador_gwh:number }
export interface EmberTotal extends EmberRecord { generacion_gwh:number; unidad_generacion:'GWh'; participacion_pct:number; unidad_participacion:'%' }
export interface EmberPower extends EmberRecord { technologyId:string; clasificacion_ember:string; potencia_instalada_mw:number; unidad_potencia:'MW'; estado_temporal_stock:string }
export interface EmberClimate extends EmberRecord { emisiones_ciclo_vida_mtco2e:number; unidad_emisiones:'MtCO2e'; intensidad_estimada_gco2e_kwh:number; unidad_intensidad:'gCO2e/kWh'; denominador_generacion_gwh:number; unidad_denominador:'GWh'; cobertura_id:string; metodologia_id:string; estado_generacion:string }
export interface EmberTaxon { technologyId:string; etiqueta:string; fuente_ember:string; clasificacion_ember:string; es_renovable_ember:boolean; es_clean_ember:boolean; nota:string }
interface Envelope { schema_version:string; universo_id:string; dataset_id:string; cobertura:{pais_id:string;granularidad:string;anios:number[]} }
export interface EmberMetadata {
 schema_version:string; universo_id:string; taxonomia:EmberTaxon[]; estados:Record<string,string>;
 fuentes:Record<string,{editor:string;dataset:string;pagina_oficial:string;licencia:string;licencia_url:string;atribucion:string;reserva_derechos:string;snapshot:{sha256:string;last_modified:string};proveedores_documentados:Record<string,string[]>;proveedor_por_registro:string}>;
 metodologias:Record<string,{titulo:string;pdf:{original_url:string;sha256:string};alcance:string;gases:string;factores:string;limitaciones:string[];denominador_intensidad:string}>;
 coberturas:Record<string,{pais_id:string;granularidad:string;anios:number[];excluye:string[]}>;
 dominios_datos:{A_total_generacion_gwh:{maximo_publicado:number};por_tecnologia:Record<string,{generacion_maxima_publicada_gwh:number;potencia_maxima_publicada_mw:number}>;C_emisiones_mtco2e:{maximo_publicado:number};C_intensidad_gco2e_kwh:{maximo_publicado:number}};
 trazabilidad_registros:Record<string,{fila_csv:number;source_key:{Area:string;'ISO 3 code':string;Year:number;'Electricity source':string}}>;
 incidencias:{porcentajes_emisiones:unknown[];tratamiento:string;incertidumbres:{id:string;descripcion:string}[]};
 datasets:Record<string,{definicion:string;columnas_fuente:Record<string,string>;transformaciones:Record<string,string>}>;
 compatibilidad_ley27191:string;
}
export interface EmberBundle {
 matrix:Envelope & {tecnologias:EmberEnergy[];agregados:(EmberTotal & {aggregateId:string;apilable_con_tecnologias:false;denominador_gwh:number})[];totales:EmberTotal[]};
 power:Envelope & {tecnologias:EmberPower[];agregados:(Omit<EmberPower,'technologyId'|'clasificacion_ember'> & {aggregateId:string;apilable_con_tecnologias:false})[];totales:Omit<EmberPower,'technologyId'|'clasificacion_ember'>[]};
 climate:Envelope & {serie:EmberClimate[]}; metadata:EmberMetadata;
}
export const emberColors:Record<string,string>={'ember:coal':'#404040','ember:gas':'#626262','ember:other_fossil':'#858585','ember:hydro':'#0072B2','ember:nuclear':'#CC79A7','ember:solar':'#E69F00','ember:wind':'#009E73','ember:bioenergy':'#D55E00'};
export const emberIndicators:Record<string,{label:string;unit:string;field:'intensidad_estimada_gco2e_kwh'|'emisiones_ciclo_vida_mtco2e';domain:'C_intensidad_gco2e_kwh'|'C_emisiones_mtco2e'}>={
 ember_intensity:{label:'Intensidad media estimada de ciclo de vida',unit:'gCO₂e/kWh',field:'intensidad_estimada_gco2e_kwh',domain:'C_intensidad_gco2e_kwh'},
 ember_emissions:{label:'Emisiones estimadas de ciclo de vida',unit:'Mt CO₂e',field:'emisiones_ciclo_vida_mtco2e',domain:'C_emisiones_mtco2e'},
};
const schema='ember-r1/1.0.0';
const fail=():never=>{throw new Error('Paquete Ember incompatible: revisar esquema, unidades, cobertura o procedencia.');};
const obj=(x:unknown):Record<string,any>=>{if(!x||typeof x!=='object'||Array.isArray(x))fail();return x as Record<string,any>;};
const arr=(x:unknown):any[]=>{if(!Array.isArray(x))fail();return x as any[];};
const positive=(x:unknown):number=>{if(typeof x!=='number'||!Number.isFinite(x)||x<0)fail();return x as number;};
const text=(x:unknown):string=>{if(typeof x!=='string'||!x.length)fail();return x as string;};
const url=(x:unknown)=>{const v=text(x);if(!/^https?:\/\//.test(v))fail();return v;};
const years=Array.from({length:11},(_,i)=>2015+i);
const assertUnique=(rows:any[],field?:string)=>{const seen=new Set<string>();for(const r of rows){const k=`${r.anio}:${field?text(r[field]):'total'}`;if(seen.has(k))fail();seen.add(k);}};
export function parseEmberBundle(matrix:unknown,power:unknown,climate:unknown,metadata:unknown):EmberBundle {
 const a=obj(matrix),b=obj(power),c=obj(climate),m=obj(metadata);
 if(m.schema_version!==schema)fail();if(m.universo_id!=='ember:ARG:annual_gross_generation:b2ac49fa')fail();
 const catalog=arr(m.taxonomia);if(catalog.length!==8||new Set(catalog.map(t=>t.technologyId)).size!==8)fail();
 for(const t of catalog){text(t.technologyId);text(t.etiqueta);text(t.nota);if(!Object.hasOwn(emberColors,t.technologyId)||!['fosil','renovable','nuclear'].includes(t.clasificacion_ember))fail();}
 const states=obj(m.estados),registry=obj(m.trazabilidad_registros),sources=obj(m.fuentes),methods=obj(m.metodologias),domains=obj(m.dominios_datos);
 if(Object.keys(sources).length!==1||!sources.ember_yearly_2026_10_06_b2ac49fa)fail();
 for(const s of Object.values(sources)){const x=obj(s);if(x.licencia!=='CC-BY-4.0'||x.snapshot?.sha256!=='b2ac49fa9b27035fedda3c6afb85917bf136de9253bfcbaf09c3410904ec7cd1')fail();url(x.pagina_oficial);url(x.licencia_url);text(x.atribucion);text(x.reserva_derechos);}
 for(const method of Object.values(methods)){const x=obj(method);url(obj(x.pdf).original_url);text(x.titulo);text(x.alcance);arr(x.limitaciones).forEach(text);}
 const ids=['A_matriz_nacional','B_potencia_nacional','C_huella_climatica'];
 [a,b,c].forEach((d,i)=>{const cov=obj(d.cobertura);if(d.schema_version!==schema||d.universo_id!==m.universo_id||d.dataset_id!==ids[i]||cov.pais_id!=='ARG'||cov.granularidad!=='nacional_anual'||JSON.stringify(cov.anios)!==JSON.stringify(years))fail();obj(obj(m.datasets)[ids[i]]);});
 const record=(r:any)=>{if(!years.includes(r.anio)||!Number.isInteger(r.anio))fail();text(states[r.estado_dato]);const p=obj(r.procedencia),origin=obj(registry[text(p.registro_id)]);if(!sources[text(p.fuente_id)]||origin.source_key?.Year!==r.anio||origin.source_key?.['ISO 3 code']!=='ARG'||origin.source_key?.Area!=='Argentina')fail();positive(origin.fila_csv);};
 const published=(r:any)=>{record(r);if(r.estado_dato!==(r.anio===2025?'publicado_2025_revision_no_identificada':'publicado_sin_estado_individual'))fail();};
 const energy=(r:any)=>{published(r);positive(r.generacion_gwh);if(r.unidad_generacion!=='GWh'||r.unidad_participacion!=='%'||positive(r.participacion_pct)>100)fail();};
 const capacity=(r:any)=>{published(r);positive(r.potencia_instalada_mw);if(r.unidad_potencia!=='MW'||r.estado_temporal_stock!=='periodo_anual_sin_fecha_exacta')fail();};
 for(const [d,check] of [[a,energy],[b,capacity]] as const){
  const tech=arr(d.tecnologias),totals=arr(d.totales),groups=arr(d.agregados);assertUnique(tech,'technologyId');assertUnique(totals);assertUnique(groups,'aggregateId');
  for(const row of tech){check(row);const t=catalog.find(t=>t.technologyId===row.technologyId);if(!t||t.clasificacion_ember!==row.clasificacion_ember||registry[row.procedencia.registro_id].source_key['Electricity source']!==t.fuente_ember)fail();}
  for(const row of groups){check(row);if(row.apilable_con_tecnologias!==false||!row.aggregateId.startsWith('ember:agg:'))fail();}
  totals.forEach(r=>{check(r);if(registry[r.procedencia.registro_id].source_key['Electricity source']!=='Total generation')fail();});
  if(totals.length!==11)fail();
  for(const y of years){if(!totals.some(r=>r.anio===y))fail();if(d===a&&tech.filter(r=>r.anio===y).length!==8)fail();}
 }
 for(const row of [...a.tecnologias,...a.agregados]){if(row.denominador_gwh!==a.totales.find((r:any)=>r.anio===row.anio)?.generacion_gwh)fail();}
 for(const r of arr(c.serie)){record(r);positive(r.emisiones_ciclo_vida_mtco2e);positive(r.intensidad_estimada_gco2e_kwh);if(r.unidad_emisiones!=='MtCO2e'||r.unidad_intensidad!=='gCO2e/kWh'||r.unidad_denominador!=='GWh'||r.estado_dato!=='estimacion_modelada_ciclo_de_vida'||!methods[r.metodologia_id]||!obj(m.coberturas)[r.cobertura_id]||r.denominador_generacion_gwh!==a.totales.find((t:any)=>t.anio===r.anio)?.generacion_gwh||r.estado_generacion!==(r.anio===2025?'publicado_2025_revision_no_identificada':'publicado_sin_estado_individual'))fail();}
 assertUnique(c.serie);if(c.serie.length!==11||years.some(y=>!c.serie.some((r:any)=>r.anio===y)))fail();
 const byTech=obj(domains.por_tecnologia);for(const r of a.tecnologias){if(r.generacion_gwh>positive(obj(byTech[r.technologyId]).generacion_maxima_publicada_gwh))fail();}
 for(const r of b.tecnologias){if(r.potencia_instalada_mw>positive(obj(byTech[r.technologyId]).potencia_maxima_publicada_mw))fail();}
 if(a.totales.some((r:any)=>r.generacion_gwh>positive(obj(domains.A_total_generacion_gwh).maximo_publicado)))fail();
 for(const r of c.serie){if(r.emisiones_ciclo_vida_mtco2e>positive(obj(domains.C_emisiones_mtco2e).maximo_publicado)||r.intensidad_estimada_gco2e_kwh>positive(obj(domains.C_intensidad_gco2e_kwh).maximo_publicado))fail();}
 if(arr(obj(m.incidencias).porcentajes_emisiones).length!==7)fail();text(m.compatibilidad_ley27191);
 return {matrix:a,power:b,climate:c,metadata:m} as EmberBundle;
}
export function emberDatum(value:number,state:string,m:EmberMetadata,estimated=false):Datum{return {value,quality:estimated?'estimated':'published',note:m.estados[state]};}
export function adaptEmber(bundle:EmberBundle,module:Exclude<ModuleId,'atlas'>):Dataset {
 const m=bundle.metadata,first=bundle.matrix.totales[0],s=m.fuentes[first.procedencia.fuente_id],method=Object.values(m.metodologias)[0];
 const source:Source={label:`${s.editor} — ${s.dataset}`,url:s.pagina_oficial,coverage:'Argentina · nacional anual · 2015–2025',note:m.datasets[module==='matriz'?'A_matriz_nacional':module==='potencia'?'B_potencia_nacional':'C_huella_climatica'].definicion,license:s.licencia,licenseUrl:s.licencia_url,methodologyUrl:method.pdf.original_url,attribution:s.atribucion};
 const energy=bundle.matrix.tecnologias.map(r=>({...emberDatum(r.generacion_gwh,r.estado_dato,m),year:r.anio,technology:r.technologyId,share:r.participacion_pct,source:s.editor}));
 const capacity=bundle.power.tecnologias.map(r=>{const g=energy.find(g=>g.year===r.anio&&g.technology===r.technologyId);return {year:r.anio,technology:r.technologyId,installed:emberDatum(r.potencia_instalada_mw,r.estado_dato,m),generation:g??{value:null,quality:'missing' as const},factor:{value:null,quality:'not_applicable' as const},method:'ember_nameplate',source:s.editor};});
 const climate=bundle.climate.serie.flatMap(r=>Object.entries(emberIndicators).map(([id,i])=>({...emberDatum(r[i.field],r.estado_dato,m,true),year:r.anio,method:id})));
 return {module,releaseId:'ember-r1-b2ac49fa',energy:module==='clima'?[]:energy,capacity:module==='potencia'?capacity:[],climate:module==='clima'?climate:[],parks:[],source,defaultMethod:module==='clima'?'ember_intensity':undefined,ember:bundle};
}
export const emberLabel=(data:Dataset,id:string)=>data.ember?.metadata.taxonomia.find(t=>t.technologyId===id)?.etiqueta??id;
