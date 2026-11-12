# Implementation plan

**Product:** an Adobe Premiere Pro UXP panel. The customized existing panel is the approved visual reference (see DESIGN_REFERENCE.md). The browser exists only as a test harness; no standalone dashboard redesign.

**Current native status (2026-11-10, v0.4.0):** independent LUT Navigator Color effect and direct UXP application replace UI-driven Lumetri selection as the default. Actual panel click, CPU rendering, both stages, intensity, project reopen and ProRes export passed on macOS Premiere 26.5.2. See [validation](NATIVE_COLOR_VALIDATION.md). CPU performance, color management, portability UI and additional platforms remain release gates. Historical milestones below describe earlier iterations; their manual Lumetri path is no longer the default.

**v0.5.0 follow-up:** adaptive preview resolution and timeline-only original comparison are implemented and covered by automated tests. Native effect v0.2.0 adds stage-name fields and bypass. Post-restart host verification passed for stage names, physical hold/release and save/reopen on 2026-11-11; see the validation report for scope and remaining stress tests.

**v0.5.1:** Creative intensity updates the timeline after a 500 ms drag pause, with immediate release flush. Automated debounce/cancellation coverage and real pre-release rendering/save-reopen checks passed.

## Accepted product decisions

- Technical conversion and creative look are separate ordered stages.
- Hold button/keyboard bypasses Navigator LUTs on the selected timeline clip; thumbnails remain unchanged; no split view.
- Explicit lock/unlock reference frame.
- Search, favorites, recent selections and user tags.
- Large libraries: visible-first previews, cancellation, cache bounds and measurable performance.
- Preview, Lumetri preparation and confirmed application must be distinct states.
- Export LUTs actually used in the project if reliable host discovery is feasible. Never treat selection history as project usage.
- Diagnostics exclude personal paths and project contents by default.
- English, Japanese, Spanish and German UI.
- Public source and approachable contributor tooling. GitHub publication is a separate step.

## Milestone 1 — browser foundation (implemented)

Independent LUT engine, browser adapter, generated reference imagery, two-stage preview, library interactions, unit and browser tests. No vendor source, binary, assets or history imported. Current renderer is CPU trilinear in a worker; larger performance work follows measurement.

## Milestone 2 — Premiere vertical slice (native smoke test passed; validation continues)

A new UXP manifest, independent native adapter, PNG transport and watch build now exist. Simulated-host tests exercise capture/import/Browse guidance. Actual Premiere Beta 27.1 capture, imports, visible transformed cards, favorites, sizes, lock toggle and Creative guide were verified on 2026-11-06. Native rendering uses PNG buffers and cooperative CPU batches; the browser DOM and worker implementation are not assumed to be UXP-compatible. Bundle modules if necessary. Host contract: selectedClip, captureReference, prepareLumetri and capabilities. Keep all Premiere APIs out of core modules.

Use `npm run reload:local` on macOS with Premiere kept running, or UXP Developer Tool Load & Watch when configured. Manifest edits require unload/load. Work only in a disposable project. Validate captured frame color space and avoid double-applying an existing grade. Reuse/create native Lumetri and guide the user to Basic Correction > Input LUT or Creative > Look > Browse. User confirms the file. Save/reopen the project and verify rendered output, not only menu values. No LULU effect.

## Milestone 3 — durable library and performance

Persistent host folder access, file changes and missing paths; hash-based identities. Worker parsing, cancellable batches, virtualized cards and bounded LUT storage. Benchmark 100, 1,000 and 10,000 synthetic entries; report hardware, cold/warm timings and memory. Cache keys include source, LUT content, transform order and renderer version. Add tests for rapid scrolling, stale preview suppression and locked/unlocked capture races.

## Milestone 4 — release readiness

Fresh Japanese translations and keyboard/accessibility checks. Discover actual project LUT references, including externally applied looks, before promising export. Validate known-color fixtures against Premiere and document preview limits. Test host support matrix, packaging, installation, project round-trip and diagnostics. Select an open-source license and audit dependency/source provenance before publication under bernhardsf.

## Test loop

1. Core: hand-written tiny cubes, known outputs, channel order, malformed input, domains, alpha and pipeline order.
2. Browser: real file import, interactions, rendering, metadata persistence and narrow panels.
3. UXP: renderer/API compatibility, capture, native Browse flow and saved-project output. Routine source edits reload the plugin; full Premiere restarts only for lifecycle/install checks.

