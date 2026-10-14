import type {EmberBundle} from '../ember';
import {openBounds} from '../atlasOpen';
import type {Dataset,EnergyRow} from '../types';

// Todo valor que muestra la portada sale de estos adaptadores: copian cifras publicadas
// de los datasets ya validados y solo calculan diferencias simples entre años publicados.

/** De abajo hacia arriba en el apilamiento. Las categorías Ember agregadas nunca se apilan. */
export const stackOrder=['ember:gas','ember:coal','ember:other_fossil','ember:nuclear','ember:hydro','ember:bioenergy','ember:solar','ember:wind'] as const;
export type TechId=typeof stackOrder[number];

export interface NationalYear {year:number;totalGwh:number;state:string;values:Record<string,{gwh:number;share:number}>}
export interface Change {from:number;to:number}
export interface NationalView {
 years:number[];rows:NationalYear[];labels:Record<string,string>;notes:Record<string,string>;
 baseYear:number;lastYear:number;maxGwh:number;
 windSolar:Change;fossil:Change;total:Change;
 revisionYears:number[];revisionText:string;
}
const REVISED='publicado_2025_revision_no_identificada';

export function deriveNational(bundle:EmberBundle):NationalView {
 const {matrix,metadata}=bundle;
 const years=[...matrix.cobertura.anios];
 const labels=Object.fromEntries(metadata.taxonomia.map(t=>[t.technologyId,t.etiqueta.split(' (')[0]]));
 const notes=Object.fromEntries(metadata.taxonomia.map(t=>[t.technologyId,t.nota]));
 const rows=years.map(year=>{
  const total=matrix.totales.find(r=>r.anio===year);
  if(!total)throw new Error('Falta el total nacional de un año.');
  const values:NationalYear['values']={};
  for(const id of stackOrder){
   const r=matrix.tecnologias.find(r=>r.anio===year&&r.technologyId===id);
   if(!r)throw new Error('Falta una tecnología en el paquete Ember.');
   values[id]={gwh:r.generacion_gwh,share:r.participacion_pct};
  }
  return {year,totalGwh:total.generacion_gwh,state:total.estado_dato,values};
 });
 const baseYear=years[0],lastYear=years.at(-1)!;
 const aggregate=(id:string,year:number)=>{
  const r=matrix.agregados.find(r=>r.anio===year&&r.aggregateId===id);
  if(!r)throw new Error('Falta un agregado publicado por Ember.');
  return r.participacion_pct;
 };
 const change=(id:string):Change=>({from:aggregate(id,baseYear),to:aggregate(id,lastYear)});
 const totalAt=(year:number)=>rows.find(r=>r.year===year)!.totalGwh;
 const revisionYears=rows.filter(r=>r.state===REVISED).map(r=>r.year);
 return {
  years,rows,labels,notes,baseYear,lastYear,
  maxGwh:metadata.dominios_datos.A_total_generacion_gwh.maximo_publicado,
  windSolar:change('ember:agg:wind_solar'),fossil:change('ember:agg:fossil'),
  total:{from:totalAt(baseYear),to:totalAt(lastYear)},
  revisionYears,revisionText:metadata.estados[REVISED],
 };
}

export interface ClimateYear {year:number;intensity:number;emissions:number;state:string;generationState:string}
export interface ClimateView {rows:ClimateYear[];maxIntensity:number;revisionYears:number[];methodology:{title:string;scope:string;limits:string[]}}
export function deriveClimate(bundle:EmberBundle):ClimateView {
 const m=bundle.metadata;
 const rows=bundle.climate.serie.map(r=>({year:r.anio,intensity:r.intensidad_estimada_gco2e_kwh,emissions:r.emisiones_ciclo_vida_mtco2e,state:r.estado_dato,generationState:r.estado_generacion}));
 const method=m.metodologias.ember_lifecycle_v1_6;
 return {
  rows,maxIntensity:m.dominios_datos.C_intensidad_gco2e_kwh.maximo_publicado,
  revisionYears:rows.filter(r=>r.generationState===REVISED).map(r=>r.year),
  methodology:{title:method.titulo,scope:method.alcance,limits:method.limitaciones},
 };
}

export interface TerritoryYear {year:number;universeGwh:number;withRecords:number;jurisdictions:number}
export interface TerritoryView {
 pair:[number,number];maxGwh:number;
 byYear:Record<number,TerritoryYear>;
 rows:Record<number,Map<string,EnergyRow>>;
 names:Map<string,string>;
 /** Orden del ranking validado entregado por la Secretaría para el año final de la comparación. */
 leaders:{id:string;name:string}[];
}
export function deriveTerritory(data:Dataset):TerritoryView {
 const atlas=data.atlasOpen;
 if(!atlas)throw new Error('El Atlas abierto no está disponible.');
 const [a,b]=atlas.provincial.pares_antes_ahora.recomendado;
 const totals=data.energy.filter(r=>r.technology==='total');
 const names=new Map(atlas.provincial.provincias.map(p=>[p.provinceId,p.nombre]));
 const rows:TerritoryView['rows']={};
 const byYear:TerritoryView['byYear']={};
 for(const year of [a,b]){
  const list=totals.filter(r=>r.year===year);
  rows[year]=new Map(list.map(r=>[r.provinceId!,r]));
  const universe=data.atlasTotals?.find(r=>r.technology==='total'&&r.year===year);
  if(!universe||universe.value===null)throw new Error('Falta el total nacional del conjunto.');
  byYear[year]={year,universeGwh:universe.value,withRecords:list.filter(r=>r.atlasState!=='sin_registro').length,jurisdictions:list.length};
 }
 const leaders=totals.filter(r=>r.year===b&&r.validatedRank!=null).sort((x,y)=>x.validatedRank!-y.validatedRank!).map(r=>({id:r.provinceId!,name:r.province!}));
 return {pair:[a,b],maxGwh:openBounds(data,'total').maxGwh,byYear,rows,names,leaders};
}

/** Diferencia con signo explícito, como texto; `unit` conserva la unidad del indicador. */
export function signed(value:number,unit:string,digits=1):string {
 const text=Math.abs(value).toLocaleString('es-AR',{minimumFractionDigits:digits,maximumFractionDigits:digits});
 if(Number(Math.abs(value).toFixed(digits))===0)return `±${text} ${unit}`;
 return `${value>0?'+':'−'}${text} ${unit}`;
}

/** Porcentaje con un decimal fijo; un positivo menor que 0,1 no se redondea a cero. */
export function pct(value:number):string {
 if(value>0&&value<0.05)return '<0,1 %';
 return `${value.toLocaleString('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1})} %`;
}
