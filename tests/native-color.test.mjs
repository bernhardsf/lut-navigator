import{test}from'node:test';import assert from'node:assert/strict';import{createNativeColor,COLOR_MATCH}from'../src/adapters/native-color.js';
function fixture(){
 const state={matches:['AE.ADBE Opacity','AE.ADBE Motion'],track:0,selection:1,audio:0,appends:0,transactions:[],writes:0};
 const params=[...['Technical','Creative'].flatMap(s=>Array.from({length:8},(_,i)=>({displayName:s+' asset '+(i+1),n:0}))),{displayName:'Creative intensity',n:100},{displayName:'Technical LUT',n:1},{displayName:'Creative LUT',n:1},{displayName:'Bypass LUTs',n:false}].map(p=>Object.assign(p,{isTimeVarying:async()=>!!p.animated,getStartValue:async()=>({value:{value:p.n}}),createKeyframe:n=>({value:n}),createSetValueAction:k=>()=>{p.n=k.value;state.writes++;}}));
 const chain={getComponentCount:async()=>state.matches.length,getComponentAtIndex:async i=>({getMatchName:async()=>state.matches[i],getParamCount:async()=>params.length,getParam:async j=>params[j]}),createAppendComponentAction:()=>()=>{state.matches.push(COLOR_MATCH);state.appends++;}};
 const item={getComponentChain:async()=>chain,getTrackIndex:async()=>state.track,getStartTime:async()=>({ticks:0}),getEndTime:async()=>({ticks:10}),getProjectItem:async()=>({getMediaFilePath:async()=>'/fixture.png'})};
 const sequence={guid:'fixture',getSelection:async()=>({getTrackItems:async()=>[...Array(state.selection).fill(item),...Array(state.audio).fill({getComponentChain:async()=>({getComponentCount:async()=>1,getComponentAtIndex:async()=>({getMatchName:async()=>'AE.ADBE Volume'})})})]})};
 const project={path:'/fixture.prproj',getActiveSequence:async()=>sequence,lockedAccess:fn=>fn(),executeTransaction:(fn,label)=>{const actions=[];fn({addAction:a=>actions.push(a)});actions.forEach(a=>a());state.transactions.push(label);return true;}};
 const pp={Project:{getActiveProject:async()=>project},ClipProjectItem:{cast:x=>x},VideoFilterFactory:{createComponent:async()=>({})}};
 const assets={put:async lut=>Array(8).fill(lut.word)};
 const engine=createNativeColor({ppro:pp,assets,loadLut:async item=>item});return{state,params,engine,assets,reopen:()=>createNativeColor({ppro:pp,assets,loadLut:async item=>item})};
}
test('adds once, replaces each stage, clears only the requested stage',async()=>{
 const{engine,state,params}=fixture();await engine.apply({word:11,name:'T'},'technical');await engine.apply({word:22,name:'C',strength:.5},'creative');assert.equal(state.appends,1);assert.equal(params[0].n,11);assert.equal(params[8].n,22);assert.equal(params[16].n,50);
 await engine.apply({word:33,name:'C2'},'creative');assert.equal(params[8].n,33);await engine.apply(null,'creative');assert.equal(params[8].n,0);assert.equal(params[0].n,11);assert.equal(state.appends,1);
});
test('original on a clip without an effect makes no project changes',async()=>{const{engine,state}=fixture();await engine.apply(null,'creative');assert.equal(state.appends,0);assert.equal(state.writes,0);});

test('a reopened engine reads both saved stages without writes and permits guarded intensity',async()=>{
 const{engine,reopen,state,params}=fixture();await engine.apply({word:11,name:'T'},'technical');await engine.apply({word:22,name:'C',strength:.49},'creative');
 const fresh=reopen(),before=state.writes,snapshot=await fresh.inspect();
 assert.deepEqual(snapshot.technical.words,Array(8).fill(11));assert.deepEqual(snapshot.creative.words,Array(8).fill(22));assert.equal(snapshot.intensity,49);assert.equal(state.writes,before);
 await fresh.setIntensity(63,snapshot.fingerprint);assert.equal(params[16].n,63);
 params[8].n=23;await assert.rejects(fresh.setIntensity(20,snapshot.fingerprint),/outside the panel/);
});

