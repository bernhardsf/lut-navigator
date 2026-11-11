import {APP_VERSION} from '../src/version.js';
import {test,expect} from '@playwright/test';
import {makeCube} from '../src/core/cube.js';
test('browse, transform, hold original, favorites, tags and honest host status',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await expect(page.locator('#app-version')).toHaveText(`v${APP_VERSION}`);await expect(page.locator('#app-version')).toBeVisible();await expect(page.locator('.card')).toHaveCount(7);
 await page.waitForFunction(()=>document.getElementById('reference').getContext('2d').getImageData(460,78,1,1).data[3]===255);
 const pixel=()=>page.locator('#reference').evaluate(c=>Array.from(c.getContext('2d').getImageData(460,78,1,1).data));
 const original=await pixel();await page.getByRole('button',{name:'Preview Cool air',exact:true}).click();
 await expect.poll(pixel).not.toEqual(original);
 await page.getByRole('button',{name:'Hold for original'}).focus();await page.keyboard.down('Space');await expect.poll(pixel).toEqual(original);await page.keyboard.up('Space');await expect.poll(pixel).not.toEqual(original);
 await page.getByRole('button',{name:'Favorite Cool air',exact:true}).click();await page.getByRole('button',{name:'Favorites',exact:true}).click();await expect(page.locator('.card')).toHaveCount(2);
 await page.locator('#details-toggle').click();await page.locator('#tags').fill('winter, blue');await page.locator('#tags').press('Tab');await page.locator('#search').fill('winter');await expect(page.locator('.card')).toHaveCount(2);await page.locator('#search').fill('unknown');await expect(page.locator('#empty')).toBeVisible();
 await page.getByRole('button',{name:'Show Lumetri instructions'}).click();await expect(page.getByRole('status')).toContainText('Nothing has been applied');
 await page.reload();await page.getByRole('button',{name:'Favorites',exact:true}).click();await expect(page.locator('.card')).toHaveCount(2);expect(errors).toEqual([]);
});
test('file import deduplicates, rejects invalid data, and treats names as text',async({page})=>{
 await page.goto('/');await expect(page.locator('.card')).toHaveCount(7);
 const cube=Buffer.from(makeCube('test',x=>x.map(v=>v*.7),2));
 await page.locator('#lut-files').setInputFiles([{name:'<img onerror=alert(1)>.cube',mimeType:'text/plain',buffer:cube},{name:'duplicate.cube',mimeType:'text/plain',buffer:cube},{name:'bad.cube',mimeType:'text/plain',buffer:Buffer.from('LUT_1D_SIZE 2')}]);
 await expect(page.locator('.card')).toHaveCount(8);await expect(page.getByRole('status')).toContainText('1 duplicates skipped · 1 unsupported');await expect(page.locator('#grid img:not(.spectrum-icon)')).toHaveCount(0);
});
test('narrow layout does not overflow and reference lock toggles',async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.locator('.card')).toHaveCount(7);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.locator('#lock').click();await expect(page.locator('#lock')).toHaveAttribute('aria-pressed','false');});
test('panel layout: sizes, fit, labels, dismissible tips and no standalone sidebar',async({page})=>{
 await page.setViewportSize({width:700,height:800});await page.goto('/');await expect(page.locator('.card')).toHaveCount(7);
 await expect(page.locator('aside')).toHaveCount(0);await expect(page.locator('#reference')).toBeHidden();
 await page.getByRole('button',{name:'Small previews'}).click();const small=await page.locator('.card').first().evaluate(el=>el.getBoundingClientRect().width);
 await page.getByRole('button',{name:'Fit to window'}).click();const fit=await page.locator('.card').first().evaluate(el=>el.getBoundingClientRect().width);expect(fit).toBeGreaterThan(small*2);
 await page.getByRole('button',{name:'Hide labels'}).click();await expect(page.locator('.card-copy').first()).toBeHidden();
 await expect(page.locator('#tips')).toBeHidden();await page.getByRole('button',{name:'Show tips'}).click();await expect(page.locator('#tips')).toBeVisible();await page.getByRole('button',{name:'Dismiss tips'}).click();await expect(page.locator('#tips')).toBeHidden();
});
test('language switch persists, translates state changes and preserves LUT names/icons',async({page})=>{
 await page.setViewportSize({width:390,height:760});await page.goto('/');await expect(page.locator('.card')).toHaveCount(7);
 await page.locator('#language').selectOption('ja');await expect(page.locator('html')).toHaveAttribute('lang','ja');
 await expect(page.locator('#folder')).toHaveText('フォルダーを追加');await expect(page.locator('#search')).toHaveAttribute('placeholder','LUT 名やタグを検索');
 await page.locator('#lock').click();await expect(page.locator('#lock')).toHaveText('参照フレームの固定を解除');await expect(page.locator('#lock img')).toHaveAttribute('data-icon','LockOpen');
 await page.getByRole('button',{name:'Cool air をプレビュー',exact:true}).click();await expect(page.locator('#selection-name')).toHaveText('Cool air');await expect(page.getByRole('status')).toContainText('まだ適用されていません');
 await expect(page.locator('#github-project')).toHaveAttribute('href','https://github.com/bernhardsf/lut-navigator');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.reload();await expect(page.locator('#language')).toHaveValue('ja');await expect(page.locator('#folder')).toHaveText('フォルダーを追加');
 await page.locator('#language').selectOption('en');await expect(page.locator('#folder')).toHaveText('Add folder');await expect(page.locator('#lock')).toHaveText('Reference locked');
});
for(const [code,folder,diagnostics,locked,placeholder] of [
 ['es','Añadir carpeta','Copiar diagnóstico','Referencia desbloqueada','Buscar LUTs o etiquetas'],
 ['de','Ordner hinzufügen','Diagnose kopieren','Referenz freigegeben','LUTs oder Tags suchen']
])test(`${code}: translated header, state changes, remembered language and narrow layout`,async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.locator('.card')).toHaveCount(7);
 await page.locator('#language').selectOption(code);
 if(code==='de'){await expect(page.locator('.input-lut')).toHaveCount(0);await expect(page.locator('[data-lut-role=technical]')).toContainText('Technical');await expect(page.locator('[data-lut-role=creative]')).toContainText('Creative');}
 await expect(page.locator('#folder')).toHaveText(folder);
 await expect(page.locator('.header-links #diagnostics')).toHaveText(diagnostics);
 await expect(page.locator('footer #diagnostics')).toHaveCount(0);
 await expect(page.locator('#search')).toHaveAttribute('placeholder',placeholder);
 await page.locator('#lock').click();await expect(page.locator('#lock')).toHaveText(locked);
 await expect(page.locator('.card-copy strong').filter({hasText:'Cool air'})).toHaveText('Cool air');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.reload();await expect(page.locator('#language')).toHaveValue(code);await expect(page.locator('#folder')).toHaveText(folder);
 await page.locator('#language').selectOption('en');await expect(page.locator('#diagnostics')).toHaveText('Copy diagnostics');
});

