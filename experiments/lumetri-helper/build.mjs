import { mkdir, writeFile, access, cp } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
const sdk = process.argv[2];
if (!sdk || process.argv.slice(3).some(arg => arg !== '--enable-mutations')) throw new Error('Usage: node experiments/lumetri-helper/build.mjs /path/to/Adobe-SDK [--enable-mutations]');
const mutations = process.argv.includes('--enable-mutations');
const headers = resolve(sdk, 'Examples/Headers');
await access(resolve(headers, 'adobesdk/controlsurface/host/ControlSurfaceHostLumetriSuite.h'));
const root = resolve('.local/lumetri-helper');
const bundle = resolve(root, 'NavigatorLumetriProbe.bundle');
await mkdir(resolve(bundle, 'Contents/MacOS'), { recursive: true });
await writeFile(resolve(bundle, 'Contents/Info.plist'), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>NavigatorLumetriProbe</string>
<key>CFBundleIdentifier</key><string>org.bernhardsf.navigator.lumetri-probe</string>
<key>CFBundleName</key><string>NavigatorLumetriProbe</string>
<key>CFBundlePackageType</key><string>BNDL</string>
<key>CFBundleVersion</key><string>1</string>
<key>CFBundleShortVersionString</key><string>0.0.1</string>
</dict></plist>\n`);
function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
run('xcrun', ['clang++', '-std=c++17', '-fobjc-arc', '-DMAC_ENV=1', `-DPROBE_ENABLE_MUTATIONS=${Number(mutations)}`, '-bundle', '-arch', 'arm64', '-mmacosx-version-min=12.0', '-Wall', '-Wextra', '-Wno-unused-parameter', '-isystem', headers, `-DPROBE_DIRECTORY=${JSON.stringify(root)}`, 'experiments/lumetri-helper/probe.mm', '-framework', 'Foundation', '-o', resolve(bundle, 'Contents/MacOS/NavigatorLumetriProbe')]);
run('codesign', ['--force', '--sign', '-', bundle]);
await cp('experiments/lumetri-helper/panel', resolve(root, 'test-panel'), { recursive: true });
await writeFile(resolve(root, 'test-panel/config.js'), `const probeDirectory = ${JSON.stringify(root)};\n`);
console.log(`Built local arm64 ${mutations ? 'EXPERIMENTAL MUTATION' : 'read-only'} probe: ${bundle}`);
