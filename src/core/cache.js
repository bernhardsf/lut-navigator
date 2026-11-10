// Byte-budgeted LRU. Oversized values can be used by the caller but are not retained.
export function createCache(limit){
 const entries=new Map();let bytes=0;
 return {
  get bytes(){return bytes;},get size(){return entries.size;},
  get(key){const hit=entries.get(key);if(!hit)return;entries.delete(key);entries.set(key,hit);return hit.value;},
  set(key,value,size){if(!Number.isFinite(size)||size<0)throw Error('Invalid cache size');const old=entries.get(key);if(old){bytes-=old.size;entries.delete(key);}if(size>limit)return value;while(bytes+size>limit&&entries.size){const [k,v]=entries.entries().next().value;entries.delete(k);bytes-=v.size;}entries.set(key,{value,size});bytes+=size;return value;},
  clear(){entries.clear();bytes=0;}
 };
}
