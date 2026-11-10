# Development build validation — 2026-11-06

Build: LUT Navigator 0.1.0, independent Premiere UXP panel.
Environment: macOS, Node 22.16.0, Premiere Pro Beta 27.1.0. Stable Premiere and Windows have not been tested.

## Automated results

- `npm run check`: passed.
- `npm test`: 10 passed (Cube parsing/interpolation/domains, invalid inputs, conversion order/alpha, library filtering, diagnostics, PNG round-trip, host capture cleanup).
- `npm run test:browser`: 6 passed (interactions, import/deduplication, narrow layout, sizing/labels/tips, remembered Japanese, simulated native capture/import/Browse guide).
- Simulated native environment removes TextEncoder/TextDecoder and checks the required plugin create lifecycle, covering two real-host startup failures fixed during testing.

## Observed in actual Premiere

Installed through Adobe UnifiedPluginInstallerAgent. Removing/reinstalling this development plugin loads new code while Premiere stays running. Existing manually registered plugins are preserved by the install helper.

Used an isolated copy of a prior disposable project, never a production project. Verified no-active-sequence message, active sequence detection and PNG capture, file picker import of two newly generated 2x2x2 Cube fixtures, visibly different Warm and Neutral previews, small preview sizing, dismissible tips, reference-lock state, favorites filtering, and Creative → Look → Browse guidance with the correct file path and explicit unapplied status. Spectrum workflow icons render with visible foreground. Search uses a UXP-supported text input. No timeline effects were created or modified.

## Remaining validation / scope

Native language popup selection could not be completed through the UI automation accessibility layer; both options appear, and translation/persistence pass browser and simulated-native tests. Native search, tags, hold-original, Basic Correction guide and clipboard actions need a fuller manual host pass. Lock state toggles; moving-playhead race behavior remains to be tested. Guide confirmation and saved-project rendering round-trip remain pending; the panel deliberately never claims automatic application.

Native persistent folder access, large-library virtualization/benchmarks, color-managed matching against Lumetri, Windows/stable-Premiere support, project-used LUT export and open-source release/license review remain planned work. Imported native LUTs currently require re-import after reload; favorites/tags are stored by path. Captured frames include existing effects and can double-transform already graded footage.

## Language and shared-header update — 2026-11-06, evening

Spanish and German added alongside English and Japanese; 90 translated strings per catalog. German uses Input LUT as requested, with Creative LUTs and Native LUTs for the preview categories. Diagnostics moved to the top-right shared header. Browser prototype and native package rebuilt together.

11 core/adapter/translation tests and 8 browser/simulated-native tests passed. Checks include complete translation keys and placeholders, persisted Spanish/German selection in browser and simulated UXP, unchanged LUT paths/names, translated state changes, native Input LUT guidance and narrow header layout. Observed the installed Premiere panel displaying German and the diagnostics button at top right. Browser Spanish/German views were visually inspected; final German prototype screenshot saved with the deliverables.

## Compact prototype review — 2026-11-06

Prototype-only change. Nine browser/simulated-native tests passed, including compact header geometry, switching roles without losing either selection, clearing only the active stage, selected-card highlighting, and pixel-identical combined output when switching between the selected technical and creative cards. Eleven core/adapter/catalog tests passed earlier in the same pass. Wide prototype visually checked with both stages selected; narrow layouts checked in browser tests. The native installed package was not changed in this pass.

## Compact layout promoted to native — 2026-11-06

Shared composition replaces the prototype-only layout. Core tests: 11 passing. Browser and simulated-host tests: 9 passing. The native bundle test covers hidden instructions until requested, role-specific Basic/Creative guidance, retained independent selections, clearing only the active role, language persistence and the personal project link. It loads the built native stylesheet.

Installed using Adobe's installer without restarting Premiere Beta. In the disposable Navigator-Smoke project, the new header, role controls, footer divider, empty-state CTA and reference lock were observed. Spectrum's single-line default height was corrected for the two-line role controls. File-picker automation was interrupted; this pass does not claim native LUT import, overlay rendering, role switching with loaded LUTs, color matching or save/reopen validation.

