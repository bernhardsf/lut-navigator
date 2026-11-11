import {createCache} from './core/cache.js';
import {thumbnailDimensions,resizeFrame} from './core/thumbnail.js';
import {markSelection} from './selection.js';
import {setupPanelLayout} from './panel-layout.js';
import {message,t} from './i18n.js';
import {setControl} from './icons.js';
import {bindPanelControls} from './panel-controls.js';
import {parseCube,makeCube} from './core/cube.js';
import {filterLibrary,diagnosticReport} from './core/library.js';
import {host} from './adapters/browser.js';
const $=id=>document.getElementById(id);
let metadata={};try{metadata=JSON.parse(localStorage.getItem('lut-navigator:v1')||'{}')}catch{}
if(!metadata||typeof metadata!=='object'||Array.isArray(metadata))metadata={};
let role='creative',renderAll=false;
try{renderAll=localStorage.getItem('lut-navigator:render-all')==='true';}catch{}
let items=[], filter='all', selected='', locked=true, original=false, errors=0, sourceVersion=0, sequence=0, active=null, jobs=[], reference, observer;
const worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
const cache=createCache(24*1024*1024);let rerenderThumbnail=()=>{},resizeThumbnails=()=>{},resizeTimer;
const prototype=setupPanelLayout();
const panel=bindPanelControls({onLayout:()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>resizeThumbnails(),160);},redraw:()=>{if(reference){drawGrid();updatePreview();}}});
setControl($('diagnostics'),'Copy','Copy diagnostics');
$('render-all').checked=renderAll;
$('render-all').onchange=()=>{renderAll=$('render-all').checked;try{localStorage.setItem('lut-navigator:render-all',String(renderAll));}catch{}drawGrid();};
function status(source,params){message($('status'),source,params);}
function save(){try{localStorage.setItem('lut-navigator:v1',JSON.stringify(metadata))}catch{status('Could not save library preferences.');}}
function paint(canvas,pixels,w,h){canvas.width=w;canvas.height=h;canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels),w,h),0,0);}
function pump(){if(active||!jobs.length)return;active=jobs.shift();worker.postMessage({id:active.id,pixels:active.pixels,stages:active.stages});}
worker.onmessage=({data})=>{const job=active;active=null;if(job&&job.id===data.id){if(data.error)status('Preview failed.');else{cache.set(job.key,data.pixels,data.pixels.byteLength);if(job.version===sourceVersion && job.canvas.isConnected && job.canvas.dataset.job===String(job.id))paint(job.canvas,data.pixels,job.w,job.h);}}pump();};
worker.onerror=()=>{active=null;jobs=[];status('Preview worker failed. Reload the app to restart it.');};
function enqueue(canvas,stages,key,pixels,w,h,priority=false){const id=++sequence;canvas.dataset.job=String(id);const cached=cache.get(key);if(cached){paint(canvas,cached,w,h);return;}const job={id,canvas,stages,key,pixels,w,h,version:sourceVersion};jobs=jobs.filter(j=>j.canvas!==canvas && j.canvas.isConnected);priority?jobs.unshift(job):jobs.push(job);pump();}
function creativeStage(item){return item?{lut:item.lut,amount:item.strength??1}:null;}
function stages(){return [items.find(x=>x.id===$('technical').value)?.lut,creativeStage(items.find(x=>x.id===$('creative').value))].filter(Boolean);}
function updatePreview(){const canvas=$('reference');if(original){canvas.dataset.job='original';paint(canvas,reference.data,reference.width,reference.height);}else enqueue(canvas,stages(),`main:${sourceVersion}:${$('technical').value}:${$('creative').value}:${items.find(x=>x.id===$('creative').value)?.strength??1}`,reference.data,reference.width,reference.height,true);message($('preview-label'),original?'Original':stages().length?'Preview only · Conversion → Look':'Original');}
function setReference(frame){reference=frame;sourceVersion++;jobs=[];cache.clear();updatePreview();drawGrid();}
function demoFrame(phase=0){const canvas=document.createElement('canvas');canvas.width=640;canvas.height=320;const c=canvas.getContext('2d');const sky=c.createLinearGradient(0,0,0,320);sky.addColorStop(0,'#466f85');sky.addColorStop(.58,'#e6c392');sky.addColorStop(1,'#a5b8a7');c.fillStyle=sky;c.fillRect(0,0,640,320);c.fillStyle='#f6de9f';c.beginPath();c.arc(460+phase*15,78,27,0,Math.PI*2);c.fill();for(let layer=0;layer<4;layer++){c.fillStyle=['#859a98','#657e7e','#395b5a','#203d39'][layer];c.beginPath();c.moveTo(0,320);for(let x=0;x<=640;x+=8)c.lineTo(x,140+layer*38-35*Math.sin(x/87+layer*2)-18*Math.cos(x/39+layer));c.lineTo(640,320);c.fill();}return c.getImageData(0,0,640,320);}
async function add(text,name){const lut=parseCube(text);const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));const id=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');if(items.some(x=>x.id===id))return false;const m=metadata[id]||{};items.push({id,name,lut,favorite:m.favorite===true,tags:Array.isArray(m.tags)?m.tags.filter(x=>typeof x==='string'):[],usedAt:Number(m.usedAt)||0,strength:Number.isFinite(m.strength)?Math.max(0,Math.min(1,m.strength)):1});return true;}
function record(item){metadata[item.id]={favorite:item.favorite,tags:item.tags,usedAt:item.usedAt,strength:item.strength};save();}
function options(){for(const role of ['technical','creative']){const select=$(role),previous=select.value;while(select.options.length>1)select.remove(1);for(const item of items){const option=document.createElement('option');option.value=item.id;option.textContent=item.name;select.append(option);}select.value=previous;}}
function paintSelection(){prototype.render(role,r=>items.find(item=>item.id===$(r).value));markSelection($('grid'),selected);syncIntensity();}
// Prototype-only control: keep native Lumetri intensity manual until the design is approved.
function syncIntensity(){
 document.querySelectorAll('.card-strength').forEach(control=>control.remove());
 if(role!=='creative'||!selected)return;
 const item=items.find(x=>x.id===selected),card=Array.from($('grid').children).find(card=>card.dataset.lutId===selected);
 if(!item||!card)return;
 const control=document.createElement('label');control.className='card-strength';
 const caption=document.createElement('span');message(caption,'Intensity');
 const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.value=String(Math.round((item.strength??1)*100));slider.setAttribute('aria-label',t('Creative intensity'));slider.title=t('Preview only. Set the intensity separately in Lumetri.');
 const value=document.createElement('span');value.className='intensity-value';value.textContent=`${slider.value}%`;
 slider.oninput=()=>{item.strength=Number(slider.value)/100;value.textContent=`${slider.value}%`;updatePreview();rerenderThumbnail(item.id);};
 slider.onchange=()=>record(item);
 control.append(caption,slider,value);card.appendChild(control);
}
function choose(item){selected=item?.id||'';$(role).value=selected;if(item){item.usedAt=Date.now();record(item);}$('selection').hidden=!item;$('selection-name').textContent=item?.name||'';$('tags').value=item?.tags.join(', ')||'';$('lumetri-guide').hidden=true;updatePreview();paintSelection();status(item?'Preview only · This LUT has not been applied in Premiere.':'Preview selection cleared. The project is unchanged.');}
function drawGrid(){if(!reference)return;prototype.render(role,r=>items.find(item=>item.id===$(r).value));observer?.disconnect();jobs=jobs.filter(j=>j.canvas===$('reference'));const grid=$('grid');grid.replaceChildren();const visible=filterLibrary(items,{query:$('search').value,filter});$('count').textContent=items.length;$('visible-count').textContent=visible.length;$('empty-state').hidden=!!visible.length;$('empty-folder').hidden=items.length>0;message($('empty'),items.length?'No matching LUTs.':'Choose a LUT folder to browse your looks.');
let small,pixels;
const root=document.querySelector('.library-scroll');
function schedule(canvas,priority=false){
 // Keep an existing render; promote pending cards as they enter view.
 if(canvas.dataset.job){if(priority){const index=jobs.findIndex(job=>job.canvas===canvas);if(index>=0)jobs.unshift(...jobs.splice(index,1));}return;}
 const item=items.find(x=>x.id===canvas.dataset.item);
 const technical=items.find(x=>x.id===$('technical').value),creative=items.find(x=>x.id===$('creative').value);
 const candidateStages=role==='technical'?[item?.lut,creativeStage(creative)]:[technical?.lut,creativeStage(item)];
 enqueue(canvas,candidateStages.filter(Boolean),`thumb:${sourceVersion}:${small.width}x${small.height}:${role}:${(role==='technical'?creative:technical)?.id||''}:${item?.id||'original'}:${(role==='technical'?creative:item)?.strength??1}`,pixels,small.width,small.height,priority);
}
rerenderThumbnail=id=>{const canvas=Array.from($('grid').querySelectorAll('canvas')).find(canvas=>canvas.dataset.item===id);if(canvas){delete canvas.dataset.job;schedule(canvas,true);}};
observer=new IntersectionObserver(entries=>{for(const entry of entries){
 const canvas=entry.target;
 if(entry.isIntersecting)schedule(canvas,true);
 else if(!renderAll){const index=jobs.findIndex(job=>job.canvas===canvas);if(index>=0){jobs.splice(index,1);delete canvas.dataset.job;}}
}},{root,rootMargin:'0px'});
for(const item of [{id:'',name:t('No LUT / Original'),tags:[],lut:null},...visible]){const card=document.createElement('article');card.className='card';card.dataset.lutId=item.id;const button=document.createElement('button');button.className='choose';button.setAttribute('aria-pressed',String(selected===item.id));button.setAttribute('aria-label',t('Preview {name}',{name:item.name}));const canvas=document.createElement('canvas');canvas.width=200;canvas.height=100;canvas.dataset.item=item.id;const copy=document.createElement('span');copy.className='card-copy';const title=document.createElement('strong');title.textContent=item.name;const info=document.createElement('small');info.textContent=item.tags.join(' · ')||(item.lut?`${item.lut.size}³ · 3D CUBE`:'');copy.append(title,info);button.append(canvas,copy);button.onclick=()=>choose(item.lut?item:null);if(!item.lut)button.title=t('Clear this stage; keep the other stage.');const favorite=document.createElement('button');favorite.className='favorite';setControl(favorite,item.favorite?'Star':'StarOutline');favorite.setAttribute('aria-label',t('Favorite {name}',{name:item.name}));favorite.setAttribute('aria-pressed',String(item.favorite));favorite.onclick=()=>{item.favorite=!item.favorite;record(item);drawGrid();};if(selected===item.id){const badge=document.createElement('span');badge.className='selection-badge';message(badge,'Selected');button.append(badge);}card.append(button);if(item.lut)card.append(favorite);grid.append(card);observer.observe(canvas);}paintSelection();panel.layout();
resizeThumbnails=()=>{
 const dims=thumbnailDimensions(reference,panel.cardWidth);if(small?.width===dims.width&&small?.height===dims.height)return;
 small=resizeFrame({width:reference.width,height:reference.height,pixels:reference.data},dims.width,dims.height);pixels=small.pixels;
 jobs=jobs.filter(job=>job.canvas===$('reference'));
 const bounds=root.getBoundingClientRect();
 for(const canvas of grid.querySelectorAll('canvas')){delete canvas.dataset.job;const rect=canvas.getBoundingClientRect();canvas.style.aspectRatio=`${reference.width} / ${reference.height}`;if(renderAll||rect.bottom>bounds.top&&rect.top<bounds.bottom)schedule(canvas);}
};resizeThumbnails();
if(renderAll){
 const bounds=root.getBoundingClientRect(),canvases=Array.from(grid.querySelectorAll('canvas'));
 const inView=canvas=>{const rect=canvas.getBoundingClientRect();return rect.bottom>bounds.top&&rect.top<bounds.bottom;};
 // Enqueue the viewport first, so a large offscreen batch never delays initial previews.
 const foreground=canvases.filter(inView),background=canvases.filter(canvas=>!inView(canvas));
 for(const canvas of [...foreground,...background])schedule(canvas);
}
}
for(const button of document.querySelectorAll('[data-filter]'))button.onclick=()=>{filter=button.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>{x.classList.toggle('active',x===button);x.setAttribute('aria-pressed',String(x===button));});drawGrid();};
$('search').oninput=drawGrid;
function syncRoleSelection(){
 selected=$(role).value;const item=items.find(x=>x.id===selected);
 $('selection').hidden=!item;$('selection-name').textContent=item?.name||'';$('tags').value=item?.tags.join(', ')||'';
 $('lumetri-guide').hidden=true;updatePreview();drawGrid();
}
for(const button of document.querySelectorAll('[data-lut-role]'))button.onclick=()=>{role=button.dataset.lutRole;syncRoleSelection();};
$('clear-role').onclick=()=>choose(null);

