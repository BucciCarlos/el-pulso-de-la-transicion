import {test,expect,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const here=dirname(fileURLToPath(import.meta.url));
const shots=resolve(here,'../reports/capturas-r6');
mkdirSync(shots,{recursive:true});
const tags=['wcag2a','wcag2aa','wcag21aa','wcag22aa'];
const modules=['atlas','matriz','potencia','clima'] as const;
const noOverflow=(page:Page)=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
const figure=(page:Page,id:string)=>id==='atlas'?page.locator('.atlas-map'):page.locator('.chart svg').first();

for(const id of modules)test(`R6 ${id}: misma identidad que la portada y visualización en el primer pliegue`,async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto(`/#/${id}`);
 await expect(figure(page,id)).toBeVisible();
 // Barra oscura compartida con la portada, marca del proyecto como h1 y navegación a los cuatro módulos.
 await expect(page.locator('header.cover-bar .mod-wordmark')).toHaveText('El pulso de la transición');
 await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
 const nav=page.getByRole('navigation',{name:'Módulos'});
 await expect(nav.getByRole('link')).toHaveCount(5);
 await expect(nav.locator('[aria-current=page]')).toHaveCount(1);
 // La cabecera es oscura y la visualización principal empieza dentro de la primera pantalla.
 expect(await page.locator('.mod-hero').evaluate(n=>getComputedStyle(n).backgroundColor)).toBe('rgb(10, 42, 53)');
 const box=await figure(page,id).boundingBox();expect(box!.y).toBeLessThan(900);
 expect((await page.locator('.mod-hero').boundingBox())!.height).toBeLessThan(340);
 // Los filtros siguen siendo los mismos controles etiquetados.
 await expect(page.getByRole('button',{name:'Actualizar consulta'})).toBeVisible();
 await expect(page.locator('main#contenido h2').first()).toBeFocused();
 await page.screenshot({path:`${shots}/${id}-1440-primer-pliegue.png`});
 await page.screenshot({path:`${shots}/${id}-1440-completa.png`,fullPage:true});
});

test('R6: la portada no cambia de estructura y no hereda la cabecera de los módulos',async({page})=>{
 await page.goto('/#/');await expect(page.locator('.cover-chart')).toBeVisible();
 await expect(page.locator('.mod-hero,.mod-wordmark,.mod-body')).toHaveCount(0);
 await expect(page.getByRole('heading',{level:1})).toHaveText('El pulso de la transición');
 await expect(page.locator('#root')).toHaveClass(/is-cover/);
 await page.goto('/#/matriz');await expect(page.locator('#root')).toHaveClass(/is-module/);await expect(page.locator('#root')).not.toHaveClass(/is-cover/);
});

test('R6: las advertencias que cambian la lectura siguen visibles y en su sitio',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 // Matriz: nota de 2025 y diferencia Ember / Ley 27.191.
 await page.goto('/#/matriz');await expect(page.getByText('2025: publicado, con revisión no identificada.')).toBeVisible();
 await expect(page.getByText(/no equivale al universo de la Ley 27.191/)).toBeVisible();
 // Potencia: límites de la potencia instalada.
 await page.goto('/#/potencia');await expect(page.getByText(/No se calcula factor de carga/)).toBeVisible();
 // Clima: estimación de ciclo de vida, no emisiones medidas ni factor marginal, y la nota va antes del gráfico.
 await page.goto('/#/clima');const note=page.locator('.stage .climate-note').first();
 await expect(note).toContainText('Estimaciones de ciclo de vida');await expect(note).toContainText('No son emisiones operativas medidas');
 expect((await note.boundingBox())!.y).toBeLessThan((await page.locator('.chart svg').first().boundingBox())!.y);
 // Atlas: cobertura bajo el mapa por defecto; con cobertura limitada (biogás) la advertencia pasa a ser previa al mapa.
 await page.goto('/#/atlas');await expect(page.locator('.atlas-map')).toBeVisible();
 const cov=page.locator('.atlas-coverage');await expect(cov).toContainText('Ausencia de registro no equivale a cero');
 expect((await cov.boundingBox())!.y).toBeGreaterThan((await page.locator('.atlas-map').boundingBox())!.y);
 await page.getByRole('combobox',{name:'Tecnología',exact:true}).selectOption('biogas');await page.getByRole('button',{name:'Actualizar consulta'}).click();
 await expect(page.getByText('Biogás: cobertura limitada.')).toBeVisible();
 expect((await cov.boundingBox())!.y).toBeLessThan((await page.locator('.atlas-map').boundingBox())!.y);
 // La metodología y la atribución de cada módulo siguen ahí.
 await expect(page.locator('.mod-sources .method')).toBeVisible();await expect(page.locator('.mod-sources .global-method')).toBeVisible();
});

test('R6: los filtros, el año de lectura y la tabla siguen funcionando',async({page})=>{
 await page.setViewportSize({width:1440,height:900});await page.goto('/#/matriz');
 await expect(page.locator('.point-reading')).toContainText('153.349 GWh');
 await page.getByRole('combobox',{name:'Hasta',exact:true}).selectOption('2024');await expect(page.locator('.query-message')).toContainText('Hay cambios sin aplicar');
 await page.getByRole('button',{name:'Actualizar consulta'}).click();await expect(page.locator('.applied-summary')).toContainText('2015–2024');
 await page.getByRole('combobox',{name:'Consultar año',exact:true}).selectOption('2016');await expect(page.locator('.point-reading')).toContainText('2016');
 expect(await page.locator('#tabla tbody tr').count()).toBeGreaterThan(0);
 await expect(page.getByRole('radio',{name:'Serie de la tecnología destacada'})).toBeDisabled();
 // Los saltos de teclado llegan a la consulta y a los datos.
 await page.getByRole('link',{name:'Saltar a la consulta'}).focus();await page.keyboard.press('Enter');
 await expect(page.locator('#consulta')).toBeFocused();
});

for(const width of [1440,1024,768,390,320])for(const id of modules)test(`R6 ${id}: sin desbordamiento ni infracciones de accesibilidad a ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:width>=1024?900:844});await page.goto(`/#/${id}`);await expect(figure(page,id)).toBeVisible();
 expect(await noOverflow(page)).toBe(true);
 if(width===390||width===320)await page.screenshot({path:`${shots}/${id}-${width}-primer-pliegue.png`});
 const r=await new AxeBuilder({page}).withTags(tags).analyze();
 expect(r.violations.map(v=>`${v.id}: ${v.nodes.map(n=>n.target.join(' ')).join(' | ')}`)).toEqual([]);
 for(const s of await page.locator('main details summary').all())await s.click();
 expect(await noOverflow(page)).toBe(true);
 expect((await new AxeBuilder({page}).withTags(tags).analyze()).violations).toEqual([]);
 await page.addStyleTag({content:':root{font-size:200%}'});expect(await noOverflow(page)).toBe(true);
});
