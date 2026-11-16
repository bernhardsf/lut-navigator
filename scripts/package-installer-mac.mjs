// Builds a per-user GUI installer; Adobe UPIA remains responsible for CCX install.
import {mkdtemp,mkdir,cp,readFile,writeFile,rm,readdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
if(process.platform!=='darwin'||process.arch!=='arm64')throw Error('Build on Apple silicon macOS.');
const {version}=JSON.parse(await readFile('package.json','utf8'));
const root=resolve('.local/macos-installer'),app=join(root,'Install LUT Navigator.app'),contents=join(app,'Contents'),resources=join(contents,'Resources');
await rm(app,{recursive:true,force:true});await mkdir(join(contents,'MacOS'),{recursive:true});await mkdir(resources,{recursive:true});
await cp('.local/native-color/LUTNavigatorColor.plugin',join(resources,'LUTNavigatorColor.plugin'),{recursive:true});
await cp(`builds/LUT-Navigator-${version}-dev.ccx`,join(resources,`LUT-Navigator-${version}-dev.ccx`));
await cp('native/installer/install.sh',join(resources,'install.sh'));
for(const [source,name]of [['LICENSE','LICENSE'],['dist/THIRD_PARTY_LICENSES.txt','THIRD_PARTY_LICENSES.txt']])await cp(source,join(resources,name));
await writeFile(join(resources,'panel-version.txt'),version+'\n');
const commit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
await writeFile(join(resources,'BUILD.txt'),`Panel ${version}\nNative effect 0.2.0\nInstaller source ${commit}\nArchitecture arm64\n`);
const sums=[];
async function walk(path){for(const item of await readdir(join(resources,path),{withFileTypes:true})){const relative=join(path,item.name);if(item.isDirectory())await walk(relative);else if(item.isFile())sums.push(createHash('sha256').update(await readFile(join(resources,relative))).digest('hex')+'  '+relative);else throw Error('Unexpected payload symlink');}}
await walk('LUTNavigatorColor.plugin');sums.push(createHash('sha256').update(await readFile(join(resources,`LUT-Navigator-${version}-dev.ccx`))).digest('hex')+`  LUT-Navigator-${version}-dev.ccx`);
await writeFile(join(resources,'payload.sha256'),sums.join('\n')+'\n');
await writeFile(join(contents,'Info.plist'),`<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>CFBundleExecutable</key><string>InstallLUTNavigator</string><key>CFBundleIdentifier</key><string>org.bernhardsf.lutnavigator.installer</string><key>CFBundleName</key><string>Install LUT Navigator</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleVersion</key><string>${version}</string><key>CFBundleShortVersionString</key><string>${version}</string><key>LSMinimumSystemVersion</key><string>12.0</string><key>NSHighResolutionCapable</key><true/></dict></plist>`);
execFileSync('clang',['-fobjc-arc','-arch','arm64','-mmacosx-version-min=12.0','-framework','Cocoa','native/installer/main.m','-o',join(contents,'MacOS/InstallLUTNavigator')],{stdio:'inherit'});
execFileSync('codesign',['--force','--sign','-',app],{stdio:'inherit'});execFileSync('codesign',['--verify','--deep','--strict',app]);
const staging=await mkdtemp(join(tmpdir(),'lut-installer-dmg-'));
try{
 await cp(app,join(staging,'Install LUT Navigator.app'),{recursive:true});
 await writeFile(join(staging,'READ ME.txt'),`LUT Navigator ${version}\n\nSave your work and quit Premiere Pro. Open Install LUT Navigator.app and click Install.\nThe installer uses Adobe Creative Cloud to install the panel and copies the native effect for your Mac account.\n\nRequires Apple silicon and Creative Cloud/Premiere Pro 26+. No administrator password is needed.\nThis build is ad-hoc signed, not Developer ID signed or notarized. If macOS blocks it, report the exact message; do not disable system security. The manual ZIP remains available.\n\nAfter installation: Window > UXP Plugins > LUT Navigator (Development).\nMoving projects also requires their LUT Navigator/Color/assets library; see the GitHub installation guide.\n\nhttps://github.com/bernhardsf/lut-navigator/releases/tag/v${version}\n`);
 execFileSync('hdiutil',['create','-volname',`LUT Navigator ${version}`,'-srcfolder',staging,'-format','UDZO','-ov',resolve(`builds/LUT-Navigator-${version}-macOS-arm64-installer.dmg`)],{stdio:'inherit'});
}finally{await rm(staging,{recursive:true,force:true});}
console.log(app);
