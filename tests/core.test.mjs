import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCube,sample,renderPixels,makeCube} from '../src/core/cube.js';
import {filterLibrary,diagnosticReport} from '../src/core/library.js';
const fixture='LUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1';
const near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-6,`${a} != ${b}`));
test('independent hand-written cube: red-fastest ordering and interpolation',()=>{const lut=parseCube(fixture);near(sample(lut,[1,0,0]),[1,0,0]);near(sample(lut,[.2,.7,.9]),[.2,.7,.9]);near(sample(lut,[-1,2,.4]),[0,1,.4]);});
test('nonseparable trilinear transform',()=>{const lut=parseCube('LUT_3D_SIZE 2\n0 0 0\n0 0 1\n0 1 0\n1 1 1\n0 0 0\n0 0 1\n0 1 0\n1 1 1');near(sample(lut,[.4,.5,.8]),[.2,.5,.4]);});
test('input domains and CRLF comments',()=>{const lut=parseCube(('TITLE "a # title"\nDOMAIN_MIN -1 -2 -3\nDOMAIN_MAX 1 2 3\n'+fixture).replaceAll('\n','\r\n'));assert.equal(lut.title,'a # title');near(sample(lut,[0,0,0]),[.5,.5,.5]);});
test('reject invalid, mixed, oversized, nonfinite and incomplete tables',()=>{for(const text of [fixture+'\n0 0 0',fixture.replace('1 0 0','NaN 0 0'),fixture.replace('1 0 0','0x1 0 0'),fixture+'\nTITLE "late"',fixture.replace('LUT_3D_SIZE 2','LUT_3D_SIZE 999'),'LUT_1D_SIZE 2\n'+fixture,'DOMAIN_MIN 1 1 1\n'+fixture,fixture.slice(0,-6),'LUT_3D_SIZE 2\n'+fixture])assert.throws(()=>parseCube(text));});
test('conversion precedes creative look, float intermediate values, alpha preserved',()=>{const gain=parseCube(makeCube('gain',rgb=>rgb.map(x=>x*2),2));const invert=parseCube(makeCube('invert',rgb=>rgb.map(x=>1-x),2));const input=new Uint8ClampedArray([64,32,16,123]);assert.deepEqual(Array.from(renderPixels(input,[gain,invert])),[127,191,223,123]);assert.deepEqual(Array.from(input),[64,32,16,123]);assert.deepEqual(Array.from(renderPixels(input,[])),Array.from(input));});
test('search includes tags; recent order and favorite filter',()=>{const items=[{name:'A',tags:['warm'],favorite:true,usedAt:2},{name:'B',tags:[],favorite:false,usedAt:5}];assert.equal(filterLibrary(items,{query:'WARM'})[0].name,'A');assert.equal(filterLibrary(items,{filter:'favorites'}).length,1);assert.equal(filterLibrary(items,{filter:'recent'})[0].name,'B');});
test('diagnostics whitelist excludes paths and raw messages',()=>{const report=diagnosticReport({count:2,errors:1,path:'/Users/private',message:'secret'});assert.ok(!JSON.stringify(report).includes('private'));assert.equal(report.capabilities.premiereConnected,false);});

test('creative intensity blends after technical conversion and preserves alpha',()=>{
 const technical=parseCube(makeCube('gain',rgb=>rgb.map(v=>v*2),2));
 const creative=parseCube(makeCube('invert',rgb=>rgb.map(v=>1-v),2));
 const input=new Uint8ClampedArray([64,32,16,123]);
 assert.deepEqual([...renderPixels(input,[technical,{lut:creative,amount:0}])],[128,64,32,123]);
 assert.deepEqual([...renderPixels(input,[technical,{lut:creative,amount:.5}])],[128,128,128,123]);
 assert.deepEqual([...renderPixels(input,[technical,{lut:creative,amount:1}])],[127,191,223,123]);
 for(const amount of [NaN,-1,2,Infinity])assert.throws(()=>renderPixels(input,[{lut:creative,amount}]));
});

test('optimized renderer matches scalar trilinear reference across domains and intensity',()=>{
 const lut=parseCube('DOMAIN_MIN -0.2 -0.1 -0.3\nDOMAIN_MAX 1.2 1.1 1.3\n'+makeCube('nonlinear',([r,g,b])=>[r*g,1-b,r*.3+g*.7],9));
 const pixels=Uint8ClampedArray.from({length:4096},(_,i)=>(i*73+Math.floor(i/7))%256);
 for(const amount of [0,.37,1]){
  const actual=renderPixels(pixels,[{lut,amount}]);
  for(let i=0;i<pixels.length;i+=4){const rgb=[pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255],graded=sample(lut,rgb);for(let c=0;c<3;c++)assert.ok(Math.abs(actual[i+c]-Math.round(255*(rgb[c]+(graded[c]-rgb[c])*amount)))<=1);assert.equal(actual[i+3],pixels[i+3]);}
 }
});
