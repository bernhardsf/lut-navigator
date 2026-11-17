import {execFileSync} from 'node:child_process';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {windowsBuildEnv} from '../../scripts/lib/native-tools.mjs';

export function buildWindows(ae,pr){
 const includes=[join(ae,'Examples/Headers'),join(ae,'Examples/Headers/SP'),join(ae,'Examples/Util'),join(pr,'Examples/Headers')];
 const pipl=join(ae,'Examples/Resources/PiPLtool.exe');
 for(const file of [join(includes[0],'AE_Effect.h'),join(includes[3],'PrSDKAESupport.h'),pipl]){
  if(!existsSync(file))throw Error('Missing Adobe SDK file: '+file+'. Supply the extracted After Effects and Premiere C++ SDK roots.');
 }
 const env=windowsBuildEnv(),dir=resolve('.local/native-color/windows-x64');mkdirSync(dir,{recursive:true});
 const run=(file,args,options={})=>execFileSync(file,args,{env,stdio:'inherit',...options});
 const preprocessor=['/nologo','/EP','/TC','/DMSWindows','/D_WIN64','/D_AMD64_',...includes.flatMap(p=>['/I',p]),'/I',join(ae,'Examples/Resources')];
 // Adobe's Windows resource pipeline: C preprocessor -> PiPLtool -> C
 // preprocessor -> Windows RC. Keep intermediates out of the source tree.
 const rr=join(dir,'Color.rr'),rrc=join(dir,'Color.rrc'),rc=join(dir,'Color.rc'),res=join(dir,'Color.res');
 writeFileSync(rr,run('cl.exe',[...preprocessor,'native/color/Color.r'],{stdio:['ignore','pipe','inherit']}));
 run(pipl,[rr,rrc]);
 writeFileSync(rc,run('cl.exe',[...preprocessor,rrc],{stdio:['ignore','pipe','inherit']}));
 run('rc.exe',['/nologo','/fo',res,rc]);
 const output=resolve('.local/native-color/LUTNavigatorColor.aex');
 run('cl.exe',['/nologo','/LD','/MD','/EHsc','/O2','/std:c++17','/utf-8','/DNOMINMAX','/DWIN32_LEAN_AND_MEAN','/DMSWindows','/D_WINDOWS',
  ...includes.flatMap(p=>['/I',p]),'/Fo'+join(dir,'effect.obj'),'native/color/effect.cpp',res,
  '/link','/MACHINE:X64','/OUT:'+output,'/IMPLIB:'+join(dir,'LUTNavigatorColor.lib'),'bcrypt.lib','shell32.lib','ole32.lib','uuid.lib']);
 console.log(output);
}
