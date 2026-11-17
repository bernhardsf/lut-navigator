// Official Adobe installer; preserve local development registrations it may omit.
import {readFile,writeFile,mkdir,readdir,cp,rename} from 'node:fs/promises';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
if(process.platform==='win32'){
 const {installWindowsPanel}=await import('./install-windows.mjs');await installWindowsPanel();
}else{
if(process.platform!=='darwin')throw Error('Local installation supports macOS and Windows.');
const manifest=JSON.parse(await readFile('dist/manifest.json','utf8'));
const registry=path.join(homedir(),'Library/Application Support/Adobe/UXP/PluginsInfo/v1/premierepro.json');
let before={plugins:[]};
try{before=JSON.parse(await readFile(registry,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
await mkdir('.local',{recursive:true});
await writeFile(`.local/registry-${Date.now()}.json`,JSON.stringify(before,null,2));
const installer='/Library/Application Support/Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.app/Contents/MacOS/UnifiedPluginInstallerAgent';
if(process.argv.includes('--reload')){
 // Adobe removes LocalStorage and persistent folder tokens on uninstall.
 // Keep per-host snapshots outside Adobe's tree and restore before reinstalling.
 const storage=path.join(homedir(),'Library/Application Support/Adobe/UXP/PluginsStorage/PPRO');
 const backup=path.resolve('.local',`preferences-${Date.now()}`),copies=[];
 let hosts=[];try{hosts=await readdir(storage,{withFileTypes:true});}catch(error){if(error.code!=='ENOENT')throw error;}
 for(const host of hosts.filter(entry=>entry.isDirectory())){
  const source=path.join(storage,host.name,'External',manifest.id),snapshot=path.join(backup,host.name);
  try{await readdir(source);}catch(error){if(error.code==='ENOENT')continue;throw error;}
  await cp(source,snapshot,{recursive:true});copies.push({source,snapshot,host:host.name});
 }
 execFileSync(installer,['--remove',manifest.name],{stdio:'inherit'});
 for(const {source,snapshot,host} of copies){
  try{await rename(source,path.join(backup,host+'-after-remove'));}catch(error){if(error.code!=='ENOENT')throw error;}
  await cp(snapshot,source,{recursive:true});
 }
 if(copies.length)console.log('Restored LUT Navigator preferences and folder tokens from '+backup);
}
execFileSync(installer,['--install',path.resolve(`builds/LUT-Navigator-${manifest.version}-dev.ccx`)],{stdio:'inherit'});
const after=JSON.parse(await readFile(registry,'utf8'));
const found=new Set(after.plugins.map(p=>p.pluginId));
for(const plugin of before.plugins)if(!found.has(plugin.pluginId))after.plugins.push(plugin);
await writeFile(registry,JSON.stringify(after));
if(!found.has(manifest.id))throw Error('Adobe did not register the extension.');
console.log('Installed LUT Navigator; existing plugin registrations preserved.');
}
