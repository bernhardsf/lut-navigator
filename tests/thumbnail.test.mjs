import {test} from 'node:test';import assert from 'node:assert/strict';
import {thumbnailDimensions,resizeFrame} from '../src/core/thumbnail.js';
test('thumbnail size follows displayed width in stable buckets, caps long edge and never upscales',()=>{
 assert.deepEqual(thumbnailDimensions({width:960,height:540},160),{width:160,height:90});
 assert.deepEqual(thumbnailDimensions({width:960,height:540},300),{width:320,height:180});
 assert.deepEqual(thumbnailDimensions({width:960,height:540},309),{width:320,height:180});
 assert.deepEqual(thumbnailDimensions({width:960,height:540},1500),{width:960,height:540});
 assert.deepEqual(thumbnailDimensions({width:100,height:200},500),{width:100,height:200});
 assert.deepEqual(thumbnailDimensions({width:1080,height:1920},2000),{width:540,height:960});
});
test('area sampling removes checkerboard aliasing and keeps transparent color out of visible pixels',()=>{
 const frame={width:2,height:2,pixels:new Uint8ClampedArray([0,0,0,255,255,255,255,255,255,255,255,255,0,0,0,255])};
 assert.deepEqual([...resizeFrame(frame,1,1).pixels],[128,128,128,255]);assert.equal(resizeFrame(frame,2,2),frame);
 assert.deepEqual([...resizeFrame({width:2,height:1,pixels:new Uint8ClampedArray([255,0,0,0,0,0,255,255])},1,1).pixels],[0,0,255,128]);
 assert.throws(()=>resizeFrame(frame,3,3),/downsample/);
});
