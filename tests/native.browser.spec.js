import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
// Simulated Adobe APIs verify the bundled native entrypoint, not UXP compatibility.
async function openNative(page,count=1){
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(count=>{
  let png;
  delete window.TextEncoder;delete window.TextDecoder;
  const cube='LUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1';
  const files=()=>Array.from({length:count},(_,i)=>({name:count===1?'My look.cube':`Look ${i}.cube`,nativePath:`/test/${count===1?'My look':`Look ${i}`}.cube`,read:async()=>cube}));
  const sequence={guid:'test',name:'Disposable sequence',getPlayerPosition:async()=>({ticks:'1'}),getFrameSize:async()=>({width:1920,height:1080})};
  const ppro={Project:{getActiveProject:async()=>({getActiveSequence:async()=>sequence})},Exporter:{exportSequenceFrame:async()=>true}};
  const uxp={shell:{openExternal:async url=>{window.openedProjectUrl=url;return '';}},entrypoints:{setup:definition=>{if(typeof definition.plugin.create!=='function')throw Error('Missing plugin create lifecycle');setTimeout(()=>{definition.plugin.create();const c=document.createElement('canvas');c.width=8;c.height=4;const context=c.getContext('2d');context.fillStyle='red';context.fillRect(0,0,8,4);png=Uint8Array.from(atob(c.toDataURL().split(',')[1]),x=>x.charCodeAt(0));definition.panels.navigator.show();},0);}},storage:{formats:{binary:'binary'},localFileSystem:{getTemporaryFolder:async()=>({nativePath:'/temp',createFile:async()=>({nativePath:'/temp/frame.png',read:async()=>png.buffer,delete:async()=>{}})}),getFolder:async()=>({getEntries:async()=>files()}),getFileForOpening:async()=>files()}}};
  window.require=name=>name==='uxp'?uxp:ppro;
 },count);
 await page.route('**/native-test',route=>route.fulfill({contentType:'text/html',body:readFileSyncHTML}));
 await page.route('**/index.js',async route=>route.fulfill({contentType:'text/javascript',body:await readFile('dist/index.js','utf8')}));
 await page.route('**/style.css',async route=>route.fulfill({contentType:'text/css',body:await readFile('dist/style.css','utf8')}));
 await page.goto('/native-test');return errors;
}
test('UXP bundle captures a host frame, imports a LUT and guides native Browse',async({page})=>{
 const errors=await openNative(page);await expect(page.locator('#connection-title')).toHaveText('Connected to Premiere Pro');await expect(page.locator('#source-label')).toContainText('Current sequence frame');
 await expect(page.locator('#empty-folder')).toBeVisible();await page.locator('#empty-folder').click();await expect(page.locator('#empty-state')).toBeHidden();await page.locator('#import').click();await expect(page.locator('.card')).toHaveCount(2);await expect(page.locator('.choose img').last()).toHaveAttribute('src',/^data:image\/png;base64,/);
 await page.locator('.card:not([data-lut-id=""]) .choose').click();await expect(page.locator('#creative-selection')).toHaveText('My look');await expect(page.locator('#lumetri-guide')).toBeHidden();await page.locator('#details-toggle').click();await page.locator('#prepare').click();await expect(page.locator('#lumetri-target')).toContainText('Creative');await expect(page.locator('#lut-path')).toHaveValue('/test/My look.cube');await expect(page.getByRole('status')).toContainText('Nothing has been applied automatically');
 await page.locator('[data-lut-role=technical]').click();await page.locator('.card:not([data-lut-id=""]) .choose').click();await page.locator('#prepare').click();await expect(page.locator('#lumetri-target')).toContainText('Basic Correction');await page.locator('#lock').click();await expect(page.locator('#lock')).toHaveText('Reference locked');await page.locator('#language').evaluate(el=>{el.selectedIndex=1;el.dispatchEvent(new Event('change'));});await expect(page.locator('#folder')).toHaveText('フォルダーを追加');await expect(page.locator('#lut-path')).toHaveValue('/test/My look.cube');await expect(page.locator('#lumetri-target')).toContainText('基本補正');await page.locator('#github-project').click();expect(await page.evaluate(()=>window.openedProjectUrl)).toBe('https://github.com/bernhardsf/lut-navigator');for(const [index,code,folder,diagnostics,target] of [[2,'es','Añadir carpeta','Copiar diagnóstico','Corrección básica'],[3,'de','Ordner hinzufügen','Diagnose kopieren','Einfache Korrektur']]){
  await page.locator('#language').evaluate((el,index)=>{el.selectedIndex=index;el.dispatchEvent(new Event('change'));},index);
  await expect(page.locator('#folder')).toHaveText(folder);await expect(page.locator('.header-links #diagnostics')).toHaveText(diagnostics);
  await expect(page.locator('#lumetri-target')).toContainText(target);if(code==='de'){await expect(page.locator('.input-lut')).toHaveCount(0);await expect(page.locator('#lumetri-target')).toContainText('Input LUT');}await expect(page.locator('#lut-path')).toHaveValue('/test/My look.cube');
  await page.reload();await expect(page.locator('html')).toHaveAttribute('lang',code);await expect(page.locator('#folder')).toHaveText(folder);
  await expect(page.locator('#language')).toHaveJSProperty('selectedIndex',index);
  await page.locator('#import').click();await expect(page.getByRole('status')).toContainText('1');await expect(page.getByRole('status')).not.toContainText('{added}');await page.locator('#details-toggle').click();await page.locator('[data-lut-role=technical]').click();await page.locator('.card:not([data-lut-id=""]) .choose').click();await page.locator('#prepare').click();
 }
 await expect(page.locator('#technical-selection')).toHaveText('My look');
 await page.locator('[data-lut-role=creative]').click();await page.locator('.card:not([data-lut-id=""]) .choose').click();
 await expect(page.locator('#creative-selection')).toHaveText('My look');
 await page.locator('#clear-role').click();await expect(page.locator('#technical-selection')).toHaveText('My look');
 await expect(page.locator('.card.selected')).toHaveAttribute('data-lut-id','');
 await page.locator('[data-lut-role=technical]').click();await expect(page.locator('.card.selected')).toHaveCount(1);
 await expect(page.locator('#lumetri-guide')).toBeHidden();
 expect(errors).toEqual([]);
});
const readFileSyncHTML=await readFile('dist/index.html','utf8');


