import {APP_VERSION} from '../src/version.js';
import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
// Simulated Adobe APIs verify the bundled native entrypoint, not UXP compatibility.
async function openNative(page,count=1,helper=false,hasLumetri=true,largeFrame=false,home='/test-home',persistNative=false){
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(({home,persistNative})=>{window.nativeHome=home;window.persistNativeFixture=persistNative;},{home,persistNative});
 await page.addInitScript(({count,helper,hasLumetri,largeFrame})=>{
  let png;
  delete window.TextEncoder;delete window.TextDecoder;
  const cube='LUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1';
  const files=()=>window.nativeFilesUnavailable?[]:Array.from({length:count},(_,i)=>({name:count===1?'My look.cube':`Look ${i}.cube`,nativePath:`/test/${count===1?'My look':`Look ${i}`}.cube`,read:async()=>cube}));
  const sequence={guid:'test',name:'Disposable sequence',getPlayerPosition:async()=>({ticks:'1'}),getFrameSize:async()=>({width:1920,height:1080})};
  const savedValue=(name,fallback)=>window.persistNativeFixture?JSON.parse(localStorage.getItem('native-fixture:'+name)??JSON.stringify(fallback)):fallback;
  const saveValue=(name,value)=>{if(window.persistNativeFixture)localStorage.setItem('native-fixture:'+name,JSON.stringify(value));};
  window.nativeWrites=0;window.nativeIntensity=savedValue('intensity',12);window.intensityWrites=[];
  const intensity={displayName:'Creative intensity',isTimeVarying:()=>false,getStartValue:()=>({value:{value:window.nativeIntensity}}),createKeyframe:value=>({value}),createSetValueAction:key=>()=>{window.nativeIntensity=key.value;window.intensityWrites.push(key.value);window.nativeWrites++;saveValue('intensity',key.value);}};
  const assetParam=name=>{let value=savedValue(name,0);return {displayName:name,isTimeVarying:async()=>false,getStartValue:async()=>({value:{value}}),createKeyframe:v=>({value:v}),createSetValueAction:key=>()=>{value=key.value;window.nativeWrites++;saveValue(name,value);}};};
  const params=[...['Technical','Creative'].flatMap(stage=>Array.from({length:8},(_,i)=>assetParam(stage+' asset '+(i+1)))),intensity,assetParam('Technical LUT'),assetParam('Creative LUT'),assetParam('Bypass LUTs')];window.bypassParam=params.at(-1);
  const matches=['AE.ADBE Opacity','AE.ADBE Motion',...(hasLumetri?['AE.ADBE Lumetri']:[])];if(savedValue('hasEffect',false))matches.push('AE.org.bernhardsf.LUTNavigatorColor');window.nativeEffects=matches;window.appendedEffects=0;
  const clip={getName:async()=> 'Test clip',getTrackIndex:async()=>0,getStartTime:async()=>({ticks:'0'}),getEndTime:async()=>({ticks:'100'}),getProjectItem:async()=>({getMediaFilePath:async()=>'/test/reference.png'}),getComponentChain:async()=>({getComponentCount:async()=>matches.length,createAppendComponentAction:component=>()=>{matches.push(component.matchName);window.appendedEffects++;saveValue('hasEffect',true);},getComponentAtIndex:async i=>({getMatchName:async()=>matches[i],getParamCount:()=>params.length,getParam:j=>params[j]})})};
  const audio={getComponentChain:async()=>({getComponentCount:async()=>1,getComponentAtIndex:async()=>({getMatchName:async()=>'AE.ADBE Volume'})})};
  window.videoSelectionCount=1;sequence.getSelection=async()=>{if(window.selectionReadGate)await window.selectionReadGate;return {getTrackItems:async()=>[...Array(window.videoSelectionCount).fill(clip),audio]};};
  const ppro={VideoFilterFactory:{createComponent:async matchName=>({matchName})},Project:{getActiveProject:async()=>({path:'/test/project.prproj',getActiveSequence:async()=>sequence,lockedAccess:fn=>fn(),executeTransaction:(fn,label)=>{if(label==='LUT Navigator Color: creative'&&window.nativeChangeError)throw Error(window.nativeChangeError);fn({addAction:a=>a()});return true;}})},ClipProjectItem:{cast:x=>x},Exporter:{exportSequenceFrame:async()=>{window.frameCaptures=(window.frameCaptures||0)+1;return true;}}};
  const assetFiles=new Map();
  const fileEntry=(name,initial)=>{let bytes=initial;return {write:async b=>{bytes=b;saveValue('asset:'+name,typeof b==='string'?{text:b}:{binary:Array.from(new Uint8Array(b))});},read:async()=>bytes};};
  const assetFolder={getEntry:async name=>{if(['LUT Navigator','Color','assets'].includes(name))return assetFolder;if(!assetFiles.has(name)){const saved=savedValue('asset:'+name,null);if(!saved)throw Error('missing');assetFiles.set(name,fileEntry(name,saved.text??new Uint8Array(saved.binary).buffer));}return assetFiles.get(name);},createFile:async name=>{const f=fileEntry(name);assetFiles.set(name,f);return f;}};
  const uxp={shell:{openExternal:async url=>{window.openedProjectUrl=url;return '';}},entrypoints:{setup:definition=>{if(typeof definition.plugin.create!=='function')throw Error('Missing plugin create lifecycle');setTimeout(()=>{definition.plugin.create();const c=document.createElement('canvas');c.width=largeFrame?960:8;c.height=largeFrame?540:4;const context=c.getContext('2d');context.fillStyle='red';context.fillRect(0,0,c.width,c.height);png=Uint8Array.from(atob(c.toDataURL().split(',')[1]),x=>x.charCodeAt(0));definition.panels.navigator.show();},0);}},storage:{formats:{binary:'binary'},localFileSystem:{getEntryWithUrl:async()=>assetFolder,getTemporaryFolder:async()=>({nativePath:'/temp',getEntry:async()=>({read:async()=>png.buffer}),createFile:async()=>({nativePath:'/temp/frame.png',read:async()=>png.buffer,delete:async()=>{}})}),createPersistentToken:async entry=>entry.nativePath,getEntryForPersistentToken:async token=>token==='/test'?({name:'test',nativePath:'/test',isFolder:true,getEntries:async()=>files()}):files().find(file=>file.nativePath===token),getFolder:async()=>({name:'test',nativePath:'/test',isFolder:true,getEntries:async()=>files()}),getFileForOpening:async()=>files()}}};
  window.require=name=>name==='uxp'?uxp:name==='os'?{homedir:()=>window.nativeHome}:ppro;
 },{count,helper,hasLumetri,largeFrame});
 await page.route('**/native-test',route=>route.fulfill({contentType:'text/html',body:readFileSyncHTML}));
 await page.route('**/index.js',async route=>route.fulfill({contentType:'text/javascript',body:await readFile('dist/index.js','utf8')}));
 await page.route('**/style.css',async route=>route.fulfill({contentType:'text/css',body:await readFile('dist/style.css','utf8')}));
 await page.goto('/native-test');return errors;
}
test('reopened panel restores the selected clip without timeline writes and follows host selection',async({page})=>{
 const errors=await openNative(page,1,false,false,false,'C:\\Users\\色 Grader',true);
 await page.locator('#import').click();await page.locator('.card:not([data-lut-id=""]) .choose').click();
 await page.locator('[data-lut-role=technical]').click();await page.locator('.card:not([data-lut-id=""]) .choose').click();
 await page.locator('[data-lut-role=creative]').click();
 await page.locator('.card-strength sp-slider').evaluate(el=>{el.value=49;el.dispatchEvent(new Event('change'));});
 await expect.poll(()=>page.evaluate(()=>window.nativeIntensity)).toBe(49);
 await page.reload();await expect(page.locator('#technical-selection')).toHaveText('My look');await expect(page.locator('#creative-selection')).toHaveText('My look');
 await expect(page.locator('.card-strength sp-slider')).toHaveJSProperty('value',49);
 expect(await page.evaluate(()=>window.nativeWrites)).toBe(0);expect(await page.evaluate(()=>window.appendedEffects)).toBe(0);
 await page.evaluate(()=>{window.nativeIntensity=63;});await expect(page.locator('.card-strength sp-slider')).toHaveJSProperty('value',63);
 expect(await page.evaluate(()=>window.nativeWrites)).toBe(0);
 await page.evaluate(()=>{window.videoSelectionCount=0;});await expect(page.locator('#creative-selection')).toHaveText('None');
 await page.evaluate(()=>{window.videoSelectionCount=1;});await expect(page.locator('#creative-selection')).toHaveText('My look');
 // Original .cube files may be absent on a receiving machine. The immutable
 // native asset library is sufficient to restore the saved grade's controls.
 await page.addInitScript(()=>{window.nativeFilesUnavailable=true;});await page.reload();
 await expect(page.locator('#creative-selection')).toHaveText('My look');await expect(page.locator('#technical-selection')).toHaveText('My look');
 await expect(page.locator('.card[data-lut-id^="native-asset:"]')).toHaveCount(1);expect(await page.evaluate(()=>window.nativeWrites)).toBe(0);expect(errors).toEqual([]);
});

