import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('R4 producción: Antes/Ahora conserva el borrador hasta aplicar',async({page})=>{
 await page.goto('http://127.0.0.1:4173/#/atlas');await expect(page.locator('.atlas-map')).toBeVisible();
 const start=page.getByRole('combobox',{name:'Año inicial',exact:true});await start.selectOption('2013');
 await page.getByRole('radio',{name:'Antes 2015',exact:true}).click();await expect(page.getByRole('radio',{name:'Antes 2015',exact:true})).toBeChecked();
 await expect(start).toHaveValue('2013');await expect(page.locator('.query-message')).toContainText('Hay cambios sin aplicar');await expect(page.locator('.applied-summary')).toContainText('2015–2019');
 await page.locator('.province-list input').first().click();await expect(page.locator('.province-list input').first()).toBeChecked();await expect(start).toHaveValue('2013');
 await page.getByRole('button',{name:'Actualizar consulta',exact:true}).click();await expect(page.locator('.applied-summary')).toContainText('2013–2019');await page.reload();await expect(start).toHaveValue('2013');
});

test('R4 producción: 404 cartográfico conserva tablas y permite recuperar el mapa',async({page})=>{
 await page.route('**/provincias_web.geojson',route=>route.fulfill({status:404,body:'missing'}));
 await page.goto('http://127.0.0.1:4173/#/atlas');await expect(page.getByRole('heading',{name:'No se pudo mostrar el mapa',exact:true})).toBeVisible();
 await expect(page.locator('#tabla tbody tr')).toHaveCount(10);await expect(page.locator('.rank-row')).toHaveCount(8);await expect(page.locator('.chart')).toBeVisible();
 await page.locator('.province-list input').first().click();await expect(page.locator('.province-list input').first()).toBeChecked();await expect(page.locator('.comparison')).toContainText('Buenos Aires');await expect(page.locator('.comparison')).toContainText('1.567,28 GWh');
 await page.unroute('**/provincias_web.geojson');await page.getByRole('button',{name:'Reintentar mapa',exact:true}).click();await expect(page.locator('.atlas-map')).toBeVisible();await expect(page.locator('.province-list input').first()).toBeChecked();
});

test('Declaración de IA y crédito de autoría en escritorio y móvil',async({page})=>{
 await page.setViewportSize({width:1280,height:900});await page.goto('http://127.0.0.1:4173/#/atlas');await expect(page.locator('.atlas-map')).toBeVisible();
 const disclosure=page.locator('#uso-ia'),summary=disclosure.locator('summary'),footer=page.locator('.site-footer');
 await expect(footer.locator(':scope > p')).toHaveText([
  'El pulso de la transición · Exploración interactiva',
  'Autoría · Carlos Matías Bucci · LinkedIn · GitHub',
 ]);
 await expect(footer.getByRole('link',{name:'LinkedIn',exact:true})).toHaveAttribute('href','https://www.linkedin.com/in/carlosmatiasbucci/');
 await expect(footer.getByRole('link',{name:'GitHub',exact:true})).toHaveAttribute('href','https://github.com/BucciCarlos');
 await expect(summary).toHaveText('Transparencia sobre el uso de inteligencia artificial');await expect(disclosure).not.toHaveAttribute('open','');
 await summary.focus();await page.keyboard.press('Enter');await expect(disclosure).toHaveAttribute('open','');await expect(disclosure.locator('h3')).toHaveText('Cómo utilicé la inteligencia artificial');
 await expect(disclosure.locator('p')).toHaveText([
  'Elegí abordar la transición energética argentina porque me interesaba explorar cómo fue evolucionando nuestro sistema eléctrico y encontrar una manera clara, visual e interactiva de contar esos cambios.',
  'Para desarrollar este proyecto utilicé herramientas de inteligencia artificial como ChatGPT/Codex (OpenAI) y Claude Code (Anthropic), que me acompañaron en distintas etapas del proceso.',
  'Las utilicé como apoyo para investigar y comparar fuentes, analizar, procesar y validar datos, desarrollar y revisar código, realizar pruebas técnicas y explorar alternativas de diseño y visualización.',
  'La información presentada proviene principalmente de datos públicos de Ember y de la Secretaría de Energía de Argentina. En cada módulo incluí las fuentes correspondientes, junto con las aclaraciones metodológicas y las limitaciones de los datos.',
  'Definí la temática, el enfoque narrativo y la dirección general del proyecto, y participé en la elección y revisión de sus visualizaciones e interacciones.',
  'La inteligencia artificial fue una herramienta de asistencia durante el desarrollo. Las decisiones creativas, la interpretación de los resultados y la responsabilidad sobre el contenido y la presentación final son mías.',
 ]);
 await expect(disclosure).not.toContainText(/el participante|revisión humana pendiente/i);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
 await disclosure.screenshot({path:'test-results/declaracion-ia-desktop.png'});await summary.focus();await page.keyboard.press('Enter');await expect(disclosure).not.toHaveAttribute('open','');
 await page.setViewportSize({width:320,height:844});await expect(footer.getByRole('link',{name:'LinkedIn',exact:true})).toBeVisible();
 await expect(footer.getByRole('link',{name:'GitHub',exact:true})).toBeVisible();
 await expect(disclosure).not.toHaveAttribute('open','');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await summary.focus();await page.keyboard.press('Enter');await expect(disclosure).toHaveAttribute('open','');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);await disclosure.screenshot({path:'test-results/declaracion-ia-320.png'});
});

