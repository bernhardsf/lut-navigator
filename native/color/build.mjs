import{mkdirSync,writeFileSync}from'node:fs';import{resolve,join}from'node:path';import{execFileSync}from'node:child_process';
const [ae,pr]=process.argv.slice(2);if(!ae||!pr)throw Error('Usage: node native/color/build.mjs /path/AfterEffectsSDK /path/PremiereSDK');
const output=resolve('.local/native-color/LUTNavigatorColor.plugin'),contents=join(output,'Contents');for(const d of ['MacOS','Resources'])mkdirSync(join(contents,d),{recursive:true});
const includes=[join(ae,'Examples/Headers'),join(ae,'Examples/Headers/SP'),join(ae,'Examples/Util'),join(pr,'Examples/Headers')];
execFileSync('clang++',['-std=c++17','-O2','-bundle','-arch','arm64','-mmacosx-version-min=12.0','-Wno-deprecated-declarations',...includes.flatMap(p=>['-I',p]),'native/color/effect.cpp','-o',join(contents,'MacOS/LUTNavigatorColor')],{stdio:'inherit'});
execFileSync('xcrun',['Rez','-useDF','-d','AE_OS_MAC=1',...includes.flatMap(p=>['-i',p]),'-i',join(ae,'Examples/Resources'),'native/color/Color.r','-o',join(contents,'Resources/LUTNavigatorColor.rsrc')],{stdio:'inherit'});
writeFileSync(join(contents,'Info.plist'),`<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict><key>CFBundleExecutable</key><string>LUTNavigatorColor</string><key>CFBundleIdentifier</key><string>org.bernhardsf.LUTNavigatorColor</string><key>CFBundleName</key><string>LUT Navigator Color</string><key>CFBundlePackageType</key><string>eFKT</string><key>CFBundleSignature</key><string>FXTC</string><key>CFBundleVersion</key><string>0.2.0</string><key>CFBundleShortVersionString</key><string>0.2.0</string></dict></plist>`);
execFileSync('xattr',['-cr',output]);
execFileSync('codesign',['--force','--sign','-',output],{stdio:'inherit'});console.log(output);
