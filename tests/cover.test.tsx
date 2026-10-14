import {describe,it,expect,vi,afterEach} from 'vitest';
import {render,screen,within,fireEvent,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {MemoryRouter} from 'react-router-dom';
import App from '../src/App';
import {parseEmberBundle,adaptEmber} from '../src/ember';
import {parseOpenAtlas,adaptOpenAtlas} from '../src/atlasOpen';
import {parseGeometry} from '../src/data';
import {deriveNational,deriveClimate,deriveTerritory,stackOrder,signed,pct} from '../src/cover/derive';
import {NationalChapter} from '../src/cover/NationalChapter';
import {TerritoryChapter} from '../src/cover/TerritoryChapter';
import {ClimateChapter} from '../src/cover/ClimateChapter';
import {allowedNumbers,publicFetch,readJson,unexplained,visibleText} from './cover-helpers';

const emberBundle=()=>parseEmberBundle(readJson('ember/matriz-nacional.json'),readJson('ember/potencia-nacional.json'),readJson('ember/huella-climatica.json'),readJson('ember/fuentes-metadatos.json'));
const emberData=()=>adaptEmber(emberBundle(),'matriz');
const atlasData=()=>{
 const [annual,plants,meta]=['atlas-abierto-provincial','atlas-abierto-centrales','atlas-abierto-metadatos'].map(n=>readJson(`atlas-abierto/${n}.json`));
 const main=parseGeometry(readJson('atlas-abierto/provincias_web.geojson')),insets=parseGeometry(readJson('atlas-abierto/provincias_web_insulares_antartida.geojson'),true);
 const bundle=parseOpenAtlas(annual,plants,meta,main,insets);
 return adaptOpenAtlas(bundle,main,insets,{label:'Georef',url:'https://www.argentina.gob.ar/georef',coverage:'x',note:'x'});
};
afterEach(()=>vi.unstubAllGlobals());

describe('Portada · derivación desde los datasets validados',()=>{
 it('copia los agregados publicados por Ember, sin recalcularlos',()=>{
  const raw=readJson('ember/matriz-nacional.json'),v=deriveNational(emberBundle());
  const agg=(id:string,y:number)=>raw.agregados.find((r:any)=>r.aggregateId===id&&r.anio===y).participacion_pct;
  expect(v.windSolar).toEqual({from:agg('ember:agg:wind_solar',2015),to:agg('ember:agg:wind_solar',2025)});
  expect(v.fossil).toEqual({from:agg('ember:agg:fossil',2015),to:agg('ember:agg:fossil',2025)});
  expect(v.total).toEqual({from:raw.totales[0].generacion_gwh,to:raw.totales.at(-1).generacion_gwh});
 });
 it('apila solo las ocho tecnologías y nunca categorías agregadas',()=>{
  const v=deriveNational(emberBundle());
  expect(stackOrder).toHaveLength(8);
  for(const r of v.rows){expect(Object.keys(r.values).sort()).toEqual([...stackOrder].sort());expect(Object.keys(r.values).some(k=>k.includes('agg:'))).toBe(false);
   const total=Object.values(r.values).reduce((s,x)=>s+x.share,0);expect(total).toBeGreaterThan(99.9);expect(total).toBeLessThan(100.1);}
  expect(v.revisionYears).toEqual([2025]);
 });
 it('conserva las series climáticas publicadas y la advertencia 2025',()=>{
  const raw=readJson('ember/huella-climatica.json'),v=deriveClimate(emberBundle());
  expect(v.rows.map(r=>[r.year,r.intensity,r.emissions])).toEqual(raw.serie.map((r:any)=>[r.anio,r.intensidad_estimada_gco2e_kwh,r.emisiones_ciclo_vida_mtco2e]));
  expect(v.revisionYears).toEqual([2025]);
 });
 it('toma el contraste territorial del par recomendado 2015–2019 y el ranking validado',()=>{
  const v=deriveTerritory(atlasData());
  expect(v.pair).toEqual([2015,2019]);expect(v.leaders[0].name).toBe('Chubut');
  expect(v.byYear[2015].withRecords).toBe(12);expect(v.byYear[2019].withRecords).toBe(17);expect(v.maxGwh).toBe(2414);
 });
 it('formatea diferencias con signo y no redondea positivos diminutos a cero',()=>{
  expect(signed(11.74,'pp')).toBe('+11,7 pp');expect(signed(-6.04,'pp')).toBe('−6,0 pp');expect(signed(0.01,'pp')).toBe('±0,0 pp');
  expect(pct(0.0103)).toBe('<0,1 %');expect(pct(7)).toBe('7,0 %');
 });
});

describe('Capítulo 1 · El cambio nacional',()=>{
 it('permite recorrer los años y consultar valores exactos en % y GWh',async()=>{
  const user=userEvent.setup();
  render(<MemoryRouter><NationalChapter data={emberData()}/></MemoryRouter>);
  const slider=screen.getByRole('slider',{name:/Año/});
  expect(slider).toHaveAttribute('min','2015');expect(slider).toHaveAttribute('max','2025');expect(slider).toHaveValue('2025');
  expect(slider).toHaveAttribute('aria-valuetext',expect.stringContaining('revisión no identificada'));
  const readout=screen.getByRole('complementary',{name:'Lectura del año 2025'});
  expect(within(readout).getByRole('button',{name:/Eólica.*12,2 %/})).toBeInTheDocument();
  fireEvent.change(slider,{target:{value:'2015'}});
  const r15=screen.getByRole('complementary',{name:'Lectura del año 2015'});
  expect(within(r15).getByRole('button',{name:/Eólica.*0,4 %/})).toBeInTheDocument();
  expect(within(r15).getAllByText(/145\.422 GWh/).length).toBeGreaterThan(0);
  expect(within(r15).queryByText(/revisión no identificada/)).toBeNull();
  await user.click(screen.getByRole('radio',{name:'Generación (GWh)'}));
  const raw=readJson('ember/matriz-nacional.json').tecnologias.find((r:any)=>r.anio===2015&&r.technologyId==='ember:wind').generacion_gwh;
  expect(within(screen.getByRole('complementary',{name:'Lectura del año 2015'})).getByRole('button',{name:new RegExp(`Eólica ${raw.toLocaleString('es-AR')} GWh`)})).toBeInTheDocument();
 });
 it('resalta una fuente con aria-pressed y ofrece la tabla completa',async()=>{
  const user=userEvent.setup();
  render(<MemoryRouter><NationalChapter data={emberData()}/></MemoryRouter>);
  const nuclear=screen.getByRole('button',{name:/^Nuclear/});
  expect(nuclear).toHaveAttribute('aria-pressed','false');await user.click(nuclear);expect(nuclear).toHaveAttribute('aria-pressed','true');
  const table=screen.getByRole('table',{name:/Generación bruta nacional por fuente/});
  expect(within(table).getAllByRole('row')).toHaveLength(10);
  expect(within(table).getAllByRole('columnheader')).toHaveLength(12);
 });
 it('mantiene visibles la advertencia de 2025 y la distinción entre total, renovable y nuclear',()=>{
  render(<MemoryRouter><NationalChapter data={emberData()}/></MemoryRouter>);
  expect(screen.getByText(/2025: dato publicado por Ember, con revisión no identificada/)).toBeVisible();
  expect(screen.getByText(/la nuclear no es renovable/)).toBeVisible();
  expect(screen.getByText(/no equivale a la de la Ley 27\.191/)).toBeVisible();
  expect(screen.getByText('Generación bruta total',{selector:'.k'})).toBeVisible();
  expect(screen.queryByText(/renovables/i)).toBeNull();
 });
 it('no depende del color: cada fuente tiene nombre y trama en la lectura',()=>{
  const {container}=render(<MemoryRouter><NationalChapter data={emberData()}/></MemoryRouter>);
  expect(container.querySelectorAll('.cover-techs li')).toHaveLength(8);
  expect(container.querySelectorAll('pattern').length).toBeGreaterThanOrEqual(7);
  expect(container.querySelector('.cover-chart')).toHaveAttribute('role','img');
 });
 it('enlaza a la matriz y a Potencia',()=>{
  render(<MemoryRouter><NationalChapter data={emberData()}/></MemoryRouter>);
  expect(screen.getByRole('link',{name:/Explorar la matriz/})).toHaveAttribute('href','/matriz');
  expect(screen.getByRole('link',{name:/capacidad instalada/})).toHaveAttribute('href','/potencia');
 });
});

describe('Capítulo 2 · El territorio',()=>{
 it('muestra 2013–2019, compara 2015 y 2019 y aclara que 2019 no es el presente',async()=>{
  const user=userEvent.setup();
  const {container}=render(<MemoryRouter><TerritoryChapter data={atlasData()} retry={()=>{}}/></MemoryRouter>);
  expect(screen.getByRole('heading',{name:'Dónde comenzó el despegue renovable'})).toBeInTheDocument();
  expect(screen.getByText('2013–2019')).toBeVisible();
  expect(screen.getByText(/no describe la situación actual/)).toBeVisible();
  expect(screen.getByText(/ni es comparable con la generación bruta de Ember/)).toBeVisible();
  expect(screen.getByText(/«Sin registro» no significa cero/)).toBeVisible();
  expect(container.querySelectorAll('.cover-minimap')).toHaveLength(2);
  expect(screen.getByRole('link',{name:'Abrir el Atlas completo'})).toHaveAttribute('href','/atlas');
  const province=container.querySelector('.cover-province')!;
  expect(province).toHaveTextContent('Chubut');expect(province).toHaveTextContent('680,1 GWh');expect(province).toHaveTextContent('2.413 GWh');
  await user.click(screen.getByRole('button',{name:'Buenos Aires'}));
  expect(container.querySelector('.cover-province')).toHaveTextContent('67,3 GWh');expect(container.querySelector('.cover-province')).toHaveTextContent('1.567,3 GWh');
  expect(screen.getByRole('link',{name:/Ver Buenos Aires en el Atlas/})).toHaveAttribute('href','/atlas?provincias=06');
 });
 it('ofrece una tabla accesible con las 24 jurisdicciones y acceso a cada una',()=>{
  render(<MemoryRouter><TerritoryChapter data={atlasData()} retry={()=>{}}/></MemoryRouter>);
  const table=screen.getByRole('table',{name:/Generación del conjunto Ley 27\.191 por jurisdicción/});
  expect(within(table).getAllByRole('row')).toHaveLength(25);
  const row=within(table).getByRole('rowheader',{name:'Tierra del Fuego'}).closest('tr')!;
  expect(row).toHaveTextContent('Sin registro (no es cero)');expect(row).not.toHaveTextContent(/\b0 GWh/);
  expect(within(row as HTMLElement).getByRole('link')).toHaveAttribute('href','/atlas?provincias=94');
 });
 it('sin geometría conserva las cifras y permite reintentar',async()=>{
  const retry=vi.fn(),data={...atlasData(),geometry:undefined,geometryMessage:'Sin cartografía.'};
  render(<MemoryRouter><TerritoryChapter data={data} retry={retry}/></MemoryRouter>);
  expect(screen.getByRole('heading',{name:'No se pudo mostrar el mapa'})).toBeInTheDocument();
  expect(screen.getByRole('table',{name:/por jurisdicción/})).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button',{name:'Reintentar'}));expect(retry).toHaveBeenCalledOnce();
 });
});

describe('Capítulo 3 · La huella climática',()=>{
 it('presenta la serie estimada con unidades, sin causalidad',()=>{
  render(<MemoryRouter><ClimateChapter data={emberData()}/></MemoryRouter>);
  const readout=screen.getByRole('complementary',{name:'Lectura del año 2025'});
  expect(readout).toHaveTextContent('345,61 gCO₂e/kWh');expect(readout).toHaveTextContent('52,999 Mt CO₂e');
  fireEvent.change(screen.getByRole('slider',{name:/Año/}),{target:{value:'2015'}});
  expect(screen.getByRole('complementary',{name:'Lectura del año 2015'})).toHaveTextContent('426,607 gCO₂e/kWh');
  expect(screen.getByText(/Estimación de ciclo de vida, no emisiones medidas/)).toBeVisible();
  expect(screen.getByText(/no atribuye esos cambios a ninguna causa/)).toBeVisible();
  expect(screen.getByRole('link',{name:'Explorar la huella climática'})).toHaveAttribute('href','/clima');
 });
});

describe('Portada integrada en la aplicación',()=>{
 it('abre en «/», carga solo datos públicos reales y no inventa cifras',async()=>{
  const requests:string[]=[];vi.stubGlobal('fetch',vi.fn(publicFetch(requests)));
  const {container}=render(<MemoryRouter initialEntries={['/']}><App/></MemoryRouter>);
  expect(await screen.findByRole('heading',{level:1,name:'El pulso de la transición'})).toBeInTheDocument();
  await screen.findByRole('heading',{name:/Generación eléctrica por fuente/});
  await screen.findByRole('heading',{name:'Dónde comenzó el despegue renovable'});
  await screen.findByRole('heading',{name:/La intensidad de las emisiones/});
  const nav=screen.getByRole('navigation',{name:'Módulos'});
  for(const name of ['Portada','Atlas territorial','Matriz eléctrica nacional','Potencia instalada y generación','Huella climática'])expect(within(nav).getByRole('link',{name})).toBeInTheDocument();
  expect(screen.getAllByRole('heading',{level:1})).toHaveLength(1);
  expect(requests.every(url=>/data\/(manifest\.json|ember\/|atlas-abierto\/)/.test(url))).toBe(true);
  expect(requests.some(url=>url.includes('__local-review')||url.endsWith('.csv'))).toBe(false);
  const main=container.querySelector('main')!;
  expect(unexplained(visibleText(main),allowedNumbers())).toEqual([]);
 });
 it('detecta una cifra inventada (la verificación no es trivial)',()=>{
  expect(unexplained('Eólica 99,9 % y 153.349 GWh',allowedNumbers())).toEqual(['99,9']);
 });
 it('las rutas existentes siguen cargando sus módulos',async()=>{
  vi.stubGlobal('fetch',vi.fn(publicFetch()));
  for(const [path,heading] of [['/matriz',/Cómo cambió la electricidad que generamos/],['/potencia',/capacidad instalada y la producción/],['/clima',/huella climática de la generación/],['/atlas',/El despegue renovable: 2013–2019/]] as const){
   const view=render(<MemoryRouter initialEntries={[path]}><App/></MemoryRouter>);
   expect(await screen.findByRole('heading',{level:2,name:heading})).toBeInTheDocument();
   await waitFor(()=>expect(view.container.querySelector('.chart, .atlas-layout')).not.toBeNull());
   view.unmount();
  }
 });
});
