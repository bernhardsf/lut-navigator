import {parseCube} from '../core/cube.js';
import {createCache} from '../core/cache.js';
import {lutFileStamp} from './parsed-lut-cache.js';
export function createLutStore(limit=32*1024*1024,{disk=null}={}){
 const cache=createCache(limit),pending=new Map();let generation=0;
 const stats={memoryHits:0,diskHits:0,parses:0,cacheErrors:0};
 return {
  get bytes(){return cache.bytes;},get stats(){return {...stats,diskBytes:disk?.bytes||0};},
  clear(){generation++;cache.clear();pending.clear();},
  async load(item){
   if(!item)return null;
   if(item.nativeLut)return item.nativeLut;
   const hit=cache.get(item.path);if(hit){stats.memoryHits++;return hit;}
   if(pending.has(item.path))return pending.get(item.path);
   const current=generation;
   const promise=(async()=>{
    const stamp=disk?await lutFileStamp(item):null;let lut;
    if(stamp)try{lut=await disk.get(stamp);if(lut)stats.diskHits++;}catch{stats.cacheErrors++;}
    if(!lut){
     const text=await item.file.read();if(text.length>24*1024*1024)throw Error('LUT exceeds 24 MB');lut=parseCube(text);stats.parses++;
     if(stamp&&stamp===await lutFileStamp(item))try{await disk.put(stamp,lut);}catch{stats.cacheErrors++;}
    }
    if(current===generation)cache.set(item.path,lut,lut.values.byteLength+256);return lut;
   })();
   pending.set(item.path,promise);
   try{return await promise;}finally{if(pending.get(item.path)===promise)pending.delete(item.path);}
  }
 };
}
