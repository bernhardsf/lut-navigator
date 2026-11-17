import{test}from'node:test';import assert from'node:assert/strict';import{createHash}from'node:crypto';
import{encodeColorAsset,decodeColorAsset,colorAssetId,colorAssetBaseUrl,createColorAssetStore}from'../src/core/color-asset.js';import{parseCube,makeCube}from'../src/core/cube.js';
test('reads the shared native binary format and rejects corruption and invalid IDs',()=>{
 const lut=parseCube(makeCube('saved',rgb=>rgb,2)),asset=encodeColorAsset(lut),decoded=decodeColorAsset(asset.bytes,asset.id);
 assert.deepEqual(decoded.values,lut.values);assert.deepEqual(decoded.domainMin,lut.domainMin);assert.equal(colorAssetId(asset.words),asset.id);assert.equal(colorAssetId(Array(8).fill(0)),null);
 assert.throws(()=>colorAssetId([1]),/identifier/);assert.throws(()=>colorAssetId(Array(8).fill(1.1)),/identifier/);
 const bad=asset.bytes.slice();bad[bad.length-1]^=1;assert.throws(()=>decodeColorAsset(bad,asset.id),/checksum/);assert.throws(()=>decodeColorAsset(asset.bytes.subarray(0,40),asset.id),/size/);
});
test('asset library resolves Windows drives, Unicode profiles and existing Mac paths',()=>{
 assert.equal(colorAssetBaseUrl('C:\\Users\\色 Grader'),'file:/C:/Users/色 Grader/AppData/Local');
 assert.equal(colorAssetBaseUrl('D:/Profiles/Test Person/'),'file:/D:/Profiles/Test Person/AppData/Local');
 assert.equal(colorAssetBaseUrl('\\\\server\\profiles\\Grader'),'file://server/profiles/Grader/AppData/Local');
 assert.equal(colorAssetBaseUrl('/Users/Grader'),'file:/Users/Grader/Library/Application Support');
 assert.throws(()=>colorAssetBaseUrl('relative/home'),/invalid home/);
});

test('Windows asset writes use the renderer library and preserve Mac asset IDs and labels',async()=>{
 const lut=parseCube(makeCube('Windows',x=>x,2)),asset=encodeColorAsset(lut),folders=[],writes=new Map();let requested;
 const folder={getEntry:async name=>{if(writes.has(name))return writes.get(name);throw Error('missing');},createFolder:async name=>{folders.push(name);return folder;},createFile:async name=>{const file={write:async data=>{file.data=data;},read:async()=>file.data};writes.set(name,file);return file;}};
 const uxp={storage:{formats:{binary:'binary'},localFileSystem:{getEntryWithUrl:async url=>{requested=url;return folder;}}}};
 assert.deepEqual(await createColorAssetStore(uxp,'C:\\Users\\色 Grader').put(lut,'暖かい'),asset.words);
 assert.equal(requested,'file:/C:/Users/色 Grader/AppData/Local');assert.deepEqual(folders,['LUT Navigator','Color','assets']);
 assert.deepEqual(new Uint8Array(writes.get(asset.id+'.lnclut').data),asset.bytes);assert.equal(writes.get(asset.id+'.name').data,'暖かい');
});
test('native assets are deterministic, little endian and content addressed',()=>{
 const lut=parseCube(makeCube('A',x=>x,2)),a=encodeColorAsset(lut),b=encodeColorAsset({...lut,title:'Renamed'});
 assert.equal(a.bytes.length,132);assert.equal(a.id,b.id);assert.equal(a.id,createHash('sha256').update(a.bytes).digest('hex').slice(0,32));
 assert.equal(new DataView(a.bytes.buffer).getUint32(8,true),2);assert.equal(a.words.length,8);assert.equal(a.words.map(n=>n.toString(16).padStart(4,'0')).join(''),a.id);
 const changed=encodeColorAsset(parseCube(makeCube('A',x=>x.map(v=>1-v),2)));assert.notEqual(a.id,changed.id);
});

test('rejects input domains that collapse when serialized to float32',()=>{const lut=parseCube(makeCube('A',x=>x,2));lut.domainMin=[1,0,0];lut.domainMax=[1+1e-12,1,1];assert.throws(()=>encodeColorAsset(lut),/domain/);});

test('asset store preserves immutable grade bytes and writes a safe human-readable stage label',async()=>{
 const {createColorAssetStore}=await import('../src/core/color-asset.js');const files=new Map();
 const folder={getEntry:async name=>{if(['LUT Navigator','Color','assets'].includes(name))return folder;if(!files.has(name))throw Error('missing');return files.get(name);},createFile:async name=>{const file={data:null,write:async data=>{file.data=data;},read:async()=>file.data};files.set(name,file);return file;}};
 const store=createColorAssetStore({storage:{formats:{binary:'binary'},localFileSystem:{getEntryWithUrl:async()=>folder}}},'/fixture');
 const lut=parseCube(makeCube('Name',x=>x,2)),asset=encodeColorAsset(lut);
 assert.deepEqual(await store.put(lut,'Warm|Day\nTest'),asset.words);assert.equal(files.get(asset.id+'.name').data,'Warm Day Test');
 const restored=await store.get(asset.words);assert.equal(restored.name,'Warm Day Test');assert.equal(restored.id,asset.id);assert.deepEqual(restored.lut.values,lut.values);
 const original=files.get(asset.id+'.lnclut');await store.put(lut,'Renamed');assert.equal(files.get(asset.id+'.lnclut'),original);assert.equal(files.get(asset.id+'.name').data,'Renamed');
 original.data=new ArrayBuffer(1);await assert.rejects(store.put(lut,'Damaged'),/damaged/);
});
