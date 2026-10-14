export const technologies: Record<string,{label:string;color:string}> = {
 total:{label:'Todas las renovables Ley 27.191',color:'#005A70'},
 ciclo_combinado:{label:'Ciclo combinado',color:'#404040'},turbina_gas:{label:'Turbina a gas',color:'#626262'},turbovapor:{label:'Turbovapor',color:'#858585'},motor_diesel:{label:'Motor diésel',color:'#A8A8A8'},
 hidro_gt50:{label:'Hidráulica >50 MW',color:'#0072B2'},nuclear:{label:'Nuclear',color:'#CC79A7'},hidro_le50:{label:'Hidráulica ≤50 MW',color:'#56B4E9'},eolica:{label:'Eólica',color:'#009E73'},solar:{label:'Solar',color:'#E69F00'},biomasa:{label:'Biomasa',color:'#D55E00'},biogas:{label:'Biogás',color:'#7B4A12'},
};
export const order = ['ciclo_combinado','turbina_gas','turbovapor','motor_diesel','hidro_gt50','nuclear','hidro_le50','eolica','solar','biomasa','biogas'];
export const renewable = ['total','eolica','solar','biomasa','biogas','hidro_le50'];
export const blues = ['#EFF3FF','#BDD7E7','#6BAED6','#3182BD','#08519C'];
export const titles = { atlas:'Atlas territorial',matriz:'Matriz eléctrica nacional',potencia:'Potencia instalada y generación',clima:'Huella climática' };
export const questions = {atlas:'¿Dónde se genera y cómo cambió su distribución?',matriz:'¿Cómo cambió la electricidad que generamos?',potencia:'¿Cómo se relacionan la capacidad instalada y la producción?',clima:'¿Cómo evolucionó la huella climática de la generación?'};
export const climateMethods:Record<string,string>={om_simple:'Margen de operación (OM simple)',om_despacho:'Margen de despacho (OM)',bm:'Margen de construcción (BM)',cm_075_025:'Margen combinado (CM): OM 0,75 / BM 0,25',cm_050_050:'Margen combinado (CM): OM 0,50 / BM 0,50'};
