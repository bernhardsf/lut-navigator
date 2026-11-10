// Opt-in development bridge. The native process owns UI input; UXP owns clip identity.
export async function lumetriTarget(ppro,{allowMissing=false}={}){
 const project=await ppro.Project.getActiveProject();
 const sequence=project&&await project.getActiveSequence();
 if(!project?.path||!sequence)throw Error('Open a saved project and select one timeline video clip.');
 const selection=await(await sequence.getSelection()).getTrackItems();
 if(selection.length!==1)throw Error('Select exactly one timeline video clip.');
 const item=selection[0];
 if(typeof item.getComponentChain!=='function')throw Error('Select a video clip with Lumetri Color.');
 const chain=await item.getComponentChain(),matches=[];
 for(let i=0;i<await chain.getComponentCount();i++)matches.push(await(await chain.getComponentAtIndex(i)).getMatchName());
 const hasLumetri=matches.length===3&&matches[2]==='AE.ADBE Lumetri';
 if((!hasLumetri&&!(allowMissing&&matches.length===2))||!matches.includes('AE.ADBE Motion')||!matches.includes('AE.ADBE Opacity'))throw Error('This helper requires Motion, Opacity and exactly one Lumetri Color effect.');
 const clip=await item.getName();
 const projectItem=ppro.ClipProjectItem.cast(await item.getProjectItem());
 const playhead=typeof sequence.getPlayerPosition==='function'?String((await sequence.getPlayerPosition()).ticks):null;
 const identity={playhead,project:project.path,sequenceId:String(sequence.guid),sequence:sequence.name,clip,track:await item.getTrackIndex(),start:(await item.getStartTime()).ticks,end:(await item.getEndTime()).ticks,media:await projectItem.getMediaFilePath(),matches};
 return {project:project.path,sequence:sequence.name,clip,fingerprint:JSON.stringify(identity),hasLumetri};
}
// Create only after validating the selected clip, and recheck after the async factory.
// Existing effects are reused. A failed later LUT selection leaves the added effect
// available for inspection/Undo; never remove it after the user may have edited it.
export async function ensureLumetri(ppro,{cancelled=()=>false}={}){
 const before=await lumetriTarget(ppro,{allowMissing:true});
 if(before.hasLumetri)return {...before,addedLumetri:false};
 const component=await ppro.VideoFilterFactory.createComponent('AE.ADBE Lumetri');
 if(cancelled())throw Error('Lumetri selection cancelled before adding the effect.');
 const project=await ppro.Project.getActiveProject(),sequence=await project.getActiveSequence();
 const item=(await(await sequence.getSelection()).getTrackItems())[0];
 const chain=item&&await item.getComponentChain();
 if((await lumetriTarget(ppro,{allowMissing:true})).fingerprint!==before.fingerprint)throw Error('Clip or effect selection changed before adding Lumetri.');
 let committed=false;
 project.lockedAccess(()=>{committed=project.executeTransaction(compound=>compound.addAction(chain.createAppendComponentAction(component)),'LUT Navigator: Add Lumetri Color');});
 if(committed===false)throw Error('Premiere rejected adding Lumetri Color.');
 const expected=JSON.parse(before.fingerprint);expected.matches.push('AE.ADBE Lumetri');
 const after=await lumetriTarget(ppro);
 if(after.fingerprint!==JSON.stringify(expected))throw Error('Selection changed after adding Lumetri. Inspect the original clip before retrying.');
 return {...after,addedLumetri:true};
}
export function createLumetriBridge({ppro,folder,clock=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms))}){
 let busy=false,cancelled=false;
 const read=async name=>JSON.parse(await(await folder.getEntry(name)).read());
 const write=async(name,value)=>{const file=await folder.createFile(name,{overwrite:true});await file.write(JSON.stringify(value));};
 async function health(){const info=await read('health.json');if(info.protocol!==2||info.ready!==true||!Array.isArray(info.stages)||!info.stages.includes('creative')||!['com.adobe.PremierePro.26','com.adobe.PremiereProBeta.27'].includes(info.host)||!Number.isInteger(info.hostPid)||info.hostPid<=0||clock()-info.timestamp>2000||clock()<info.timestamp-1000)throw Error('Start the macOS helper and allow its Accessibility access before connecting.');return info;}
 return {
  health,
  get busy(){return busy;},
  cancel(){cancelled=true;},
  async apply(item,stage){
   if(busy)throw Error('A Lumetri selection is already in progress.');
   if(!['technical','creative'].includes(stage))throw Error('Unsupported LUT stage.');
   busy=true;cancelled=false;
   let id,addedLumetri=false;
   try{
    const helper=await health();if(!helper.stages.includes(stage))throw Error('The helper does not support this LUT stage.');const target=item?await ensureLumetri(ppro,{cancelled:()=>cancelled}):await lumetriTarget(ppro,{allowMissing:true});
    addedLumetri=target.addedLumetri===true;
    if(!target.hasLumetri)return {state:'selected',stage,look:'None',fingerprint:target.fingerprint,addedLumetri:false};
    if(cancelled)throw Error('Lumetri selection cancelled.');
    id=clock()+'-'+Math.random().toString(36).slice(2);
    const request={...target,id,host:helper.host,pid:helper.hostPid,stage,lut:item?.name??null,lutPath:item?.path??null,expires:clock()+12000};
    const renew=async()=>{if(cancelled)throw Error('Lumetri selection cancelled. Inspect the current Look before retrying.');const current=await lumetriTarget(ppro);if(current.fingerprint!==target.fingerprint)throw Error('Clip or effect selection changed. No further input will be sent.');await write('lease.json',{id,fingerprint:target.fingerprint,expires:clock()+1200});};
    await renew();await write('request.json',request);
    while(clock()<request.expires){
     await sleep(100);await renew();
     let result;try{result=await read('result.json');}catch{continue;}
     if(result.id!==id)continue;
     if(result.state!=='selected')throw Error(result.message||'The helper could not select this LUT.');
     if(result.stage!==stage)throw Error('Unexpected Lumetri stage. Inspect the current LUT.');
     if(result.look!==(item?.name??'None'))throw Error('Unexpected Lumetri readback. Inspect the current Look.');
     return {...result,fingerprint:target.fingerprint,addedLumetri};
    }
    throw Error('Helper timed out. Inspect Lumetri before retrying; the selection may have completed.');
   }catch(error){
    if(addedLumetri)throw Error(`Lumetri Color was added, but the LUT was not confirmed: ${error.message}`);
    throw error;
   }finally{
    if(id)await write('lease.json',{id,fingerprint:'',expires:0}).catch(()=>{});
    busy=false;
   }
  }
 };
}