test('Paginación territorial accesible y ajuste responsive',async({page})=>{
 await page.setViewportSize({width:1280,height:900});await page.goto('/#/atlas');await expect(page.locator('.atlas-map')).toBeVisible();
 const table=page.getByRole('table',{name:/Generación localizada/});await expect(table.locator('tbody tr')).toHaveCount(10);await expect(page.getByRole('status').filter({hasText:'registros'})).toContainText('Página 1 de 3 · 1–10 de 24 registros');
 const next=page.getByRole('button',{name:'Siguiente'});await next.focus();await page.keyboard.press('Enter');await expect(page.getByRole('status').filter({hasText:'registros'})).toContainText('Página 2 de 3 · 11–20 de 24 registros');
 await page.getByRole('combobox',{name:'Filas por página'}).selectOption('25');await expect(table.locator('tbody tr')).toHaveCount(24);await expect(page.getByRole('status').filter({hasText:'registros'})).toContainText('Página 1 de 1 · 1–24 de 24 registros');
 await page.setViewportSize({width:320,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
});

test('Filtro múltiple nacional controla tabla y gráfico sin alterar totales',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/#/matriz');await expect(page.locator('.chart')).toBeVisible();
 const table=page.locator('#tabla table');const checks=page.locator('.tech-filter input[type=checkbox]');await expect(checks).toHaveCount(8);await expect(table.locator('tbody tr')).toHaveCount(10);
 for(const check of await checks.all())await check.uncheck();await expect(page.getByRole('status').filter({hasText:'registros'})).toContainText('0–0 de 0 registros');await expect(page.getByText(/No hay tecnologías seleccionadas/)).toBeVisible();
 await checks.nth(0).check();await checks.nth(1).check();await expect(page.locator('.chart-legend span')).toHaveCount(2);await expect(table.locator('tbody tr')).toHaveCount(10);await expect(page.getByRole('status').filter({hasText:'registros'})).toContainText('1–10 de 22 registros');
 await page.getByRole('combobox',{name:'Filas por página'}).selectOption('25');await expect(table.locator('tbody tr')).toHaveCount(22);await expect(page.getByRole('status').filter({hasText:'registros'})).toContainText('1–22 de 22 registros');
 await page.locator('.tech-filter').getByRole('button',{name:'Mostrar todas'}).click();await expect(table.locator('tbody tr')).toHaveCount(25);await expect(page.locator('.chart-legend span')).toHaveCount(8);await expect(errors).toEqual([]);
 await page.setViewportSize({width:320,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
});

test('Atlas real: mapa completo, consulta explícita, dos provincias y URL',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/#/atlas');await expect(page.locator('.atlas-map')).toBeVisible();await expect(page.locator('.map-province')).toHaveCount(24);
  await expect(page.getByText('Antártida Argentina',{exact:true})).toBeVisible();await expect(page.getByText('Islas del Atlántico Sur',{exact:true})).toBeVisible();
  const checks=page.getByRole('checkbox');await checks.nth(0).click();await expect(checks.nth(0)).toBeChecked();await checks.nth(1).click();await expect(checks.nth(1)).toBeChecked();await checks.nth(2).click();
  await expect(checks.nth(0)).toBeChecked();await expect(checks.nth(1)).toBeChecked();await expect(checks.nth(2)).not.toBeChecked();await expect(page).toHaveURL(/provincias=06%2C10/);
  await page.getByRole('combobox',{name:'Año inicial',exact:true}).selectOption('2013');await expect(page.locator('.applied-summary')).toContainText('2015–2019');
  await page.getByRole('button',{name:'Actualizar consulta'}).click();await expect(page.locator('.applied-summary')).toContainText('2013–2019');
  await page.getByRole('radio',{name:'Antes 2013'}).click();await expect(page.getByRole('radio',{name:'Antes 2013'})).toBeChecked();await expect(page.locator('.territorial-figure h3')).toContainText('2013');
  await page.reload();await expect(page.getByRole('radio',{name:'Antes 2013'})).toBeChecked();
  await page.getByRole('link',{name:'Matriz eléctrica nacional',exact:true}).click();await expect(page.locator('.chart')).toHaveCount(1);
  await page.getByRole('link',{name:'Atlas territorial',exact:true}).click();await expect(page.locator('.applied-summary')).toContainText('2013–2019');
  await page.getByRole('link',{name:'Seleccionar provincias sin usar el mapa'}).click();await expect(page.locator('#provincias')).toBeFocused();expect(errors).toEqual([]);
});

test('Antes/Ahora conserva geometría y dominio',async({page})=>{
  await page.goto('/#/atlas');await expect(page.locator('.atlas-map')).toBeVisible();
  const paths=await page.locator('.map-province>path').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('d')));const legend=await page.locator('.size-legend').innerText();
  await page.getByRole('radio',{name:'Antes 2015'}).click();await expect(page.getByRole('radio',{name:'Antes 2015'})).toBeChecked();expect(await page.locator('.map-province>path').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('d')))).toEqual(paths);expect(await page.locator('.size-legend').innerText()).toBe(legend);
  await page.getByRole('combobox',{name:'Medida',exact:true}).selectOption('aporte');await page.getByRole('button',{name:'Actualizar consulta'}).click();await expect(page.locator('.map-legend')).toContainText('>0 % a 10 %');const scale=await page.locator('.map-legend').innerText();await page.getByRole('radio',{name:'Ahora 2019'}).click();await expect(page.getByRole('radio',{name:'Ahora 2019'})).toBeChecked();expect(await page.locator('.map-legend').innerText()).toBe(scale);
  await page.locator('.map-province').nth(1).hover();await expect(page.getByRole('tooltip')).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('tooltip')).toHaveCount(0);
});

