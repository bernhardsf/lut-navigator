import {test} from 'node:test';import assert from 'node:assert/strict';
import {createMomentaryBypass} from '../src/core/momentary-bypass.js';
test('release during a pending host write restores after that write completes',async()=>{
 let resolve;const events=[],pending=new Promise(r=>resolve=r);
 const hold=createMomentaryBypass({begin:async()=>{events.push('begin');await pending;events.push('bypassed');},end:async()=>events.push('restored')});
 const p=hold.set(true);await Promise.resolve();hold.set(false);resolve();await p;assert.deepEqual(events,['begin','bypassed','restored']);assert.equal(hold.busy,false);
});
test('repeated presses do not stack bypasses; failed restoration stays recoverable',async()=>{
 let begins=0,ends=0,fail=true;const errors=[];
 const hold=createMomentaryBypass({begin:async()=>begins++,end:async()=>{ends++;if(fail)throw Error('restore failed');},onError:e=>errors.push(e.message)});
 await hold.set(true);await hold.set(true);assert.equal(begins,1);await hold.set(false);assert.equal(hold.busy,true);assert.deepEqual(errors,['restore failed']);fail=false;await hold.set(false);assert.equal(hold.busy,false);assert.ok(ends>=2);
});
test('a partial begin failure still attempts restoration',async()=>{
 let restored=false;const errors=[];const hold=createMomentaryBypass({begin:async()=>{throw Error('readback failed');},end:async()=>{restored=true;},onError:e=>errors.push(e.message)});
 await hold.set(true);assert.equal(restored,true);assert.equal(hold.busy,false);assert.deepEqual(errors,['readback failed']);
});

test('an idle release followed immediately by a press is not lost',async()=>{
 let active=false;const hold=createMomentaryBypass({begin:async()=>{active=true;},end:async()=>{active=false;}});
 hold.set(false);await hold.set(true);assert.equal(active,true);await hold.set(false);assert.equal(active,false);
});