for(const stage of ['technical','creative'])$(stage).onchange=()=>{role=stage;choose(items.find(x=>x.id===$(stage).value));};
$('tags').onchange=()=>{const item=items.find(x=>x.id===selected);if(item){item.tags=$('tags').value.split(',').map(x=>x.trim()).filter(Boolean);record(item);drawGrid();}};
$('lock').onclick=()=>{locked=!locked;setControl($('lock'),locked?'LockClosed':'LockOpen',locked?'Reference locked':'Reference unlocked');$('lock').setAttribute('aria-pressed',String(locked));status(locked?'Reference is locked.':'Reference is unlocked. The generated demo follows a simulated playhead; imported images remain still.');};
function hold(value){original=value;$('original').setAttribute('aria-pressed',String(value));updatePreview();}
$('original').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);hold(true);};$('original').onpointerup=()=>hold(false);$('original').onpointercancel=()=>hold(false);window.addEventListener('blur',()=>hold(false));
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target.tagName)){e.preventDefault();hold(true);}});window.addEventListener('keyup',e=>{if(e.code==='Space'&&original)hold(false);});$('original').onkeydown=e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();hold(true);}};$('original').onkeyup=()=>hold(false);
$('import').onclick=()=>$('lut-files').click();$('folder').onclick=()=>$('lut-folder').click();$('empty-folder').onclick=()=>$('lut-folder').click();
async function importFiles(event){let added=0,duplicates=0,failed=0;for(const file of event.target.files){if(!/\.cube$/i.test(file.name))continue;try{if(file.size>24*1024*1024)throw Error('File exceeds 24 MB limit');if(await add(await file.text(),file.name.replace(/\.cube$/i,'')))added++;else duplicates++;}catch(error){failed++;errors++;status(error.message);}}options();drawGrid();status('Imported {added} LUTs · {duplicates} duplicates skipped · {failed} unsupported or invalid files. Imported LUTs must be reselected after reload; favorites and tags are remembered.',{added,duplicates,failed});event.target.value='';}
$('lut-files').onchange=importFiles;$('lut-folder').onchange=importFiles;
let importedImage=false,imageRequest=0;
$('load-image').onclick=()=>$('image-file').click();$('image-file').onchange=async event=>{const file=event.target.files[0];if(!file)return;const request=++imageRequest;try{const bitmap=await createImageBitmap(file);if(request!==imageRequest){bitmap.close();return;}const canvas=document.createElement('canvas');canvas.width=640;canvas.height=Math.max(1,Math.round(640*bitmap.height/bitmap.width));if(canvas.height>2560){bitmap.close();throw Error('Image aspect ratio too tall');}canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();importedImage=true;$('source-label').removeAttribute('data-localized');$('source-label').textContent=file.name;setReference(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height));}catch{status('Could not decode this image. Try a JPEG or PNG.');}event.target.value='';};
$('prepare').onclick=()=>{message($('lumetri-target'),role==='technical'?'Basic Correction → Input LUT → Browse…':'Creative → Look → Browse…');$('lumetri-guide').hidden=false;$('details-content').appendChild($('lumetri-guide'));$('lut-path').hidden=true;$('copy-path').hidden=true;status(host.prepareLut().message);};
$('diagnostics').onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify(diagnosticReport({count:items.length,errors}),null,2));status('Diagnostic report copied. No file names or paths included.');}catch{status('Clipboard unavailable. Allow clipboard access and try again.');}};
const demos=[['Neutral',[1,1,1]],['Amber afternoon',[1.13,1.02,.82]],['Cool air',[.84,1.01,1.15]],['Faded evergreen',[.9,1.08,.91]],['Soft rose',[1.1,.91,1.03]],['Silver screen',null]];
for(const [name,gain] of demos)await add(makeCube(name,rgb=>gain?rgb.map((x,c)=>x*gain[c]):Array(3).fill(rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722)),name);
options();message($('source-label'),'Test frame · not connected to Premiere');setReference(demoFrame());let phase=0;setInterval(()=>{if(!locked&&!importedImage&&!original)setReference(demoFrame(Math.sin(++phase/5)));},1200);
