import test from 'node:test';import assert from 'node:assert/strict';
import {resolveNativeSelection} from '../src/adapters/native-selection.js';
import {encodeColorAsset} from '../src/core/color-asset.js';
import {makeCube,parseCube} from '../src/core/cube.js';

test('restores the actual saved asset and intensity rather than a same-named different LUT',async()=>{
 const lut=parseCube(makeCube('saved',rgb=>rgb,2)),asset=encodeColorAsset(lut),wrong=parseCube(makeCube('wrong',rgb=>rgb.map(x=>1-x),2));
 const a={name:'Same name',path:'/wrong',strength:1},b={name:'Same name',path:'/right',strength:1};
 const slots=await resolveNativeSelection({creative:asset,technical:null,intensity:37},{items:[a,b],assets:{get:async()=>({name:'Same name',lut,id:asset.id})},loadLut:async item=>item===a?wrong:lut});
 assert.equal(slots.creative.path,'/right');assert.equal(slots.creative.strength,.37);assert.equal(slots.technical,null);assert.equal(b.strength,1);
});

test('restores a transferred native asset without requiring its original cube file',async()=>{
 const lut=parseCube(makeCube('saved',rgb=>rgb,2)),asset=encodeColorAsset(lut);
 const slots=await resolveNativeSelection({creative:asset,technical:asset,intensity:49},{items:[],assets:{get:async()=>({name:'Transferred look',lut,id:asset.id})},loadLut:async()=>{throw Error('No source');}});
 assert.equal(slots.creative.nativeLut,lut);assert.equal(slots.creative.name,'Transferred look');assert.equal(slots.creative.strength,.49);assert.equal(slots.technical.assetId,asset.id);
});

test('never treats a stale filename index as evidence of the saved grade',async()=>{
 const lut=parseCube(makeCube('saved',rgb=>rgb,2)),asset=encodeColorAsset(lut),changed=parseCube(makeCube('changed',rgb=>rgb.map(x=>1-x),2));
 const slots=await resolveNativeSelection({creative:asset,intensity:100},{items:[{name:'Renamed',path:'/changed'}],metadata:{'/changed':{assetId:asset.id}},assets:{get:async()=>({name:'Saved name',lut,id:asset.id})},loadLut:async()=>changed});
 assert.equal(slots.creative.path,'native-asset:'+asset.id);assert.equal(slots.creative.nativeLut,lut);
 await assert.rejects(resolveNativeSelection({creative:asset,intensity:100},{items:[],assets:{get:async()=>{throw Error('Missing LUT asset');}},loadLut:async()=>lut}),/Missing/);
});
