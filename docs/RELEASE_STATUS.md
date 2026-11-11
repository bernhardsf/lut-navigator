# v0.5.0 development update

Adaptive preview sizing, unchanged thumbnails during timeline comparison, and native stage-name/bypass controls are implemented. 53 unit/adapter and 23 browser/simulated-host checks pass. Native v0.2.0 passed the 2026-11-11 post-restart fixture: named stages, physical panel hold/release, exact rendered bypass/restoration and save/reopen. [Evidence and pending checks](NATIVE_COLOR_VALIDATION.md). Repository remains private.

# v0.4.0 native color development build

The default panel now uses the independent native LUT Navigator Color effect. Install it alongside the panel. No Accessibility helper is needed. See [current validation and remaining gates](NATIVE_COLOR_VALIDATION.md) and [installation/asset portability](../native/color/README.md). Repository remains private.

## Historical status

# 0.3.2 development status — 2026-11-10

This is a private development build, not a verified stable release.

## Implemented

- Persistent Adobe tokens for multiple folders/files, recursive restore, overlap deduplication, rescan and forget. Missing locations remain recoverable. Forget does not delete files. Rescan refreshes changed files; there is no background file watcher.
- Lazy LUT parsing with a 32 MiB parsed-data LRU and 24 MiB encoded-preview LRU. The grid still creates one DOM card per result; render-all can retain additional decoded images in the host. These are cache limits, not total process-memory limits. Full grid virtualization remains open.
- Shared allocation-reduced trilinear renderer and native Creative intensity slider. Disconnected sliders preview only; after a successful helper selection, releasing the slider attempts a native non-keyframed Intensity transaction. Keyframed, ambiguous or changed targets are rejected.
- Protocol 2 helper binds commands to a specific supported Premiere app/process and clip identity. Regular Premiere 26 and Beta 27 are recognized. Technical and Creative route to separate installed-LUT directories and native sections. Old protocol 1 helpers are rejected.
- `helper:start`, `helper:check` and `package:helper` commands; versioned development helper archive. No auto-launch agent, administrator installation or network service.
- Clean reference PNG import locks the image without changing timeline effects. A sequence capture includes existing effects. Use an ungraded frame or a clean reference; the app does not automatically remove existing grades or invert color management.

## Evidence and limits

**37 core/adapter tests and 20 browser/simulated-host tests pass.** These cover library recovery, parsing/cache limits, stage/process guards, intensity transactions, unchanged selection previews and multilingual UI. A browser mock is not native validation.

Regular Premiere **26.5.2**, English UI, macOS arm64: the installed panel applied a Creative LUT with an exact rendered match to the native fixture. Production adapters/helper passed Creative A → B → None, Technical A → None, intensity 0/50/100, project reopen, full host/helper restart, native undo/redo, and a five-second H.264 export. The 144-LUT folder restored after a full host restart. [Detailed evidence and failures](REGULAR_PREMIERE_VALIDATION.md).

0.3.1 fixes the asynchronous PNG capture race, identifies Creative Intensity separately from Basic Intensity, reads Adobe's nested numeric keyframe value, sets the selected LUT's stored intensity, and uses Home → Return for None. 0.3.2 adds missing Lumetri in an undoable transaction, reuses an existing effect, and opens the requested section with state verification. The installed v0.3.2 panel physically added and applied Creative from a clip without Lumetri, with exact rendered persistence after reopen. Missing-effect Creative and Technical tests changed 291,416 RGB channels in the fixture and retained exact pixels after save/reopen. Both sections may remain open when their menus are visible.

**Not stable-release ready.** Premiere can retain stale accessibility bounds after sections collapse or expand; even hit testing and AXPress can report success at those stale positions. This caused failed menu opening in the live pass. Saving/reopening the disposable project restored valid positions and both-stage routing passed, but that is a tested recovery, not a universal guarantee. Lease JSON is overwritten in place by UXP; the helper now tolerates a brief partial read (up to 30 ms) while still enforcing the original expiry. This addresses a possible source of transient protocol errors; it does not prove all such failures resolved. The helper never automatically retries an application request. Inspect the effect after any error.

Remaining release gates:

- Resolve stale accessibility geometry and broaden floating-panel focus coverage, and validate lease-renewal races under sustained use.
- Physical Spectrum intensity-slider interaction; adapter transactions passed, but the live slider drag was not completed.
- Live cancellation/focus races, long dropdowns, multiple monitors, fresh-machine permissions and Finder launch.
- Broader unrelated-effect/settings preservation, complex timelines, other host languages, HDR/log/color-managed previews and Windows support.
- Reliable project-wide LUT dependency inventory and full grid virtualization.

## Preview comparison

Read-only comparison against existing November 8 Beta 27.1 PNG fixtures, Direct Rec.709, 384×256, 100% Creative intensity:

| Fixture | Maximum RGB code difference | Mean absolute difference | Channels differing by >1 |
| --- | ---: | ---: | ---: |
| Creative A | 1 | 0.02561 | 0 / 294,912 |
| Creative B | 1 | 0.02430 | 0 / 294,912 |

No vendor LUTs or project captures are committed. These comparisons do not validate HDR, log transforms, color-managed sequences, interpolation differences on arbitrary LUTs, or arbitrary regular-Premiere sequences. Regular-host fixture metrics are in the detailed validation report. Reproduce with `node scripts/compare-preview.mjs source.png look.cube premiere.png`.

## Synthetic performance

Apple M1 Ultra, arm64 macOS, Node 22.16.0. Each visible viewport contains twelve 480×270 previews with 33³ synthetic LUTs.

| Catalogue entries | Index ms | Search ms | Cold viewport ms | Warm cache lookup ms | LUTs read |
| --- | ---: | ---: | ---: | ---: | ---: |
| 100 | 0.14 | 0.13 | 575.08 | 0.020 | 12 |
| 1,000 | 0.15 | 0.24 | 551.53 | 0.012 | 12 |
| 10,000 | 2.82 | 1.69 | 542.34 | 0.011 | 12 |

Each case retained 5,178,000 parsed-cache bytes and 6,220,800 raw benchmark preview-cache bytes. The production preview cache stores PNG strings instead. This measures core catalogue/filter/parse/render/cache work, excluding disk IO, PNG encoding, DOM layout, Adobe runtime and full-collection render time. Run `npm run benchmark`; local results are ignored by Git.

## Project LUT export feasibility

Do not export favorites, selected previews or application history under a “LUTs used in project” label. They miss externally applied LUTs, source-clip transforms, other sequences, nested clips and subsequent edits.

The inspected Adobe Component API exposes parameters, not a documented complete LUT dependency graph. In the saved disposable project, Input LUT and Look include numeric menu parameters and LookAsset storage; a simple `.cube`/`.look` path scan did not recover authoritative dependencies. Treating menu indices or undocumented asset payloads as file paths is not reliable.

A complete exporter needs a verified read-only inventory across sequences, track/source effects and color-management overrides, unambiguous file resolution, missing/embedded asset reporting, duplicate-name/content handling and a completeness report. File copying can follow that inventory. No misleading project-export button ships in this build.

## Sources

- [Adobe persistent file access](https://developer.adobe.com/premiere-pro/uxp/resources/recipes/filesystem-operations/)
- [Adobe Component](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/component) and [ComponentParam](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/componentparam)
- [Adobe installed LUT directories](https://helpx.adobe.com/ph_fil/premiere/desktop/correct-color/add-color-effects/install-custom-look-up-table-files.html)
- [Adobe sequence-frame export](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/exporter)
