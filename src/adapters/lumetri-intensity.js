import {lumetriTarget} from './lumetri-ui.js';
// Numeric intensity is separate from LUT-file selection. Never touch keyframed values.
export async function setCreativeIntensity(ppro,percent,expectedFingerprint){
 if(!Number.isFinite(percent)||percent<0||percent>100)throw Error('Intensity must be between 0 and 100.');
 const target=await lumetriTarget(ppro);
 if(!expectedFingerprint||target.fingerprint!==expectedFingerprint)throw Error('Reapply the Creative LUT to this clip before changing intensity.');
 const project=await ppro.Project.getActiveProject(),sequence=await project.getActiveSequence();
 const item=(await(await sequence.getSelection()).getTrackItems())[0];
 const chain=await item.getComponentChain(),effect=await chain.getComponentAtIndex(2),all=[];
 for(let i=0;i<await effect.getParamCount();i++)all.push(await effect.getParam(i));
 // Premiere 26 also exposes Basic Correction > Intensity. Identify the section,
 // never a hard-coded parameter index or the first matching display name.
 const starts=all.flatMap((p,i)=>p.displayName==='Creative'?[i]:[]);
 const ends=all.flatMap((p,i)=>p.displayName==='Curves'?[i]:[]);
 const params=starts.length===1&&ends.length===1&&starts[0]<ends[0]
  ?all.slice(starts[0]+1,ends[0]).filter(p=>p.displayName==='Intensity'):[];
 if(params.length!==1)throw Error('Cannot uniquely identify Creative Intensity. English Premiere is required.');
 const param=params[0];if(await param.isTimeVarying())throw Error('Keyframed intensity is not changed by LUT Navigator.');
 const before=await param.getStartValue();if(!Number.isFinite(before?.value?.value))throw Error('Unsupported intensity parameter.');
 if((await lumetriTarget(ppro)).fingerprint!==expectedFingerprint)throw Error('Clip selection changed before setting intensity.');
 let applied=false;
 project.lockedAccess(()=>{applied=project.executeTransaction(compound=>compound.addAction(param.createSetValueAction(param.createKeyframe(percent),true)),'LUT Navigator: Creative intensity');});
 if(applied===false)throw Error('Premiere rejected the intensity change.');
 const after=await param.getStartValue();if(!Number.isFinite(after?.value?.value)||Math.abs(after.value.value-percent)>0.01)throw Error('Intensity readback differs. Check Lumetri before retrying.');
 return percent;
}
