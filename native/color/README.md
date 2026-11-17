# 🎨 LUT Navigator Color

Independent native CPU effect, currently **v0.2.0**, with controlled host validation in Apple silicon Premiere and Windows x64 Premiere 27.0.0.88. Windows application, intensity, bypass, export and project persistence passed generated RGB fixtures; broader production workflows remain unvalidated. The panel creates/reuses one effect and writes its parameters directly. Technical runs before Creative; Creative intensity is 0–100%.

## 🎛 Controls

Technical/Creative LUT names are **read-only**; choose LUTs in the panel. Creative intensity and Bypass LUTs are editable in Effect Controls. Reapply older LUTs once to add name metadata; missing names show an abbreviated asset ID. Identical LUT data shares one asset and its latest supplied name.

Panel v0.5.3 sends intensity updates about every 100 ms during dragging, with an immediate final update on release. Slow host calls are serialized and keep only the latest pending value. Hold-original temporarily bypasses both stages and restores the prior value on release/cancellation, leaving other effects and thumbnails unchanged. Restore targets the original effect even if selection changes.

Bypass changes are undoable: undoing a restore can re-enable bypass. If the panel/host crashes during a hold, uncheck **Bypass LUTs** manually. Release before saving/exporting.

## 🛠 Build and install

For prebuilt downloads, use the [Mac installation guide](../../docs/SECOND_MAC.md). Source builds require Adobe's separately obtained After Effects and Premiere C++ SDKs; tested with 27.0 headers against Premiere 26.5.2. Keep SDKs outside Git.

```sh
npm ci
npm run build:color -- '/path/AfterEffectsSDK' '/path/Premiere Pro SDK'
npm run install:color
npm run install:local
```

Restart Premiere after replacing the native effect. macOS installs in your user MediaCore folder without administrator access; its builds are ad-hoc signed and unnotarized. Windows uses MSVC/PiPLtool to build `LUTNavigatorColor.aex`, then installs in `%ProgramFiles%\Adobe\Common\Plug-ins\7.0\MediaCore` (administrator access normally required). See [Windows setup](../../docs/WINDOWS_PORT.md).

## 💾 Assets and projects

Validated cubes become immutable `.lnclut` assets, with companion `.name` files, under:

`~/Library/Application Support/LUT Navigator/Color/assets/`

Windows uses `%USERPROFILE%\AppData\Local\LUT Navigator\Color\assets\`. Both platforms use the same asset format, IDs, match name and parameter indices. Copy the **contents** of the Mac asset library into the Windows library when transferring projects. This cross-host workflow still requires Premiere validation.

The first 128 SHA-256 bits identify domain/table data; projects store eight nonanimated 16-bit integers per stage. The renderer checks dimensions, finite values and checksums; missing/corrupt assets cause a render error. Immutable table caching is capped at 16 entries.

**Projects are not self-contained.** Back up and transfer this directory alongside projects, and install the effect on every rendering computer. Renaming the original cube does not alter an existing grade. Automatic collection of project-used assets is not implemented; LUT redistribution depends on the pack's license.

## ✅ Scope and tests

- CPU trilinear interpolation; BGRA float32/8-bit host buffers; 3D cubes, sizes 2–65.
- No GPU, 1D/shaper or `.look` support. HDR/wide gamut/alpha and Windows/Intel remain unvalidated.
- Uses RGB at its effect-stack position, not Lumetri's full color-managed pipeline. Captures include existing effects; use a clean preview reference.
- One video clip with linked audio supported; multiple video selections and duplicate Navigator effects rejected.
- First application uses two undo transactions (add effect, set LUT); replacement uses one.

`npm run test:color` checks the kernel, 4,096 JS parity samples, platform hashing, Unicode asset reads and the panel/renderer directory agreement using MSVC on Windows or clang on macOS. `npm test` covers assets/adapter guards. See [host validation and limits](../../docs/NATIVE_COLOR_VALIDATION.md).
