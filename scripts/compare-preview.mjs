// Compare a panel-rendered frame with an actual Premiere PNG from the same source.
// This reads files and reports metrics; it never changes a project or LUT.
import {readFile} from 'node:fs/promises';
import {decodeFrame} from '../src/core/png.js';
import {parseCube,renderPixels} from '../src/core/cube.js';
const [sourcePath,lutPath,referencePath]=process.argv.slice(2);
if(!referencePath)throw Error('Usage: node scripts/compare-preview.mjs source.png lut.cube premiere.png');
const source=decodeFrame(await readFile(sourcePath)),reference=decodeFrame(await readFile(referencePath));
if(source.width!==reference.width||source.height!==reference.height)throw Error('Frame dimensions differ; do not resize a validation reference.');
const pixels=renderPixels(source.pixels,[parseCube(await readFile(lutPath,'utf8'))]);
let max=0,sum=0,squares=0,count=0,overOne=0;
for(let i=0;i<pixels.length;i++){if(i%4===3)continue;const delta=Math.abs(pixels[i]-reference.pixels[i]);max=Math.max(max,delta);sum+=delta;squares+=delta*delta;count++;if(delta>1)overOne++;}
console.log(JSON.stringify({width:source.width,height:source.height,maxChannelDifference:max,meanAbsoluteDifference:sum/count,rootMeanSquareDifference:Math.sqrt(squares/count),channelsAboveOneCodeValue:overOne,totalChannels:count,exactMatch:max===0},null,2));
