import {describe,it,expect} from 'vitest';
import {delta,toggleProvince,scaleBounds,ranked,defaults,decodeQuery,encodeQuery,format} from '../src/domain';
import {nationalComposition,points} from '../src/composition';
import {order} from '../src/catalog';
import type {EnergyRow,Datum} from '../src/types';
const yes=(value:number):Datum=>({value,quality:'observed'});
const row=(value:number|null,provinceId='06',year=2015):EnergyRow=>({value,quality:value===null?'missing':'observed',provinceId,province:provinceId,year,technology:'total',share:value===null?null:value,source:'Fixture solo de test'});
describe('Comparaciones científicas',()=>{
  it('compara extremos no redondeados',()=>expect(delta(yes(2),yes(3))).toEqual({absolute:1,relative:50,reason:''}));
  it('no divide por base cero',()=>expect(delta(yes(0),yes(0))).toMatchObject({absolute:0,relative:null,reason:'No calculable: base cero'}));
  it.each(['missing','partial','not_applicable','anomaly'] as const)('no infiere crecimiento con %s',quality=>expect(delta({value:quality==='missing'||quality==='not_applicable'?null:4,quality},yes(5)).absolute).toBeNull());
  it('admite una caída',()=>expect(delta(yes(5),yes(2)).relative).toBe(-60));
  it('no oculta valores pequeños al redondear',()=>expect(format(.001)).toBe('<0,01 GWh'));
});
describe('Selección, escala y ranking',()=>{
  it('rechaza tercera provincia sin reemplazar las elegidas',()=>expect(toggleProvince(['06','14'],'26')).toMatchObject({ids:['06','14']}));
  it('deshace selección',()=>expect(toggleProvince(['06','14'],'06').ids).toEqual(['14']));
  it('el dominio incluye años no visibles',()=>expect(scaleBounds([row(3),row(24,'14',2025)],'total')).toMatchObject({maxGwh:24,upper:50,cuts:[10,20,30,40,50]}));
  it('empata por precisión original, incluye ceros y separa faltantes',()=>expect(ranked([row(5,'06'),row(5,'14'),row(0,'26'),row(null,'02')]).map(r=>r.rank)).toEqual([1,1,3]));
  it('round-trip conserva IDs con ceros iniciales',()=>{const q={...defaults('atlas'),provinces:['02','06']};expect(decodeQuery(encodeQuery(q,'v1'),defaults('atlas'))).toEqual(q);});
  it.each(['provincias=02,06,14','inicial=20xx','medida=consumo','visible=cortina'])('rechaza enlace %s',text=>expect(()=>decodeQuery(new URLSearchParams(text),defaults('atlas'))).toThrow());
});
describe('Composición nacional y huecos',()=>{
  const energy=order.map(technology=>({...row(1),technology,provinceId:undefined,province:undefined}));
  it('agrupa térmica e incluye nuclear e hidráulicas sin duplicar renovables',()=>{const c=nationalComposition(energy)[0];expect(c.total).toBe(11);expect(c.values.termica).toBe(4);expect(c.values.nuclear).toBe(1);expect(c.values.hidro_gt50).toBe(1);expect(Object.values(c.shares).reduce<number>((s,v)=>s+v!,0)).toBeCloseTo(100);});
  it('una categoría faltante invalida el denominador porcentual',()=>{const c=nationalComposition(energy.filter(r=>r.technology!=='nuclear'))[0];expect(c.total).toBeNull();expect(c.shares.eolica).toBeNull();});
  it('un año ausente interrumpe segmentos',()=>expect(points([{year:2015,...yes(1)},{year:2017,...yes(2)}],2015,2017)[1]).toEqual({year:2016,value:null,quality:'missing'}));
  it('total cero no habilita porcentajes',()=>expect(nationalComposition(energy.map(r=>({...r,value:0})))[0].shares.nuclear).toBeNull());
});