test('compact prototype: filters beside search, role-specific selection and clearing',async({page})=>{
 await page.setViewportSize({width:1000,height:700});await page.goto('/');await expect(page.locator('.card')).toHaveCount(7);
 await expect(page.locator('.input-lut')).toHaveCount(0);await expect(page.locator('.pipeline')).toBeHidden();
 const search=await page.locator('.search-box').boundingBox(),filters=await page.locator('.filter-buttons').boundingBox(),grid=await page.locator('#grid').boundingBox();
 expect(filters.x).toBeGreaterThan(search.x+search.width);expect(Math.abs(filters.y-search.y)).toBeLessThan(5);expect(grid.y).toBeLessThan(180);
 await page.getByRole('button',{name:'Preview Cool air',exact:true}).click();await expect(page.locator('#creative-selection')).toHaveText('Cool air');
 await page.getByRole('button',{name:'Technical',exact:true}).click();await expect(page.locator('.card.selected')).toContainText('No LUT / Original');
 await page.getByRole('button',{name:'Preview Neutral',exact:true}).click();await expect(page.locator('#technical-selection')).toHaveText('Neutral');
 await expect(page.locator('.card.selected')).toContainText('Neutral');
 await page.getByRole('button',{name:'Creative',exact:true}).click();await expect(page.locator('.card.selected')).toContainText('Cool air');
 await expect(page.locator('#technical-selection')).toHaveText('Neutral');await expect(page.locator('#creative-selection')).toHaveText('Cool air');
 const selectedPreview=()=>page.locator('.card.selected canvas').evaluate(canvas=>canvas.toDataURL());
 await page.waitForFunction(()=>{const c=document.querySelector('.card.selected canvas');return c.width>200&&c.getContext('2d').getImageData(0,0,1,1).data[3]===255;});
 const composed=await selectedPreview();
 await page.getByRole('button',{name:'Technical',exact:true}).click();await expect.poll(selectedPreview).toBe(composed);
 await page.getByRole('button',{name:'Creative',exact:true}).click();await expect.poll(selectedPreview).toBe(composed);

 await page.locator('#clear-role').click();await expect(page.locator('.card.selected')).toContainText('No LUT / Original');await expect(page.locator('#creative-selection')).toHaveText('None');await expect(page.locator('#technical-selection')).toHaveText('Neutral');
 await page.getByRole('button',{name:'Technical',exact:true}).click();await expect(page.locator('.card.selected')).toContainText('Neutral');
 await page.locator('#details-toggle').click();await page.locator('#prepare').click();await expect(page.locator('#lumetri-target')).toContainText('Basic Correction');
});

