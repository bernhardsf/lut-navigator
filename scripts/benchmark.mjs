import os from 'node:os';
import {performance} from 'node:perf_hooks';
import {writeFile,mkdir} from 'node:fs/promises';
import {filterLibrary} from '../src/core/library.js';
import {makeCube,renderPixels} from '../src/core/cube.js';
import {createLutStore} from '../src/adapters/lut-store.js';
import {createCache} from '../src/core/cache.js';
const text=makeCube('Synthetic',([r,g,b])=>[r*.9+g*.1,g*.95,b*.8+r*.2],33);
const pixels=Uint8ClampedArray.from({length:480*270*4},(_,i)=>(i*37)%256);
const results=[];
for(const count of [100,1000,10000]){
 let reads=0;const start=performance.now();
 const items=Array.from({length:count},(_,i)=>({name:`Synthetic ${i}`,path:`/synthetic/${i}.cube`,tags:['test'],file:{read:async()=>{reads++;return text;}}}));
 const store=createLutStore(),cache=createCache(24*1024*1024);
 const indexedMs=performance.now()-start,searchStart=performance.now();filterLibrary(items,{query:'test'});const searchMs=performance.now()-searchStart;
 const cold=performance.now();for(const item of items.slice(0,12)){const output=renderPixels(pixels,[await store.load(item)]);cache.set(item.path,output,output.byteLength);}const coldViewportMs=performance.now()-cold;
 const warm=performance.now();for(const item of items.slice(0,12)){if(!cache.get(item.path))throw Error('Warm cache miss');}const warmViewportMs=performance.now()-warm;
 results.push({count,indexedMs,searchMs,coldViewportMs,warmViewportMs,filesRead:reads,parsedCacheBytes:store.bytes,previewCacheBytes:cache.bytes,processRssBytes:process.memoryUsage().rss});
}
const report={date:new Date().toISOString(),runtime:process.version,platform:os.platform(),arch:os.arch(),cpu:os.cpus()[0].model,frame:[480,270],lutSize:33,viewportCards:12,scope:'Node synthetic core benchmark; excludes disk IO, UXP DOM, PNG encoding and Premiere. Does not measure full-collection rendering.',results};
await mkdir('.local/benchmarks',{recursive:true});await writeFile('.local/benchmarks/latest.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
