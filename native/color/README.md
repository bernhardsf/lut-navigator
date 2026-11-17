# 🎨 LUT Navigator Color

Independent native CPU effect, currently **v0.2.0**, for Apple silicon Premiere. The panel creates/reuses one effect and writes its parameters directly. Technical runs before Creative; Creative intensity is 0–100%.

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

Restart Premiere after replacing the native effect. It installs in your user MediaCore folder without administrator access. Builds are ad-hoc signed and unnotarized.

## 💾 Assets and projects

Validated cubes become immutable `.lnclut` assets, with companion `.name` files, under:

`~/Library/Application Support/LUT Navigator/Color/assets/`

The first 128 SHA-256 bits identify domain/table data; projects store eight nonanimated 16-bit integers per stage. The renderer checks dimensions, finite values and checksums; missing/corrupt assets cause a render error. Immutable table caching is capped at 16 entries.

**Projects are not self-contained.** Back up and transfer this directory alongside projects, and install the effect on every rendering computer. Renaming the original cube does not alter an existing grade. Automatic collection of project-used assets is not implemented; LUT redistribution depends on the pack's license.

## ✅ Scope and tests

- CPU trilinear interpolation; BGRA float32/8-bit host buffers; 3D cubes, sizes 2–65.
- No GPU, 1D/shaper or `.look` support. HDR/wide gamut/alpha and Windows/Intel remain unvalidated.
- Uses RGB at its effect-stack position, not Lumetri's full color-managed pipeline. Captures include existing effects; use a clean preview reference.
- One video clip with linked audio supported; multiple video selections and duplicate Navigator effects rejected.
- First application uses two undo transactions (add effect, set LUT); replacement uses one.

`npm run test:color` checks the kernel and 4,096 JS parity samples; `npm test` covers assets/adapter guards. See [host validation and limits](../../docs/NATIVE_COLOR_VALIDATION.md).
