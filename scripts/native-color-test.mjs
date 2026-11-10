import{mkdirSync,writeFileSync,readFileSync}from'node:fs';import{execFileSync}from'node:child_process';
import{encodeColorAsset}from'../src/core/color-asset.js';import{parseCube,makeCube,sample}from'../src/core/cube.js';
mkdirSync('.local/native-color',{recursive:true});
execFileSync('clang++',['-std=c++17','-O2','native/color/kernel-test.cpp','-o','.local/native-color/kernel-test'],{stdio:'inherit'});
execFileSync('.local/native-color/kernel-test',[],{stdio:'inherit'});
const lut=parseCube(makeCube('nonlinear',([r,g,b])=>[r*r,g*.7+b*.3,1-b],9));lut.domainMin=[-.1,0,0];lut.domainMax=[1.2,1,1];writeFileSync('.local/native-color/parity.lnclut',encodeColorAsset(lut).bytes);
execFileSync('.local/native-color/kernel-test',['.local/native-color/parity.lnclut','.local/native-color/parity.bin']);const bytes=readFileSync('.local/native-color/parity.bin');let max=0;
for(let i=0;i<4096;i++){const expected=sample(lut,[i%17/16,i%31/30,i%43/42]);for(let c=0;c<3;c++)max=Math.max(max,Math.abs(expected[c]-bytes.readFloatLE(i*12+c*4)));}
if(max>1e-6)throw Error('Native/JS interpolation mismatch: '+max);console.log(`4096 native/JS samples passed (maximum error ${max}).`);
