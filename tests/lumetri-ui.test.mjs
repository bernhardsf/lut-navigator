import test from 'node:test';
import assert from 'node:assert/strict';
import {lumetriTarget,createLumetriBridge,ensureLumetri} from '../src/adapters/lumetri-ui.js';
function fixture(){
 let factoryHook=()=>{},writes=0,locked=false,reject=false;let time=1000,clip='clip',count=1,matches=['AE.ADBE Opacity','AE.ADBE Motion','AE.ADBE Lumetri'];
 const item={getName:async()=>clip,getTrackIndex:async()=>0,getStartTime:async()=>({ticks:'0'}),getEndTime:async()=>({ticks:'100'}),getProjectItem:async()=>({getMediaFilePath:async()=>'/media/a.png'}),getComponentChain:async()=>({createAppendComponentAction:component=>{assert.ok(locked);return ()=>{matches.push(component.matchName);writes++;};},getComponentCount:async()=>matches.length,getComponentAtIndex:async i=>({getMatchName:async()=>matches[i]})})};
 const sequence={name:'sequence',guid:'seq-id',getSelection:async()=>({getTrackItems:async()=>Array.from({length:count},()=>item)})};
 const project={path:'/test.prproj',getActiveSequence:async()=>sequence,lockedAccess:fn=>{locked=true;try{fn();}finally{locked=false;}},executeTransaction:fn=>{if(reject)return false;fn({addAction:action=>action()});return true;}};
 const ppro={VideoFilterFactory:{createComponent:async matchName=>{await factoryHook();return {matchName};}},Project:{getActiveProject:async()=>project},ClipProjectItem:{cast:x=>x}};
 const files={'health.json':{protocol:2,hostPid:42,ready:true,timestamp:time,stages:['creative','technical'],host:'com.adobe.PremierePro.26'}};let onWrite=()=>{},onSleep=()=>{};
 const folder={getEntry:async name=>{if(!files[name])throw Error('missing');return{read:async()=>JSON.stringify(files[name])};},createFile:async name=>({write:async value=>{files[name]=JSON.parse(value);onWrite(name);}})};
 const bridge=createLumetriBridge({ppro,folder,clock:()=>time,sleep:async ms=>{time+=ms;await onSleep();}});
 return {bridge,files,ppro,project,writes:()=>writes,onFactory:f=>factoryHook=f,rejectTransaction:()=>reject=true,setClip:v=>clip=v,setCount:v=>count=v,setMatches:v=>matches=v,onWrite:f=>onWrite=f,onSleep:f=>onSleep=f};
}
const lut={name:'Example',path:'/installed/Example.cube'};
test('target rejects multiple selection and extra effects; fingerprint detects timeline identity changes',async()=>{
 const f=fixture(),before=await lumetriTarget(f.ppro);f.setClip('other');assert.notEqual((await lumetriTarget(f.ppro)).fingerprint,before.fingerprint);
 f.setCount(2);await assert.rejects(()=>lumetriTarget(f.ppro),/exactly one/);f.setCount(1);f.setMatches(['AE.ADBE Opacity','AE.ADBE Motion','AE.ADBE Lumetri','AE.ADBE Lumetri']);await assert.rejects(()=>lumetriTarget(f.ppro),/exactly one Lumetri/);
});
test('successful request is correlated with the exact returned look and revokes its lease',async()=>{
 const f=fixture();f.onSleep(()=>{const r=f.files['request.json'];f.files['result.json']={id:r.id,state:'selected',stage:r.stage,look:r.lut};});
 assert.equal((await f.bridge.apply(lut,'creative')).look,'Example');assert.equal(f.files['lease.json'].expires,0);assert.equal(f.bridge.busy,false);
});
test('changed target and cancellation revoke leases without accepting a late result',async()=>{
 for(const cancel of [false,true]){const f=fixture();f.onSleep(()=>{if(cancel)f.bridge.cancel();else f.setClip('another');});await assert.rejects(()=>f.bridge.apply(lut,'creative'),cancel?/cancelled/:/selection changed/);assert.equal(f.files['lease.json'].expires,0);}
});
test('stale helper, unsupported stage, and no selected clip produce no command',async()=>{
 const f=fixture();f.files['health.json'].timestamp=-10000;await assert.rejects(()=>f.bridge.apply(lut,'creative'),/Start the macOS helper/);assert.equal(f.files['request.json'],undefined);
 await assert.rejects(()=>f.bridge.apply(lut,'invalid'),/Unsupported LUT stage/);f.files['health.json'].timestamp=1000;f.setCount(0);await assert.rejects(()=>f.bridge.apply(lut,'creative'),/exactly one/);assert.equal(f.files['request.json'],undefined);
});
test('old responses cannot acknowledge a new command and timeout is explicit',async()=>{
 const f=fixture();f.files['result.json']={id:'old',state:'selected',stage:'creative',look:'Example'};await assert.rejects(()=>f.bridge.apply(lut,'creative'),/timed out/);assert.equal(f.files['lease.json'].expires,0);
});
test('concurrent click is rejected, not queued against a later clip selection',async()=>{
 const f=fixture();let checked=false;f.onSleep(async()=>{if(!checked){checked=true;await assert.rejects(()=>f.bridge.apply(lut,'creative'),/already in progress/);}const r=f.files['request.json'];f.files['result.json']={id:r.id,state:'selected',stage:'creative',look:'Example'};});await f.bridge.apply(lut,'creative');assert.ok(checked);
});
test('helper failures and unexpected readback are surfaced without claiming application',async()=>{
 for(const result of [{state:'error',message:'Missing installed LUT'},{state:'selected',stage:'creative',look:'Wrong LUT'}]){const f=fixture();f.onSleep(()=>{f.files['result.json']={id:f.files['request.json'].id,...result};});await assert.rejects(()=>f.bridge.apply(lut,'creative'),/Missing installed LUT|Unexpected Lumetri readback/);assert.equal(f.files['lease.json'].expires,0);}
});

