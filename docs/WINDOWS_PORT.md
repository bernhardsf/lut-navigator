# 🪟 Windows build

One shared codebase, with platform-specific native build and installation paths. Combined release **v0.5.6** uses panel 0.5.6/native effect 0.2.0. Controlled host results below were recorded on the Windows development branch.

## 🔧 Setup

Use a personal checkout, account **bernhardsf**, the author/committer identity in [AGENTS.md](../AGENTS.md), and a separate Windows branch. Never change shared Git account defaults.

Requires x64 Windows, Premiere/Creative Cloud, Node 22+ with npm, Chrome, Visual Studio 2022 C++ Build Tools and a Windows SDK. Obtain the [After Effects](https://developer.adobe.com/after-effects/) and [Premiere C++](https://developer.adobe.com/premiere-pro/) SDKs from Adobe; keep them outside Git. Adobe sign-in may be required. The AE SDK must include Windows `Examples/Resources/PiPLtool.exe`.

```powershell
npm ci
npm run check
npm test
npm run test:browser
npm run test:color
npm run build:color -- 'C:\SDKs\AfterEffectsSDK' 'C:\SDKs\PremiereSDK'
npm run test:color:plugin -- 'C:\SDKs\AfterEffectsSDK'
npm run package:windows
```

SDK paths may also be set through `AE_SDK_PATH` and `PREMIERE_SDK_PATH`. The native build discovers the VS x64 developer environment automatically. Output: `.local/native-color/LUTNavigatorColor.aex`, the panel CCX, and `builds/LUT-Navigator-0.5.6-Windows-x64-dev.zip` with checksums and installation instructions. Panel packaging no longer requires Python.

## 📦 Install and transfer

Download `LUT-Navigator-0.5.6-Windows-x64.zip` from [v0.5.6](https://github.com/bernhardsf/lut-navigator/releases/tag/v0.5.6). Quit Premiere, extract the ZIP, copy `LUTNavigatorColor.aex` to `%ProgramFiles%\Adobe\Common\Plug-ins\7.0\MediaCore` (administrator access; back up an existing file), and open the CCX with Creative Cloud. Restart Premiere and confirm v0.5.6. The native binary is unsigned. No Node.js or SDKs are needed to install the prebuilt package.

For source builds:

Save work and quit Premiere. Run `npm run install:local` for Adobe's Windows UPIA installer, and `npm run install:color` for the native effect. MediaCore installation normally requires an administrator terminal. Existing native binaries are backed up under `.local/native-color`. Windows `reload:local` is unsupported: restart Premiere without uninstalling, which would erase preferences and folder permissions.

The native effect installs in `%ProgramFiles%\Adobe\Common\Plug-ins\7.0\MediaCore`. Assets live in `%USERPROFILE%\AppData\Local\LUT Navigator\Color\assets` (explicit profile path, independent of redirected APPDATA). Copy the Mac asset library's contents there alongside transferred projects. Asset bytes/IDs, effect match name and parameter indices are unchanged.

## 🧪 Evidence and remaining gate

Checked November 16, 2026 on Windows 11 x64, Ryzen 9700X/RTX 4090, Premiere **27.0.0.88**, MSVC **14.44**, Windows SDK **10.0.26100.0**. Portable Node/npm is available under this checkout's ignored `.local/toolchain`; add its Node directory to the current shell PATH if npm is not installed normally.

Downloaded Adobe's Windows AE/Premiere **27.0 SDKs** into `C:\Users\Admin\code\AdobeSDKs` outside Git. Passed: **66 core/adapter tests**, **26 Chrome browser/simulated-host tests**, MSVC kernel tests, 4,096 JS parity samples (maximum error **1.79e-7**), native SHA-256 vectors, Unicode asset/label reads, directory agreement and independent CCX payload verification. The SDK-dependent effect compiled successfully; the actual DLL loaded, contained the PiPL resource and returned version 0.2.0 through `EffectMain`.

Adobe's installer installed the panel, and an elevated copy installed the native effect with an identical SHA-256. Controlled disposable-project tests in Premiere **27.0.0.88** passed actual LUT application, Technical identity plus Creative inversion, 49% intensity, stage clearing, bypass undo/redo, save/reopen and full restart. Lossless exports matched expected RGB values exactly. A five-second H.264 export decoded with mean RGB error **0.4105**, maximum **3** on an 8-bit scale. Unicode folder access survived restart; clean reference import worked. See [validation](NATIVE_COLOR_VALIDATION.md) for scope and remaining checks. The Mac build path is retained but has not been rerun on this PC.

Use **disposable projects** to verify linked audio, effect creation/reuse, both stages, intensity, hold-original, undo/redo, names, actual rendered pixels, export, save/reopen and full restart. Check recursive imports, permissions/cache persistence, drive letters, spaces and Unicode paths. Test Mac project/asset transfer and visible errors for missing/corrupt assets. Record results before publishing; never replace existing release tags or label Mac binaries as Windows assets.

### Panel v0.5.4 follow-up

Restores stage labels and Creative intensity from the selected clip after panel reload/restart, with checksum-verified native assets and no parameter writes. The shared panel fix passed 73 core tests, 27 browser tests and Windows Premiere pixel checks. Linked video/audio application and save/reopen passed; a 30-second static 4K sequence with a 33-point LUT exported/reimported successfully. This is not a moving-footage performance benchmark. Mac-created project transfer and macOS host regression remain pending.

Adobe UPIA reported success when reinstalling the same version but retained the old installed index.js here. Incrementing the numeric panel version to 0.5.4 installed the changed payload; folder tokens/preferences survived. Verify the installed payload/version instead of relying only on the installer exit status.

### Final integration v0.5.5

Merged the latest main-branch screenshot/documentation and shared 100 ms Creative slider update into the Windows branch. Readback waits while slider input/host writes are active. Panel v0.5.5 combines the Windows setup and selection restoration with this timing change; native effect remains 0.2.0. The timing regression tests cover continuous dragging, serialized slow writes, final release and cancellation. macOS build/installer code remains present; macOS host regression and cross-platform transfer are still unmeasured.

Final v0.5.5 checks: 73 core + 28 browser tests, native parity/platform tests and loaded-DLL smoke test pass. Adobe-installed v0.5.5 restored the saved clip controls in Premiere; a 47% slider change matched expected pixels exactly in the 4K exported frame. No measured live 100 ms response-time claim.
