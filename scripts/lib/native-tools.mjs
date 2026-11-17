import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';

let cachedEnv;
export function windowsBuildEnv(){
 if(process.platform!=='win32')throw Error('Windows tools require Windows.');
 if(process.arch!=='x64')throw Error('The Windows native build currently requires x64 Node.');
 if(cachedEnv)return cachedEnv;
 if(process.env.VSCMD_ARG_TGT_ARCH==='x64')return cachedEnv={...process.env};
 const vswhere=join(process.env['ProgramFiles(x86)']||'C:\\Program Files (x86)','Microsoft Visual Studio','Installer','vswhere.exe');
 if(!existsSync(vswhere))throw Error('Install Visual Studio C++ Build Tools and the Windows SDK, or use an x64 Developer PowerShell.');
 const installation=execFileSync(vswhere,['-latest','-products','*','-requires','Microsoft.VisualStudio.Component.VC.Tools.x86.x64','-property','installationPath'],{encoding:'utf8'}).trim();
 if(!installation)throw Error('Visual Studio x64 C++ tools were not found.');
 mkdirSync('.local/native-color',{recursive:true});
 const script=resolve('.local/native-color/developer-env.cmd');
 writeFileSync(script,'@echo off\r\ncall "%LUT_NAV_VCVARS%" >nul\r\nif errorlevel 1 exit /b %errorlevel%\r\nset\r\n');
 const output=execFileSync(process.env.ComSpec||'cmd.exe',['/d','/s','/c',`""${script}""`],{
  windowsVerbatimArguments:true,encoding:'utf8',env:{...process.env,LUT_NAV_VCVARS:join(installation,'VC','Auxiliary','Build','vcvars64.bat')}
 });
 const env={...process.env};
 for(const line of output.split(/\r?\n/)){const split=line.indexOf('=');if(split>0)env[line.slice(0,split)]=line.slice(split+1);}
 // Windows environment keys are case-insensitive; avoid passing both PATH/Path.
 const pathKey=Object.keys(env).find(key=>key==='Path');if(pathKey){env.PATH=env[pathKey];delete env[pathKey];}
 return cachedEnv=env;
}

export function compileNativeTest(source,output,{platformLibraries=false}={}){
 if(process.platform==='win32'){
  const libs=platformLibraries?['bcrypt.lib','shell32.lib','ole32.lib','uuid.lib']:[];
  execFileSync('cl.exe',['/nologo','/EHsc','/std:c++17','/O2','/utf-8','/DNOMINMAX',source,'/Fo'+output+'.obj','/Fe'+output,...libs],{env:windowsBuildEnv(),stdio:'inherit'});
 }else if(process.platform==='darwin'){
  execFileSync('clang++',['-std=c++17','-O2','-Wno-deprecated-declarations',source,'-o',output],{stdio:'inherit'});
 }else throw Error('Native tests currently support macOS and Windows.');
}
