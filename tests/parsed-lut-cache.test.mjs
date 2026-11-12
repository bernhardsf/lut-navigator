import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCube,parseCube,renderPixels} from '../src/core/cube.js';
import {encodeParsedLut,decodeParsedLut,createParsedLutCache} from '../src/adapters/parsed-lut-cache.js';
import {createLutStore} from '../src/adapters/lut-store.js';
function diskFixture(limit){
 const files=new Map();const root={getEntries:async()=>[...files.values()],createFile:async name=>{
  let bytes;const file={name,isFile:true,getMetadata:async()=>({size:bytes.byteLength,dateModified:new Date(100)}),write:async b=>{bytes=b.slice(0);},read:async()=>bytes,delete:async()=>{files.delete(name);}};files.set(name,file);return file;
 }};
 const uxp={storage:{formats:{binary:'binary'},localFileSystem:{getDataFolder:async()=>({getEntry:async()=>root})}}};
 return {files,newDisk:()=>createParsedLutCache(uxp,limit)};
}
function source(){let reads=0,modified=100;const item={path:'/fixture.cube',file:{getMetadata:async()=>({size:100,dateModified:new Date(modified)}),read:async()=>{reads++;return makeCube('色',rgb=>rgb.map(n=>n*.7),3);}}};return {item,get reads(){return reads;},change(){modified++;}};}
test('binary cache preserves table, double-precision domains, title and rendered output',()=>{
 const lut=parseCube(makeCube('日本語',rgb=>rgb,3));lut.domainMin=[-.123456789123,-.2,0];lut.domainMax=[1.123456789123,1,2];
 const bytes=encodeParsedLut(lut),copy=decodeParsedLut(bytes);assert.deepEqual(copy,lut);
 assert.deepEqual(renderPixels(new Uint8Array([99,12,255,128]),[copy]),renderPixels(new Uint8Array([99,12,255,128]),[lut]));
 bytes[50]^=1;assert.throws(()=>decodeParsedLut(bytes),/checksum/);assert.throws(()=>decodeParsedLut(bytes.subarray(0,30)),/size/);
});
test('warm cache avoids source reads and parsing across store instances; changed files reparse',async()=>{
 const f=diskFixture(),s=source();const cold=createLutStore(1024,{disk:f.newDisk()});await cold.load(s.item);assert.equal(s.reads,1);
 const warm=createLutStore(1024,{disk:f.newDisk()});await warm.load(s.item);assert.equal(s.reads,1);assert.equal(warm.stats.diskHits,1);assert.equal(warm.stats.parses,0);
 s.change();warm.clear();await warm.load(s.item);assert.equal(s.reads,2);assert.equal(warm.stats.parses,1);
});
test('damaged caches, failed storage and missing metadata fall back to source',async()=>{
 const f=diskFixture(),s=source(),disk=f.newDisk(),store=createLutStore(1024,{disk});await store.load(s.item);
 await [...f.files.values()][0].write(new Uint8Array([1,2,3]).buffer);store.clear();await store.load(s.item);assert.equal(s.reads,2);assert.equal(store.stats.cacheErrors,1);
 const broken=createLutStore(1024,{disk:{get:async()=>{throw Error('denied');},put:async()=>{throw Error('full');}}});await broken.load(s.item);assert.equal(broken.stats.cacheErrors,2);
 delete s.item.file.getMetadata;await createLutStore(1024,{disk:f.newDisk()}).load(s.item);assert.equal(s.reads,4);
});
test('disk budget evicts old disposable entries and concurrent loads coalesce',async()=>{
 const f=diskFixture(700),s=source(),disk=f.newDisk(),store=createLutStore(1024,{disk});
 await Promise.all([store.load(s.item),store.load(s.item)]);assert.equal(s.reads,1);
 s.change();store.clear();await store.load(s.item);assert.equal(f.files.size,1);assert.ok(disk.bytes<=700);
});
test('source changed during read is not saved under its old stamp',async()=>{
 const f=diskFixture(),s=source(),read=s.item.file.read;s.item.file.read=async()=>{const text=await read();s.change();return text;};
 await createLutStore(1024,{disk:f.newDisk()}).load(s.item);assert.equal(f.files.size,0);
});
