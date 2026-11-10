import test from 'node:test';import assert from 'node:assert/strict';
import {createPremiereHost} from '../src/adapters/premiere.js';
import {decodeFrame,pngUrl} from '../src/core/png.js';
test('PNG transport preserves RGBA pixels without a browser canvas',()=>{const pixels=new Uint8ClampedArray([255,10,25,128,0,45,255,255]);const frame=decodeFrame(Buffer.from(pngUrl({width:2,height:1,pixels}).split(',')[1],'base64'));assert.deepEqual(frame.pixels,pixels);});
test('no project returns no sequence context',async()=>{const host=createPremiereHost({Project:{getActiveProject:async()=>null}},{storage:{localFileSystem:{}}});assert.equal(await host.context(),null);});
test('capture exports aspect-correct frame at playhead and always cleans temporary file',async()=>{let deleted=false,argumentsUsed;const sequence={guid:'test',name:'test',getPlayerPosition:async()=>({ticks:'123'}),getFrameSize:async()=>({width:1920,height:1080})};const file={nativePath:'/temp/frame.png',read:async()=>new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0,73,69,78,68,174,66,96,130]).buffer,delete:async()=>{deleted=true;}};const ppro={Project:{getActiveProject:async()=>({getActiveSequence:async()=>sequence})},Exporter:{exportSequenceFrame:async(...args)=>{argumentsUsed=args;return true;}}};const host=createPremiereHost(ppro,{storage:{formats:{binary:'binary'},localFileSystem:{getTemporaryFolder:async()=>({nativePath:'/temp',createFile:async()=>file,getEntry:async()=>file})}}});const context=await host.context();assert.equal(context.key,'test:123');assert.equal((await host.capture(context)).length,20);assert.match(argumentsUsed[2],/^navigator-frame-\d+\.png$/);assert.equal(argumentsUsed[3],'/temp');assert.deepEqual(argumentsUsed.slice(4),[480,270]);assert.equal(argumentsUsed[1].ticks,'123');assert.ok(deleted);deleted=false;ppro.Exporter.exportSequenceFrame=async()=>false;await assert.rejects(()=>host.capture(context));assert.ok(deleted);});

test('PNG dimension limits reject oversized payloads before decoding',()=>{const bytes=new Uint8Array(24);new DataView(bytes.buffer).setUint32(16,100000);new DataView(bytes.buffer).setUint32(20,100000);assert.throws(()=>decodeFrame(bytes),/dimensions/);});

test('capture waits for delayed export and rejects incomplete PNGs with cleanup',async()=>{
 let reads=0,waits=0,deleted=0,complete=true;
 const png=Buffer.from(pngUrl({width:1,height:1,pixels:new Uint8ClampedArray([1,2,3,255])}).split(',')[1],'base64');
 const file={read:async()=>{reads++;if(reads===1)throw Error('not created yet');return complete&&reads>2?png:png.slice(0,12);},delete:async()=>deleted++};
 const folder={nativePath:'/temp',createFile:async()=>file,getEntry:async()=>file};
 const host=createPremiereHost({Exporter:{exportSequenceFrame:async()=>true}},{storage:{formats:{binary:'binary'},localFileSystem:{getTemporaryFolder:async()=>folder}}},{sleep:async()=>waits++});
 const context={sequence:{getFrameSize:async()=>({width:1,height:1})},time:{ticks:0}};
 assert.deepEqual(await host.capture(context),new Uint8Array(png));assert.equal(waits,2);assert.equal(deleted,1);
 complete=false;await assert.rejects(()=>host.capture(context),/Timed out/);assert.equal(deleted,2);assert.equal(waits,52);
});
