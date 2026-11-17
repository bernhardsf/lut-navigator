import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {windowsBuildEnv} from './lib/native-tools.mjs';
if(process.platform!=='win32'||process.arch!=='x64')throw Error('This load test targets the Windows x64 effect. Use test:color for shared kernel tests.');
const ae=process.argv[2]||process.env.AE_SDK_PATH;if(!ae)throw Error('Supply the AE SDK root or set AE_SDK_PATH.');
const output=resolve('.local/native-color/plugin-test.exe');
execFileSync('cl.exe',['/nologo','/EHsc','/std:c++17','/utf-8','/D_WINDOWS','/DMSWindows','/DNOMINMAX','/I',join(ae,'Examples/Headers'),
 'native/color/plugin-test.cpp','/Fo'+output+'.obj','/Fe'+output],{env:windowsBuildEnv(),stdio:'inherit'});
execFileSync(output,[resolve('.local/native-color/LUTNavigatorColor.aex')],{stdio:'inherit'});