test('Ember: tecnologías, porcentajes, período, potencia y ambos indicadores climáticos',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/#/matriz');await expect(page.locator('.chart-legend')).toContainText('Nuclear');await expect(page.locator('.chart-legend')).toContainText('Hidráulica');await expect(page.locator('.point-reading')).toContainText('153.349 GWh');
 await page.getByRole('combobox',{name:'Destacar tecnología',exact:true}).selectOption('ember:solar');await page.getByRole('combobox',{name:'Medida',exact:true}).selectOption('aporte');await page.getByRole('combobox',{name:'Desde',exact:true}).selectOption('2020');await page.getByRole('button',{name:'Actualizar consulta'}).click();await page.getByRole('radio',{name:'Series de tecnologías elegidas'}).click();await expect(page.locator('.chart h3')).toHaveText('Tecnologías seleccionadas · 2020–2025');await expect(page.locator('.chart figcaption')).toContainText('%');await expect(page.locator('.point-reading')).toContainText('3,362 %');
 const select=page.getByRole('combobox',{name:'Consultar año',exact:true});await select.focus();await page.keyboard.press('Home');await page.keyboard.press('Enter');await expect(select).toHaveValue('2020');await expect(page.locator('.point-reading')).toContainText('0,929 %');
 await page.getByRole('link',{name:'Potencia instalada y generación',exact:true}).click();await expect(page.getByRole('heading',{name:'Potencia instalada anual · Eólica · 2015–2025'})).toBeVisible();await expect(page.getByRole('heading',{name:'Generación bruta anual · Eólica · 2015–2025'})).toBeVisible();await expect(page.getByRole('combobox',{name:'Parque',exact:true})).toHaveCount(0);await expect(page.locator('.point-reading').first()).toContainText('4.500 MW');
 await page.getByRole('combobox',{name:'Tecnología',exact:true}).selectOption('ember:gas');await page.getByRole('combobox',{name:'Hasta',exact:true}).selectOption('2024');await page.getByRole('button',{name:'Actualizar consulta'}).click();await expect(page.locator('.chart h3').first()).toHaveText('Potencia instalada anual · Gas · 2015–2024');
 await page.getByRole('link',{name:'Huella climática',exact:true}).click();await expect(page.getByRole('figure',{name:/Intensidad media estimada de ciclo de vida/}).getByRole('heading')).toBeVisible();await expect(page.locator('.point-reading')).toContainText('345,61 gCO₂e/kWh');
 await page.getByRole('combobox',{name:'Indicador',exact:true}).selectOption('ember_emissions');await page.getByRole('button',{name:'Actualizar consulta'}).click();await expect(page.locator('.chart h3')).toHaveText('Emisiones estimadas de ciclo de vida · 2015–2025');await expect(page.locator('.chart figcaption')).toContainText('Mt CO₂e');await expect(page.locator('.point-reading')).toContainText('52,999 Mt CO₂e');await expect(page.getByRole('link',{name:'Licencia CC BY 4.0'})).toBeVisible();await expect(page.getByRole('link',{name:'Metodología de Ember'})).toBeVisible();expect(errors).toEqual([]);
});

