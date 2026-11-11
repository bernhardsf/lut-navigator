# LUT Navigator Color (experimental)

Independent native CPU effect for Premiere Pro. UXP sets its own parameters directly; no Lumetri private data, UI automation, Accessibility helper or vendor effect is involved. The panel adds one effect when absent and reuses it on subsequent clicks. Technical conversion runs before Creative; Creative intensity is 0–100%. The panel updates the selected clip after a 500 ms pause in slider movement and flushes the final value immediately on release. Pending changes are cancelled when the control is replaced or the panel is hidden; host guards still reject a changed clip, LUT or animated parameter.

## Controls in v0.2.0

Effect Controls adds read-only **Technical LUT** and **Creative LUT** name fields alongside Creative intensity. Old projects retain the same stored stage IDs and intensity. Reapply an older LUT once to supply its display-name metadata; missing names fall back to an abbreviated asset ID. Names live in companion `.name` files; identical LUT data shares one asset and the most recently supplied display name.

**Hold for original** temporarily sets **Bypass LUTs** on the selected clip, then restores the previous value on release, cancellation, focus loss or panel hide. It leaves other effects and thumbnail images alone. It operates on the originally selected effect even if selection changes before release. The bypass uses normal undoable Premiere transactions; undoing a restore can re-enable it. If the panel or host crashes during a hold, uncheck **Bypass LUTs** in Effect Controls. Release before saving or exporting.

Verified on 2026-11-11 in a disposable Premiere 26.5.2 project: both names display correctly; holding the actual panel button bypasses both stages; release restores the exact rendered grade; save/reopen preserves it. Mouse cancellation/focus-loss guards have automated coverage; those paths still need dedicated live-host stress tests.

## Build/install

Currently Apple silicon macOS only. Obtain Adobe's After Effects C++ SDK and Premiere C++ SDK separately from [Adobe Developer](https://developer.adobe.com/after-effects/). Tested with AE 27.0 and Premiere 27.0 headers against regular Premiere 26.5.2. SDKs stay outside this repository.

```sh
npm ci
npm run build:color -- '/path/AfterEffectsSDK' '/path/Premiere Pro SDK'
npm run install:color
npm run install:local
```

Restart Premiere after installing/replacing the native effect. The installer uses your user MediaCore folder and requires no administrator password. The ad-hoc signed development binary is not a notarized public release. The panel requests filesystem access to maintain its shared asset library.

## Persistence and portability

Validated 3D `.cube` files (sizes 2–65) are serialized into immutable, versioned binary assets under:

`~/Library/Application Support/LUT Navigator/Color/assets`

The first 128 bits of SHA-256 identify the complete domain/table bytes. The project stores the identifier as eight nonanimated 16-bit integer parameters per stage. The renderer verifies the checksum, dimensions and finite values when loading. Renaming/removing the original `.cube` does not change the stored grade. Missing/corrupt assets report a render error instead of silently rendering without the LUT. Cached immutable tables are capped at 16 entries.

**Projects are not self-contained:** copy this asset directory and install the effect on another rendering computer. Keep backups of the directory. Do not delete it when upgrading the panel. Automatic collection of only a project's used assets is not implemented. LUT redistribution rights still depend on the LUT pack.

## Limits and validation

- CPU trilinear interpolation; BGRA 32-bit float and 8-bit host buffers. No GPU renderer yet.
- 3D Cube only. No 1D/shaper, `.look`, HDR/log automatic color-space inference, Windows or Intel build validation.
- Operates on the host-provided RGB at its position in the effect stack. This does not reproduce Lumetri's complete color-managed pipeline. HDR, wide gamut and transparent footage need host validation before production use.
- One selected timeline video clip; duplicate Navigator effects are rejected. Other effects are preserved. Captured previews include existing effects: use a clean reference to avoid previewing an existing grade twice.
- Adding the effect and choosing its first LUT are two undo transactions; replacing an existing LUT is one.

See [native validation](../../docs/NATIVE_COLOR_VALIDATION.md). `npm run test:color` tests the independent kernel without Adobe/Premiere and compares 4,096 samples with the JS preview math. `npm test` covers assets and adapter guards. Browser tests do not replace actual host checks.