test('regular Premiere requests bind to the advertised process and reject cross-stage responses',async()=>{const f=fixture();f.onSleep(()=>{const r=f.files['request.json'];assert.equal(r.host,'com.adobe.PremierePro.26');assert.equal(r.pid,42);f.files['result.json']={id:r.id,state:'selected',stage:'creative',look:r.lut};});await assert.rejects(()=>f.bridge.apply(lut,'technical'),/Unexpected Lumetri stage/);});

test('LUT click adds missing Lumetri once, reuses it and binds the post-add fingerprint',async()=>{
 const f=fixture();f.setMatches(['AE.ADBE Opacity','AE.ADBE Motion']);
 const before=await lumetriTarget(f.ppro,{allowMissing:true});
 f.onSleep(()=>{const r=f.files['request.json'];f.files['result.json']={id:r.id,state:'selected',stage:r.stage,look:r.lut};});
 const result=await f.bridge.apply(lut,'creative');assert.equal(result.addedLumetri,true);assert.equal(f.writes(),1);assert.notEqual(result.fingerprint,before.fingerprint);assert.equal(result.fingerprint,(await lumetriTarget(f.ppro)).fingerprint);
 await f.bridge.apply(lut,'creative');assert.equal(f.writes(),1);
});
test('missing helper, clear, invalid target, cancellation and transaction failure never add an effect',async()=>{
 const f=fixture();f.setMatches(['AE.ADBE Opacity','AE.ADBE Motion']);
 assert.equal((await f.bridge.apply(null,'creative')).look,'None');assert.equal(f.writes(),0);assert.equal(f.files['request.json'],undefined);
 f.files['health.json'].ready=false;await assert.rejects(()=>f.bridge.apply(lut,'creative'),/Start/);assert.equal(f.writes(),0);f.files['health.json'].ready=true;
 f.setCount(2);await assert.rejects(()=>f.bridge.apply(lut,'creative'),/exactly one/);f.setCount(1);
 f.onFactory(()=>f.bridge.cancel());await assert.rejects(()=>f.bridge.apply(lut,'creative'),/cancelled/);assert.equal(f.writes(),0);
 f.onFactory(()=>{});f.rejectTransaction();await assert.rejects(()=>f.bridge.apply(lut,'creative'),/rejected adding/);assert.equal(f.writes(),0);
});
test('selection changed during effect creation is rejected before the append transaction',async()=>{
 const f=fixture();f.setMatches(['AE.ADBE Opacity','AE.ADBE Motion']);f.onFactory(()=>f.setClip('different clip'));
 await assert.rejects(()=>ensureLumetri(f.ppro),/selection changed/);assert.equal(f.writes(),0);
});
test('application failure after effect creation explicitly reports the partial change',async()=>{
 const f=fixture();f.setMatches(['AE.ADBE Opacity','AE.ADBE Motion']);f.onSleep(()=>{f.files['result.json']={id:f.files['request.json'].id,state:'error',message:'Missing installed LUT'};});
 await assert.rejects(()=>f.bridge.apply(lut,'creative'),/Lumetri Color was added, but the LUT was not confirmed: Missing installed LUT/);assert.equal(f.writes(),1);assert.equal(f.files['lease.json'].expires,0);
});
