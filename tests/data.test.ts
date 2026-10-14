import {describe,it,expect} from 'vitest';
import {parseDatum,parseDataset,parseManifest,parseGeometry,safePath,adaptAtlas} from '../src/data';
import {forD3} from '../src/geometry';
import {geoArea} from 'd3-geo';
const source={label:'Fuente de test',url:'https://example.org/source',coverage:'Fixture',note:'Solo en tests'};
const climate={schemaVersion:1,module:'clima',releaseId:'test',climate:[{year:2023,method:'bm',value:.2,quality:'observed'}]};
describe('Contratos y publicación',()=>{
  it.each([{value:-1,quality:'observed'},{value:null,quality:'observed'},{value:0,quality:'missing'},{value:Infinity,quality:'observed'},{value:4,quality:'estimado'}])('rechaza dato inválido %j',value=>expect(()=>parseDatum(value)).toThrow());
  it('preserva cero explícito y anomalía',()=>{expect(parseDatum({value:0,quality:'observed'}).value).toBe(0);expect(parseDatum({value:1.2,quality:'anomaly'}).value).toBe(1.2);});
  it.each(['../data/a.json','data/../a.json','https://example.org/a.json','data//a.json'])('no carga ruta arbitraria %s',p=>expect(()=>safePath(p)).toThrow());
  it('exige aprobación de publicación',()=>{const modules=Object.fromEntries(['atlas','matriz','potencia','clima'].map(m=>[m,{status:'ready',path:'data/test.json',source}]));expect(()=>parseManifest({schemaVersion:1,releaseId:'test',modules})).toThrow(/publicación/);});
  it('rechaza recursos de otra versión',()=>expect(()=>parseDataset(climate,'clima','otra',source)).toThrow(/versión/));
  it('rechaza método climático desconocido',()=>expect(()=>parseDataset({...climate,climate:[{...climate.climate[0],method:'intensidad_inventada'}]},'clima','test',source)).toThrow(/Método/));
  it('rechaza claves duplicadas en clima',()=>expect(()=>parseDataset({...climate,climate:[...climate.climate,...climate.climate]},'clima','test',source)).toThrow(/duplicadas/));
  it('rechaza nuclear territorial y total duplicado en matriz',()=>{for(const [module,technology] of [['atlas','nuclear'],['matriz','total']] as const){expect(()=>parseDataset({schemaVersion:1,module,releaseId:'test',energy:[{year:2015,technology,value:1,quality:'observed',share:1,source:'Fixture',provinceId:module==='atlas'?'06':undefined,province:module==='atlas'?'Provincia':undefined}]},module,'test',source)).toThrow(/universo/);}});
  it('bloquea factor mayor que uno sin estado de anomalía',()=>expect(()=>parseDataset({schemaVersion:1,module:'potencia',releaseId:'test',capacity:[{year:2025,technology:'eolica',installed:{value:1,quality:'observed'},generation:{value:1,quality:'observed'},factor:{value:1.2,quality:'observed'},method:'mensual_c1_habilitada',source:'Fixture'}]},'potencia','test',source)).toThrow(/Factor/));
  it('CSV sin registro conserva null',()=>{const text='anio,provincia_id,provincia,generacion_gwh,total_universo_gwh,participacion_nacional_pct,estado_dato\n2015,02,Test,,,,sin_registro';expect(adaptAtlas(text,'anio,tecnologia,estado_dato')[0]).toMatchObject({value:null,quality:'missing',provinceId:'02'});});
});
describe('Cartografía',()=>{
  const geometry={type:'FeatureCollection',features:[{type:'Feature',properties:{provinceId:'06',name:'Fixture',punto_seleccion:[-60,-30]},geometry:{type:'Polygon',coordinates:[[[-61,-31],[-59,-31],[-59,-29],[-61,-29],[-61,-31]]]}}]};
  it('adapta punto interior y orientación sin tocar el origen',()=>{const parsed=parseGeometry(structuredClone(geometry));const before=JSON.stringify(parsed);expect(geoArea(forD3(parsed).features[0])).toBeLessThan(.01);expect(JSON.stringify(parsed)).toBe(before);expect(parsed.features[0].properties.anchor).toEqual([-60,-30]);});
  it('rechaza IDs repetidos en capa principal',()=>expect(()=>parseGeometry({...geometry,features:[...geometry.features,...geometry.features]})).toThrow());
  it('rechaza coordenadas no finitas',()=>expect(()=>parseGeometry({...geometry,features:[{...geometry.features[0],geometry:{type:'Polygon',coordinates:[[[NaN,0]]]}}]})).toThrow());
});
