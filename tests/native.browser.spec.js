import {APP_VERSION} from '../src/version.js';
import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
// Simulated Adobe APIs verify the bundled native entrypoint, not UXP compatibility.
async function openNative(page,count=1,helper=false,hasLumetri=true){
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(({count,helper,hasLumetri})=>{
  let png;
  delete window.TextEncoder;delete window.TextDecoder;
  const cube='LUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1';
  const files=()=>Array.from({length:count},(_,i)=>({name:count===1?'My look.cube':`Look ${i}.cube`,nativePath:`/test/${count===1?'My look':`Look ${i}`}.cube`,read:async()=>cube}));
  const sequence={guid:'test',name:'Disposable sequence',getPlayerPosition:async()=>({ticks:'1'}),getFrameSize:async()=>({width:1920,height:1080})};
  window.nativeIntensity=12;window.intensityWrites=[];
  const intensity={displayName:'Intensity',isTimeVarying:()=>false,getStartValue:()=>({value:{value:window.nativeIntensity}}),createKeyframe:value=>({value}),createSetValueAction:key=>()=>{window.nativeIntensity=key.value;window.intensityWrites.push(key.value);}};
  const params=[{displayName:'Basic Correction'},{displayName:'Intensity'},{displayName:'Creative'},intensity,{displayName:'Curves'}];
  const matches=['AE.ADBE Opacity','AE.ADBE Motion',...(hasLumetri?['AE.ADBE Lumetri']:[])];window.nativeEffects=matches;window.appendedEffects=0;
  const clip={getName:async()=> 'Test clip',getTrackIndex:async()=>0,getStartTime:async()=>({ticks:'0'}),getEndTime:async()=>({ticks:'100'}),getProjectItem:async()=>({getMediaFilePath:async()=>'/test/reference.png'}),getComponentChain:async()=>({getComponentCount:async()=>matches.length,createAppendComponentAction:component=>()=>{matches.push(component.matchName);window.appendedEffects++;},getComponentAtIndex:async i=>({getMatchName:async()=>matches[i],getParamCount:()=>params.length,getParam:j=>params[j]})})};
  sequence.getSelection=async()=>({getTrackItems:async()=>[clip]});
  const ppro={VideoFilterFactory:{createComponent:async matchName=>({matchName})},Project:{getActiveProject:async()=>({path:'/test/project.prproj',getActiveSequence:async()=>sequence,lockedAccess:fn=>fn(),executeTransaction:fn=>{fn({addAction:a=>a()});return true;}})},ClipProjectItem:{cast:x=>x},Exporter:{exportSequenceFrame:async()=>true}};
  const bridgeFiles={};window.helperRequests=[];window.helperAcknowledge=true;
  const bridgeFolder={getEntry:async name=>({read:async()=>JSON.stringify(name==='health.json'?{protocol:2,hostPid:42,ready:true,timestamp:Date.now(),stages:['creative','technical'],host:'com.adobe.PremierePro.26'}:bridgeFiles[name])}),createFile:async name=>({write:async text=>{const data=JSON.parse(text);bridgeFiles[name]=data;if(name==='request.json'){window.helperRequests.push(data);if(window.helperAcknowledge)bridgeFiles['result.json']={id:data.id,state:'selected',stage:data.stage,look:data.lut??'None'};}}})};
  const uxp={shell:{openExternal:async url=>{window.openedProjectUrl=url;return '';}},entrypoints:{setup:definition=>{if(typeof definition.plugin.create!=='function')throw Error('Missing plugin create lifecycle');setTimeout(()=>{definition.plugin.create();const c=document.createElement('canvas');c.width=8;c.height=4;const context=c.getContext('2d');context.fillStyle='red';context.fillRect(0,0,8,4);png=Uint8Array.from(atob(c.toDataURL().split(',')[1]),x=>x.charCodeAt(0));definition.panels.navigator.show();},0);}},storage:{formats:{binary:'binary'},localFileSystem:{getTemporaryFolder:async()=>({nativePath:'/temp',getEntry:async()=>({read:async()=>png.buffer}),createFile:async()=>({nativePath:'/temp/frame.png',read:async()=>png.buffer,delete:async()=>{}})}),createPersistentToken:async entry=>entry.nativePath,getEntryForPersistentToken:async token=>token==='/test'?({name:'test',nativePath:'/test',isFolder:true,getEntries:async()=>files()}):files().find(file=>file.nativePath===token),getFolder:async()=>helper?bridgeFolder:({name:'test',nativePath:'/test',isFolder:true,getEntries:async()=>files()}),getFileForOpening:async()=>files()}}};
  window.require=name=>name==='uxp'?uxp:ppro;
 },{count,helper,hasLumetri});
 await page.route('**/native-test',route=>route.fulfill({contentType:'text/html',body:readFileSyncHTML}));
 await page.route('**/index.js',async route=>route.fulfill({contentType:'text/javascript',body:await readFile('dist/index.js','utf8')}));
 await page.route('**/style.css',async route=>route.fulfill({contentType:'text/css',body:await readFile('dist/style.css','utf8')}));
 await page.goto('/native-test');return errors;
}
test('UXP bundle captures a host frame, imports a LUT and guides native Browse',async({page})=>{
 const errors=await openNative(page);await expect(page.locator('#app-version')).toHaveText(`v${APP_VERSION}`);await expect(page.locator('#app-version')).toBeVisible();await expect(page.locator('#connection-title')).toHaveText('Connected to Premiere Pro');await expect(page.locator('#source-label')).toContainText('Current sequence frame');
 await expect(page.locator('#empty-folder')).toBeVisible();await page.locator('#empty-folder').click();await expect(page.locator('#empty-state')).toBeHidden();await page.locator('#import').click();await expect(page.locator('.card')).toHaveCount(2);await expect(page.locator('.choose img').last()).toHaveAttribute('src',/^data:image\/png;base64,/);
 await page.locator('.card:not([data-lut-id=""]) .choose').click();await expect(page.locator('#creative-selection')).toHaveText('My look');await expect(page.locator('#lumetri-guide')).toBeHidden();await page.locator('#details-toggle').click();await page.locator('#prepare').click();await expect(page.locator('#lumetri-target')).toContainText('Creative');await expect(page.locator('#lut-path')).toHaveValue('/test/My look.cube');await expect(page.getByRole('status')).toContainText('Nothing has been applied automatically');
 await page.locator('[data-lut-role=technical]').click();await page.locator('.card:not([data-lut-id=""]) .choose').click();await page.locator('#prepare').click();await expect(page.locator('#lumetri-target')).toContainText('Basic Correction');await page.locator('#lock').click();await expect(page.locator('#lock')).toHaveText('Reference locked');await page.locator('#language').evaluate(el=>{el.selectedIndex=1;el.dispatchEvent(new Event('change'));});await expect(page.locator('#folder')).toHaveText('フォルダーを追加');await expect(page.locator('#lut-path')).toHaveValue('/test/My look.cube');await expect(page.locator('#lumetri-target')).toContainText('基本補正');await page.locator('#github-project').click();expect(await page.evaluate(()=>window.openedProjectUrl)).toBe('https://github.com/bernhardsf/lut-navigator');for(const [index,code,folder,diagnostics,target] of [[2,'es','Añadir carpeta','Copiar diagnóstico','Corrección básica'],[3,'de','Ordner hinzufügen','Diagnose kopieren','Einfache Korrektur']]){
  await page.locator('#language').evaluate((el,index)=>{el.selectedIndex=index;el.dispatchEvent(new Event('change'));},index);
  await expect(page.locator('#folder')).toHaveText(folder);await expect(page.locator('.header-links #diagnostics')).toHaveText(diagnostics);
  await expect(page.locator('#lumetri-target')).toContainText(target);if(code==='de'){await expect(page.locator('.input-lut')).toHaveCount(0);await expect(page.locator('#lumetri-target')).toContainText('Input LUT');}await expect(page.locator('#lut-path')).toHaveValue('/test/My look.cube');
  await page.reload();await expect(page.locator('html')).toHaveAttribute('lang',code);await expect(page.locator('#folder')).toHaveText(folder);
  await expect(page.locator('#language')).toHaveJSProperty('selectedIndex',index);
  await expect(page.locator('.card')).toHaveCount(2);await page.locator('#import').click();await expect(page.getByRole('status')).toContainText('0');await expect(page.getByRole('status')).not.toContainText('{added}');await page.locator('#details-toggle').click();await page.locator('[data-lut-role=technical]').click();await page.locator('.card:not([data-lut-id=""]) .choose').click();await page.locator('#prepare').click();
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


test('native thumbnail wiring applies only when connected, keeps previews, clears and cancels',async({page})=>{
 const errors=await openNative(page,1,true);
 await expect(page.locator('#source-label')).toContainText('Current sequence frame');
 await page.locator('#import').click();await expect(page.locator('.choose img').last()).toHaveAttribute('src',/^data:image/);
 const look=page.locator('.card').nth(1).locator('.choose');await look.click();
 expect(await page.evaluate(()=>window.helperRequests.length)).toBe(0);
 await page.locator('#details-toggle').click();
 await page.locator('.lumetri-helper-settings sp-action-button').first().click();
 await expect(page.locator('#status')).toContainText('Thumbnail clicks now select installed LUTs');
 await expect(page.locator('#lock')).toHaveJSProperty('disabled',true);
 await page.evaluate(()=>window.originalImages=[...document.querySelectorAll('.choose img')].map(x=>({node:x,src:x.src})));
 await look.click();await expect(page.locator('#status')).toHaveText('Lumetri Creative Look: My look');expect(await page.evaluate(()=>window.nativeIntensity)).toBe(100);
 await page.locator('.card-strength sp-slider').evaluate(el=>{el.value=37;el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'));});await expect(page.locator('#status')).toHaveText('Lumetri intensity: 37%');expect(await page.evaluate(()=>window.nativeIntensity)).toBe(37);
 expect(await page.evaluate(()=>window.originalImages.every(({node,src},i)=>node===document.querySelectorAll('.choose img')[i]&&node.src===src))).toBe(true);
 await page.locator('.card').first().locator('.choose').click();await expect(page.locator('#status')).toHaveText('Lumetri Creative Look: None');
 expect(await page.evaluate(()=>window.helperRequests.map(x=>x.lut))).toEqual(['My look',null]);
 await page.locator('[data-lut-role=technical]').click();await look.click();await expect(page.locator('#status')).toHaveText('Lumetri Input LUT: My look');
 expect(await page.evaluate(()=>window.helperRequests.length)).toBe(3);
 await page.locator('[data-lut-role=creative]').click();await page.evaluate(()=>window.helperAcknowledge=false);await look.click();
 await expect(page.locator('#status')).toContainText('Selecting LUT');
 await page.locator('.lumetri-helper-settings sp-action-button').nth(1).click();
 await expect(page.locator('#status')).toContainText('Lumetri selection stopped: Lumetri selection cancelled');
 await page.locator('.lumetri-helper-settings sp-action-button').first().click();await look.click();
 await expect(page.locator('#status')).toContainText('Not applied');
 expect(await page.evaluate(()=>window.helperRequests.length)).toBe(4);expect(errors).toEqual([]);
});


test('native folders restore after reload and can be forgotten without deleting files',async({page})=>{
 await openNative(page,3);await page.locator('#folder').click();await expect(page.locator('.card')).toHaveCount(4);await page.reload();await expect(page.locator('.card')).toHaveCount(4);
 await page.locator('#details-toggle').click();await page.locator('.library-location sp-action-button').click();await expect(page.locator('.card')).toHaveCount(1);await page.reload();await expect(page.locator('.card')).toHaveCount(1);await page.locator('#folder').click();await expect(page.locator('.card')).toHaveCount(4);
});
test('native creative intensity only changes the selected thumbnail and survives reload',async({page})=>{
 await openNative(page,2);await page.locator('#import').click();await expect(page.locator('.choose img').nth(1)).toHaveAttribute('src',/^data:image/);await page.locator('.choose').nth(1).click();
 await page.evaluate(()=>window.otherImage=document.querySelectorAll('.choose img')[0].src);
 const slider=page.locator('.card-strength sp-slider');await slider.evaluate(el=>{el.value=37;el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'));});await expect(page.locator('.intensity-value')).toHaveText('37%');
 expect(await page.evaluate(()=>document.querySelectorAll('.choose img')[0].src===window.otherImage)).toBe(true);
 await page.reload();await expect(page.locator('.card')).toHaveCount(3);await page.locator('.choose').nth(1).click();await expect(slider).toHaveJSProperty('value',37);await page.locator('[data-lut-role=technical]').click();await expect(slider).toHaveCount(0);
});


test('native thumbnail creates missing Lumetri once and reuses it',async({page})=>{
 const errors=await openNative(page,1,true,false);
 await expect(page.locator('#source-label')).toContainText('Current sequence frame');
 await page.locator('#import').click();
 const look=page.locator('.card').nth(1).locator('.choose');
 await look.click();await expect(page.locator('#status')).toContainText('Not applied');
 expect(await page.evaluate(()=>window.appendedEffects)).toBe(0);
 await page.locator('#details-toggle').click();await page.locator('.lumetri-helper-settings sp-action-button').first().click();
 await look.click();await expect(page.locator('#status')).toHaveText('Lumetri Creative Look: My look');
 await look.click();await expect(page.locator('#status')).toHaveText('Lumetri Creative Look: My look');
 expect(await page.evaluate(()=>window.appendedEffects)).toBe(1);
 expect(await page.evaluate(()=>window.nativeEffects)).toEqual(['AE.ADBE Opacity','AE.ADBE Motion','AE.ADBE Lumetri']);
 expect(await page.evaluate(()=>window.nativeIntensity)).toBe(100);expect(errors).toEqual([]);
});
