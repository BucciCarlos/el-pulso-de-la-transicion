import {test,expect,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {createServer,type Server} from 'node:http';
import {readFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {allowedNumbers,readJson,unexplained} from '../tests/cover-helpers';

const here=dirname(fileURLToPath(import.meta.url));
const shots=resolve(here,'../reports/capturas-r5');
mkdirSync(shots,{recursive:true});
const DEV='http://127.0.0.1:5173',PROD='http://127.0.0.1:4173';
const fmt=(n:number)=>n.toLocaleString('es-AR',{maximumFractionDigits:2});
const tags=['wcag2a','wcag2aa','wcag21aa','wcag22aa'];
const noOverflow=(page:Page)=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
const ready=async(page:Page)=>{await expect(page.locator('.cover-chart')).toBeVisible();await expect(page.locator('.cover-minimap')).toHaveCount(2);await expect(page.locator('.cover-line')).toBeVisible();};

test('Portada R5: la ruta inicial muestra el título y el gráfico principal con datos reales',async({page})=>{
 const errors:string[]=[],requests:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('request',r=>requests.push(r.url()));
 await page.goto(`${DEV}/#/`);await ready(page);
 await expect(page.getByRole('heading',{level:1,name:'El pulso de la transición'})).toBeVisible();
 await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
 const box=await page.locator('.cover-chart').boundingBox();
 expect(box!.y).toBeLessThan(900); // la visualización comienza dentro del primer pliegue de escritorio
 const matrix=readJson('ember/matriz-nacional.json');
 const wind=matrix.tecnologias.find((r:any)=>r.anio===2025&&r.technologyId==='ember:wind').participacion_pct;
 await expect(page.getByRole('complementary',{name:'Lectura del año 2025'}).getByRole('button',{name:/Eólica/})).toContainText(wind.toLocaleString('es-AR',{minimumFractionDigits:1,maximumFractionDigits:1}));
 expect(requests.some(u=>u.includes('__local-review')||u.endsWith('.csv'))).toBe(false);
 expect(errors).toEqual([]);
});

test('Portada R5: no aparecen cifras que no provengan de los datasets',async({page})=>{
 await page.goto(`${DEV}/#/`);await ready(page);
 for(const mode of ['share','gwh']){
  if(mode==='gwh')await page.getByRole('radio',{name:'Generación (GWh)'}).check();
  await page.locator('details.cover-details summary').first().click();
  const text=await page.locator('main').innerText();
  expect(unexplained(text,allowedNumbers())).toEqual([]);
 }
});

test('Portada R5: recorrer años por teclado, consultar valores exactos y resaltar una fuente',async({page})=>{
 await page.goto(`${DEV}/#/`);await ready(page);
 const slider=page.locator('.cover-national').getByRole('slider');
 await slider.focus();await page.keyboard.press('Home');await expect(slider).toHaveValue('2015');
 const readout=page.getByRole('complementary',{name:'Lectura del año 2015'});
 await expect(readout.getByRole('button',{name:/Eólica/})).toContainText('0,4 %');
 await page.keyboard.press('ArrowRight');await expect(slider).toHaveValue('2016');
 await page.keyboard.press('End');await expect(slider).toHaveValue('2025');await expect(page.locator('.cover-chip').first()).toContainText('revisión no identificada');
 await page.getByRole('radio',{name:'Generación (GWh)'}).check();
 const gas=readJson('ember/matriz-nacional.json').tecnologias.find((r:any)=>r.anio===2025&&r.technologyId==='ember:gas').generacion_gwh;
 await expect(page.getByRole('button',{name:/^Gas/})).toContainText(fmt(gas));
 const nuclear=page.getByRole('button',{name:/^Nuclear/});await nuclear.click();await expect(nuclear).toHaveAttribute('aria-pressed','true');
 // El gráfico responde al puntero: tocar el extremo izquierdo selecciona 2015.
 const box=(await page.locator('.cover-chart').boundingBox())!;
 await page.mouse.click(box.x+80,box.y+box.height/2);await expect(slider).toHaveValue('2015');
});

test('Portada R5: el capítulo territorial enlaza con el Atlas y mantiene el período visible',async({page})=>{
 await page.goto(`${DEV}/#/`);await ready(page);
 await expect(page.getByText('2013–2019',{exact:true})).toBeVisible();
 await expect(page.getByText(/no describe la situación actual/)).toBeVisible();
 await page.getByRole('button',{name:'San Juan'}).click();await expect(page.locator('.cover-province h3')).toHaveText('San Juan');
 await page.locator('.cover-province').getByRole('link').click();await expect(page).toHaveURL(/#\/atlas\?provincias=/);
 await expect(page.getByRole('heading',{name:'El despegue renovable: 2013–2019'})).toBeVisible();await expect(page.locator('.atlas-map')).toBeVisible();
 await expect(page.locator('.province-list input:checked')).toHaveCount(1);
});

test('Portada R5: los cuatro módulos son accesibles desde la portada y siguen funcionando',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const targets:[string,RegExp,string][]=[
  ['Atlas territorial',/#\/atlas/,'.atlas-map'],['Matriz eléctrica nacional',/#\/matriz/,'.chart'],
  ['Potencia instalada y generación',/#\/potencia/,'.chart'],['Huella climática',/#\/clima/,'.chart'],
 ];
 for(const [name,url,selector] of targets){
  await page.goto(`${DEV}/#/`);await ready(page);
  await page.getByRole('navigation',{name:'Módulos'}).getByRole('link',{name,exact:true}).click();
  await expect(page).toHaveURL(url);await expect(page.locator(selector).first()).toBeVisible();
  await page.getByRole('link',{name:'Portada',exact:true}).click();await expect(page.getByRole('heading',{level:1,name:'El pulso de la transición'})).toBeVisible();
  await ready(page);
  await page.locator('#modulos').getByRole('link',{name:new RegExp(`^${name}`)}).click();await expect(page).toHaveURL(url);await expect(page.locator(selector).first()).toBeVisible();
 }
 await page.goto(`${DEV}/#/`);await ready(page);
 await page.getByRole('link',{name:/^¿Y la capacidad instalada\?/}).click();await expect(page).toHaveURL(/#\/potencia/);await expect(page.locator('.chart').first()).toBeVisible();
 expect(errors).toEqual([]);
});

test('Portada R5: navegación directa a todas las rutas y recarga',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [route,selector] of [['','.cover-chart'],['atlas','.atlas-map'],['matriz','.chart'],['potencia','.chart'],['clima','.chart']]){
  await page.goto(`${DEV}/#/${route}`);await expect(page.locator(selector).first()).toBeVisible();await page.reload();await expect(page.locator(selector).first()).toBeVisible();
 }
 await page.goto(`${DEV}/#/no-existe`);await expect(page.getByRole('heading',{name:'Este destino no existe'})).toBeVisible();
 expect(errors).toEqual([]);
});

for(const width of [1440,1024,768,390,320])test(`Portada R5 responsive y accesibilidad: ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:width>=1024?900:844});await page.goto(`${DEV}/#/`);await ready(page);
 expect(await noOverflow(page)).toBe(true);
 const result=await new AxeBuilder({page}).withTags(tags).analyze();
 expect(result.violations.map(v=>`${v.id}: ${v.nodes.map(n=>n.target.join(' ')).join(' | ')}`)).toEqual([]);
 await page.screenshot({path:`${shots}/portada-${width}-primer-pliegue.png`});
 await page.screenshot({path:`${shots}/portada-${width}-completa.png`,fullPage:true});
 // Con las tablas abiertas tampoco debe haber desbordamiento de página.
 for(const s of await page.locator('details.cover-details summary').all())await s.click();
 expect(await noOverflow(page)).toBe(true);
 expect((await new AxeBuilder({page}).withTags(tags).analyze()).violations).toEqual([]);
 await page.addStyleTag({content:':root{font-size:200%}'});expect(await noOverflow(page)).toBe(true);
});

test.describe('Portada R5 táctil',()=>{
test.use({hasTouch:true});
test('uso móvil, toque en el gráfico y objetivos táctiles',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto(`${DEV}/#/`);await ready(page);
 const slider=page.locator('.cover-national').getByRole('slider');
 expect((await slider.boundingBox())!.height).toBeGreaterThanOrEqual(40);
 for(const control of [page.getByRole('radio',{name:'Participación (%)'}),page.getByRole('button',{name:/^Eólica/}),page.getByRole('button',{name:'Chubut'})])expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(40);
 await page.locator('.cover-chart').scrollIntoViewIfNeeded();
 const box=(await page.locator('.cover-chart').boundingBox())!;
 await page.touchscreen.tap(box.x+box.width*.5,box.y+box.height*.5);
 expect(Number(await slider.inputValue())).toBeGreaterThan(2015);expect(Number(await slider.inputValue())).toBeLessThan(2025);
});
});

test('Portada R5: movimiento reducido sin animaciones ni transiciones',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto(`${DEV}/#/`);await ready(page);
 const animated=await page.evaluate(()=>[...document.querySelectorAll('.cover *')].filter(e=>{const s=getComputedStyle(e);return s.animationName!=='none'||parseFloat(s.transitionDuration)>0;}).length);
 expect(animated).toBe(0);
 await page.keyboard.press('Tab');await page.keyboard.press('Tab');await expect(page.locator(':focus')).toBeVisible();
});