test('prototype render policy covers offscreen cards, cancels background work and persists',async({page})=>{
 await page.setViewportSize({width:700,height:500});await page.goto('/');await expect(page.locator('.card')).toHaveCount(7);
 const policy=page.getByRole('checkbox',{name:'Render all previews'});
 await expect(policy).not.toBeChecked();
 await page.locator('#lut-files').setInputFiles(Array.from({length:24},(_,i)=>({name:`Batch ${i}.cube`,mimeType:'text/plain',buffer:Buffer.from(makeCube(`batch-${i}`,rgb=>rgb.map(v=>v*(.5+i/100)),2))})));
 await expect(page.locator('.card')).toHaveCount(31);
 const last=page.locator('.card canvas').last();
 const alpha=()=>last.evaluate(canvas=>canvas.getContext('2d').getImageData(0,0,1,1).data[3]);
 await expect.poll(()=>page.locator('.card canvas').first().evaluate(c=>c.getContext('2d').getImageData(0,0,1,1).data[3])).toBe(255);
 expect(await alpha()).toBe(0);await expect(last).not.toHaveAttribute('data-job',/./);
 await policy.check();
 await expect.poll(()=>page.locator('.card canvas').evaluateAll(canvases=>canvases.filter(c=>c.getContext('2d').getImageData(0,0,1,1).data[3]===255).length)).toBe(31);
 // Switching back must not continue an offscreen batch for a changed stage.
 await page.getByRole('button',{name:'Technical',exact:true}).click();await policy.uncheck();
 await expect.poll(()=>page.locator('.card canvas').first().evaluate(c=>c.getContext('2d').getImageData(0,0,1,1).data[3])).toBe(255);
 expect(await alpha()).toBe(0);await expect(last).not.toHaveAttribute('data-job',/./);
 await last.scrollIntoViewIfNeeded();await expect.poll(alpha).toBe(255);
 await policy.check();await page.reload();await expect(policy).toBeChecked();
 await page.locator('#language').selectOption('de');await expect(page.getByRole('checkbox',{name:'Alle Vorschauen rendern'})).toBeChecked();
});

