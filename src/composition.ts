import type {Datum, Dataset, EnergyRow} from './types';
import {empty, observed} from './domain';
import {technologies} from './catalog';

// CAMMESA's four thermal subcategories form ONE area; legal renewables are
// shown by their components, never summed a second time as another area.
export const thermal = ['ciclo_combinado','turbina_gas','turbovapor','motor_diesel'];
export const matrixOrder = ['termica','hidro_gt50','nuclear','hidro_le50','eolica','solar','biomasa','biogas'];
export const matrixLabels:Record<string,string> = {
  ...Object.fromEntries(Object.entries(technologies).map(([k,v])=>[k,v.label])),
  termica:'Térmica (cuatro tecnologías)',
};
export const matrixColors:Record<string,string> = {
  ...Object.fromEntries(Object.entries(technologies).map(([k,v])=>[k,v.color])),
  termica:'#6B7B80',
};
export const yearRange = (start:number,end:number) => Array.from({length:Math.max(0,end-start+1)},(_,i)=>start+i);
export function nationalComposition(rows:EnergyRow[]) {
  const years=rows.map(r=>r.year);
  if(!years.length)return [];
  return yearRange(Math.min(...years),Math.max(...years)).map(year=>{
    const at=rows.filter(r=>r.year===year);
    const values:Record<string,number|null>={};
    for(const key of matrixOrder){
      const parts=(key==='termica'?thermal:[key]).map(k=>at.find(r=>r.technology===k));
      values[key]=parts.every(observed)?parts.reduce((s,r)=>s+r!.value!,0):null;
    }
    const total=Object.values(values).every(v=>v!==null)?Object.values(values).reduce<number>((s,v)=>s+v!,0):null;
    const shares=Object.fromEntries(matrixOrder.map(k=>[k,total!==null&&total>0?100*values[k]!/total:null]));
    return {year,values,shares,total};
  });
}
export function points(rows:({year:number}&Datum)[],start:number,end:number) {
  return yearRange(start,end).map(year=>({...rows.find(r=>r.year===year)??empty,year}));
}
export function moduleYears(data:Dataset){
  return [...new Set([...data.energy,...data.capacity,...data.climate].map(r=>r.year))].sort((a,b)=>a-b);
}
