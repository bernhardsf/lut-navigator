import test from 'node:test';import assert from 'node:assert/strict';
import {createCache} from '../src/core/cache.js';
import {createLutStore} from '../src/adapters/lut-store.js';
import {makeCube} from '../src/core/cube.js';
test('byte budget evicts least recently used data and rejects oversized retention',()=>{
 const c=createCache(10);c.set('a',1,4);c.set('b',2,4);c.get('a');c.set('c',3,4);assert.equal(c.get('b'),undefined);assert.equal(c.get('a'),1);c.set('huge',5,20);assert.equal(c.get('huge'),undefined);assert.equal(c.bytes,8);c.clear();assert.equal(c.bytes,0);
});
test('LUT store loads only on demand, coalesces reads and reparses after rescan',async()=>{
 let reads=0;const item={path:'/a',file:{read:async()=>{reads++;return makeCube('a',rgb=>rgb,2);}}};const store=createLutStore(1024);
 assert.equal(reads,0);const [a,b]=await Promise.all([store.load(item),store.load(item)]);assert.equal(a,b);assert.equal(reads,1);assert.equal(await store.load(item),a);store.clear();await store.load(item);assert.equal(reads,2);assert.ok(store.bytes<=1024);
});
