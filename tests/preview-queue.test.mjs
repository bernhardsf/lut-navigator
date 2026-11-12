import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {createPreviewQueue} from '../src/uxp/preview-queue.js';

test('native queue prioritizes view, pauses offscreen work and resumes without rebuilding',async()=>{
 const rendered=[];let all=true,resolveVisible;
 const visibleRendered=new Promise(resolve=>{resolveVisible=resolve;});
 const jobs=[{visible:false,render(){rendered.push('background');}},{visible:true,render(){rendered.push('visible');all=false;resolveVisible();}}];
 const queue=createPreviewQueue({jobs,isVisible:job=>job.visible,renderAll:()=>all,onError:error=>{throw error;}});
 try{
  await visibleRendered;await delay(25);assert.deepEqual(rendered,['visible']);
  all=true;queue.wake();await delay(25);assert.deepEqual(rendered,['visible','background']);
 }finally{queue.stop();}
});

test('stopping a native queue cancels stale frames and filters',async()=>{
 let count=0;const queue=createPreviewQueue({jobs:[{render(){count++;}}],isVisible:()=>true,renderAll:()=>true,onError:()=>{}});
 queue.stop();await delay(20);assert.equal(count,0);
});

test('nearby rows warm after visible cards, but a new viewport takes priority',async()=>{
 const order=[];let visible='first';
 const jobs=['far','near','new','first'].map(name=>({name,render(){order.push(name);if(name==='first')visible='new';}}));
 const queue=createPreviewQueue({jobs,isVisible:j=>j.name===visible,isNearby:j=>j.name==='near',renderAll:()=>false,onError:e=>{throw e;}});
 try{await delay(60);assert.deepEqual(order,['first','new','near']);}finally{queue.stop();}
});
