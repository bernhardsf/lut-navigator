import{access,mkdir,rename,copyFile}from'node:fs/promises';import{homedir}from'node:os';import{resolve,join}from'node:path';import{execFileSync}from'node:child_process';
if(process.platform==='win32'&&process.arch==='x64'){
 const {assertPremiereClosed}=await import('./install-windows.mjs');assertPremiereClosed();
 const source=resolve('.local/native-color/LUTNavigatorColor.aex');await access(source);
 const parent=join(process.env.ProgramFiles||'C:\\Program Files','Adobe/Common/Plug-ins/7.0/MediaCore'),dest=join(parent,'LUTNavigatorColor.aex');
 try{
  await mkdir(parent,{recursive:true});
  try{await access(dest);await copyFile(dest,resolve(`.local/native-color/previous-${Date.now()}.aex`));}catch(error){if(error.code!=='ENOENT')throw error;}
  await copyFile(source,dest);
 }catch(error){if(['EACCES','EPERM'].includes(error.code))throw Error('Installing in Adobe MediaCore requires an administrator terminal. Copy '+source+' to '+dest+'. Previous builds are backed up under .local/native-color.');throw error;}
 console.log('Installed '+dest+'\nRestart Premiere to load the Windows effect.');
}else{
if(process.platform!=='darwin'||process.arch!=='arm64')throw Error('Native installation supports Windows x64 and Apple silicon macOS.');
const source=resolve('.local/native-color/LUTNavigatorColor.plugin');await access(join(source,'Contents/MacOS/LUTNavigatorColor'));
const parent=join(homedir(),'Library/Application Support/Adobe/Common/Plug-ins/7.0/MediaCore'),dest=join(parent,'LUTNavigatorColor.plugin');await mkdir(parent,{recursive:true});
try{await access(dest);await rename(dest,resolve(`.local/native-color/previous-${Date.now()}.plugin`));}catch(e){if(e.code!=='ENOENT')throw e;}
execFileSync('ditto',[source,dest],{stdio:'inherit'});console.log('Installed '+dest+'\nRestart Premiere to load the native effect. No Accessibility helper is required.');
}
