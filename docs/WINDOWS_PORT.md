# Windows port handoff

Status: **planned, not implemented or released**. The owner has a Windows PC with Premiere available for testing. macOS panel v0.5.2/native v0.2.0 is the baseline. Keep macOS behavior working.

## Start in Codex on Windows

Use the native Windows/PowerShell agent and a personal checkout, such as `%USERPROFILE%\code\lut-navigator`. Authenticate GitHub as **bernhardsf**, never the work account. Read AGENTS.md before changes. Verify both author and committer as `Bernhard Schmidt <1858271+bernhardsf@users.noreply.github.com>` before committing/pushing. The repository stays private.

Install the current desktop app from https://chatgpt.com/download/ and select Codex. Official Windows setup: https://learn.chatgpt.com/docs/windows/windows-app . A fresh chat on the Windows checkout can use this instruction:

> Read AGENTS.md and docs/WINDOWS_PORT.md. Implement and test a Windows x64 port of LUT Navigator on this PC. Preserve macOS support, use the personal bernhardsf account, and work on a separate branch. Confirm the PC architecture, Premiere version and build tools first. Do not claim application works until actual rendered output and save/reopen have been checked in a disposable project. Never modify my real projects for automated tests.

## Build prerequisites to check

- Windows architecture: initially target x64, not Windows ARM without a separate build/validation plan.
- Regular Premiere Pro, Creative Cloud, Git, Node.js 22+, Python 3.
- Visual Studio C++ build tools and a compatible Windows SDK.
- Adobe After Effects C++ SDK and Premiere C++ SDK, acquired from Adobe and kept outside git. Start from their Windows effect build/resource examples.

## Work required

1. `native/color/effect.cpp` currently uses CommonCrypto SHA-256 and POSIX `getpwuid_r`/`getuid`. Add platform-specific hashing and user asset-directory discovery. Support Unicode Windows paths for LUT assets and labels.
2. `src/core/color-asset.js` hardcodes macOS `Library/Application Support`. Both panel and effect must use the same Windows directory. Preserve `.lnclut` bytes, asset IDs, effect match name and parameter indices for project compatibility.
3. `native/color/Color.r` declares only `CodeMacARM64`. Add Windows entry-point/resource handling and exports using Adobe SDK guidance. Current `build.mjs` invokes clang/Rez/codesign for a macOS bundle; add a Windows build route.
4. `scripts/native-color-test.mjs` assumes clang++ and Unix output names. Run kernel and parity tests on Windows too.
5. Build/install the CCX through Adobe's Windows UPIA. Package the native Windows effect and document its supported installation path. The macOS installer and `.plugin` binary cannot be used on Windows.
6. Test file selection, recursive imports, persisted permissions, cache behavior, drive letters, spaces and non-ASCII paths.

## Acceptance tests in a disposable project

Video + linked audio selection; adding the effect when absent; replacing both LUT stages; intensity; hold-original; undo/redo; retained LUT names; real rendered output; export; full Premiere restart; save/reopen. Transfer a Mac fixture plus asset library to test cross-platform portability. Missing assets must report failure rather than silently drop the grade.

Automated/browser tests are necessary but do not establish Premiere compatibility. Publish a Windows build only after recording these host results. Do not change the existing release/tag or publish macOS binaries as Windows assets.
