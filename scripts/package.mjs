// CCX is a ZIP archive. Keep panel packaging identical on Windows and macOS
// without requiring a platform-specific Python command.
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join,relative} from 'node:path';
import {zipSync} from 'fflate';
const root=fileURLToPath(new URL('..',import.meta.url)),dist=join(root,'dist');
const manifest=JSON.parse(await readFile(join(dist,'manifest.json'),'utf8'));
const files=Object.create(null);
async function collect(directory){
 for(const entry of (await readdir(directory,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
  const file=join(directory,entry.name);
  if(entry.isDirectory())await collect(file);
  else if(entry.isFile())files[relative(dist,file).replaceAll('\\','/')]=new Uint8Array(await readFile(file));
 }
}
await collect(dist);await mkdir(join(root,'builds'),{recursive:true});
const output=join(root,'builds',`LUT-Navigator-${manifest.version}-dev.ccx`);
await writeFile(output,zipSync(files,{level:6}));console.log(output);