for(const width of [1440,768,390,320])test(`Reflujo y accesibilidad: ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});await page.goto('/#/atlas');await expect(page.locator('.atlas-map')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();expect(result.violations).toEqual([]);await page.screenshot({path:`test-results/atlas-${width}.png`,fullPage:true});await page.locator('.atlas-layout').screenshot({path:`test-results/atlas-mapa-${width}.png`});
});

test('Producción: cuatro módulos abiertos sin puente ni datasets restringidos',async({page})=>{
 const requests:string[]=[];page.on('request',r=>requests.push(r.url()));
 await page.goto('http://127.0.0.1:4173/#/atlas');await expect(page.getByRole('heading',{name:'El despegue renovable: 2013–2019',exact:true})).toBeVisible();await expect(page.locator('.atlas-map')).toBeVisible();await expect(page.locator('.map-province')).toHaveCount(24);await expect(page.locator('.applied-summary')).toContainText('2015–2019');
 await expect(page.getByRole('link',{name:'Secretaría de Energía — generación histórica y centrales',exact:true})).toBeVisible();await expect(page.getByRole('link',{name:'Servicio Georef · límites provinciales del IGN',exact:true})).toBeVisible();
 for(const module of ['matriz','potencia','clima']){await page.goto(`http://127.0.0.1:4173/#/${module}`);await expect(page.locator('.chart').first()).toBeVisible();await expect(page.getByRole('link',{name:'Licencia CC BY 4.0'})).toBeVisible();await expect(page.getByText('2025: publicado, con revisión no identificada.')).toBeVisible();}
 expect(requests.some(url=>url.includes('__local-review')||url.endsWith('.csv')||/renovables_provincia_(total_)?anual\.csv/.test(url))).toBe(false);expect(requests.every(url=>url.startsWith('http://127.0.0.1:4173'))).toBe(true);
});

test('Teclado y movimiento reducido',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/#/atlas');await expect(page.locator('.atlas-map')).toBeVisible();
  await page.getByRole('link',{name:'Saltar a los datos',exact:true}).focus();await page.keyboard.press('Enter');await expect(page.locator('#tabla')).toBeFocused();
  const first=page.getByRole('checkbox').first();await first.focus();await page.keyboard.press('Space');await expect(first).toBeChecked();
});

test('Otros destinos: accesibilidad móvil y ampliación de texto al 200 %',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  for(const module of ['matriz','potencia','clima']){
    await page.goto(`/#/${module}`);
    await expect(page.locator('.chart').first()).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);await page.screenshot({path:`test-results/ember-${module}-390.png`,fullPage:true});
    await page.addStyleTag({content:':root{font-size:200%}'});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.goto('/#/atlas');await expect(page.locator('.atlas-map')).toBeVisible();
  await page.addStyleTag({content:':root{font-size:200%}'});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(page.getByRole('button',{name:'Actualizar consulta'})).toBeVisible();
  await page.screenshot({path:'test-results/atlas-texto-200.png',fullPage:true});
});