test('native render policy prioritizes view, renders all and remembers choice',async({page})=>{
 await page.setViewportSize({width:700,height:500});const errors=await openNative(page,40);
 await expect(page.locator('#source-label')).toContainText('Current sequence frame');
 await page.locator('#import').click();await expect(page.locator('.card')).toHaveCount(41);
 const images=page.locator('.choose img'),policy=page.locator('#render-all');
 await expect(images.first()).toHaveAttribute('src',/^data:image/);
 await expect(images.last()).not.toHaveAttribute('src',/^data:image/);
 expect((await images.last().boundingBox()).height).toBeGreaterThan(100);
 // Browser simulation of Spectrum's native checked/change contract.
 const setPolicy=value=>policy.evaluate((el,value)=>{el.checked=value;el.dispatchEvent(new Event('change'));},value);
 await setPolicy(true);await expect.poll(()=>page.locator('.choose img[src]').count()).toBe(41);
 await setPolicy(false);await page.locator('[data-lut-role=technical]').click();
 await expect(images.first()).toHaveAttribute('src',/^data:image/);
 await expect(images.last()).not.toHaveAttribute('src',/^data:image/);
 await images.last().scrollIntoViewIfNeeded();await expect(images.last()).toHaveAttribute('src',/^data:image/);
 await setPolicy(true);await page.reload();await expect(policy).toHaveJSProperty('checked',true);
 expect(errors).toEqual([]);
});

test('native selection keeps rendered and queued thumbnails, original clears only the active stage',async({page})=>{
 await page.setViewportSize({width:700,height:500});const errors=await openNative(page,40);
 await page.locator('#import').click();await expect(page.locator('.card')).toHaveCount(41);
 await expect(page.locator('.choose img').nth(1)).toHaveAttribute('src',/^data:image/);
 await page.evaluate(()=>{window.previewNodes=[...document.querySelectorAll('.choose img')];window.previewSources=window.previewNodes.map(img=>img.getAttribute('src'));window.changedSources=[];new MutationObserver(records=>window.changedSources.push(...records.filter(r=>r.attributeName==='src'&&window.previewSources[window.previewNodes.indexOf(r.target)]!==null))).observe(document.getElementById('grid'),{subtree:true,attributes:true});});
 const firstLook=page.locator('.card').nth(1).locator('.choose');
 await firstLook.click();await firstLook.click();await page.locator('.card').first().locator('.choose').click();
 expect(await page.evaluate(()=>window.previewNodes.every((node,i)=>node===document.querySelectorAll('.choose img')[i]))).toBe(true);
 expect(await page.evaluate(()=>window.changedSources.length)).toBe(0);
 await expect(page.locator('.choose img').last()).not.toHaveAttribute('src',/^data:image/);
 await expect(page.locator('#creative-selection')).toHaveText('None');
 await page.locator('[data-lut-role=technical]').click();await firstLook.click();await expect(page.locator('#technical-selection')).toHaveText('Look 0');
 await page.locator('[data-lut-role=creative]').click();await firstLook.click();await page.locator('.card').first().locator('.choose').click();
 await expect(page.locator('#technical-selection')).toHaveText('Look 0');await expect(page.locator('#creative-selection')).toHaveText('None');
 await expect(page.locator('.header-links #details-toggle [data-icon=Properties]')).toHaveCount(1);
 await page.locator('#details-toggle').click();await expect(page.locator('.advanced')).toBeVisible();
 expect(errors).toEqual([]);
});
