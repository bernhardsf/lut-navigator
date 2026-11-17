# 🗺 Roadmap

Current release: panel **0.5.2**, native effect **0.2.0**. The repository remains private. See [validation](NATIVE_COLOR_VALIDATION.md) for evidence and test boundaries.

## ✅ Implemented

- Shared compact browser/UXP panel; English, Japanese, Spanish and German.
- Recursive multi-folder imports, remembered access, search, favorites, recents and tags.
- Separate Technical/Creative stages applied through our native effect; one video clip with linked audio accepted.
- Creative intensity after a 500 ms pause, timeline-only hold-original, and stable thumbnails on selection.
- Size-aware, visible-first previews, nearby-row preloading, optional render-all and bounded caches.
- Apple silicon ZIP/DMG packaging and scripted GitHub releases.

## 🔜 Next

- Verify a fresh second-Mac installation, downloaded-file Gatekeeper behavior, and project/asset transfer; add Developer ID signing and notarization.
- Extend the [Windows x64 build](WINDOWS_PORT.md) beyond its controlled RGB fixture checks: linked audio, Mac project/asset transfer, missing/corrupt asset host errors and sustained hold-original capture. Rendered output, intensity, bypass undo/redo, stage clearing, export, save/reopen and full restart now pass in Premiere 27.0.0.88. Restore panel selection indicators from the active effect after reopening; currently only the native grade/names persist.
- Measure Premiere preview latency and 4K CPU rendering; assess GPU rendering and grid virtualization.
- Extend real-host coverage: linked-audio rendered output/save-reopen, rapid resizing, focus loss, cancellation, keyboard access and complex timelines.
- Validate HDR, wide gamut, transparency and preview color management. Current RGB fixtures do not establish these.
- Add project-specific asset collection/relinking only after a reliable dependency inventory exists. Favorites, recent selections and application history are not proof of project usage.

## ⚠️ Current limits

Apple silicon only; no validated Intel/Windows build. Supports 3D `.cube` sizes 2–65, not 1D/shaper or `.look`. CPU rendering; no broad production-performance claim. Captures include existing effects. Projects require the external LUT asset library. Multi-video selection/batch application is unsupported.
