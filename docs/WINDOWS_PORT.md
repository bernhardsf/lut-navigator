# 🪟 Windows port

**Planned; no Windows build yet.** The owner has a Premiere PC for testing. Baseline: macOS panel 0.5.2/native effect 0.2.0.

## 🔧 Setup

Use Codex in native Windows/PowerShell with a personal checkout such as `%USERPROFILE%\code\lut-navigator`. Read `AGENTS.md`, use **bernhardsf**, verify personal author/committer identity, and work on a separate branch. Keep macOS support and the repository private.

Required: x64 Windows, regular Premiere/Creative Cloud, Git, Node 22+, Python 3, Visual Studio C++ build tools, Windows SDK, and separately downloaded Adobe After Effects/Premiere C++ SDKs. Confirm installed versions before building.

## 🛠 Porting work

1. Replace macOS CommonCrypto/POSIX calls in `native/color/effect.cpp` with Windows hashing and Unicode-safe asset paths.
2. Add the matching Windows directory in `src/core/color-asset.js`. Preserve asset bytes/IDs, effect match name and parameter indices for project compatibility.
3. Add Windows entry points/resources and native build tooling; current `Color.r` and `build.mjs` target Mac ARM64.
4. Adapt `scripts/native-color-test.mjs`; run kernel/JS parity tests on Windows.
5. Package/install the CCX through Windows UPIA and the native effect in Adobe's supported plug-in directory. The macOS binary/installer cannot be reused.
6. Verify recursive imports, persisted permissions, caching, drive letters, spaces and non-ASCII paths.

## ✅ Release gate

Use disposable projects to verify linked audio, effect creation/reuse, both stages, intensity, hold-original, undo/redo, LUT names, actual rendered pixels, export, save/reopen and full restart. Test a transferred Mac project plus asset library; missing assets must fail visibly.

Record these results before publishing a Windows build. Automated/browser checks alone do not establish Premiere compatibility. Do not alter existing release tags or label macOS binaries as Windows assets.
