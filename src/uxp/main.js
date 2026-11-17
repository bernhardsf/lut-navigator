import {createMomentaryBypass} from '../core/momentary-bypass.js';
import {thumbnailDimensions,resizeFrame} from '../core/thumbnail.js';
import {createNativeColor} from '../adapters/native-color.js';
import {resolveNativeSelection} from '../adapters/native-selection.js';
import {createColorAssetStore} from '../core/color-asset.js';
import {createParsedLutCache} from '../adapters/parsed-lut-cache.js';
import {createLutStore} from '../adapters/lut-store.js';
import {createCache} from '../core/cache.js';
import {createLibraryStorage} from '../adapters/library-storage.js';
import {APP_VERSION} from '../version.js';
import './compat.js';
import {markSelection} from '../selection.js';
import {createPreviewQueue} from './preview-queue.js';
import {message,t,translatedError} from '../i18n.js';
import {setControl} from '../icons.js';
import {createPremiereHost} from '../adapters/premiere.js';
import {renderPixels} from '../core/cube.js';
import {decodeFrame,pngUrl,fitFrame} from '../core/png.js';
import {filterLibrary} from '../core/library.js';
import {setupPanelLayout} from '../panel-layout.js';
import {bindPanelControls} from '../panel-controls.js';
const uxp=require('uxp'),ppro=require('premierepro');
const host=createPremiereHost(ppro,uxp);
const lutStore=createLutStore(32*1024*1024,{disk:createParsedLutCache(uxp)}),previewCache=createCache(24*1024*1024);
let comparison,comparisonRevision=0,cancelIntensity=()=>{};
let sourceRevision=0,renderSelected=()=>{},resizeThumbnails=()=>{},resizeTimer;
const libraryStorage=createLibraryStorage(uxp.storage.localFileSystem,localStorage);
const $=id=>document.getElementById(id);
let started=false,timer,busy=false,follow=true,frame=null,key='',version=0,items=[],filter='all',selected=null,role='creative',slots={technical:null,creative:null},original=false,panel,layout,failures=0;
const nativeAssets=createColorAssetStore(uxp,require('os').homedir());
let renderQueue=null,renderAll=false,nativeColor=createNativeColor({ppro,assets:nativeAssets,loadLut:item=>lutStore.load(item)}),confirmedCreative=null,intensityBusy=false,selectionBusy=false;
let hostSignature=null,hostSyncBusy=false,hostSyncAfter=0;
try{renderAll=localStorage.getItem('lut-navigator:render-all')==='true';}catch{}
let metadata={};try{metadata=JSON.parse(localStorage.getItem('navigator:uxp:metadata')||'{}');}catch{}
if(!metadata||typeof metadata!=='object'||Array.isArray(metadata))metadata={};
function status(source,params){message($('status'),source,params);}
function persist(item){metadata[item.path]={favorite:item.favorite,tags:item.tags,usedAt:item.usedAt,strength:item.strength,assetId:item.assetId};try{localStorage.setItem('navigator:uxp:metadata',JSON.stringify(metadata));}catch{status('Preferences could not be saved.');}}
function bind(id,fn){$(id).addEventListener('click',()=>Promise.resolve().then(fn).catch(()=>{failures++;status('Operation failed. Retry or copy diagnostics.');}));}
function syncSelection(){selected=slots[role];$('selection').hidden=!selected;if(selected){$('selection-name').textContent=selected.name;$('tags').value=selected.tags.join(', ');}$('prepare').disabled=!!selected?.nativeLut;$('lumetri-guide').hidden=true;}
function paintSelection(){layout.render(role,name=>slots[name]);markSelection($('grid'),selected?.path||'');syncIntensity();}
async function syncHostSelection(){
 if(!started||!layout||hostSyncBusy||restoring||selectionBusy||intensityBusy||nativeColor.busy||comparison?.busy||Date.now()<hostSyncAfter)return;
 hostSyncBusy=true;const request=selectionRequest;let snapshot;
 try{
  snapshot=await nativeColor.inspect();if(snapshot.signature===hostSignature)return;
  const next=await resolveNativeSelection(snapshot,{assets:nativeAssets,items,loadLut:item=>lutStore.load(item),metadata});
  if(request!==selectionRequest||selectionBusy||intensityBusy||nativeColor.busy||comparison?.busy||Date.now()<hostSyncAfter)return;
  if((await nativeColor.inspect()).signature!==snapshot.signature)return;
  const otherRole=role==='creative'?'technical':'creative',beforeOther=JSON.stringify([slots[otherRole]?.path,slots[otherRole]?.strength]);
  const beforeSelected=slots[role]?.path,beforeStrength=slots[role]?.strength;
  slots=next;hostSignature=snapshot.signature;
  confirmedCreative=slots.creative?{path:slots.creative.path,fingerprint:snapshot.fingerprint,percent:snapshot.intensity}:null;
  syncSelection();
  const needsDraw=beforeOther!==JSON.stringify([slots[otherRole]?.path,slots[otherRole]?.strength])||[slots.technical,slots.creative].some(item=>item&&!items.some(source=>source.path===item.path));
  if(needsDraw)draw();else{paintSelection();if(beforeSelected===selected?.path&&beforeStrength!==selected?.strength&&selected)renderSelected(selected);}
 }catch(error){
  if(request!==selectionRequest||selectionBusy||intensityBusy||nativeColor.busy||comparison?.busy)return;
  if(slots.technical||slots.creative){slots={technical:null,creative:null};confirmedCreative=null;syncSelection();draw();}
  hostSignature=null;
  if(snapshot)status('LUT application stopped: {reason}',{reason:()=>translatedError(error)});
 }finally{hostSyncBusy=false;}
}
let selectionRequest=0;
async function selectItem(item){
 const request=++selectionRequest,requestedRole=role;
 if(selectionBusy||comparison?.busy||nativeColor?.busy||intensityBusy){status('Wait for the current LUT change.');return;}
 if(item){try{await lutStore.load(item);}catch{status('This LUT cannot be previewed or applied. Check the file format.');return;}}
 if(request!==selectionRequest||requestedRole!==role)return;
 const applyingRole=role;selectionBusy=true;hostSyncAfter=Date.now()+1200;status('Applying LUT Navigator Color…');
 try{if(applyingRole==='creative')confirmedCreative=null;const result=await nativeColor.apply(item,applyingRole);slots[applyingRole]=item;if(item){item.assetId=result.assetId;item.usedAt=Date.now();persist(item);}hostSignature=null;syncSelection();paintSelection();if(applyingRole==='creative'&&item){confirmedCreative={path:item.path,fingerprint:result.fingerprint,percent:Math.round(item.strength*100)};}follow=false;setControl($('lock'),'LockClosed','Reference locked');$('lock').setAttribute('aria-pressed','true');status(applyingRole==='creative'?'LUT Navigator Color · Creative: {name}':'LUT Navigator Color · Technical: {name}',{name:result.look});}
 catch(error){failures++;status('LUT application stopped: {reason}',{reason:()=>translatedError(error)});}finally{selectionBusy=false;syncIntensity();}
}
function setupNativeColor(){
 const section=document.createElement('section');section.className='native-color-settings';
 const note=document.createElement('p');message(note,'LUT Navigator Color applies LUTs directly to the selected clip. Its native effect must be installed. LUT assets are stored in your user Library; include that library when moving projects.');
 section.appendChild(note);$('details-content').appendChild(section);
}
function guide(){if(!selected)return;layout.openDetails();$('lumetri-guide').hidden=false;$('lut-path').value=selected.path;message($('lumetri-target'),role==='technical'?'Basic Correction → Input LUT → Browse…':'Creative → Look → Browse…');status('Optional manual Lumetri workflow. This does not replace LUT Navigator Color.');}
async function importEntries(entries){let added=0;for(const file of entries){if(items.some(item=>item.path===file.nativePath))continue;const saved=metadata[file.nativePath]||{};items.push({name:file.name.replace(/\.cube$/i,''),path:file.nativePath,file,favorite:saved.favorite===true,tags:Array.isArray(saved.tags)?saved.tags.filter(x=>typeof x==='string'):[],usedAt:Number(saved.usedAt)||0,strength:Number.isFinite(saved.strength)?Math.max(0,Math.min(1,saved.strength)):1,assetId:saved.assetId});added++;}if(added)hostSignature=null;status('Indexed {added} LUTs. Files are validated as previews load.',{added});draw();void syncHostSelection();}
function syncIntensity(){
 cancelIntensity();
 document.querySelectorAll('.card-strength').forEach(x=>x.remove());
 if(role!=='creative'||!selected)return;
 const item=selected,card=Array.from($('grid').children).find(x=>x.dataset.lutId===item.path);if(!card)return;
 const control=document.createElement('div');control.className='card-strength';const label=document.createElement('span');message(label,'Intensity');
 const slider=document.createElement('sp-slider');slider.min=0;slider.max=100;slider.step=1;slider.value=Math.round(item.strength*100);slider.setAttribute('aria-label',t('Creative intensity'));slider.title=t(nativeColor&&confirmedCreative?.path===item.path?'Updates Premiere every 100 ms while dragging; release to apply immediately.':'Apply this Creative LUT to the selected clip before changing its intensity.');
 const value=document.createElement('span');value.className='intensity-value';value.textContent=slider.value+'%';
 let previewTimer,hostTimer=null,pending=null,ready=false,running=false,closed=false;
 const confirmation=confirmedCreative;let lastApplied=confirmation?.percent;
 cancelIntensity=()=>{closed=true;pending=null;clearTimeout(previewTimer);clearTimeout(hostTimer);};
 const current=()=>!closed&&slider.isConnected&&selected===item&&role==='creative'&&confirmedCreative===confirmation;
 async function applyPending(){
  if(running||!ready||pending===null||!current())return;
  const percent=pending;pending=null;ready=false;
  if(!confirmation||confirmation.path!==item.path){status('Apply this Creative LUT to the selected clip before changing its intensity.');return;}
  if(percent===lastApplied)return;
  if(nativeColor.busy||intensityBusy||comparison?.busy){status('Wait for the current LUT change.');return;}
  running=true;intensityBusy=true;
  try{await nativeColor.setIntensity(percent,confirmation.fingerprint);lastApplied=percent;confirmation.percent=percent;if(current())status('Creative intensity: {value}%',{value:percent});}
  catch(error){if(current())status('LUT application stopped: {reason}',{reason:()=>translatedError(error)});}
  finally{running=false;intensityBusy=false;if(current())void applyPending();}
 }
 function update(immediate){
  hostSyncAfter=Date.now()+1200;
  const percent=Math.max(0,Math.min(100,Math.round(Number(slider.value))));if(!Number.isFinite(percent))return;
  item.strength=percent/100;value.textContent=percent+'%';persist(item);
  clearTimeout(previewTimer);previewTimer=setTimeout(()=>{if(current())renderSelected(item);},40);
  pending=percent;
  // Keep the current 100 ms window while dragging: newer input replaces the value,
  // not the deadline. Slow host writes stay serialized and drain only the latest value.
  if(immediate){clearTimeout(hostTimer);hostTimer=null;ready=true;void applyPending();}
  else if(hostTimer===null&&!ready)hostTimer=setTimeout(()=>{hostTimer=null;ready=true;void applyPending();},100);
 }
 slider.addEventListener('input',()=>update(false));
 slider.addEventListener('change',()=>update(true));
 control.appendChild(label);control.appendChild(slider);control.appendChild(value);card.appendChild(control);
}
let librarySection;
function setupLibrarySettings(){
 librarySection=document.createElement('section');librarySection.className='library-settings';$('details-content').appendChild(librarySection);renderLocations();
}
function renderLocations(){
 if(!librarySection)return;librarySection.innerHTML='';
 const refresh=document.createElement('sp-action-button');setControl(refresh,'History','Rescan LUT folders');refresh.addEventListener('click',()=>restoreLibrary());librarySection.appendChild(refresh);
 for(const record of libraryStorage.list()){
  const row=document.createElement('div');row.className='library-location';const name=document.createElement('span');name.textContent=record.name;name.title=record.path;
  const remove=document.createElement('sp-action-button');setControl(remove,'Close','Forget location');remove.title=record.path;
  remove.addEventListener('click',async()=>{libraryStorage.forget(record.path);await restoreLibrary();});row.appendChild(name);row.appendChild(remove);librarySection.appendChild(row);
 }
}
let restoring=false;
async function restoreLibrary(){
 if(restoring||nativeColor?.busy||intensityBusy)return;restoring=true;
 try{const result=await libraryStorage.restore();const previous={technical:slots.technical?.path,creative:slots.creative?.path};lutStore.clear();previewCache.clear();items=[];await importEntries(result.entries);for(const name of ['technical','creative'])slots[name]=items.find(x=>x.path===previous[name])||null;syncSelection();draw();renderLocations();if(result.unavailable.length)status('{count} saved locations are unavailable. Reconnect the drive or add the folder again.',{count:result.unavailable.length});}
 catch{status('Could not restore saved LUT locations. Add the folder again.');}finally{restoring=false;hostSignature=null;void syncHostSelection();}
}
function draw(){
 cancelIntensity();
 clearTimeout(resizeTimer);resizeThumbnails=()=>{};renderQueue?.stop();renderQueue=null;
 const generation=++version,grid=$('grid');grid.innerHTML='';layout.render(role,name=>slots[name]);
 const currentItems=items.map(item=>item.path===slots[role]?.path?slots[role]:item);
 if(slots[role]&&!currentItems.some(item=>item.path===slots[role].path))currentItems.unshift(slots[role]);
 const visible=filterLibrary(currentItems,{query:$('search').value,filter});$('count').textContent=String(currentItems.length);$('visible-count').textContent=String(visible.length);
 $('empty-state').hidden=!!frame&&visible.length>0;$('empty-folder').hidden=items.length>0;message($('empty'),!frame?'Open a sequence to preview the current frame.':items.length?'No matching LUTs.':'Choose a LUT folder to browse your looks.');
 if(!frame)return;
 const source=frame,revision=sourceRevision,browsingRole=role,other=slots[role==='creative'?'technical':'creative'];
 let thumbnailSource,pass=0;const jobsByPath=new Map();
 const pending=[];
 for(const item of [{path:'',name:t('No LUT / Original')},...visible]){
  const card=document.createElement('div');card.className='card';card.dataset.lutId=item.path;
  const choose=document.createElement('div');choose.className='choose';choose.setAttribute('tabindex','0');choose.setAttribute('role','button');choose.setAttribute('aria-label',t('Preview {name}',{name:item.name}));
  const image=document.createElement('img');image.alt=item.name;
  const copy=document.createElement('div');copy.className='card-copy';const name=document.createElement('strong');name.textContent=item.name;copy.appendChild(name);choose.appendChild(image);choose.appendChild(copy);choose.setAttribute('aria-pressed',String(selected===item));choose.addEventListener('click',()=>selectItem(item.path?item:null));choose.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectItem(item.path?item:null);}});
  const favorite=document.createElement('sp-action-button');favorite.className='favorite';setControl(favorite,item.favorite?'Star':'StarOutline');favorite.setAttribute('aria-pressed',String(item.favorite));favorite.setAttribute('aria-label',t('Favorite {name}',{name:item.name}));favorite.addEventListener('click',()=>{item.favorite=!item.favorite;persist(item);draw();});
  if(selected===item){const badge=document.createElement('span');badge.className='selection-badge';message(badge,'Selected');choose.appendChild(badge);}
  if(!item.path)choose.title=t('Clear this stage; keep the other stage.');
  card.appendChild(choose);if(item.path)card.appendChild(favorite);grid.appendChild(card);
  let renderId=0;
  const job={card,async render(){
   const id=++renderId,currentPass=pass,scaled=thumbnailSource,amount=browsingRole==='creative'?(item.strength??1):(other?.strength??1);
   const cacheKey=JSON.stringify([revision,scaled.width,scaled.height,browsingRole,other?.path,item.path,amount]);
   let png=previewCache.get(cacheKey);
   if(!png){
    const candidate=await lutStore.load(item.path?item:null),fixed=await lutStore.load(other);
    if(generation!==version||id!==renderId||currentPass!==pass)return;
    const stages=browsingRole==='technical'?[candidate,fixed&&{lut:fixed,amount}]:[fixed,candidate&&{lut:candidate,amount}];
    png=pngUrl({...scaled,pixels:renderPixels(scaled.pixels,stages.filter(Boolean))});previewCache.set(cacheKey,png,png.length*2);
   }
   if(generation===version&&id===renderId&&currentPass===pass){image.src=png;image.dataset.renderWidth=String(scaled.width);}
  }};
  jobsByPath.set(item.path,job);pending.push(job);
 }
 renderSelected=item=>{const job=jobsByPath.get(item.path);if(job)void job.render().catch(()=>status('Could not render a LUT preview.'));};
 paintSelection();panel.layout();
 const root=document.querySelector('.library-scroll');
 resizeThumbnails=()=>{
  if(generation!==version)return;
  const dimensions=thumbnailDimensions(source,panel.cardWidth);
  if(thumbnailSource?.width===dimensions.width&&thumbnailSource?.height===dimensions.height)return;
  pass++;renderQueue?.stop();thumbnailSource=resizeFrame(source,dimensions.width,dimensions.height);
  renderQueue=createPreviewQueue({jobs:pending,renderAll:()=>renderAll,isVisible:job=>{
  const bounds=root.getBoundingClientRect(),rect=job.card.getBoundingClientRect();
  return rect.bottom>bounds.top&&rect.top<bounds.bottom&&rect.right>bounds.left&&rect.left<bounds.right;
 },isNearby:job=>{
  const bounds=root.getBoundingClientRect(),rect=job.card.getBoundingClientRect(),margin=2*(rect.height+12);
  return rect.bottom>bounds.top-margin&&rect.top<bounds.bottom+margin&&rect.right>bounds.left&&rect.left<bounds.right;
 },onError:()=>{failures++;status('Could not render a LUT preview.');}});
 };resizeThumbnails();
}