test('selecting and clearing a LUT preserves thumbnails, pixels and scroll position',async({page})=>{
 await page.goto('/');await page.locator('#render-all').check();
 await expect.poll(()=>page.locator('#grid canvas').evaluateAll(cs=>cs.every(c=>c.getContext('2d').getImageData(0,0,1,1).data[3]===255))).toBe(true);
 await expect(page.locator('.card').first()).toContainText('No LUT / Original');
 await expect(page.locator('.card').first().locator('.favorite')).toHaveCount(0);
 await page.evaluate(()=>{window.previewNodes=[...document.querySelectorAll('#grid canvas')];window.previewPixels=window.previewNodes.map(c=>c.toDataURL());window.previewJobs=window.previewNodes.map(c=>c.dataset.job);});
 for(const name of ['Cool air','Amber afternoon','No LUT / Original']){
  await page.getByRole('button',{name:`Preview ${name}`,exact:true}).click();
  expect(await page.evaluate(()=>window.previewNodes.every((node,i)=>node===document.querySelectorAll('#grid canvas')[i]&&node.toDataURL()===window.previewPixels[i]&&node.dataset.job===window.previewJobs[i]))).toBe(true);
  await expect(page.locator('.card.selected')).toHaveCount(1);
 }
 await expect(page.locator('#creative-selection')).toHaveText('None');
 await page.locator('.card').last().locator('.choose').click();const scroll=await page.locator('.library-scroll').evaluate(el=>el.scrollTop);
 await page.locator('#clear-role').click();expect(await page.locator('.library-scroll').evaluate(el=>el.scrollTop)).toBe(scroll);
 await page.getByRole('button',{name:'Technical',exact:true}).click();await page.getByRole('button',{name:'Preview Cool air',exact:true}).click();
 await page.getByRole('button',{name:'Creative',exact:true}).click();await page.getByRole('button',{name:'Preview Amber afternoon',exact:true}).click();
 await page.getByRole('button',{name:'Preview No LUT / Original',exact:true}).click();
 await expect(page.locator('#technical-selection')).toHaveText('Cool air');await expect(page.locator('#creative-selection')).toHaveText('None');
 await page.locator('[data-filter=favorites]').click();await expect(page.locator('.card').first()).toContainText('No LUT / Original');
});

