import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {zipSync,strToU8} from 'fflate';
const release=process.argv.includes('--release');
if(release&&execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim())throw Error('Release packaging requires committed source.');
if(process.platform!=='win32'||process.arch!=='x64')throw Error('Package Windows binaries on Windows x64.');
const {version}=JSON.parse(await readFile('package.json','utf8')),binary=await readFile('.local/native-color/LUTNavigatorColor.aex');
const pe=binary.readUInt32LE(0x3c);
if(binary.subarray(0,2).toString()!=='MZ'||binary.toString('ascii',pe,pe+4)!=='PE\0\0'||binary.readUInt16LE(pe+4)!==0x8664)throw Error('Expected a Windows x64 effect DLL.');
const ccx=`LUT-Navigator-${version}-dev.ccx`,name=`LUT-Navigator-${version}-Windows-x64${release?'':'-dev'}`,hash=data=>createHash('sha256').update(data).digest('hex');
const files={
 'LUTNavigatorColor.aex':binary,
 [ccx]:new Uint8Array(await readFile('builds/'+ccx)),
 'LICENSE':new Uint8Array(await readFile('LICENSE')),
 'THIRD_PARTY_LICENSES.txt':new Uint8Array(await readFile('dist/THIRD_PARTY_LICENSES.txt')),
 'INSTALL.txt':strToU8(`LUT Navigator ${version} - Windows x64${release?'':' DEVELOPMENT build'}\n\nRequires Premiere Pro 26+ and Creative Cloud; tested in Premiere 27.0.0.88. Built using Adobe 27.0 SDKs. Unsigned native binary.\n\n1. Save work and quit Premiere.\n2. Copy LUTNavigatorColor.aex into C:\\Program Files\\Adobe\\Common\\Plug-ins\\7.0\\MediaCore\\ (administrator access required). Back up an existing file first.\n3. Double-click ${ccx} and install through Creative Cloud.\n4. Start Premiere. Open Window > UXP Plugins > LUT Navigator (Development).\n5. Test only in a new disposable project. This development build is not production certified.\n\nAssets: %USERPROFILE%\\AppData\\Local\\LUT Navigator\\Color\\assets\\\nTransfer this library alongside saved projects; LUTs are not embedded in the project.\nKeep both the native effect and CCX installed. Do not uninstall the panel just to reload it: uninstall removes preferences and folder permissions.\n`),
 'BUILD.txt':strToU8(`Panel: ${version}\nNative: 0.2.0\nPlatform: Windows x64\nSource: ${execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()}\nWorking tree has local development changes: ${Boolean(execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim())}\nNative SHA256: ${hash(binary)}\nNo Adobe SDKs or LUT packs included.\n`)
};
files['SHA256SUMS.txt']=strToU8(Object.entries(files).map(([name,bytes])=>hash(bytes)+'  '+name).join('\n')+'\n');
const output='builds/'+name+'.zip';await writeFile(output,zipSync({[name]:files},{level:6}));
await writeFile(output+'.sha256',hash(await readFile(output))+'  '+name+'.zip\n');console.log(output);
