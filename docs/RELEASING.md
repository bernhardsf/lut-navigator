# 🚀 Releasing

Build both platforms from the **same clean `main` commit and version**. Use the personal `bernhardsf` account and author/committer identity from [AGENTS.md](../AGENTS.md). Repository visibility stays private.

## 🔧 Setup

Both machines need Node 22+, GitHub CLI, Chrome and Adobe's separately downloaded After Effects/Premiere C++ SDKs. macOS also needs Xcode tools/Python 3; Windows needs Visual Studio C++ tools and the Windows SDK.

Set `AE_SDK_PATH`/`PREMIERE_SDK_PATH`, or create ignored `.local/release-config.json` on each machine:

```json
{"aeSdk":"/path/to/AfterEffectsSDK","premiereSdk":"/path/to/PremiereSDK"}
```

Windows requires the AE SDK's `Examples/Resources/PiPLtool.exe`.

## 📦 Combined release

1. Bump numeric SemVer, update docs, and commit on `main`. Use patch for fixes, minor for features/incompatible 0.x changes. Never reuse a published version.
2. On macOS, build, test and upload an **unpublished draft**:

   ```sh
   npm run release:mac -- --publish --draft --notes .local/releases/notes.md
   ```

   Without `--notes`, notes are generated. `--dry-run` builds/verifies without publishing or installing.
3. Pull that exact commit on Windows, then run:

   ```sh
   npm run release:windows -- --upload-draft
   ```

   This rebuilds/tests the native DLL and panel, verifies the ZIP, and uploads only to a matching draft. Omit the flag to build locally. Existing assets are never overwritten.
4. Verify both platform ZIPs, the macOS DMG and their SHA-256 files in the draft. Confirm source/version identity and recorded host results, then publish that single release.

Both scripts download uploaded assets to verify checksums. Windows uploads never publish the draft. For a macOS-only release, omit `--draft` from the Mac publish command.

## ✅ Validation limits

Scripts run automated core, browser and native checks; macOS also tests its installer, Windows loads the built DLL. These checks do not run Premiere. Record real-host results separately. macOS packages remain ad-hoc signed/unnotarized; Windows binaries are unsigned. Failed verification leaves the draft unpublished for inspection.