for(const module of ['matriz','potencia','clima'])test(`Ember móvil 320px y escala estable: ${module}`,async({page})=>{
 await page.setViewportSize({width:320,height:844});await page.goto(`/#/${module}`);await expect(page.locator('.chart').first()).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const ticks=await page.locator('.chart svg .grid-line').first().evaluate(n=>n.parentElement?.parentElement?.textContent);
 await page.getByRole('combobox',{name:'Desde',exact:true}).selectOption('2025');await page.getByRole('button',{name:'Actualizar consulta'}).click();await expect(page.locator('.applied-summary')).toContainText('2025–2025');
 expect(await page.locator('.chart svg .grid-line').first().evaluate(n=>n.parentElement?.parentElement?.textContent)).toContain('2025');
 // Los rótulos verticales conservan el dominio publicado al reducir el período.
 const axis=await page.locator('.chart svg .grid-line').first().evaluate(n=>Array.from(n.parentElement?.parentElement?.querySelectorAll('.grid-line')??[]).map(l=>l.nextElementSibling?.textContent));
 expect(axis.every(label=>ticks?.includes(label??''))).toBe(true);
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
 await page.screenshot({path:`test-results/ember-${module}-320.png`,fullPage:true});
});

test('Atlas abierto: biogás sin ranking, años completos y marcadores validados',async({page})=>{
 await page.goto('/#/atlas');await expect(page.locator('.atlas-map')).toBeVisible();
 for(const label of ['Año inicial','Año final'])expect(await page.getByRole('combobox',{name:label,exact:true}).locator('option').evaluateAll(options=>options.map(x=>(x as HTMLOptionElement).value))).toEqual(['2013','2014','2015','2016','2017','2018','2019']);
 await page.getByRole('button',{name:'Mostrar centrales validadas'}).click();await expect(page.locator('.plant-marker')).toHaveCount(110);await page.locator('.territorial-figure').screenshot({path:'test-results/atlas-centrales.png'});await page.locator('.plant-marker').last().hover();await expect(page.getByRole('tooltip')).toContainText('Inventario sin fecha');await page.keyboard.press('Escape');await expect(page.getByRole('tooltip')).toHaveCount(0);
 await page.getByRole('combobox',{name:'Tecnología',exact:true}).selectOption('biogas');await page.getByRole('button',{name:'Actualizar consulta'}).click();await expect(page.getByText('Biogás: cobertura limitada.')).toBeVisible();await expect(page.locator('.rank-row')).toHaveCount(0);await expect(page.locator('#tabla')).toContainText('No se ofrece ranking');await expect(page.locator('.atlas-coverage')).toContainText('69,116 %');
 await expect(page.locator('.map-insets')).toContainText('sin asignación de generación');
});

test('Atlas abierto: enlace inválido 2025 y recuperación explícita',async({page})=>{
 await page.goto('/#/atlas?inicial=2015&final=2025');await expect(page.getByRole('alert')).toContainText('años');await expect(page.locator('.atlas-map')).toHaveCount(0);await page.getByRole('button',{name:'Restablecer',exact:true}).first().click();await expect(page.locator('.atlas-map')).toBeVisible();await expect(page.locator('.applied-summary')).toContainText('2015–2019');
});

test('Atlas abierto: San Luis cero y Tierra del Fuego sin registro',async({page})=>{
 await page.goto('/#/atlas');await expect(page.locator('.atlas-map')).toBeVisible();await page.getByRole('combobox',{name:'Año final',exact:true}).selectOption('2016');await page.getByRole('button',{name:'Actualizar consulta'}).click();await expect(page.locator('.applied-summary')).toContainText('2015–2016');await page.getByRole('combobox',{name:'Filas por página'}).selectOption('25');
 const zero=page.locator('#tabla tbody tr').filter({has:page.getByRole('rowheader',{name:'San Luis',exact:true})});await expect(zero).toContainText('0 GWh');await expect(zero).toContainText('Cero reportado');
 const absent=page.locator('#tabla tbody tr').filter({has:page.getByRole('rowheader',{name:'Tierra del Fuego',exact:true})});await expect(absent).toContainText('Sin registro (no es cero)');await expect(absent).not.toContainText('0 GWh');
});
