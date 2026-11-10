import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('..',import.meta.url));
export async function syncVersion(){
 const {version}=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
 // UXP packages use a numeric MAJOR.MINOR.PATCH; the dev plugin ID marks this development channel.
 if(!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version))throw Error('Use a numeric MAJOR.MINOR.PATCH version for this UXP package.');
 const manifestPath=path.join(root,'manifest.json');
 const manifest=JSON.parse(await readFile(manifestPath,'utf8'));manifest.version=version;
 const files={
  'manifest.json':JSON.stringify(manifest,null,2)+'\n',
  'src/version.js':`// Generated from package.json by scripts/version.mjs. Do not edit.\nexport const APP_VERSION = ${JSON.stringify(version)};\n`
 };
 for(const [file,content] of Object.entries(files)){
  const target=path.join(root,file);let previous;try{previous=await readFile(target,'utf8');}catch(error){if(error.code!=='ENOENT')throw error;}
  if(previous!==content)await writeFile(target,content);
 }
 return version;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log('LUT Navigator v'+await syncVersion());
