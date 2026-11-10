import {spawnSync} from 'node:child_process';
import {mkdir,readFile,copyFile} from 'node:fs/promises';
const result=spawnSync(process.execPath,['experiments/lumetri-ui-helper/build.mjs'],{stdio:'inherit'});if(result.status!==0)process.exit(result.status||1);
const {version}=JSON.parse(await readFile('package.json','utf8'));
const staging=`.local/helper-package-${version}`;await mkdir(staging,{recursive:true});await mkdir('builds',{recursive:true});
let r=spawnSync('ditto',['.local/lumetri-ui/LUT Navigator Helper.app',`${staging}/LUT Navigator Helper.app`],{stdio:'inherit'});if(r.status)process.exit(r.status);
await copyFile('experiments/lumetri-ui-helper/README.md',`${staging}/README.md`);await copyFile('LICENSE',`${staging}/LICENSE`);
const output=`builds/LUT-Navigator-Helper-${version}-macos-dev.zip`;
r=spawnSync('ditto',['-c','-k','--keepParent',staging,output],{stdio:'inherit'});if(r.status)process.exit(r.status);console.log(output);
