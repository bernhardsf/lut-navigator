import{access,mkdir,rename}from'node:fs/promises';import{homedir}from'node:os';import{resolve,join}from'node:path';import{execFileSync}from'node:child_process';
if(process.platform!=='darwin'||process.arch!=='arm64')throw Error('The native development build currently supports Apple silicon macOS only.');
const source=resolve('.local/native-color/LUTNavigatorColor.plugin');await access(join(source,'Contents/MacOS/LUTNavigatorColor'));
const parent=join(homedir(),'Library/Application Support/Adobe/Common/Plug-ins/7.0/MediaCore'),dest=join(parent,'LUTNavigatorColor.plugin');await mkdir(parent,{recursive:true});
try{await access(dest);await rename(dest,resolve(`.local/native-color/previous-${Date.now()}.plugin`));}catch(e){if(e.code!=='ENOENT')throw e;}
execFileSync('ditto',[source,dest],{stdio:'inherit'});console.log('Installed '+dest+'\nRestart Premiere to load the native effect. No Accessibility helper is required.');