async function refresh(){
 if(busy||original||comparison?.busy||nativeColor.busy||(!follow&&frame))return;busy=true;const captureComparisonRevision=comparisonRevision;
 try{
  const context=await host.context();
  if(!context){if(frame){frame=null;key='';draw();}message($('connection-title'),'No active sequence');message($('connection-detail'),'Open a sequence to preview the current frame.');return;}
  message($('connection-title'),'Connected to Premiere Pro');$('connection-detail').removeAttribute('data-localized');$('connection-detail').textContent=context.name;
  if(context.key===key&&frame)return;
  const bytes=await host.capture(context);
  // Lock may have changed during the asynchronous capture.
  if(captureComparisonRevision!==comparisonRevision||original||comparison?.busy||nativeColor.busy||!follow&&frame)return;
  frame=decodeFrame(bytes);sourceRevision++;previewCache.clear();key=context.key;message($('source-label'),'Current sequence frame · includes existing effects');draw();
 }catch{failures++;status('Frame capture failed. Open a sequence and retry.');}finally{busy=false;}
}
function sizePreviews(){
 if(frame)for(const card of document.querySelectorAll('.card')){
  // Reserve full image height before PNG generation so offscreen cards stay offscreen.
  const width=parseFloat(card.style.width)||card.clientWidth;
  card.querySelector('.choose img').style.height=`${Math.max(1,Math.round((width-2)*frame.height/frame.width))}px`;
 }
 clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>resizeThumbnails(),160);
 renderQueue?.wake();
}
function start(){
 if(started)return;started=true;document.body.classList.add('host-uxp');layout=setupPanelLayout({native:true});panel=bindPanelControls({redraw:draw,onLayout:sizePreviews});setControl($('diagnostics'),'Copy','Copy diagnostics');setupNativeColor();
 $('render-all').checked=renderAll;
 $('render-all').addEventListener('change',()=>{renderAll=$('render-all').checked;try{localStorage.setItem('lut-navigator:render-all',String(renderAll));}catch{status('Preferences could not be saved.');}renderQueue?.wake();});
 document.querySelector('.library-scroll').addEventListener('scroll',()=>renderQueue?.wake());
 status('Select a clip and click a LUT to apply LUT Navigator Color.');message($('connection-title'),'Connecting to Premiere Pro');message($('connection-detail'),'Checking the active sequence…');setControl($('lock'),'LockOpen','Following');$('lock').setAttribute('aria-pressed','false');
 $('github-project').addEventListener('click',async event=>{event.preventDefault();try{const error=await uxp.shell.openExternal($('github-project').getAttribute('href'),t('Open the GitHub project in your browser.'));if(error)status('Could not open the GitHub project.');}catch{status('Could not open the GitHub project.');}});
 async function remember(entries){if(!entries.length)return;const result=await libraryStorage.add(entries);await importEntries(result.entries);if(result.notRemembered.length||result.unavailable.length)status('Some locations could not be remembered or read. Re-add them to retry.');renderLocations();}
 const chooseFolder=async()=>{const folder=await uxp.storage.localFileSystem.getFolder();if(folder)await remember([folder]);};bind('folder',chooseFolder);bind('empty-folder',chooseFolder);bind('import',async()=>remember(await host.chooseFiles()));
 setupLibrarySettings();void restoreLibrary();
 const loadReference=document.createElement('sp-action-button');setControl(loadReference,'Image','Load clean reference PNG');$('details-content').appendChild(loadReference);
 loadReference.addEventListener('click',async()=>{
  if(nativeColor?.busy||intensityBusy)return;
  try{const file=await uxp.storage.localFileSystem.getFileForOpening({types:['png'],allowMultiple:false});if(!file)return;const bytes=await file.read({format:uxp.storage.formats.binary});if(bytes.byteLength>32*1024*1024)throw Error('Image exceeds 32 MB');const next=fitFrame(decodeFrame(new Uint8Array(bytes)),960,960);frame=next;follow=false;sourceRevision++;previewCache.clear();setControl($('lock'),'LockClosed','Reference locked');$('lock').setAttribute('aria-pressed','true');message($('source-label'),'Imported reference · locked');draw();status('Clean reference loaded. Timeline effects are unchanged.');}catch{status('Could not load the reference. Choose an RGB PNG image.');}
 });
 bind('lock',()=>{follow=!follow;setControl($('lock'),follow?'LockOpen':'LockClosed',follow?'Following':'Reference locked');$('lock').setAttribute('aria-pressed',String(!follow));if(follow){key='';void refresh();}});
 bind('copy-path',async()=>{await navigator.clipboard.setContent({'text/plain':$('lut-path').value});status('LUT path copied. Confirm the file in Lumetri’s Browse dialog.');});
 bind('clear-role',()=>selectItem(null));
 for(const button of document.querySelectorAll('[data-lut-role]'))button.addEventListener('click',()=>{role=button.dataset.lutRole;syncSelection();draw();});
 bind('prepare',guide);
 $('search').addEventListener('input',draw);$('tags').addEventListener('change',()=>{if(selected){selected.tags=$('tags').value.split(',').map(x=>x.trim()).filter(Boolean);persist(selected);}});
 for(const button of document.querySelectorAll('[data-filter]'))button.addEventListener('click',()=>{filter=button.dataset.filter;for(const other of document.querySelectorAll('[data-filter]')){other.classList.toggle('active',other===button);other.setAttribute('aria-pressed',String(other===button));}draw();});
 comparison=createMomentaryBypass({begin:()=>nativeColor.beginOriginal(),end:()=>nativeColor.endOriginal(),onChange:value=>{original=value;$('original').setAttribute('aria-pressed',String(value));status(value?'Original in Program Monitor · Navigator LUTs bypassed':'Navigator LUTs restored.');},onError:error=>{original=false;$('original').setAttribute('aria-pressed','false');status('LUT comparison stopped: {reason}',{reason:()=>translatedError(error)});}});
 function hold(value){comparisonRevision++;original=value;void comparison.set(value);}
 $('original').addEventListener('pointerdown',event=>{if(event.button!==undefined&&event.button!==0)return;try{event.currentTarget.setPointerCapture?.(event.pointerId);}catch{}hold(true);});document.addEventListener('pointerup',()=>{if(original||comparison?.busy)hold(false);});document.addEventListener('pointercancel',()=>{if(original||comparison?.busy)hold(false);});window.addEventListener('blur',()=>{if(original||comparison?.busy)hold(false);});
 $('original').addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();hold(true);}});document.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter')hold(false);});
 $('original').addEventListener('lostpointercapture',()=>hold(false));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hold(false);});
 bind('diagnostics',async()=>{await navigator.clipboard.setContent({'text/plain':JSON.stringify({app:'LUT Navigator',version:APP_VERSION,host:'Premiere Pro',lutCount:items.length,captureAvailable:!!frame,applicationEngine:'native-color',parsedLutCacheBytes:lutStore.bytes,lutCache:lutStore.stats,previewCacheBytes:previewCache.bytes,failures},null,2)});status('Diagnostics copied without project names or file paths.');});
 // Native UXP capture uses PNG buffers, not browser Canvas/Worker APIs.
 draw();void refresh();void syncHostSelection();timer=setInterval(()=>{void syncHostSelection();void refresh();},1200);
}
uxp.entrypoints.setup({panels:{navigator:{show(){if(started){syncIntensity();hostSignature=null;void syncHostSelection();}start();},hide(){cancelIntensity();void comparison?.set(false);},destroy(){cancelIntensity();void comparison?.set(false);clearInterval(timer);clearTimeout(resizeTimer);renderQueue?.stop();version++;started=false;}}},plugin:{create(){},destroy(){cancelIntensity();void comparison?.set(false);clearInterval(timer);clearTimeout(resizeTimer);renderQueue?.stop();version++;}}});