test('readback rejects invalid IDs, animation, ambiguous selections and selection races',async()=>{
 const{engine,reopen,state,params}=fixture();await engine.apply({word:1},'creative');
 params[8].n=1.5;await assert.rejects(reopen().inspect(),/identifier/);params[8].n=1;
 params[16].animated=true;await assert.rejects(reopen().inspect(),/Animated/);params[16].animated=false;
 state.selection=2;await assert.rejects(reopen().inspect(),/only one video/);state.selection=1;
 const read=params[8].getStartValue;params[8].getStartValue=async()=>{state.track++;return read();};await assert.rejects(reopen().inspect(),/changed during readback/);
});

test('readback represents an ungraded clip and zero stages without creating an effect',async()=>{
 const{engine,state}=fixture();const snapshot=await engine.inspect();assert.equal(snapshot.creative,null);assert.equal(snapshot.technical,null);assert.equal(state.writes,0);assert.equal(state.appends,0);
});
test('rejects selection changes while assets are written',async()=>{const{engine,state,assets}=fixture();assets.put=async()=>{state.track=1;return Array(8).fill(1);};await assert.rejects(engine.apply({word:1},'creative'),/selection changed/);assert.equal(state.appends,0);});
test('rejects duplicate effects and multiple selected clips',async()=>{const{engine,state}=fixture();state.selection=2;await assert.rejects(engine.apply({word:1},'creative'),/only one video/);state.selection=1;state.matches.push(COLOR_MATCH,COLOR_MATCH);await assert.rejects(engine.apply({word:1},'creative'),/more than one/);assert.equal(state.writes,0);});
test('intensity checks target, external LUT changes and animation',async()=>{const{engine,state,params}=fixture();const r=await engine.apply({word:1},'creative');await engine.setIntensity(37,r.fingerprint);assert.equal(params[16].n,37);state.track=1;await assert.rejects(engine.setIntensity(20,r.fingerprint),/Reapply/);state.track=0;params[8].n=2;await assert.rejects(engine.setIntensity(20,r.fingerprint),/outside the panel/);params[8].n=1;params[16].animated=true;await assert.rejects(engine.setIntensity(20,r.fingerprint),/Animated/);assert.equal(params[16].n,37);});

test('hold bypasses both stages without touching their values and restores the original target after selection changes',async()=>{
 const{engine,state,params}=fixture();await engine.apply({word:11,name:'T'},'technical');await engine.apply({word:22,name:'C',strength:.37},'creative');
 const before=params.slice(0,17).map(p=>p.n);await engine.beginOriginal();assert.equal(params[19].n,true);assert.equal(engine.busy,true);
 await assert.rejects(engine.apply(null,'creative'),/Release/);state.selection=0;await engine.endOriginal();assert.equal(params[19].n,false);assert.deepEqual(params.slice(0,17).map(p=>p.n),before);assert.equal(engine.busy,false);
});
test('hold preserves an existing manual bypass and does not add an effect',async()=>{
 const{engine,state,params}=fixture();await engine.beginOriginal();await engine.endOriginal();assert.equal(state.writes,0);assert.equal(state.appends,0);
 await engine.apply({word:1},'creative');params[19].n=true;await engine.beginOriginal();await engine.endOriginal();assert.equal(params[19].n,true);
});

test('linked audio is ignored while the sole video receives the LUT',async()=>{
 const{engine,state,params}=fixture();state.audio=2;
 await engine.apply({word:17,name:'Linked'},'creative');assert.equal(state.appends,1);assert.equal(params[8].n,17);
 const before=state.writes;state.selection=0;await assert.rejects(engine.apply({word:3},'creative'),/Select a video clip/);assert.equal(state.writes,before);
 state.selection=2;await assert.rejects(engine.apply({word:3},'creative'),/only one video/);assert.equal(state.writes,before);
});