Adobe workflow reference: https://developer.adobe.com/premiere-pro/uxp/plugins/tutorials/udt-deep-dive/plugin-workflows

## Compact UI integration — 2026-11-06

The approved compact prototype now feeds the native extension through shared composition and styles. Native selections are independent Technical/Creative preview slots; Lumetri instructions are explicitly requested in Details. A complete native smoke pass with imported LUTs remains before release, alongside existing color accuracy and project round-trip work.

## Rendering policy integration — 2026-11-07

The prototype's render-all option now ships in the native development build. Both modes prioritize visible cards. Native rendering uses cancellable cooperative batches and reserved image dimensions; scroll/resize wakes the queue, with a pending-work polling fallback. More advanced caching, virtualization and performance benchmarking remain in Milestone 3.

## Selection and compact UI follow-up — 2026-11-07

Selection now updates highlights and details without replacing thumbnail nodes or restarting render work. A first No LUT / Original card bypasses the active stage; the other stage is retained. The header includes the selected flat project logo and an icon-only Details disclosure. Filters use All plus icon-only Recent and Favorites, and Clear is icon-only. Native builds remove body-class stylesheet scoping after Premiere showed inconsistent descendant styling on interaction. Both hosts use the same pinned Spectrum V1 SVGs.

The browser-only Creative intensity experiment overlays a 0–100% slider on the selected card and renders only that card when changed. Review the design and validate color behavior before adding a native intensity control. The owner-selected GitHub GPL-3.0 license is retained; the repository stays private per the owner's explicit request.

## Visible version identity — 2026-11-09

The panel and browser now show v0.2.0 beside the title. Package metadata drives the generated version module, UXP manifest, diagnostics and CCX filename; the npm version hook keeps updates together. The owner requested removal of Premiere Beta in favor of regular Premiere. Automatic helper application is still Beta-only and must be adapted and validated on the regular host before claiming support there.

## 0.3.0 follow-up — 2026-11-10

Persistent locations, lazy bounded LUT loading, optimized interpolation, native preview intensity, clean reference import, regular-host recognition, experimental Technical routing and guarded numeric intensity are implemented. Versioned helper packaging/preflight and synthetic benchmarks are available. See RELEASE_STATUS.md for measurements and remaining native release gates. Live testing is blocked by the installed regular Premiere startup recovery dialog. Project-wide used-LUT export remains blocked on a reliable dependency inventory; no selection-history substitute was added. Grid virtualization, Windows and other host locales remain unfinished.

## 0.3.1 follow-up — 2026-11-10

Fixed completed-PNG capture readiness, Creative-section parameter identification and nested numeric readback, stored intensity application, and None-menu reset. Regular-host verification now replaces the previous startup blocker. The successful fixture does not establish general layout reliability; stale Adobe accessibility bounds remain a release blocker. Full grid virtualization and authoritative project-used-LUT export remain future work rather than completed features.


## 0.5.2 preview and selection follow-up — 2026-11-11

Accept one video component chain plus selected audio; reject audio-only, empty and multiple-video selections. The panel changes its selected LUT only after the native adapter succeeds. Existing rendered-output validation remains the baseline; the new linked-audio case still needs live host output/save-reopen verification.

Native preview loading now uses a versioned, checksum-validated binary cache in UXP plugin data, bounded to 256 MiB. File path, size and modification time identify entries after import/rescan; memory entries retain existing session semantics until rescan. Missing metadata or storage failure falls back to parsing the source. No project-required native assets are evicted. Visible previews take priority over two nearby rows, with render-all last. This changes scheduling/loading only, not final pixel quality.

Validation: 60 core/adapter and 25 browser tests pass, including corruption fallback, disk eviction, file changes, linked audio, rejected-selection UI, queue priority and existing intensity/hold behavior. Node-only 65-point LUT median of five: text parse 267.9 ms; checksummed cache decode 21.9 ms (no disk/UXP time). Real host performance remains unmeasured. Browser prototype rendering is unchanged; these optimizations target the native UXP pipeline.

UXP storage reference: https://developer.adobe.com/premiere-pro/uxp/uxp-api/reference-js/modules/uxp/persistent-file-storage/storage