test('header details and button geometry remain consistent across states',async({page})=>{
 await page.goto('/');const toggle=page.locator('.header-links #details-toggle');
 await expect(toggle).toHaveAccessibleName('Details');await expect(toggle.locator('[data-icon=Properties]')).toHaveCount(1);await expect(toggle).toHaveText('');
 await expect(page.locator('.advanced')).toBeHidden();await toggle.click();await expect(page.locator('.advanced')).toBeVisible();await toggle.click();await expect(page.locator('.advanced')).toBeHidden();
 const buttons=page.locator('[data-filter], [data-lut-role], [data-size], #labels');
 for(const button of await buttons.all()){
  const radius=await button.evaluate(el=>getComputedStyle(el).borderRadius);
  await button.click();expect(await button.evaluate(el=>getComputedStyle(el).borderRadius)).toBe(radius);
  await button.blur();expect(await button.evaluate(el=>getComputedStyle(el).borderRadius)).toBe(radius);
 }
 for(const [selector,name] of [['[data-filter=recent]','Recent'],['[data-filter=favorites]','Favorites'],['#clear-role','Clear']]){await expect(page.locator(selector)).toHaveText('');await expect(page.locator(selector)).toHaveAccessibleName(name);await expect(page.locator(selector)).toHaveAttribute('title',name);}
 await expect(page.locator('[data-filter=all]')).toContainText('All');await expect(page.locator('[data-filter=all]')).not.toContainText('LUTs');
 await expect(page.locator('.app-logo')).toHaveJSProperty('complete',true);
 expect(await page.locator('.app-logo').evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
});

test('prototype creative intensity changes only the chosen preview and survives selection changes',async({page})=>{
 await page.goto('/');await page.locator('#render-all').check();
 await expect.poll(()=>page.locator('#grid canvas').evaluateAll(cs=>cs.every(c=>c.getContext('2d').getImageData(0,0,1,1).data[3]===255))).toBe(true);
 await page.getByRole('button',{name:'Preview Cool air',exact:true}).click();
 const slider=page.getByRole('slider',{name:'Creative intensity',exact:true});await expect(slider).toHaveValue('100');
 const selected=page.locator('.card.selected canvas'),pixels=()=>selected.evaluate(c=>c.toDataURL());const full=await pixels();
 const original=await page.locator('.card').first().locator('canvas').evaluate(c=>c.toDataURL());
 await page.evaluate(()=>{window.unaffected=[...document.querySelectorAll('.card:not(.selected) canvas')].map(node=>({node,pixels:node.toDataURL(),job:node.dataset.job}));});
 await slider.fill('0');await expect.poll(pixels).toBe(original);
 expect(await page.evaluate(()=>window.unaffected.every(({node,pixels,job})=>node.isConnected&&node.toDataURL()===pixels&&node.dataset.job===job))).toBe(true);
 await slider.fill('50');await expect.poll(pixels).not.toBe(full);await expect.poll(pixels).not.toBe(original);
 await expect(page.locator('.intensity-value')).toHaveText('50%');
 await page.getByRole('button',{name:'Preview Amber afternoon',exact:true}).click();await expect(slider).toHaveValue('100');
 await page.getByRole('button',{name:'Preview Cool air',exact:true}).click();await expect(slider).toHaveValue('50');
 await page.locator('[data-lut-role=technical]').click();await expect(page.locator('.card-strength')).toHaveCount(0);
 await page.locator('[data-lut-role=creative]').click();await expect(slider).toHaveValue('50');
 await page.locator('#language').selectOption('de');await expect(page.getByRole('slider',{name:'Creative-Intensität'})).toHaveValue('50');
 await expect(page.locator('#original [data-icon=Switch]')).toHaveCount(1);
});

test('icon-only controls stay centered at wide and narrow panel sizes',async({page})=>{
 await page.goto('/');
 for(const width of [1000,700,390]){
  await page.setViewportSize({width,height:800});
  const selectors=['#diagnostics','#show-tips','#details-toggle','[data-filter=recent]','[data-filter=favorites]','#clear-role'];
  if(width<=780)selectors.push('#folder','#import','#lock','#labels','#original');
  for(const selector of selectors){
   const button=page.locator(selector),box=await button.boundingBox(),icon=await button.locator('.spectrum-icon').boundingBox();
   expect(Math.abs(box.x+box.width/2-icon.x-icon.width/2),`${width} ${selector} horizontal`).toBeLessThan(1);
   expect(Math.abs(box.y+box.height/2-icon.y-icon.height/2),`${width} ${selector} vertical`).toBeLessThan(1);
   await expect(button).toHaveAttribute('aria-label',/.+/);
  }
 }
 await page.locator('#language').selectOption('ja');
 await expect(page.locator('#original [data-icon=Switch]')).toHaveCount(1);
 await expect(page.locator('#folder [data-icon=FolderAdd]')).toHaveCount(1);
});

test('prototype hold compares the reference without replacing or painting thumbnails',async({page})=>{
 await page.goto('/');await expect(page.locator('.card')).toHaveCount(7);await page.locator('.choose').nth(2).click();
 await expect.poll(()=>page.locator('.choose canvas').nth(2).evaluate(el=>el.width)).toBeGreaterThan(200);
 await page.evaluate(()=>{window.savedThumbs=[...document.querySelectorAll('.choose canvas')].map(node=>({node,pixels:node.toDataURL(),job:node.dataset.job}));});
 await page.locator('#original').dispatchEvent('keydown',{code:'Space'});await expect(page.locator('#original')).toHaveAttribute('aria-pressed','true');
 await page.locator('#original').dispatchEvent('keyup',{code:'Space'});await expect(page.locator('#original')).toHaveAttribute('aria-pressed','false');
 expect(await page.evaluate(()=>window.savedThumbs.every(({node,pixels,job},i)=>node===document.querySelectorAll('.choose canvas')[i]&&node.toDataURL()===pixels&&node.dataset.job===job))).toBe(true);
});
