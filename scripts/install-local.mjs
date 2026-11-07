// Official Adobe installer; preserve local development registrations it may omit.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
if(process.platform!=='darwin')throw Error('This helper currently supports macOS only. Install the CCX using Creative Cloud on Windows.');
const manifest=JSON.parse(await readFile('dist/manifest.json','utf8'));
const registry=path.join(homedir(),'Library/Application Support/Adobe/UXP/PluginsInfo/v1/premierepro.json');
let before={plugins:[]};
try{before=JSON.parse(await readFile(registry,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
await mkdir('.local',{recursive:true});
await writeFile(`.local/registry-${Date.now()}.json`,JSON.stringify(before,null,2));
const installer='/Library/Application Support/Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.app/Contents/MacOS/UnifiedPluginInstallerAgent';
if(process.argv.includes('--reload'))execFileSync(installer,['--remove',manifest.name],{stdio:'inherit'});
execFileSync(installer,['--install',path.resolve(`builds/LUT-Navigator-${manifest.version}-dev.ccx`)],{stdio:'inherit'});
const after=JSON.parse(await readFile(registry,'utf8'));
const found=new Set(after.plugins.map(p=>p.pluginId));
for(const plugin of before.plugins)if(!found.has(plugin.pluginId))after.plugins.push(plugin);
await writeFile(registry,JSON.stringify(after));
if(!found.has(manifest.id))throw Error('Adobe did not register the extension.');
console.log('Installed LUT Navigator; existing plugin registrations preserved.');