## Prototype render policy — 2026-11-07

11 core/adapter/localization tests and 10 browser/simulated-host tests pass. A 30-card browser regression checks that offscreen cards stay unrendered in visible-only mode, all filtered cards render without scrolling in render-all mode, switching back stops queued offscreen work for a changed stage, scrolling triggers deferred renders, and the preference survives reload and localization. Footer checkbox visually verified in the browser. Installed Premiere extension unchanged.

## Native rendering policy — 2026-11-07

13 core/adapter/localization/queue tests and 11 browser/simulated-host tests pass (24 total); syntax and packaging checks pass. The 40-card simulated-native regression checks deferred offscreen previews, render-all completion, viewport scroll activation, stage invalidation and preference persistence. Queue tests cover visible-first priority, pause/resume and stale-batch cancellation.

Installed through Adobe's installer without restarting Premiere Beta. Verified the native Spectrum checkbox changes checked state, the divider renders, and the existing 290-LUT collection imports with zero rejected files. Visible previews were observed rendering on the locked reference in the disposable Navigator-Smoke project. This is a functional smoke check, not a timing benchmark or color-accuracy validation; completion timing for all 290 previews was not measured.

## Stable selection, compact controls and intensity prototype — 2026-11-07

14 core/adapter/localization/queue tests and 15 browser/simulated-host tests pass (29 total). Syntax, packaging and native installation checks pass. New regressions verify unchanged thumbnail nodes, pixels and job identifiers on selection/clear; unchanged scroll position; the first No LUT tile; retained selection in the other stage; icon-only accessible controls; stable browser button radii; and Creative strength at 0%, 50% and 100% after Technical conversion. The intensity UI test verifies that unrelated previews are unchanged, selection changes retain strength, and the slider is absent for Technical browsing.

Native inspection in the disposable Navigator-Smoke project found body-scoped CSS reverting after interactions. Flattening those scopes in the native stylesheet restored consistent compact buttons, joined role controls and translucent caption overlays without restarting Premiere. The new logo, first No LUT card, compact filters and Details icon were visibly present. This native visual smoke pass does not measure every hover state or all background jobs, nor validate Lumetri color matching. Imported user LUT files and project captures remain outside the repository.

The browser prototype was visually checked with Cool air at 50% strength. The intensity slider is prototype-only; the new hold-original Switch icon ships in both hosts. Native timeline LUT application remains manual.

## Icon alignment follow-up — 2026-11-07

All 14 core tests and 16 browser/simulated-host tests pass (30 total). Added center-point checks for icon-only buttons at 390, 700 and 1000 px panel widths, plus a language-switch regression that keeps the SVG artwork intact. Responsive controls now remove caption layout entirely while keeping localized accessible names; icon-only buttons use a consistent square box and zero icon margins. SVG images no longer use the native component icon slot. Parent localization bindings are removed when decorating a button so a later language change cannot overwrite its icon.

Native follow-up: setting SVG images to `display:block` caused UXP's button content to stack icons above captions despite the outer flex styles. Restored inline SVG layout while keeping the fixed square boxes for icon-only controls. A native screenshot at a wide floating-panel size confirms Add folder, Add LUTs, Following, All, Hide labels and Hold for original are back on one line. Removed obsolete narrow-width rules that hid the All caption.

## 0.3.0 development pass — 2026-11-10

See [current release status](RELEASE_STATUS.md) for automated results, core performance measurements, historical-image comparison and the regular-Premiere startup blocker. Earlier entries describe historical builds and do not imply current native verification.

## 0.3.1 regular-Premiere verification — 2026-11-10

33 core/adapter tests and 19 browser/simulated-host tests pass. The startup block is resolved. See [the native validation report](REGULAR_PREMIERE_VALIDATION.md) for installed-panel application, pixel comparisons, restart, undo/redo, export and folder recovery results, including the accessibility-layout failure that still prevents a stable release.
