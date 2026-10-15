import {describe,it,expect,vi} from 'vitest';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {fireEvent,render,screen,within} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {parseOpenAtlas,adaptOpenAtlas,openBounds,eligiblePlants,atlasStateLabel} from '../src/atlasOpen';
import {parseGeometry,loadModule,parseManifest} from '../src/data';
import {Atlas} from '../src/pages/Atlas';
import {Method} from '../src/components/Common';
import {validateQuery} from '../src/hooks';
import {defaults,format} from '../src/domain';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const folder=resolve(root,'public/data/atlas-abierto');
const read=(name:string)=>readFileSync(resolve(folder,name));
const json=(name:string)=>JSON.parse(read(name).toString());
const inputs=()=>[json('atlas-abierto-provincial.json'),json('atlas-abierto-centrales.json'),json('atlas-abierto-metadatos.json'),parseGeometry(json('provincias_web.geojson')),parseGeometry(json('provincias_web_insulares_antartida.geojson'),true)] as [any,any,any,any,any];
const bundle=()=>parseOpenAtlas(...inputs());
const data=()=>{const r=inputs(),b=parseOpenAtlas(...r);return adaptOpenAtlas(b,r[3],r[4],{label:'Georef',url:'https://www.argentina.gob.ar/georef',coverage:'2026-10-14',note:'Geometría modificada CC BY 4.0'});};
const q={...defaults('atlas'),start:2015,end:2019};
describe('Atlas abierto: assets reales y contrato',()=>{
 it.each(['provincias_web.geojson','provincias_web_insulares_antartida.geojson'])('un 404 de %s conserva datos, ranking y tabla',async(failed)=>{
  vi.stubGlobal('fetch',vi.fn(async(path:string)=>{if(path.endsWith('/'+failed))return {ok:false};const file=resolve(root,'public',new URL(path,'http://fixture').pathname.slice(1));return {ok:true,json:async()=>JSON.parse(readFileSync(file,'utf8'))};}));
  try{const loaded=await loadModule('atlas',new AbortController().signal);if(!('energy' in loaded))throw new Error('Atlas no disponible');
   expect(loaded.geometry).toBeUndefined();expect(loaded.geometryInsets).toBeUndefined();expect(loaded.geometryMessage).toContain('siguen disponibles');expect(loaded.energy).toHaveLength(1008);
   const original=json('atlas-abierto-provincial.json');expect(loaded.atlasOpen!.provincial).toEqual(original);
   render(<MemoryRouter><Atlas data={loaded} query={q} update={()=>{}} announce={()=>{}} retryMap={()=>{}}/></MemoryRouter>);
   expect(screen.getByRole('button',{name:'Reintentar mapa'})).toBeVisible();expect(document.querySelectorAll('.rank-row')).toHaveLength(8);
   expect(within(screen.getByRole('table',{name:/Generación localizada/})).getAllByRole('row')).toHaveLength(11);expect(screen.getByRole('heading',{name:/Generación nacional del conjunto/})).toBeVisible();
  }finally{vi.unstubAllGlobals();}
 });

 it('conserva todos los hashes y bytes del handoff y Georef',()=>{const integrity=json('integrity.json');for(const [name,entry] of Object.entries<any>(integrity.archivos)){const bytes=read(name);expect(bytes.length).toBe(entry.bytes);expect(createHash('sha256').update(bytes).digest('hex')).toBe(entry.sha256);const source=name.startsWith('atlas-')||name==='ATRIBUCION.md'?resolve(root,'../research/atlas-abierto/handoff',name):resolve(root,'../data/processed',name);/* Los originales existen solo en el árbol de trabajo completo; en el repositorio público basta con integrity.json. */if(!existsSync(source))continue;if(name==='cartografia_procedencia.json'){const original=JSON.parse(readFileSync(source,'utf8')),published=JSON.parse(bytes.toString());expect(published.limitaciones[5]).toContain('métricas diferentes');expect(published.limitaciones).toHaveLength(original.limitaciones.length);published.limitaciones[5]=original.limitaciones[5];expect(published).toEqual(original);}else expect(bytes.equals(readFileSync(source))).toBe(true);}});
 it('valida años, provincias, tecnologías y centrales reales',()=>{const b=bundle();expect(b.provincial.anual).toHaveLength(840);expect(b.provincial.totales).toHaveLength(168);expect(b.provincial.cobertura_nacional).toHaveLength(42);expect(b.plants.centrales_atribuidas).toHaveLength(119);expect(b.plants.centrales_sin_atribuir).toHaveLength(15);});
 it('copia cada cifra, aporte, estado y denominador sin sumar agregados',()=>{const b=bundle(),d=data();expect(d.energy).toHaveLength(1008);for(const raw of [...b.provincial.totales,...b.provincial.anual]){const tech='tecnologia' in raw?raw.tecnologia:'total';const adapted=d.energy.find(r=>r.year===raw.anio&&r.provinceId===raw.provinceId&&r.technology===tech)!;expect(adapted).toMatchObject({value:raw.generacion_gwh,share:raw.aporte_nacional_pct,atlasState:raw.estado_dato,nationalDenominator:raw.denominador_nacional_gwh});if(raw.estado_dato==='sin_registro')expect(adapted).toMatchObject({value:null,quality:'missing'});else expect(adapted.quality).toBe('observed');}});
 it('el total de la serie incluye lo no atribuido, no suma provincias',()=>{const b=bundle(),d=data();for(const r of b.provincial.cobertura_nacional)expect(d.atlasTotals!.find(x=>x.year===r.anio&&x.technology===r.tecnologia)?.value).toBe(r.universo_gwh);expect(b.provincial.cobertura_nacional.some(r=>r.sin_atribuir_gwh>0)).toBe(true);});
 it('distingue el cero San Luis 2016 de ausencia Tierra del Fuego',()=>{const d=data();expect(d.energy.find(r=>r.provinceId==='74'&&r.year===2016&&r.technology==='total')).toMatchObject({value:0,atlasState:'cero_reportado',quality:'observed'});expect(d.energy.filter(r=>r.provinceId==='94').every(r=>r.value===null&&r.quality==='missing')).toBe(true);});
 it('conserva parciales y sus meses sin tratarlos como años completos de tecnología',()=>{const d=data(),partials=d.energy.filter(r=>r.partialYear&&r.technology!=='total');expect(partials.length).toBeGreaterThan(0);for(const r of partials){expect(r.monthsWithRecords).toBeLessThan(12);expect(r.note).toContain('cobertura parcial');expect(atlasStateLabel(r)).toContain('parciales');}});
 it('el total identifica tecnologías con registros parciales sin cambiar su cifra',()=>{const d=data(),r=d.energy.find(r=>r.provinceId==='74'&&r.year===2016&&r.technology==='total')!;expect(r.value).toBe(0);expect(r.partialYear).toBe(true);expect(r.note).toContain('tecnologías con registros parciales');expect(atlasStateLabel(r)).toContain('Cero reportado · registros parciales');});
 it('usa los dominios publicados, no los recalcula al seleccionar',()=>{const d=data();for(const [tech,domain] of Object.entries(d.atlasOpen!.provincial.dominios_fijos))expect(openBounds(d,tech)).toEqual({maxGwh:Math.ceil(domain.V_gwh),upper:domain.U,cuts:domain.cortes_pct});});
 it('conserva valores más precisos que el dominio redondeado sin recortarlos',()=>{const d=data();for(const [id,year,tech,value] of [['06',2018,'biogas',87.495204],['70',2019,'solar',403.44351]] as const){expect(d.energy.find(r=>r.provinceId===id&&r.year===year&&r.technology===tech)?.value).toBe(value);expect(openBounds(d,tech).maxGwh).toBeGreaterThanOrEqual(value);}});
 it('ofrece los 21 pares completos y rechaza 2020–2025',()=>{const d=data();expect(d.atlasOpen!.provincial.pares_antes_ahora.admisibles).toHaveLength(21);for(const [start,end] of d.atlasOpen!.provincial.pares_antes_ahora.admisibles)expect(validateQuery({...q,start,end},d)).toBe('');for(const end of [2020,2021,2025])expect(validateQuery({...q,end},d)).toMatch(/años/);expect(validateQuery({...q,start:2013,end:2013},d)).toBe('');});
 it('mantiene 110 centrales elegibles sin inventar ubicaciones para otras 15',()=>{const d=data(),plants=eligiblePlants(d,'total');expect(plants).toHaveLength(110);expect(plants.every(p=>p.primer_mes<='2019-12'&&p.estado_asignacion==='verificada_poligono')).toBe(true);expect(eligiblePlants(d,'solar').every(p=>p.tecnologia==='solar')).toBe(true);});
 const corruptions:Record<string,(r:any[])=>void>={
  'clave duplicada':r=>r[0].anual.push(r[0].anual[0]),
  'período 2025':r=>r[0].cobertura.anios.push(2025),
  'fila 2020':r=>r[0].anual[0].anio=2020,
  'provincia inventada':r=>r[0].anual[0].provinceId='99',
  'ausencia convertida a cero':r=>r[0].anual[0].generacion_gwh=0,
  'estado desconocido':r=>r[0].anual[0].estado_dato='estimado',
  'unidad MWh':r=>r[2].definiciones.unidad='MWh',
  'porcentaje fuera de rango':r=>r[0].anual.find((x:any)=>x.aporte_nacional_pct!==null).aporte_nacional_pct=101,
  'denominador Ember':r=>r[0].anual[0].denominador_nacional_gwh=153349,
  'cobertura ocultada':r=>r[0].anual[0].cobertura_atribuida_tecnologia_pct=100,
  'parcial ocultado':r=>r[0].anual.find((x:any)=>x.registro_parcial_anio).registro_parcial_anio=false,
  'dominio insuficiente':r=>r[0].dominios_fijos.total.V_gwh=1,
  'cortes cambiados':r=>r[0].dominios_fijos.total.cortes_pct=[1,2,3,4,5],
  'par recomendado no aprobado':r=>r[0].pares_antes_ahora.recomendado=[2015,2025],
  'licencia desconocida':r=>r[2].fuentes[0].licencia='ninguna',
  'central en otra provincia':r=>r[1].centrales_atribuidas[0].provinceId='02',
  'coordenada imposible':r=>r[1].centrales_atribuidas[0].lat=100,
  'ubicación no verificada':r=>r[1].centrales_atribuidas[0].estado_asignacion='discrepancia',
  'recuadro omitido':r=>r[4].features.pop(),
 };
 for(const [name,change] of Object.entries(corruptions))it(`rechaza ${name}`,()=>{const r=inputs();change(r);expect(()=>parseOpenAtlas(...r)).toThrow(/incompatible/);});
 it('carga solo assets abiertos desde el manifiesto único, sin CSV privados',async()=>{const requests:string[]=[];vi.stubGlobal('fetch',vi.fn(async(path:string)=>{requests.push(path);const file=path.endsWith('manifest.json')?resolve(root,'public/data/manifest.json'):resolve(folder,path.split('/').at(-1)!);return {ok:true,json:async()=>JSON.parse(readFileSync(file,'utf8'))};}));try{const loaded=await loadModule('atlas',new AbortController().signal);expect('atlasOpen' in loaded).toBe(true);expect(requests).toHaveLength(6);expect(requests.every(x=>!x.includes('__local-review')&&!x.endsWith('.csv'))).toBe(true);}finally{vi.unstubAllGlobals();}});
 it('manifiesto habilita los cuatro módulos con integración y aprobación registradas',()=>{const m=parseManifest(JSON.parse(readFileSync(resolve(root,'public/data/manifest.json'),'utf8')));for(const id of ['atlas','matriz','potencia','clima'] as const)expect(m.modules[id]).toMatchObject({integrationApproved:true,publicationApproved:true});expect(m.modules.atlas.status).toBe('atlas-open-r1');for(const id of ['matriz','potencia','clima'] as const)expect(m.modules[id].status).toBe('ember-r1');});
});
describe('Atlas abierto: presentación',()=>{
 it('pagina la tabla territorial y conserva valores al cambiar tamaño',()=>{const d=data();render(<MemoryRouter><Atlas data={d} query={q} update={()=>{}} announce={()=>{}}/></MemoryRouter>);const table=screen.getByRole('table',{name:/Generación localizada/});expect(within(table).getAllByRole('row')).toHaveLength(11);expect(screen.getByRole('status')).toHaveTextContent('Página 1 de 3 · 1–10 de 24 registros');fireEvent.click(screen.getByRole('button',{name:'Siguiente'}));expect(screen.getByRole('status')).toHaveTextContent('Página 2 de 3 · 11–20 de 24 registros');const before=table.textContent;fireEvent.change(screen.getByRole('combobox',{name:'Filas por página'}),{target:{value:'25'}});expect(screen.getByRole('status')).toHaveTextContent('Página 1 de 1 · 1–24 de 24 registros');expect(within(table).getAllByRole('row')).toHaveLength(25);expect(table.textContent).not.toEqual(before);expect(table).toHaveTextContent('GWh');});
 it('biogás advierte cobertura y no ofrece ranking ni puestos',()=>{const d=data();render(<MemoryRouter><Atlas data={d} query={{...q,technology:'biogas'}} update={()=>{}} announce={()=>{}}/></MemoryRouter>);expect(screen.getByText('Biogás: cobertura limitada.')).toBeVisible();expect(document.querySelectorAll('.rank-row')).toHaveLength(0);expect(screen.getByRole('table',{name:/Generación localizada/})).toHaveTextContent('No se ofrece ranking');});
 it('fuente y licencia del Atlas no se atribuyen a Ember',()=>{render(<Method source={data().source}/>);expect(screen.getByRole('link',{name:/Secretaría de Energía/})).toHaveAttribute('href',expect.stringContaining('datos.energia.gob.ar'));expect(screen.getByRole('link',{name:'Licencia CC BY 4.0'})).toBeVisible();expect(screen.queryByRole('link',{name:'Metodología de Ember'})).not.toBeInTheDocument();expect(screen.getByText(/no sugiere/)).toBeVisible();});
});
