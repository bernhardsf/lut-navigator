# Native color validation — 2026-11-10

Panel v0.4.0; native effect v0.1.0; Apple silicon macOS; regular Premiere 26.5.2. Only a disposable generated 384×256, 25 fps, five-second RGB fixture was modified. Private LUT files, project and captures are excluded from git.

## Background Lumetri finding

`VideoComponentChain.createAppendComponentAction(existingComponent)` **does preserve a previously configured Lumetri grade**. A graded donor and API-created destination exported identical pixels, including after save/reopen. An initial ungraded control was discarded as evidence of grade copying. This is a genuine result, but requires an already configured donor per LUT. It does not establish a way to load arbitrary new LUT data into native Lumetri without initial UI work. No preset library or background Lumetri application is shipped.

## Independent effect results

- Premiere discovers `AE.org.bernhardsf.LUTNavigatorColor` from the user MediaCore folder.
- Adapter starts with Motion/Opacity only, adds the effect, writes Technical/Creative asset IDs, and reads them back.
- Creative Black 01 versus original: 291,451 changed RGB channel values. Black 02 produces distinct pixels. Clearing Creative with no Technical LUT restores the original exactly.
- Technical Black 02 → add Creative Black 01 → clear Creative: Technical-only output is restored exactly. The stages do not accumulate multiple effects.
- 50% Creative intensity differs from the arithmetic midpoint of original/full output by at most 0.5 of an 8-bit level. Save/reopen has zero differing pixels.
- **Actual v0.4.0 panel thumbnail click**, with no color effect on the clip, adds the native effect and produces pixels identical to the adapter's Black 01 reference. The panel stays in front; no Lumetri dropdown is opened. The real slider reports/applies 33%.
- Native ProRes 4444 export: 125 frames, 384×256, five seconds. FFmpeg-decoded first frame compared with the graded Premiere PNG: mean difference 0.547 and maximum 1.615 in equivalent 8-bit RGB levels (codec/conversion rounding). This is not a bit-exact codec claim.
- Full Premiere quit/relaunch, with the UI automation helper stopped: the saved 33% grade renders identically (zero differing channels).
- 44 core/adapter tests and 20 browser/simulated-host tests pass.
- Independent C++ interpolation versus JS: 4,096 nonlinear/domain-adjusted samples, maximum error 1.79e-7.

Local evidence: `.local/regular-validation/native-*.png`, `native-graded-export.mov`, `native-panel-inspect.json`; `.local/native-color/` test logs. These contain private local data and are deliberately not committed.

## Remaining release gates

GPU/performance on representative 4K timelines; HDR/wide gamut/alpha footage; Windows/Intel builds; notarized distribution; project-specific asset collection/relink UI; preview color-management comparison; multiple clip/batch workflows. The asset directory is an external project dependency, documented in the native README. Do not call this a production-complete color engine.