test('Windows profile loads the shared UXP bundle and applies both stages',async({page})=>{
 const errors=await openNative(page,1,false,false,false,'C:\\Users\\色 Grader');
 await expect(page.locator('#connection-title')).toHaveText('Connected to Premiere Pro');
 await page.locator('#import').click();await expect(page.locator('.card')).toHaveCount(2);
 await page.locator('.card:not([data-lut-id=""]) .choose').click();await expect(page.locator('#creative-selection')).toHaveText('My look');
 await page.locator('[data-lut-role=technical]').click();await page.locator('.card:not([data-lut-id=""]) .choose').click();
 await expect(page.locator('#technical-selection')).toHaveText('My look');expect(await page.evaluate(()=>window.appendedEffects)).toBe(1);expect(errors).toEqual([]);
});

test('UXP bundle captures a host frame, imports a LUT and guides native Browse',async({page})=>{
 const errors=await openNative(page);await expect(page.locator('#app-version')).toHaveText(`v${APP_VERSION}`);await expect(page.locator('#app-version')).toBeVisible();await expect(page.locator('#connection-title')).toHaveText('Connected to Premiere Pro');await expect(page.locator('#source-label')).toContainText('Current sequence frame');
 await expect(page.locator('#empty-folder')).toBeVisible();await page.locator('#empty-folder').click();await expect(page.locator('#empty-state')).toBeHidden();await page.locator('#import').click();await expect(page.locator('.card')).toHaveCount(2);await expect(page.locator('.choose img').last()).toHaveAttribute('src',/^data:image\/png;base64,/);
 await page.locator('.card:not([data-lut-id=""]) .choose').click();await expect(page.locator('#creative-selection')).toHaveText('My look');await expect(page.locator('#lumetri-guide')).toBeHidden();await page.locator('#details-toggle').click();await page.locator('#prepare').click();await expect(page.locator('#lumetri-target')).toContainText('Creative');await expect(page.locator('#lut-path')).toHaveValue('/test/My look.cube');await expect(page.getByRole('status')).toContainText('Optional manual Lumetri workflow');
 await page.locator('[data-lut-role=technical]').click();await page.locator('.card:not([data-lut-id=""]) .choose').click();await page.locator('#prepare').click();await expect(page.locator('#lumetri-target')).toContainText('Basic Correction');await page.locator('#lock').click();await expect(page.locator('#lock')).toHaveText('Following');await page.locator('#language').evaluate(el=>{el.selectedIndex=1;el.dispatchEvent(new Event('change'));});await expect(page.locator('#folder')).toHaveText('フォルダーを追加');await expect(page.locator('#lut-path')).toHaveValue('/test/My look.cube');await expect(page.locator('#lumetri-target')).toContainText('基本補正');await page.locator('#github-project').click();expect(await page.evaluate(()=>window.openedProjectUrl)).toBe('https://github.com/bernhardsf/lut-navigator');for(const [index,code,folder,diagnostics,target] of [[2,'es','Añadir carpeta','Copiar diagnóstico','Corrección básica'],[3,'de','Ordner hinzufügen','Diagnose kopieren','Einfache Korrektur']]){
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


test('native thumbnail applies without a helper, preserves previews and sets intensity',async({page})=>{
 const errors=await openNative(page,1,false,false);
 await page.locator('#import').click();const look=page.locator('.card').nth(1).locator('.choose');
 await expect(page.locator('.choose img').last()).toHaveAttribute('src',/^data:image/);
 await page.evaluate(()=>window.originalImages=[...document.querySelectorAll('.choose img')].map(x=>({node:x,src:x.src})));
 await look.click();await expect(page.locator('#status')).toHaveText('LUT Navigator Color · Creative: My look');
 await page.locator('.card-strength sp-slider').evaluate(el=>{el.value=37;el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'));});
 await expect(page.locator('#status')).toHaveText('Creative intensity: 37%');expect(await page.evaluate(()=>window.nativeIntensity)).toBe(37);
 expect(await page.evaluate(()=>window.originalImages.every(({node,src},i)=>node===document.querySelectorAll('.choose img')[i]&&node.src===src))).toBe(true);
 await page.locator('.card').first().locator('.choose').click();await expect(page.locator('#status')).toHaveText('LUT Navigator Color · Creative: None');
 await page.locator('[data-lut-role=technical]').click();await look.click();await expect(page.locator('#status')).toHaveText('LUT Navigator Color · Technical: My look');
 expect(await page.evaluate(()=>window.appendedEffects)).toBe(1);expect(errors).toEqual([]);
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


test('native thumbnail adds its own effect once and preserves an existing Lumetri',async({page})=>{
 const errors=await openNative(page,1,false,true);await page.locator('#import').click();
 const look=page.locator('.card').nth(1).locator('.choose');await look.click();await expect(page.locator('#status')).toHaveText('LUT Navigator Color · Creative: My look');
 await look.click();await expect(page.locator('#status')).toHaveText('LUT Navigator Color · Creative: My look');
 expect(await page.evaluate(()=>window.appendedEffects)).toBe(1);
 expect(await page.evaluate(()=>window.nativeEffects)).toEqual(['AE.ADBE Opacity','AE.ADBE Motion','AE.ADBE Lumetri','AE.org.bernhardsf.LUTNavigatorColor']);expect(errors).toEqual([]);
});

test('hold bypasses the host effect while keeping every thumbnail unchanged, blur restores it',async({page})=>{
 const errors=await openNative(page);await page.locator('#import').click();await page.locator('.choose').nth(1).click();await expect(page.locator('#status')).toContainText('Creative: My look');
 await page.evaluate(()=>{window.heldImages=[...document.querySelectorAll('.choose img')].map(node=>({node,src:node.src}));window.thumbMutations=[];new MutationObserver(records=>window.thumbMutations.push(...records)).observe(document.querySelector('#grid'),{childList:true,subtree:true,attributes:true,attributeFilter:['src']});});
 const button=page.locator('#original');await button.dispatchEvent('pointerdown',{button:0});await expect(button).toHaveAttribute('aria-pressed','true');
 expect(await page.evaluate(async()=>Boolean((await window.bypassParam.getStartValue()).value.value))).toBe(true);
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await expect(button).toHaveAttribute('aria-pressed','false');
 expect(await page.evaluate(async()=>Boolean((await window.bypassParam.getStartValue()).value.value))).toBe(false);
 expect(await page.evaluate(()=>window.heldImages.every(({node,src},i)=>node===document.querySelectorAll('.choose img')[i]&&node.src===src)&&window.thumbMutations.length===0)).toBe(true);expect(errors).toEqual([]);
});
test('native thumbnail resolution follows the size slider without recapturing or replacing image nodes',async({page})=>{
 await page.setViewportSize({width:1400,height:1000});const errors=await openNative(page,1,false,false,true);await page.locator('#import').click();
 const image=page.locator('.choose img').first();await expect(image).toHaveAttribute('data-render-width',/^[0-9]+$/);
 const expectedWidth=()=>page.locator('.card').first().evaluate(el=>Math.min(960,Math.ceil((parseFloat(el.style.width)-2)/32)*32));
 await page.evaluate(()=>{window.firstImage=document.querySelector('.choose img');window.initialCaptures=window.frameCaptures;});
 const slider=page.locator('#preview-size');await slider.evaluate(el=>{el.value=160;el.dispatchEvent(new Event('input'));});await expect(image).toHaveAttribute('data-render-width',String(await expectedWidth()));expect(Number(await image.getAttribute('data-render-width'))).toBeLessThan(250);
 await slider.evaluate(el=>{el.value=600;el.dispatchEvent(new Event('input'));});await expect(image).toHaveAttribute('data-render-width',String(await expectedWidth()));expect(Number(await image.getAttribute('data-render-width'))).toBeGreaterThan(550);
 expect(await page.evaluate(()=>window.firstImage===document.querySelector('.choose img')&&window.frameCaptures===window.initialCaptures)).toBe(true);expect(errors).toEqual([]);
});

test('native intensity updates during continuous dragging every 100ms and flushes on release',async({page})=>{
 const errors=await openNative(page,2);await page.locator('#import').click();await page.locator('.choose').nth(1).click();await expect(page.locator('#status')).toContainText('Creative:');
 await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+1000));await page.evaluate(()=>{window.intensityWrites=[];window.unchangedOriginal=document.querySelector('.choose img').src;});
 const slider=page.locator('.card-strength sp-slider');
 const move=n=>slider.evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'));},n);
 await move(20);await page.clock.runFor(40);await move(35);await page.clock.runFor(40);await move(45);await page.clock.runFor(19);
 expect(await page.evaluate(()=>window.intensityWrites)).toEqual([]);
 await page.clock.runFor(1);await expect.poll(()=>page.evaluate(()=>window.intensityWrites)).toEqual([45]);
 await move(50);await page.clock.runFor(50);await move(60);await page.clock.runFor(50);
 await expect.poll(()=>page.evaluate(()=>window.intensityWrites)).toEqual([45,60]);
 await move(75);await page.clock.runFor(10);await slider.evaluate(el=>el.dispatchEvent(new Event('change')));
 await expect.poll(()=>page.evaluate(()=>window.intensityWrites)).toEqual([45,60,75]);
 await slider.evaluate(el=>el.dispatchEvent(new Event('change')));await page.clock.runFor(150);
 expect(await page.evaluate(()=>window.intensityWrites)).toEqual([45,60,75]);
 expect(await page.evaluate(()=>document.querySelector('.choose img').src===window.unchangedOriginal)).toBe(true);
 await move(10);await page.locator('[data-lut-role=technical]').click();await page.clock.runFor(150);
 expect(await page.evaluate(()=>window.intensityWrites)).toEqual([45,60,75]);expect(errors).toEqual([]);
});

test('slow native intensity writes coalesce dragging and release into the latest value',async({page})=>{
 const errors=await openNative(page,2);await page.locator('#import').click();await page.locator('.choose').nth(1).click();await expect(page.locator('#status')).toContainText('Creative:');
 await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+1000));await page.evaluate(()=>{window.intensityWrites=[];window.selectionReadGate=new Promise(resolve=>window.releaseSelectionRead=resolve);});
 const slider=page.locator('.card-strength sp-slider');
 const move=n=>slider.evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input'));},n);
 await move(20);await page.clock.runFor(100); // First host call is still waiting.
 await move(40);await page.clock.runFor(100);
 await move(60);await page.clock.runFor(100);
 await move(75);await slider.evaluate(el=>el.dispatchEvent(new Event('change')));
 expect(await page.evaluate(()=>window.intensityWrites)).toEqual([]);
 await page.evaluate(()=>{window.selectionReadGate=null;window.releaseSelectionRead();});
 await expect.poll(()=>page.evaluate(()=>window.intensityWrites)).toEqual([20,75]);
 await page.clock.runFor(200);expect(await page.evaluate(()=>window.intensityWrites)).toEqual([20,75]);
 await expect(page.locator('#status')).toHaveText('Creative intensity: 75%');expect(errors).toEqual([]);
});

test('linked audio applies successfully; failed video selections never become selected LUTs',async({page})=>{
 await openNative(page,2);await page.locator('#import').click();
 await page.evaluate(()=>window.videoSelectionCount=0);await page.locator('.choose').nth(1).click();
 await expect(page.locator('#status')).toContainText('Select a video clip');await expect(page.locator('#creative-selection')).toHaveText('None');
 expect(await page.evaluate(()=>window.appendedEffects)).toBe(0);
 await page.evaluate(()=>window.videoSelectionCount=1);await page.locator('.choose').nth(1).click();
 await expect(page.locator('#status')).toContainText('Creative: Look 0');
 await page.evaluate(()=>window.videoSelectionCount=2);await page.locator('.choose').nth(2).click();
 await expect(page.locator('#status')).toContainText('only one video');await expect(page.locator('#creative-selection')).toHaveText('Look 0');
 await expect(page.locator('.card.selected')).toHaveAttribute('data-lut-id','/test/Look 0.cube');
});


test('native comparison and application reasons translate fully and follow language changes',async({page})=>{
 const errors=await openNative(page);await page.locator('#import').click();
 await page.evaluate(()=>window.videoSelectionCount=0);
 await page.locator('#original').dispatchEvent('pointerdown',{button:0});
 await expect(page.locator('#status')).toHaveText('LUT comparison stopped: Select a video clip in the timeline, then click a LUT.');
 for(const [index,expected] of [
  [3,'LUT-Vergleich gestoppt: Einen Videoclip in der Timeline auswählen und dann eine LUT anklicken.'],
  [2,'Comparación de LUT detenida: Selecciona un clip de vídeo en la línea de tiempo y haz clic en una LUT.'],
  [1,'LUT の比較を停止しました: タイムラインでビデオクリップを選択してから、LUT をクリックしてください。']
 ]){
  await page.locator('#language').evaluate((el,index)=>{el.selectedIndex=index;el.dispatchEvent(new Event('change'));},index);
  await expect(page.locator('#status')).toHaveText(expected);
 }
 await page.locator('#language').evaluate(el=>{el.selectedIndex=3;el.dispatchEvent(new Event('change'));});
 await page.locator('.choose').nth(1).click();
 await expect(page.locator('#status')).toHaveText('LUT-Anwendung gestoppt: Einen Videoclip in der Timeline auswählen und dann eine LUT anklicken.');
 await page.evaluate(()=>window.videoSelectionCount=2);await page.locator('.choose').nth(1).click();
 await expect(page.locator('#status')).toHaveText('LUT-Anwendung gestoppt: Nur einen Videoclip auswählen; verknüpftes Audio kann ausgewählt bleiben.');
 expect(errors).toEqual([]);
});

test('nested native errors translate the wrapper and reason while preserving unknown host details',async({page})=>{
 const errors=await openNative(page);await page.locator('#import').click();
 await page.locator('#language').evaluate(el=>{el.selectedIndex=3;el.dispatchEvent(new Event('change'));});
 await page.evaluate(()=>window.nativeChangeError='Premiere rejected the native effect change.');await page.locator('.choose').nth(1).click();
 await expect(page.locator('#status')).toHaveText('LUT-Anwendung gestoppt: LUT Navigator Color wurde hinzugefügt, aber die LUT-Änderung wurde nicht bestätigt: Premiere hat die Änderung des nativen Effekts abgelehnt.');
 await page.evaluate(()=>window.nativeChangeError='Host error 42: /test/My look.cube');await page.locator('.choose').nth(1).click();
 await expect(page.locator('#status')).toHaveText('LUT-Anwendung gestoppt: Host error 42: /test/My look.cube');expect(errors).toEqual([]);
});
