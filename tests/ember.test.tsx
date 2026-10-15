import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe,it,expect} from 'vitest';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fireEvent,render,screen,within} from '@testing-library/react';
import {parseEmberBundle,adaptEmber,emberIndicators} from '../src/ember';
import {National} from '../src/pages/National';
import {Capacity} from '../src/pages/Capacity';
import {Climate} from '../src/pages/Climate';
import {Method} from '../src/components/Common';
import {defaults,format,observed,plottable} from '../src/domain';
import {validateQuery} from '../src/hooks';
import {parseManifest,loadModule} from '../src/data';
import {vi} from 'vitest';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const names=['matriz-nacional.json','potencia-nacional.json','huella-climatica.json','fuentes-metadatos.json'];
const read=(name:string)=>readFileSync(resolve(root,'public/data/ember',name));
const resources=()=>names.map(name=>JSON.parse(read(name).toString())) as [any,any,any,any];
const bundle=()=>parseEmberBundle(...resources());
const query=(module:string)=>({...defaults(module),start:2015,end:2025,technology:module==='potencia'?'ember:wind':'todas',method:'ember_intensity'});
describe('Paquete real Ember-R1',()=>{
 it('conserva bytes y hashes de los cuatro originales',()=>{const integrity=JSON.parse(read('integrity.json').toString());for(const name of names){const bytes=read(name);expect(bytes.length).toBe(integrity.files[name].bytes);expect(createHash('sha256').update(bytes).digest('hex')).toBe(integrity.files[name].sha256);const original=resolve(root,'../research/ember/handoff',name);/* Los originales del handoff existen solo en el árbol de trabajo completo; en el repositorio público basta con integrity.json. */if(existsSync(original))expect(bytes.equals(readFileSync(original))).toBe(true);}});
 it('valida los cuatro JSON reales y cobertura completa',()=>{const b=bundle();expect(b.matrix.tecnologias).toHaveLength(88);expect(b.power.tecnologias).toHaveLength(88);expect(b.climate.serie).toHaveLength(11);expect(b.matrix.totales.map(r=>r.anio)).toEqual(Array.from({length:11},(_,i)=>2015+i));});
 it('copia las 88 generaciones y porcentajes sin recálculo ni agregados',()=>{const b=bundle(),data=adaptEmber(b,'matriz');expect(data.energy).toHaveLength(88);for(const r of b.matrix.tecnologias){expect(data.energy.find(x=>x.year===r.anio&&x.technology===r.technologyId)).toMatchObject({value:r.generacion_gwh,share:r.participacion_pct,quality:'published'});}expect(data.energy.every(x=>!x.technology.includes('agg:'))).toBe(true);});
 it('copia potencia y generación del mismo universo sin factores sintéticos',()=>{const b=bundle(),data=adaptEmber(b,'potencia');for(const r of b.power.tecnologias){const adapted=data.capacity.find(x=>x.year===r.anio&&x.technology===r.technologyId)!;expect(adapted.installed.value).toBe(r.potencia_instalada_mw);expect(adapted.generation.value).toBe(b.matrix.tecnologias.find(x=>x.anio===r.anio&&x.technologyId===r.technologyId)!.generacion_gwh);expect(adapted.factor).toEqual({value:null,quality:'not_applicable'});}expect(data.parks).toEqual([]);});
 it('copia ambos indicadores climáticos estimados y no los rotula observados',()=>{const b=bundle(),data=adaptEmber(b,'clima');for(const r of b.climate.serie)for(const [id,i] of Object.entries(emberIndicators)){const adapted=data.climate.find(x=>x.year===r.anio&&x.method===id)!;expect(adapted.value).toBe(r[i.field]);expect(adapted.quality).toBe('estimated');expect(observed(adapted)).toBe(false);expect(plottable(adapted)).toBe(true);}expect(data.energy).toHaveLength(0);expect(data.defaultMethod).toBe('ember_intensity');});
 it('conserva los valores de 2025 y las siete discrepancias',()=>{const b=bundle();expect(b.matrix.totales.at(-1)?.generacion_gwh).toBe(153349);expect(b.climate.serie.at(-1)).toMatchObject({emisiones_ciclo_vida_mtco2e:52.999,intensidad_estimada_gco2e_kwh:345.61,estado_generacion:'publicado_2025_revision_no_identificada'});expect(b.metadata.incidencias.porcentajes_emisiones).toHaveLength(7);});
 const corruptions:Record<string,(r:any[])=>void>={
  duplicados:r=>r[0].tecnologias.push(r[0].tecnologias[0]),
  'años faltantes':r=>r[2].serie.pop(),
  'unidad generación':r=>r[0].tecnologias[0].unidad_generacion='TWh',
  'unidad potencia':r=>r[1].tecnologias[0].unidad_potencia='GW',
  'unidad climática':r=>r[2].serie[0].unidad_emisiones='CO2',
  'porcentaje inválido':r=>r[0].tecnologias[0].participacion_pct=101,
  'valor nulo':r=>r[1].tecnologias[0].potencia_instalada_mw=null,
  'valor negativo':r=>r[0].tecnologias[0].generacion_gwh=-1,
  'universo provincial':r=>r[0].universo_id='provincia',
  'estado observado inventado':r=>r[0].tecnologias[0].estado_dato='observed',
  'revisión 2025 ocultada':r=>r[2].serie.at(-1).estado_generacion='publicado_sin_estado_individual',
  'denominador ajeno':r=>r[2].serie[0].denominador_generacion_gwh=1,
  'procedencia inexistente':r=>r[0].tecnologias[0].procedencia.registro_id='inventado',
  'agregado apilable':r=>r[0].agregados[0].apilable_con_tecnologias=true,
  'licencia desconocida':r=>Object.values<any>(r[3].fuentes)[0].licencia='desconocida',
 };
 for(const [name,change] of Object.entries(corruptions))it(`rechaza ${name}`,()=>{const r=resources();change(r);expect(()=>parseEmberBundle(...r)).toThrow(/incompatible/);});
 it('permite integración y conserva publicación pendiente en el manifiesto',()=>{const m=parseManifest(JSON.parse(readFileSync(resolve(root,'public/data/manifest.json'),'utf8')));expect(m.modules.matriz).toMatchObject({status:'ember-r1',integrationApproved:true,publicationApproved:false});expect(m.modules.atlas).toMatchObject({status:'atlas-open-r1',integrationApproved:true,publicationApproved:false});});
 it('carga Ember sin pedir CSV privados',async()=>{const requests:string[]=[];vi.stubGlobal('fetch',vi.fn(async(path:string)=>{requests.push(path);const file=path.endsWith('manifest.json')?'public/data/manifest.json':`public/data/ember/${path.split('/').at(-1)}`;return {ok:true,json:async()=>JSON.parse(readFileSync(resolve(root,file),'utf8'))};}));try{const data=await loadModule('clima',new AbortController().signal);expect('ember' in data).toBe(true);expect(requests.some(x=>x.includes('__local-review'))).toBe(false);}finally{vi.unstubAllGlobals();}});
 it('rechaza filtros provinciales y años ajenos a Ember',()=>{const data=adaptEmber(bundle(),'clima');expect(validateQuery({...query('clima'),provinces:['06']},data)).toMatch(/provinciales/);expect(validateQuery({...query('clima'),start:2013},data)).toMatch(/años/);});
});
describe('Presentación de valores Ember',()=>{
 it('tabla nacional y lectura mantienen total y porcentajes publicados',()=>{const b=bundle(),data=adaptEmber(b,'matriz');render(<National data={data} query={{...query('matriz'),start:2025,measure:'aporte'}} update={()=>{}}/>);const table=screen.getByRole('table');expect(within(table).getAllByRole('row')).toHaveLength(9);for(const r of b.matrix.tecnologias.filter(r=>r.anio===2025)){expect(table).toHaveTextContent(format(r.participacion_pct,'%',3));expect(table).toHaveTextContent(format(r.generacion_gwh));}expect(screen.getByRole('region',{name:'Lectura de 2025'})).toHaveTextContent('153.349 GWh');});
 it('filtra una o varias tecnologías en tabla y gráfico, y restaura todas',()=>{const data=adaptEmber(bundle(),'matriz');render(<National data={data} query={query('matriz')} update={()=>{}}/>);const table=screen.getByRole('table'),checks=screen.getAllByRole('checkbox');expect(checks).toHaveLength(8);expect(table.querySelectorAll('tbody tr')).toHaveLength(10);expect(screen.getAllByText(/Ember|Térmica|Nuclear/).length).toBeGreaterThan(0);for(const check of checks)fireEvent.click(check);expect(within(screen.getByRole('navigation',{name:'Paginación: Datos nacionales'})).getByRole('status')).toHaveTextContent('0–0 de 0 registros');expect(screen.getByText(/No hay tecnologías seleccionadas/)).toBeVisible();fireEvent.click(checks[0]);fireEvent.click(checks[1]);expect(table.querySelectorAll('tbody tr')).toHaveLength(10);expect(within(screen.getByRole('navigation',{name:'Paginación: Datos nacionales'})).getByRole('status')).toHaveTextContent('1–10 de 22 registros');expect(document.querySelectorAll('.chart-legend span')).toHaveLength(2);fireEvent.change(screen.getByRole('combobox',{name:'Filas por página'}),{target:{value:'25'}});expect(table.querySelectorAll('tbody tr')).toHaveLength(22);expect(within(screen.getByRole('navigation',{name:'Paginación: Datos nacionales'})).getByRole('status')).toHaveTextContent('1–22 de 22 registros');fireEvent.click(screen.getByRole('button',{name:'Mostrar todas'}));expect(document.querySelectorAll('.chart-legend span')).toHaveLength(8);expect(within(screen.getByRole('navigation',{name:'Paginación: Datos nacionales'})).getByRole('status')).toHaveTextContent('1–25 de 88 registros');});
 it('potencia muestra stock anual sin diciembre ni factor calculado',()=>{const data=adaptEmber(bundle(),'potencia');render(<Capacity data={data} query={query('potencia')}/>);expect(screen.getByRole('table')).toHaveTextContent('4.500 MW');expect(screen.getByText(/No se calcula factor de carga/)).toBeVisible();expect(screen.queryByRole('combobox',{name:'Parque'})).not.toBeInTheDocument();});
 for(const id of Object.keys(emberIndicators))it(`clima cambia título, unidad y tabla: ${id}`,()=>{const b=bundle(),data=adaptEmber(b,'clima'),i=emberIndicators[id];render(<Climate data={data} query={{...query('clima'),start:2025,method:id}}/>);expect(screen.getByRole('figure')).toHaveTextContent(`${i.label} · 2025–2025`);expect(screen.getByRole('table')).toHaveTextContent(format(b.climate.serie.at(-1)![i.field],i.unit,3));expect(screen.getByText(/No son emisiones operativas medidas/)).toBeVisible();});
 it('atribución, licencia y metodología tienen enlaces visibles',()=>{render(<Method source={adaptEmber(bundle(),'matriz').source}/>);expect(screen.getByRole('link',{name:'Licencia CC BY 4.0'})).toHaveAttribute('href','https://creativecommons.org/licenses/by/4.0/');expect(screen.getByRole('link',{name:'Metodología de Ember'})).toHaveAttribute('href','https://files.ember-energy.org/public-downloads/ember_electricity_data_methodology.pdf');expect(screen.getByText(/Extracción Argentina 2015–2025/)).toBeVisible();});
});
