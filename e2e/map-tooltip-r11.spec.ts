import {expect,test} from '@playwright/test';

test('R11 Atlas: el tooltip sigue el hover, se cierra al salir y conserva la selección accesible',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/#/atlas');
  await expect(page.locator('.atlas-map')).toBeVisible();

  const sanLuis=page.locator('.map-province[data-province="74"]');
  const chubut=page.locator('.map-province[data-province="26"]');
  const tooltip=page.getByRole('tooltip');
  await sanLuis.hover();
  await expect(tooltip).toBeVisible();
  await expect(tooltip.locator('strong')).toHaveText('San Luis');

  await chubut.hover();
  await expect(tooltip.locator('strong')).toHaveText('Chubut');

  const map=page.locator('.map-body');
  const mapBox=await map.boundingBox();
  if(!mapBox)throw new Error('No se encontró el contenedor del mapa');
  await chubut.dispatchEvent('pointermove',{
    pointerType:'mouse',
    clientX:mapBox.x+mapBox.width-2,
    clientY:mapBox.y+mapBox.height-2,
  });
  await expect(tooltip).toBeVisible();
  const tipBox=await tooltip.boundingBox();
  if(!tipBox)throw new Error('No se encontró el tooltip');
  expect(tipBox.x).toBeGreaterThanOrEqual(Math.max(0,mapBox.x)-1);
  expect(tipBox.y).toBeGreaterThanOrEqual(Math.max(0,mapBox.y)-1);
  expect(tipBox.x+tipBox.width).toBeLessThanOrEqual(Math.min(1440,mapBox.x+mapBox.width)+1);
  expect(tipBox.y+tipBox.height).toBeLessThanOrEqual(Math.min(900,mapBox.y+mapBox.height)+1);

  await map.hover({position:{x:4,y:4}});
  await expect(tooltip).toHaveCount(0);
  await sanLuis.hover();
  await expect(tooltip.locator('strong')).toHaveText('San Luis');
  await page.mouse.move(4,4);
  await expect(tooltip).toHaveCount(0);

  await sanLuis.hover();
  await page.keyboard.press('Escape');
  await expect(tooltip).toHaveCount(0);
  const sanLuisCheck=page.getByRole('checkbox',{name:/San Luis/});
  await sanLuis.click();
  await expect(sanLuisCheck).toBeChecked();
  await sanLuisCheck.focus();
  await expect(page.getByRole('heading',{name:'Lectura de la provincia'})).toBeVisible();
  await expect(page.locator('.reading-section').filter({has:page.getByRole('heading',{name:'Lectura de la provincia'})})).toContainText('San Luis');
  await sanLuisCheck.press('Space');
  await expect(sanLuisCheck).not.toBeChecked();

  for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:844});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});
test('R11 build de producción: el tooltip provincial desaparece al retirar el cursor',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('http://127.0.0.1:4173/#/atlas');
  await expect(page.locator('.atlas-map')).toBeVisible();
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.locator('.map-province[data-province="74"]').hover();
  const tooltip=page.getByRole('tooltip');
  await expect(tooltip.locator('strong')).toHaveText('San Luis');
  await page.mouse.move(4,4);
  await expect(tooltip).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('R11 Atlas: puntero táctil no deja un tooltip persistente y el clic sigue seleccionando',async({browser})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:5173/#/atlas');
  await expect(page.locator('.atlas-map')).toBeVisible();
  const sanLuis=page.getByRole('checkbox',{name:/San Luis/});
  await sanLuis.scrollIntoViewIfNeeded();
  const box=await sanLuis.boundingBox();
  if(!box)throw new Error('No se encontró la selección de San Luis');
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await expect(sanLuis).toBeChecked();
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await context.close();
});
