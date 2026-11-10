import {APP_VERSION} from '../version.js';
import './compat.js';
import {markSelection} from '../selection.js';
import {createPreviewQueue} from './preview-queue.js';
import {message,t} from '../i18n.js';
import {setControl} from '../icons.js';
import {createPremiereHost} from '../adapters/premiere.js';
import {createLumetriBridge} from '../adapters/lumetri-ui.js';
import {parseCube,renderPixels} from '../core/cube.js';
import {decodeFrame,pngUrl} from '../core/png.js';
import {filterLibrary} from '../core/library.js';
import {setupPanelLayout} from '../panel-layout.js';
import {bindPanelControls} from '../panel-controls.js';
const uxp=require('uxp'),ppro=require('premierepro');
const host=createPremiereHost(ppro,uxp);
const $=id=>document.getElementById(id);
let started=false,timer,busy=false,follow=true,frame=null,key='',version=0,items=[],filter='all',selected=null,role='creative',slots={technical:null,creative:null},original=false,panel,layout,failures=0;
let renderQueue=null,renderAll=false,lumetriBridge=null;
try{renderAll=localStorage.getItem('lut-navigator:render-all')==='true';}catch{}
let metadata={};try{metadata=JSON.parse(localStorage.getItem('navigator:uxp:metadata')||'{}');}catch{}
if(!metadata||typeof metadata!=='object'||Array.isArray(metadata))metadata={};
function status(source,params){message($('status'),source,params);}
function persist(item){metadata[item.path]={favorite:item.favorite,tags:item.tags,usedAt:item.usedAt};try{localStorage.setItem('navigator:uxp:metadata',JSON.stringify(metadata));}catch{status('Preferences could not be saved.');}}
function bind(id,fn){$(id).addEventListener('click',()=>Promise.resolve().then(fn).catch(()=>{failures++;status('Operation failed. Retry or copy diagnostics.');}));}
function syncSelection(){selected=slots[role];$('selection').hidden=!selected;if(selected){$('selection-name').textContent=selected.name;$('tags').value=selected.tags.join(', ');}$('lumetri-guide').hidden=true;}
function paintSelection(){layout.render(role,name=>slots[name]);markSelection($('grid'),selected?.path||'');}
async function selectItem(item){
 if(lumetriBridge?.busy){status('Wait for Lumetri to finish the current selection.');return;}
 slots[role]=item;if(item){item.usedAt=Date.now();persist(item);}syncSelection();paintSelection();
 if(!lumetriBridge||role!=='creative'){status(item?'Preview only · This LUT has not been applied in Premiere.':'Preview selection cleared. The project is unchanged.');return;}
 status('Selecting Creative Look in Lumetri…');
 try{const result=await lumetriBridge.apply(item,role);status('Lumetri Creative Look: {name}',{name:result.look});}
 catch(error){failures++;status('Lumetri selection stopped: {reason}',{reason:error.message});}
}
function setupLumetriHelper(){
 document.querySelector('.lumetri-helper-settings')?.remove();
 const section=document.createElement('section');section.className='lumetri-helper-settings';
 const button=document.createElement('sp-action-button');setControl(button,'Import','Connect Lumetri helper');
 const note=document.createElement('p');message(note,'Experimental · macOS, English Premiere Beta 27, Creative Look only. Select one clip with one Lumetri effect. Choose the running helper’s bridge folder to enable applying thumbnail clicks. Premiere will come to the front.');
 const cancel=document.createElement('sp-action-button');setControl(cancel,'Close','Cancel LUT selection');cancel.hidden=true;
 section.appendChild(button);section.appendChild(cancel);section.appendChild(note);$('details-content').appendChild(section);
 button.addEventListener('click',async()=>{
  if(lumetriBridge){lumetriBridge.cancel();lumetriBridge=null;setControl(button,'Import','Connect Lumetri helper');cancel.hidden=true;$('lock').disabled=false;status('Helper disconnected. Thumbnail clicks preview only.');return;}
  try{
   if(!frame)throw Error(t('Wait for a reference frame before connecting the helper.'));
   const folder=await uxp.storage.localFileSystem.getFolder();if(!folder)return;
   const candidate=createLumetriBridge({ppro,folder});await candidate.health();lumetriBridge=candidate;
   follow=false;setControl($('lock'),'LockClosed','Reference locked');$('lock').setAttribute('aria-pressed','true');$('lock').disabled=true;
   setControl(button,'Close','Disconnect Lumetri helper');cancel.hidden=false;
   status('Creative clicks now select installed LUTs in Lumetri. Reference frame locked.');
  }catch(error){status('Lumetri helper unavailable: {reason}',{reason:error.message});}
 });
 cancel.addEventListener('click',()=>{lumetriBridge?.cancel();status('Cancelling LUT selection. Check the current Look in Lumetri.');});
}
function guide(){if(!selected)return;layout.openDetails();$('lumetri-guide').hidden=false;$('lut-path').value=selected.path;message($('lumetri-target'),role==='technical'?'Basic Correction → Input LUT → Browse…':'Creative → Look → Browse…');status(lumetriBridge?'Check the current Look in Lumetri before choosing another file.':'Choose this file in native Lumetri Color. Add Lumetri Color if needed. Nothing has been applied automatically.');}
async function importEntries(entries){let added=0,failed=0;for(const file of entries){try{if(items.some(item=>item.path===file.nativePath))continue;const text=await file.read();if(text.length>24*1024*1024)throw Error('Too large');const lut=parseCube(text),saved=metadata[file.nativePath]||{};items.push({name:file.name.replace(/\.cube$/i,''),path:file.nativePath,lut,favorite:saved.favorite===true,tags:Array.isArray(saved.tags)?saved.tags:[],usedAt:Number(saved.usedAt)||0});added++;}catch{failed++;failures++;}}status('Added {added} LUTs; {failed} invalid or unsupported files.',{added,failed});draw();}
function draw(){
 renderQueue?.stop();renderQueue=null;
 const generation=++version,grid=$('grid');grid.innerHTML='';layout.render(role,name=>slots[name]);
 const visible=filterLibrary(items,{query:$('search').value,filter});$('count').textContent=String(items.length);$('visible-count').textContent=String(visible.length);
 $('empty-state').hidden=!!frame&&visible.length>0;$('empty-folder').hidden=items.length>0;message($('empty'),!frame?'Open a sequence to preview the current frame.':items.length?'No matching LUTs.':'Choose a LUT folder to browse your looks.');
 if(!frame)return;
 const source=frame;
 const pending=[];
 for(const item of [{path:'',name:t('No LUT / Original'),lut:null},...visible]){
  const card=document.createElement('div');card.className='card';card.dataset.lutId=item.path;
  const choose=document.createElement('div');choose.className='choose';choose.setAttribute('tabindex','0');choose.setAttribute('role','button');choose.setAttribute('aria-label',t('Preview {name}',{name:item.name}));
  const image=document.createElement('img');image.alt=item.name;
  const copy=document.createElement('div');copy.className='card-copy';const name=document.createElement('strong');name.textContent=item.name;copy.appendChild(name);choose.appendChild(image);choose.appendChild(copy);choose.setAttribute('aria-pressed',String(selected===item));choose.addEventListener('click',()=>selectItem(item.lut?item:null));choose.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectItem(item.lut?item:null);}});
  const favorite=document.createElement('sp-action-button');favorite.className='favorite';setControl(favorite,item.favorite?'Star':'StarOutline');favorite.setAttribute('aria-pressed',String(item.favorite));favorite.setAttribute('aria-label',t('Favorite {name}',{name:item.name}));favorite.addEventListener('click',()=>{item.favorite=!item.favorite;persist(item);draw();});
  if(selected===item){const badge=document.createElement('span');badge.className='selection-badge';message(badge,'Selected');choose.appendChild(badge);}
  if(!item.lut)choose.title=t('Clear this stage; keep the other stage.');
  card.appendChild(choose);if(item.lut)card.appendChild(favorite);grid.appendChild(card);
  const stages=role==='technical'?[item.lut,slots.creative?.lut]:[slots.technical?.lut,item.lut];
  pending.push({card,render(){if(generation===version)image.src=pngUrl({...source,pixels:renderPixels(source.pixels,original?[]:stages.filter(Boolean))});}});
 }
 paintSelection();panel.layout();
 const root=document.querySelector('.library-scroll');
 renderQueue=createPreviewQueue({jobs:pending,renderAll:()=>renderAll,isVisible:job=>{
  const bounds=root.getBoundingClientRect(),rect=job.card.getBoundingClientRect();
  return rect.bottom>bounds.top&&rect.top<bounds.bottom&&rect.right>bounds.left&&rect.left<bounds.right;
 },onError:()=>{failures++;status('Could not render a LUT preview.');}});

}
async function refresh(){
 if(busy||(!follow&&frame))return;busy=true;
 try{
  const context=await host.context();
  if(!context){if(frame){frame=null;key='';draw();}message($('connection-title'),'No active sequence');message($('connection-detail'),'Open a sequence to preview the current frame.');return;}
  message($('connection-title'),'Connected to Premiere Pro');$('connection-detail').removeAttribute('data-localized');$('connection-detail').textContent=context.name;
  if(context.key===key&&frame)return;
  const bytes=await host.capture(context);
  // Lock may have changed during the asynchronous capture.
  if(!follow&&frame)return;
  frame=decodeFrame(bytes);key=context.key;message($('source-label'),'Current sequence frame · includes existing effects');draw();
 }catch{failures++;status('Frame capture failed. Open a sequence and retry.');}finally{busy=false;}
}
function sizePreviews(){
 if(frame)for(const card of document.querySelectorAll('.card')){
  // Reserve full image height before PNG generation so offscreen cards stay offscreen.
  const width=parseFloat(card.style.width)||card.clientWidth;
  card.querySelector('.choose img').style.height=`${Math.max(1,Math.round((width-2)*frame.height/frame.width))}px`;
 }
 renderQueue?.wake();
}
function start(){
 if(started)return;started=true;document.body.classList.add('host-uxp');layout=setupPanelLayout({native:true});panel=bindPanelControls({redraw:draw,onLayout:sizePreviews});setControl($('diagnostics'),'Copy','Copy diagnostics');setupLumetriHelper();
 $('render-all').checked=renderAll;
 $('render-all').addEventListener('change',()=>{renderAll=$('render-all').checked;try{localStorage.setItem('lut-navigator:render-all',String(renderAll));}catch{status('Preferences could not be saved.');}renderQueue?.wake();});
 document.querySelector('.library-scroll').addEventListener('scroll',()=>renderQueue?.wake());
 status('Preview only · confirm the LUT in Lumetri.');message($('connection-title'),'Connecting to Premiere Pro');message($('connection-detail'),'Checking the active sequence…');setControl($('lock'),'LockOpen','Following');$('lock').setAttribute('aria-pressed','false');
 $('github-project').addEventListener('click',async event=>{event.preventDefault();try{const error=await uxp.shell.openExternal($('github-project').getAttribute('href'),t('Open the GitHub project in your browser.'));if(error)status('Could not open the GitHub project.');}catch{status('Could not open the GitHub project.');}});
 const chooseFolder=async()=>importEntries(await host.chooseFolder());bind('folder',chooseFolder);bind('empty-folder',chooseFolder);bind('import',async()=>importEntries(await host.chooseFiles()));
 bind('lock',()=>{if(lumetriBridge)return;follow=!follow;setControl($('lock'),follow?'LockOpen':'LockClosed',follow?'Following':'Reference locked');$('lock').setAttribute('aria-pressed',String(!follow));if(follow){key='';void refresh();}});
 bind('copy-path',async()=>{await navigator.clipboard.setContent({'text/plain':$('lut-path').value});status('LUT path copied. Confirm the file in Lumetri’s Browse dialog.');});
 bind('clear-role',()=>selectItem(null));
 for(const button of document.querySelectorAll('[data-lut-role]'))button.addEventListener('click',()=>{role=button.dataset.lutRole;syncSelection();draw();});
 bind('prepare',guide);
 $('search').addEventListener('input',draw);$('tags').addEventListener('change',()=>{if(selected){selected.tags=$('tags').value.split(',').map(x=>x.trim()).filter(Boolean);persist(selected);}});
 for(const button of document.querySelectorAll('[data-filter]'))button.addEventListener('click',()=>{filter=button.dataset.filter;for(const other of document.querySelectorAll('[data-filter]')){other.classList.toggle('active',other===button);other.setAttribute('aria-pressed',String(other===button));}draw();});
 function hold(value){original=value;$('original').setAttribute('aria-pressed',String(value));draw();}
 $('original').addEventListener('pointerdown',()=>hold(true));document.addEventListener('pointerup',()=>{if(original)hold(false);});document.addEventListener('pointercancel',()=>{if(original)hold(false);});window.addEventListener('blur',()=>{if(original)hold(false);});
 $('original').addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();hold(true);}});$('original').addEventListener('keyup',()=>hold(false));
 bind('diagnostics',async()=>{await navigator.clipboard.setContent({'text/plain':JSON.stringify({app:'LUT Navigator',version:APP_VERSION,host:'Premiere Pro',lutCount:items.length,captureAvailable:!!frame,helperConnected:!!lumetriBridge,failures},null,2)});status('Diagnostics copied without project names or file paths.');});
 // Native UXP capture uses PNG buffers, not browser Canvas/Worker APIs.
 draw();void refresh();timer=setInterval(()=>void refresh(),1200);
}
uxp.entrypoints.setup({panels:{navigator:{show(){start();},destroy(){lumetriBridge?.cancel();lumetriBridge=null;clearInterval(timer);renderQueue?.stop();version++;started=false;}}},plugin:{create(){},destroy(){lumetriBridge?.cancel();lumetriBridge=null;clearInterval(timer);renderQueue?.stop();version++;}}});
