# 🗺 Roadmap

Preparing combined release **0.5.6**, native effect **0.2.0**, for Apple silicon macOS and Windows x64. It merges Windows support/selection restoration with the latest intensity and translation fixes. The repository remains private. See [validation](NATIVE_COLOR_VALIDATION.md) for evidence and test boundaries.

## ✅ Implemented

- Shared compact browser/UXP panel; English, Japanese, Spanish and German.
- Recursive multi-folder imports, remembered access, search, favorites, recents and tags.
- Separate Technical/Creative stages applied through our native effect; one video clip with linked audio accepted.
- Creative intensity every 100 ms during dragging, timeline-only hold-original, and stable thumbnails on selection.
- Size-aware, visible-first previews, nearby-row preloading, optional render-all and bounded caches.
- Apple silicon ZIP/DMG packaging and scripted GitHub releases.

## 🔜 Next

- Verify a fresh second-Mac installation, downloaded-file Gatekeeper behavior, and project/asset transfer; add Developer ID signing and notarization.
- Extend the [Windows x64 build](WINDOWS_PORT.md): Mac project/asset transfer, missing/corrupt asset host errors and sustained hold-original capture. Rendered output, intensity, bypass undo/redo, stage clearing, export, linked-audio save/reopen and full restart pass in Premiere 27.0.0.88. Panel v0.5.4 restores stage names and intensity from the active effect without reapplying it. Repeat this shared-panel change on macOS.
- Measure preview latency and moving 4K footage with dropped-frame counts; assess GPU rendering and grid virtualization. A 30-second static 3840×2160 fixture with a 33-point LUT exported successfully, with exact lossless pixels.
- Extend real-host coverage: non-silent audio fidelity, rapid resizing, focus loss, cancellation, keyboard access and complex timelines.
- Validate HDR, wide gamut, transparency and preview color management. Current RGB fixtures do not establish these.
- Add project-specific asset collection/relinking only after a reliable dependency inventory exists. Favorites, recent selections and application history are not proof of project usage.

## ⚠️ Current limits

Release targets are Apple silicon and Windows x64; Intel Macs remain unsupported. Windows has controlled Premiere validation; macOS regression of the new selection-restoration behavior is pending. Supports 3D `.cube` sizes 2–65, not 1D/shaper or `.look`. CPU rendering; no broad production-performance claim. Captures include existing effects. Projects require the external LUT asset library. Multi-video selection/batch application is unsupported.
