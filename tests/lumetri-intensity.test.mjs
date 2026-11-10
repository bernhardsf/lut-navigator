import test from 'node:test';import assert from 'node:assert/strict';
import {setCreativeIntensity} from '../src/adapters/lumetri-intensity.js';
import {lumetriTarget} from '../src/adapters/lumetri-ui.js';
function fixture(){let current=100,animated=false,locked=false,writes=0;const param={displayName:'Intensity',isTimeVarying:async()=>animated,getStartValue:async()=>({value:{value:current}}),createKeyframe:value=>{assert.ok(locked);return {value};},createSetValueAction:key=>()=>{current=key.value;writes++;}};
 const basic={displayName:'Intensity',getStartValue:async()=>({value:{value:50}}),createSetValueAction:()=>{throw Error('Basic intensity must not change');}};
 const params=[{displayName:'Basic Correction'},basic,{displayName:'Creative'},param,{displayName:'Curves'}];
 const names=['AE.ADBE Motion','AE.ADBE Opacity','AE.ADBE Lumetri'];const chain={getComponentCount:()=>3,getComponentAtIndex:i=>({getMatchName:()=>names[i],getParamCount:()=>params.length,getParam:i=>params[i]})};
 const item={getComponentChain:()=>chain,getName:()=> 'clip',getProjectItem:()=>({getMediaFilePath:()=>'/a'}),getStartTime:()=>({ticks:0}),getEndTime:()=>({ticks:1}),getTrackIndex:()=>0};
 const sequence={name:'test',guid:'guid',getSelection:()=>({getTrackItems:()=>[item]})};
 const project={path:'/test.prproj',getActiveSequence:()=>sequence,lockedAccess:fn=>{locked=true;try{fn();}finally{locked=false;}},executeTransaction:fn=>{fn({addAction:action=>action()});return true;}};
 const ppro={Project:{getActiveProject:()=>project},ClipProjectItem:{cast:x=>x}};return {ppro,param,params,writes:()=>writes,animate:()=>animated=true};}
test('intensity uses a locked undo transaction for the confirmed clip',async()=>{const f=fixture(),target=await lumetriTarget(f.ppro);assert.equal(await setCreativeIntensity(f.ppro,37,target.fingerprint),37);assert.equal(f.writes(),1);});
test('intensity rejects stale targets, animation, ambiguous/translated parameter and invalid values',async()=>{const f=fixture(),target=await lumetriTarget(f.ppro);await assert.rejects(()=>setCreativeIntensity(f.ppro,37,'stale'),/Reapply/);await assert.rejects(()=>setCreativeIntensity(f.ppro,101,target.fingerprint),/between/);f.param.displayName='Intensität';await assert.rejects(()=>setCreativeIntensity(f.ppro,37,target.fingerprint),/identify/);f.param.displayName='Intensity';f.animate();await assert.rejects(()=>setCreativeIntensity(f.ppro,37,target.fingerprint),/Keyframed/);assert.equal(f.writes(),0);});

test('rejects ambiguous Creative sections and invalid numeric readback',async()=>{const f=fixture(),target=await lumetriTarget(f.ppro);f.params.splice(3,0,{displayName:'Creative'});await assert.rejects(()=>setCreativeIntensity(f.ppro,50,target.fingerprint),/identify/);f.params.splice(3,1);f.param.getStartValue=async()=>({value:{value:NaN}});await assert.rejects(()=>setCreativeIntensity(f.ppro,50,target.fingerprint),/Unsupported/);assert.equal(f.writes(),0);});
