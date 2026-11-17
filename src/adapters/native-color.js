import {colorAssetId} from '../core/color-asset.js';
export const COLOR_MATCH='AE.org.bernhardsf.LUTNavigatorColor';
export async function colorTarget(pp){
 const project=await pp.Project.getActiveProject(),sequence=project&&await project.getActiveSequence();
 if(!project?.path||!sequence)throw Error('Open a saved project and select one timeline video clip.');
 const selected=await(await sequence.getSelection()).getTrackItems(),videos=[];
 // Premiere includes linked audio in the selection. Target the sole video
 // component chain, never count audio as another video or choose among videos.
 for(const item of selected){
  if(typeof item.getComponentChain!=='function')continue;
  const chain=await item.getComponentChain(),matches=[],effects=[];
  for(let i=0;i<await chain.getComponentCount();i++){const e=await chain.getComponentAtIndex(i),match=await e.getMatchName();matches.push(match);if(match===COLOR_MATCH)effects.push(e);}
  if(matches.includes('AE.ADBE Motion')&&matches.includes('AE.ADBE Opacity'))videos.push({item,chain,matches,effects});
 }
 if(videos.length!==1)throw Error(videos.length?'Select only one video clip; linked audio can stay selected.':'Select a video clip in the timeline, then click a LUT.');
 const {item,chain,matches,effects}=videos[0];
 if(effects.length>1)throw Error('This clip has more than one LUT Navigator Color effect. Choose which one to keep first.');
 const media=pp.ClipProjectItem.cast(await item.getProjectItem());
 const identity={project:project.path,sequence:String(sequence.guid),track:await item.getTrackIndex(),start:String((await item.getStartTime()).ticks),end:String((await item.getEndTime()).ticks),media:await media.getMediaFilePath(),matches};
 return {project,sequence,item,chain,effect:effects[0],fingerprint:JSON.stringify(identity)};
}
async function parameters(effect){const map=new Map();for(let i=0;i<await effect.getParamCount();i++){const p=await effect.getParam(i);if(map.has(p.displayName))throw Error('Unexpected native effect parameter layout.');map.set(p.displayName,p);}return map;}
async function value(param){const v=await param.getStartValue(),n=v.value?.value??v.value;if(!Number.isFinite(n))throw Error('Native parameter readback is not numeric.');return n;}
export function createNativeColor({ppro:pp,assets,loadLut}){
 let busy=false,creativeSelection=null,comparison=null;
 async function apply(item,stage){
  if(busy||comparison)throw Error('Release Hold for original or wait for the current LUT change.');if(!['technical','creative'].includes(stage))throw Error('Invalid stage.');
  busy=true;let addedEffect=false;
  try{
   let before=await colorTarget(pp);const words=item?await assets.put(await loadLut(item),item.name):Array(8).fill(0);
   if(!item&&!before.effect)return {look:'None',fingerprint:before.fingerprint};
   if(!before.effect){
    const component=await pp.VideoFilterFactory.createComponent(COLOR_MATCH);if(!component)throw Error('Install LUT Navigator Color and restart Premiere.');
    if((await colorTarget(pp)).fingerprint!==before.fingerprint)throw Error('Clip selection changed before adding the effect.');
    let added;before.project.lockedAccess(()=>{added=before.project.executeTransaction(c=>c.addAction(before.chain.createAppendComponentAction(component)),'LUT Navigator: Add Color effect');});
    if(added===false)throw Error('Premiere rejected adding the native effect.');addedEffect=true;
    const expected=JSON.parse(before.fingerprint);expected.matches.push(COLOR_MATCH);before=await colorTarget(pp);if(before.fingerprint!==JSON.stringify(expected))throw Error('Selection changed after adding the effect. Inspect the original clip.');
   }
   const effect=before.effect;
   const params=await parameters(effect),writes=[];
   for(let i=0;i<8;i++)writes.push([params.get(`${stage==='creative'?'Creative':'Technical'} asset ${i+1}`),words[i]]);
   if(stage==='creative'&&item)writes.push([params.get('Creative intensity'),Math.max(0,Math.min(1,item.strength??1))*100]);
   for(const [p]of writes)if(!p||await p.isTimeVarying())throw Error('Native effect parameters are missing or animated.');
   const current=await colorTarget(pp);if(current.fingerprint!==before.fingerprint)throw Error('Clip selection changed before applying the LUT.');
   let committed=false;before.project.lockedAccess(()=>{committed=before.project.executeTransaction(c=>{for(const [p,v]of writes)c.addAction(p.createSetValueAction(p.createKeyframe(v),true));},'LUT Navigator Color: '+stage);});
   if(committed===false)throw Error('Premiere rejected the native effect change.');
   const after=await colorTarget(pp),expected=JSON.parse(before.fingerprint);if(!before.effect)expected.matches.push(COLOR_MATCH);if(after.fingerprint!==JSON.stringify(expected))throw Error('Selection changed after applying. Inspect the original clip.');
   const readback=await parameters(after.effect);for(const [p,v]of writes)if(Math.abs(await value(readback.get(p.displayName))-v)>0.01)throw Error('Native effect readback differs. Inspect the selected clip.');
   if(stage==='creative')creativeSelection=item?{fingerprint:after.fingerprint,words}:null;
   return {look:item?.name??'None',fingerprint:after.fingerprint,assetId:item?colorAssetId(words):null};
  }catch(error){if(addedEffect)throw Error(`LUT Navigator Color was added, but the LUT change was not confirmed: ${error.message}`);throw error;}finally{busy=false;}
 }
 async function setBypass(target,enabled){
  const param=(await parameters(target.effect)).get('Bypass LUTs');
  if(!param)throw Error('Update LUT Navigator Color and restart Premiere to compare the original.');
  if(await param.isTimeVarying())throw Error('Animated bypass cannot be changed.');
  let ok;target.project.lockedAccess(()=>{ok=target.project.executeTransaction(c=>c.addAction(param.createSetValueAction(param.createKeyframe(enabled),true)),enabled?'LUT Navigator: Show original':'LUT Navigator: Restore LUTs');});
  const raw=await param.getStartValue(),actual=raw.value?.value??raw.value;
  if(ok===false||Boolean(actual)!==enabled)throw Error('Could not confirm LUT bypass. Check Bypass LUTs in Effect Controls.');
 }
 async function beginOriginal(){
  if(busy||comparison)throw Error('Wait for the current LUT change.');busy=true;
  try{
   const target=await colorTarget(pp);
   if(!target.effect)return;
   const param=(await parameters(target.effect)).get('Bypass LUTs');
   if(!param)throw Error('Update LUT Navigator Color and restart Premiere to compare the original.');
   const raw=await param.getStartValue(),previous=Boolean(raw.value?.value??raw.value);
   if((await colorTarget(pp)).fingerprint!==target.fingerprint)throw Error('Clip selection changed.');
   // Keep the original effect object: release must never act on a newly selected clip.
   comparison={...target,previous};
   if(!previous)await setBypass(comparison,true);
  }finally{busy=false;}
 }
 async function endOriginal(){
  if(!comparison)return;
  await setBypass(comparison,comparison.previous);comparison=null;
 }
 async function inspect(){
  if(busy||comparison)throw Error('Wait for the current LUT change.');
  const target=await colorTarget(pp);
  if(!target.effect){creativeSelection=null;return {fingerprint:target.fingerprint,technical:null,creative:null,intensity:100,signature:target.fingerprint};}
  async function read(){
   const params=await parameters(target.effect),stages={};
   for(const [stage,title]of [['technical','Technical'],['creative','Creative']]){
    const words=[];for(let i=1;i<=8;i++){const param=params.get(title+' asset '+i);if(!param||await param.isTimeVarying())throw Error('Native effect parameters are missing or animated.');words.push(await value(param));}
    const id=colorAssetId(words);stages[stage]=id?{id,words}:null;
   }
   const intensity=params.get('Creative intensity');if(!intensity||await intensity.isTimeVarying())throw Error('Animated intensity is not changed.');
   const percent=await value(intensity);if(percent<0||percent>100)throw Error('Invalid native Creative intensity.');
   return {...stages,intensity:percent};
  }
  const state=await read(),after=await colorTarget(pp);
  if(after.fingerprint!==target.fingerprint||JSON.stringify(await read())!==JSON.stringify(state))throw Error('Clip selection or native LUTs changed during readback.');
  creativeSelection=state.creative?{fingerprint:target.fingerprint,words:state.creative.words}:null;
  return {...state,fingerprint:target.fingerprint,signature:JSON.stringify([target.fingerprint,state])};
 }
 return {get busy(){return busy||!!comparison;},beginOriginal,endOriginal,apply,inspect,async setIntensity(percent,fingerprint){
  if(busy||comparison)throw Error('Release Hold for original or wait for the current LUT change.');if(!Number.isFinite(percent)||percent<0||percent>100)throw Error('Intensity must be 0–100.');
  busy=true;try{const target=await colorTarget(pp);if(!target.effect||target.fingerprint!==fingerprint)throw Error('Reapply the Creative LUT on this clip before changing intensity.');
   const params=await parameters(target.effect);if(!creativeSelection||creativeSelection.fingerprint!==fingerprint)throw Error('Reapply the Creative LUT before changing intensity.');
   for(let i=0;i<8;i++)if(await value(params.get('Creative asset '+(i+1)))!==creativeSelection.words[i])throw Error('The Creative LUT changed outside the panel. Select it again.');
   const param=params.get('Creative intensity');if(!param||await param.isTimeVarying())throw Error('Animated intensity is not changed.');
   if((await colorTarget(pp)).fingerprint!==fingerprint)throw Error('Clip selection changed.');
   let ok;target.project.lockedAccess(()=>{ok=target.project.executeTransaction(c=>c.addAction(param.createSetValueAction(param.createKeyframe(percent),true)),'LUT Navigator Color: intensity');});if(ok===false||Math.abs(await value(param)-percent)>.01)throw Error('Intensity change could not be verified.');return percent;
  }finally{busy=false;}
 }};
}
