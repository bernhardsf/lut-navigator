import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {homedir} from 'node:os';
const built=spawnSync(process.execPath,['experiments/lumetri-ui-helper/build.mjs'],{stdio:'inherit'});if(built.status!==0)process.exit(built.status||1);
const binary=path.resolve('.local/lumetri-ui/LUT Navigator Helper.app/Contents/MacOS/LUTNavigatorHelper');
const check=process.argv.includes('--check');
if(!check)console.log('Connect from panel Details using: '+path.join(homedir(),'Library/Application Support/LUT Navigator/bridge')+'\nControl-C stops the helper.');
const child=spawnSync(binary,check?['--check']:[],{stdio:'inherit'});process.exit(child.status||0);
