import {geoContains} from 'd3-geo';
import {forD3} from './geometry';
import type {Dataset,EnergyRow,ProvincesGeo,Source} from './types';

export type AtlasState='medido'|'cero_reportado'|'sin_registro';
export interface OpenAnnual {anio:number;provinceId:string;tecnologia:string;generacion_gwh:number|null;estado_dato:AtlasState;meses_con_registro:number;registro_parcial_anio:boolean;n_centrales_max:number;denominador_nacional_gwh:number;aporte_nacional_pct:number|null;cobertura_atribuida_tecnologia_pct:number}
export interface OpenTotal {anio:number;provinceId:string;generacion_gwh:number|null;estado_dato:AtlasState;rank_generacion:number|null;denominador_nacional_gwh:number;aporte_nacional_pct:number|null;gwh_por_tecnologia:Record<string,number|null>;estado_por_tecnologia:Record<string,AtlasState>}
export interface OpenCoverage {anio:number;tecnologia:string;universo_gwh:number;atribuido_gwh:number;sin_atribuir_gwh:number;pct_atribuido:number}
export interface OpenDomain {max_aporte_pct:number;U:number;cortes_pct:number[];V_gwh:number}
interface Envelope {schema_version:string;universo_id:string;dataset_id:string;metadatos_archivo:string}
export interface OpenProvincial extends Envelope {cobertura:{pais_id:string;granularidad:string;anios:number[];provincias:number;tecnologias:string[]};provincias:{provinceId:string;nombre:string}[];anual:OpenAnnual[];totales:OpenTotal[];cobertura_nacional:OpenCoverage[];dominios_fijos:Record<string,OpenDomain>;pares_antes_ahora:{admisibles:[number,number][];recomendado:[number,number]}}
export interface OpenPlant {central:string;nombre:string;tecnologia:string;provinceId:string;lon:number;lat:number;estado_asignacion:'verificada_poligono';primer_mes:string;ultimo_mes:string;gwh_total_periodo:number;fuente_d1:string}
export interface OpenPlants extends Envelope {nota:string;centrales_atribuidas:OpenPlant[];centrales_sin_atribuir:{central:string;tecnologia:string;estado_asignacion:string;primer_mes:string;ultimo_mes:string;gwh_total_periodo:number}[]}
export interface OpenMetadata {schema_version:string;universo_id:string;fecha:string;fuentes:{id:string;titulo:string;editor:string;dataset_url?:string;recurso_url:string;licencia:string;sha256:string;licencia_nivel?:string}[];atribucion_texto:string;no_implica_aval:string;estados:Record<AtlasState,string>;definiciones:{universo:string;unidad:string;generacion:string;aporte_nacional:string};reglas:string;limitaciones:string[];incidencias:{id:string;tipo:string;clave:string;estado:string}[]}
export interface OpenAtlasBundle {provincial:OpenProvincial;plants:OpenPlants;metadata:OpenMetadata}
export const openTechnologies=['eolica','solar','biomasa','biogas','hidro_le50'];
export const openYears=[2013,2014,2015,2016,2017,2018,2019];
const version='atlas-abierto-r1/1.0.0',universe='se-cammesa-a3-d1:renovables-ley27191:2013-2019:r1';
const fail=():never=>{throw new Error('Atlas abierto incompatible: revisar cobertura, estados, unidades, geometría o procedencia.');};
const obj=(v:unknown):Record<string,any>=>{if(!v||typeof v!=='object'||Array.isArray(v))return fail();return v as Record<string,any>;};
const arr=(v:unknown):any[]=>Array.isArray(v)?v:fail();
const text=(v:unknown):string=>typeof v==='string'&&v.length?v:fail();
const num=(v:unknown):number=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:fail();
const pct=(v:unknown):number=>{const n=num(v);return n<=100?n:fail();};
const unique=(rows:any[],key:(r:any)=>string)=>{const seen=new Set<string>();for(const row of rows){const k=key(obj(row));if(seen.has(k))fail();seen.add(k);}};
const stateValue=(state:unknown,value:unknown)=>{if(state==='sin_registro'){if(value!==null)fail();}else if(state==='medido'){if(num(value)<=0)fail();}else if(state==='cero_reportado'){if(value!==0)fail();}else fail();};
export function parseOpenAtlas(provincial:unknown,plants:unknown,metadata:unknown,geometry?:ProvincesGeo,insets?:ProvincesGeo):OpenAtlasBundle{
 const a=obj(provincial),p=obj(plants),m=obj(metadata);
 for(const d of [a,p,m])if(d.schema_version!==version||d.universo_id!==universe)fail();
 if(a.dataset_id!=='A_atlas_abierto_provincial_anual'||p.dataset_id!=='C_atlas_abierto_centrales'||a.metadatos_archivo!=='atlas-abierto-metadatos.json'||p.metadatos_archivo!==a.metadatos_archivo)fail();
 const cov=obj(a.cobertura),provinces=arr(a.provincias),ids=provinces.map(r=>text(r.provinceId));unique(provinces,r=>r.provinceId);
 if(cov.pais_id!=='ARG'||cov.granularidad!=='provincial_anual'||cov.provincias!==24||JSON.stringify(cov.anios)!==JSON.stringify(openYears)||JSON.stringify(cov.tecnologias)!==JSON.stringify(openTechnologies)||ids.length!==24||ids.some(id=>!/^\d{2}$/.test(id)))fail();
 if(!!geometry!==!!insets)fail();
 if(geometry&&insets){
 if(geometry.features.length!==24||geometry.features.some(f=>!ids.includes(f.properties.provinceId)||!f.properties.anchor))fail();
 if(!geometry.features.find(f=>f.properties.provinceId==='94')?.properties.geometria_parcial||insets.features.length!==2||insets.features.some(f=>f.properties.provinceId!=='94')||!['antartida','islas_atlantico_sur'].every(group=>insets.features.some(f=>f.properties.grupo_representacion===group)))fail();
 }
 for(const province of provinces){text(province.nombre);if(geometry&&!geometry.features.some(f=>f.properties.provinceId===province.provinceId))fail();}
 const coverage=arr(a.cobertura_nacional),detail=arr(a.anual),totals=arr(a.totales),techs=[...openTechnologies,'total'];
 unique(coverage,r=>`${r.anio}:${r.tecnologia}`);unique(detail,r=>`${r.anio}:${r.provinceId}:${r.tecnologia}`);unique(totals,r=>`${r.anio}:${r.provinceId}`);
 if(coverage.length!==42||detail.length!==840||totals.length!==168)fail();
 const domains=obj(a.dominios_fijos);
 for(const technology of techs){const d=obj(domains[technology]);num(d.V_gwh);pct(d.max_aporte_pct);if(![1,2,5,10,20,50,100].includes(d.U)||d.max_aporte_pct>d.U||JSON.stringify(d.cortes_pct)!==JSON.stringify([1,2,3,4,5].map(n=>n*d.U/5)))fail();}
 for(const r of coverage){if(!openYears.includes(r.anio)||!techs.includes(r.tecnologia))fail();num(r.universo_gwh);num(r.atribuido_gwh);num(r.sin_atribuir_gwh);pct(r.pct_atribuido);}
 // s08 rounds V_gwh to four decimals; compare at that documented precision.
 // Rendering rounds this fixed domain upward, preserving every original value.
 const check=(r:any,technology:string)=>{if(!openYears.includes(r.anio)||!ids.includes(r.provinceId))fail();stateValue(r.estado_dato,r.generacion_gwh);const d=domains[technology];if(r.generacion_gwh!==null&&Math.round(r.generacion_gwh*10000)/10000>d.V_gwh)fail();const c=coverage.find(c=>c.anio===r.anio&&c.tecnologia===technology);if(!c||r.denominador_nacional_gwh!==c.universo_gwh)fail();if(r.generacion_gwh===null||c.universo_gwh===0){if(r.aporte_nacional_pct!==null)fail();}else if(pct(r.aporte_nacional_pct)>d.U)fail();};
 for(const r of detail){if(!openTechnologies.includes(r.tecnologia))fail();check(r,r.tecnologia);if(!Number.isInteger(r.meses_con_registro)||r.meses_con_registro<0||r.meses_con_registro>12||typeof r.registro_parcial_anio!=='boolean'||r.registro_parcial_anio!==(r.meses_con_registro>0&&r.meses_con_registro<12)||r.cobertura_atribuida_tecnologia_pct!==coverage.find(c=>c.anio===r.anio&&c.tecnologia===r.tecnologia)?.pct_atribuido)fail();if((r.estado_dato==='sin_registro')!==(r.meses_con_registro===0))fail();num(r.n_centrales_max);}
 for(const r of totals){check(r,'total');if(r.estado_dato==='sin_registro'){if(r.rank_generacion!==null)fail();}else if(!Number.isInteger(r.rank_generacion)||r.rank_generacion<1||r.rank_generacion>24)fail();for(const technology of openTechnologies){const raw=detail.find(d=>d.anio===r.anio&&d.provinceId===r.provinceId&&d.tecnologia===technology);if(!raw||r.gwh_por_tecnologia?.[technology]!==raw.generacion_gwh||r.estado_por_tecnologia?.[technology]!==raw.estado_dato)fail();}}
 for(const year of openYears)for(const id of ids){if(!totals.some(r=>r.anio===year&&r.provinceId===id)||openTechnologies.some(t=>!detail.some(r=>r.anio===year&&r.provinceId===id&&r.tecnologia===t)))fail();}
 const pairs=obj(a.pares_antes_ahora),expected=openYears.flatMap((y,i)=>openYears.slice(i+1).map(end=>[y,end]));if(JSON.stringify(pairs.admisibles)!==JSON.stringify(expected)||JSON.stringify(pairs.recomendado)!=='[2015,2019]')fail();
 const sources=arr(m.fuentes);unique(sources,r=>r.id);for(const source of sources){if(!['CC-BY-4.0','CC BY 4.0'].includes(source.licencia)||!/^https?:\/\//.test(text(source.recurso_url))||!/^[a-f0-9]{64}$/.test(text(source.sha256)))fail();}
 if(!['A3','D1','GEOREF'].every(id=>sources.some(s=>s.id===id)))fail();text(m.atribucion_texto);text(m.no_implica_aval);text(obj(m.definiciones).generacion);if(!text(m.definiciones.unidad).startsWith('GWh'))fail();text(m.reglas);arr(m.limitaciones).forEach(text);for(const state of ['medido','cero_reportado','sin_registro'])text(obj(m.estados)[state]);
 const assigned=arr(p.centrales_atribuidas),unassigned=arr(p.centrales_sin_atribuir);unique([...assigned,...unassigned],r=>r.central);if(assigned.length!==119||unassigned.length!==15)fail();
 const renderGeometry=geometry?forD3(geometry):undefined;
 for(const plant of assigned){if(!ids.includes(plant.provinceId)||!openTechnologies.includes(plant.tecnologia)||plant.estado_asignacion!=='verificada_poligono'||typeof plant.lon!=='number'||typeof plant.lat!=='number'||!Number.isFinite(plant.lon)||!Number.isFinite(plant.lat)||Math.abs(plant.lon)>180||Math.abs(plant.lat)>90)fail();if(renderGeometry){const f=renderGeometry.features.find(f=>f.properties.provinceId===plant.provinceId)!;if(!geoContains(f,[plant.lon,plant.lat]))fail();}text(plant.nombre);num(plant.gwh_total_periodo);text(plant.fuente_d1);}
 for(const plant of [...assigned,...unassigned])if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(text(plant.primer_mes))||!/^20\d\d-(0[1-9]|1[0-2])$/.test(text(plant.ultimo_mes))||plant.primer_mes<'2013-01'||plant.ultimo_mes>'2020-02'||plant.primer_mes>plant.ultimo_mes)fail();
 for(const plant of unassigned)if(plant.estado_asignacion!=='sin_vinculo_d1'||plant.lon!==undefined||plant.lat!==undefined||plant.provinceId!==undefined)fail();
 return {provincial:a,plants:p,metadata:m} as OpenAtlasBundle;
}
export function adaptOpenAtlas(bundle:OpenAtlasBundle,geometry:ProvincesGeo|undefined,insets:ProvincesGeo|undefined,geometrySource:Source):Dataset{
 const a=bundle.provincial,m=bundle.metadata,source:Source={label:'Secretaría de Energía — generación histórica y centrales',url:m.fuentes.find(s=>s.id==='A3')!.dataset_url!,coverage:'Argentina · MEM · años completos 2013–2019',note:'Generación por ubicación de las instalaciones del mercado eléctrico mayorista; no representa consumo provincial. El denominador nacional incluye la generación sin atribución provincial.',license:'CC-BY-4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',attribution:m.atribucion_texto+' '+m.no_implica_aval};
 const row=(r:OpenAnnual|OpenTotal,technology:string):EnergyRow=>{const partial='registro_parcial_anio' in r?r.registro_parcial_anio:a.anual.some(x=>x.anio===r.anio&&x.provinceId===r.provinceId&&x.registro_parcial_anio);return {year:r.anio,technology,provinceId:r.provinceId,province:a.provincias.find(p=>p.provinceId===r.provinceId)!.nombre,value:r.generacion_gwh,quality:r.estado_dato==='sin_registro'?'missing':'observed',share:r.aporte_nacional_pct,source:'Secretaría de Energía · A3 + D1',atlasState:r.estado_dato,partialYear:partial,monthsWithRecords:'meses_con_registro' in r?r.meses_con_registro:undefined,nationalDenominator:r.denominador_nacional_gwh,validatedRank:'rank_generacion' in r?r.rank_generacion:undefined,note:m.estados[r.estado_dato]+(partial?('meses_con_registro' in r?` · Registros de ${r.meses_con_registro}/12 meses; cobertura parcial de la provincia-tecnología.`:' · Incluye tecnologías con registros parciales; el total conserva solo la generación registrada.'):'')};};
 const energy=[...a.totales.map(r=>row(r,'total')),...a.anual.map(r=>row(r,r.tecnologia))];
 return {module:'atlas',releaseId:'atlas-abierto-r1-92e2d6ec',energy,atlasTotals:a.cobertura_nacional.map(r=>({year:r.anio,technology:r.tecnologia,value:r.universo_gwh,quality:'observed',share:null,source:'Secretaría de Energía · A3',note:'Universo nacional, incluye generación no atribuida a provincia.'})),capacity:[],parks:[],climate:[],source,geometry,geometryInsets:insets,geometrySource,atlasOpen:bundle};
}
export function openBounds(data:Dataset,technology:string){const d=data.atlasOpen!.provincial.dominios_fijos[technology];return {maxGwh:Math.ceil(d.V_gwh),upper:d.U,cuts:d.cortes_pct};}
export function atlasStateLabel(row:EnergyRow|undefined){if(!row)return 'Sin registro';return row.atlasState==='sin_registro'?'Sin registro (no es cero)':row.atlasState==='cero_reportado'?(row.partialYear?'Cero reportado · registros parciales':'Cero reportado'):row.partialYear?'Medido · registros parciales':'Medido';}
export function eligiblePlants(data:Dataset,technology:string){return data.atlasOpen?.plants.centrales_atribuidas.filter(p=>p.primer_mes<='2019-12'&&p.ultimo_mes>='2013-01'&&(technology==='total'||p.tecnologia===technology))??[];}
