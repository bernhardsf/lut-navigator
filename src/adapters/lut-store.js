import {parseCube} from '../core/cube.js';
import {createCache} from '../core/cache.js';
export function createLutStore(limit=32*1024*1024){
 const cache=createCache(limit),pending=new Map();let generation=0;
 return {
  get bytes(){return cache.bytes;},
  clear(){generation++;cache.clear();pending.clear();},
  async load(item){
   if(!item)return null;
   const hit=cache.get(item.path);if(hit)return hit;
   if(pending.has(item.path))return pending.get(item.path);
   const current=generation;
   const promise=(async()=>{const text=await item.file.read();if(text.length>24*1024*1024)throw Error('LUT exceeds 24 MB');const lut=parseCube(text);if(current===generation)cache.set(item.path,lut,lut.values.byteLength+256);return lut;})();
   pending.set(item.path,promise);
   try{return await promise;}finally{if(pending.get(item.path)===promise)pending.delete(item.path);}
  }
 };
}