test('Portada R5: enlaces de salto y orden de foco con teclado',async({page})=>{
 await page.goto(`${DEV}/#/`);await ready(page);
 await page.getByRole('link',{name:'Saltar a los módulos',exact:true}).focus();await page.keyboard.press('Enter');await expect(page.locator('#modulos')).toBeFocused();
 await page.getByRole('link',{name:'Saltar a las fuentes',exact:true}).focus();await page.keyboard.press('Enter');await expect(page.locator('#fuentes')).toBeFocused();
});

test('Portada R5 producción: assets propios, sin recursos restringidos ni solicitudes externas',async({page})=>{
 const requests:string[]=[],errors:string[]=[];
 page.on('request',r=>requests.push(r.url()));page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(`fallo ${r.url()}`));
 await page.goto(`${PROD}/#/`);await ready(page);await page.waitForLoadState('networkidle');
 expect(requests.every(u=>u.startsWith(PROD))).toBe(true);
 expect(requests.some(u=>u.includes('__local-review')||u.endsWith('.csv'))).toBe(false);
 const data=[...new Set(requests.filter(u=>u.includes('/data/')).map(u=>u.replace(PROD,'')))].sort();
 expect(data).toEqual(['/data/atlas-abierto/atlas-abierto-centrales.json','/data/atlas-abierto/atlas-abierto-metadatos.json','/data/atlas-abierto/atlas-abierto-provincial.json','/data/atlas-abierto/provincias_web.geojson','/data/atlas-abierto/provincias_web_insulares_antartida.geojson','/data/ember/fuentes-metadatos.json','/data/ember/huella-climatica.json','/data/ember/matriz-nacional.json','/data/ember/potencia-nacional.json','/data/manifest.json']);
 expect(errors).toEqual([]);
});

