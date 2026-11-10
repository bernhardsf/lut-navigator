import{test}from'node:test';import assert from'node:assert/strict';import{createHash}from'node:crypto';
import{encodeColorAsset}from'../src/core/color-asset.js';import{parseCube,makeCube}from'../src/core/cube.js';
test('native assets are deterministic, little endian and content addressed',()=>{
 const lut=parseCube(makeCube('A',x=>x,2)),a=encodeColorAsset(lut),b=encodeColorAsset({...lut,title:'Renamed'});
 assert.equal(a.bytes.length,132);assert.equal(a.id,b.id);assert.equal(a.id,createHash('sha256').update(a.bytes).digest('hex').slice(0,32));
 assert.equal(new DataView(a.bytes.buffer).getUint32(8,true),2);assert.equal(a.words.length,8);assert.equal(a.words.map(n=>n.toString(16).padStart(4,'0')).join(''),a.id);
 const changed=encodeColorAsset(parseCube(makeCube('A',x=>x.map(v=>1-v),2)));assert.notEqual(a.id,changed.id);
});

test('rejects input domains that collapse when serialized to float32',()=>{const lut=parseCube(makeCube('A',x=>x,2));lut.domainMin=[1,0,0];lut.domainMax=[1+1e-12,1,1];assert.throws(()=>encodeColorAsset(lut),/domain/);});