test.describe('Portada R5 desde un subdirectorio estático',()=>{
 let server:Server;const base='/concurso/2026/';const dist=resolve(here,'../dist');
 const types:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.geojson':'application/geo+json','.woff2':'font/woff2','.txt':'text/plain','.md':'text/markdown'};
 test.beforeAll(async()=>{
  server=createServer((req,res)=>{
   const path=(req.url??'').split('?')[0];
   if(!path.startsWith(base)){res.statusCode=404;res.end();return;}
   const file=resolve(dist,path.slice(base.length)||'index.html');
   if(!file.startsWith(dist)||!existsSync(file)||file===dist){res.statusCode=404;res.end();return;}
   res.setHeader('Content-Type',types[extname(file)]??'application/octet-stream');res.end(readFileSync(file));
  });
  await new Promise<void>(ok=>server.listen(4175,'127.0.0.1',ok));
 });
 test.afterAll(()=>server.close());
 test('carga la portada y los cuatro módulos bajo /concurso/2026/',async({page})=>{
  const failures:string[]=[],requests:string[]=[];
  page.on('requestfailed',r=>failures.push(r.url()));page.on('response',r=>{if(r.status()>=400)failures.push(`${r.status()} ${r.url()}`);});page.on('request',r=>requests.push(r.url()));
  await page.goto(`http://127.0.0.1:4175${base}#/`);await ready(page);
  await expect(page.locator('body')).toHaveCSS('font-family',/Arial|sans|Source/);
  expect(await page.evaluate(()=>document.fonts.check("16px 'Source Serif 4 Variable'"))).toBe(true);
  for(const [route,selector] of [['atlas','.atlas-map'],['matriz','.chart'],['potencia','.chart'],['clima','.chart']]){await page.goto(`http://127.0.0.1:4175${base}#/${route}`);await expect(page.locator(selector).first()).toBeVisible();}
  expect(requests.every(u=>u.startsWith(`http://127.0.0.1:4175${base}`))).toBe(true);
  expect(failures).toEqual([]);
 });
});
