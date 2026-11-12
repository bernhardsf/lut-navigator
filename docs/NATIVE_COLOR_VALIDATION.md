# Native color validation — 2026-11-10

Panel v0.4.0; native effect v0.1.0; Apple silicon macOS; regular Premiere 26.5.2. Only a disposable generated 384×256, 25 fps, five-second RGB fixture was modified. Private LUT files, project and captures are excluded from git.

## v0.5.0 panel / v0.2.0 effect follow-up

Implemented and built: named Technical/Creative fields and a native bypass parameter; hold/release now changes that parameter rather than redrawing thumbnails. Thumbnail resolution follows the displayed card width in 32-pixel buckets, capped at the reference resolution/960-pixel long edge. A single area-downsampled source is shared by the grid; resize is debounced, cache keys include dimensions, stale work is discarded, and PNG transport uses faster lossless compression. Both prototype and UXP preview caches have 24 MiB budgets (not a total image/DOM memory limit).

- 53 core/adapter tests and 23 browser/simulated-host tests pass.
- Tests cover quick release during an asynchronous host write, restore after selection change, manual bypass preservation, restoration errors, focus loss, unchanged thumbnail nodes/pixels, resolution changes without another host capture, and safe asset labels.
- C++ kernel/4,096-sample parity check still passes (maximum error 1.79e-7).
- Node 22 local generated-frame benchmark, one 33³ LUT plus PNG encoding, median of nine runs: 160×90 = 3.66 ms; 320×180 = 11.96 ms; 480×270 = 16.55 ms; 960×540 = 66.67 ms. This excludes host capture/LUT loading and is not a Premiere latency guarantee.
- Updated native binary and panel are installed. The restart that was initially blocked by an unsaved user project is complete.

### Actual host verification — 2026-11-11

Regular Premiere 26.5.2, native v0.2.0, installed panel v0.5.0, disposable `Helper-Probe.prproj` only. Generated 17³ Technical and Creative cubes were used, with Creative initially at 63%.

- Migration from the saved v0.1.0 effect retains the old 33% grade exactly: zero changed channels compared with its prior export.
- Both read-only native name fields show **Test Technical** and **Test Creative**, including after reopen.
- Both stages versus ungraded control: 292,224 changed RGB channels; maximum change 62/255.
- API bypass: zero differing channels against the ungraded control. Release: zero differing channels against the graded reference. Save/reopen: zero differing channels against that same graded reference.
- **Physical installed-panel test:** clicking Test Creative applies 100%; holding the actual original button for six seconds enables native bypass. A separately scheduled host frame export during the hold matches the ungraded control exactly. After mouse release, the output matches the pre-hold grade exactly and native bypass reads `false`.
- Thumbnail content remained visually stable. The original tile screenshot region is byte-identical before/after; screenshots contain JPEG compression and click-highlight differences elsewhere, so this is not a claim of whole-panel screenshot equality. Automated tests establish unchanged thumbnail nodes and sources, including blur restoration.
- Small-preview sizing was exercised in the installed panel. Detailed resolution/no-recapture assertions remain simulated-host tests. Dedicated live-host rapid resize, keyboard/cancellation/focus-loss stress tests remain open.
- Test setup left open with both selections, a clean locked reference, and Creative at 100%. Reapplied both stages through physical thumbnail clicks after removing the effect: the panel added its native effect again successfully.

Local evidence: `v050-*.png`, `v050-*.json` under the ignored validation directory; generated files under `builds/Test LUTs/`. No user project or LUT pack was modified.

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

## v0.5.1 live intensity — 2026-11-11

Creative slider input schedules a host write after 500 ms without further movement; release applies immediately. Writes are serialized, duplicate release values are skipped, pending writes are cancelled on control replacement/hide, and the existing host target/LUT/animation guards remain active. Other thumbnails are not redrawn.

53 core/adapter and 24 browser/simulated-host tests pass. The new clock-controlled browser test verifies no early write, latest-value debounce, input-only application without release, duplicate-release suppression, unchanged original thumbnail, and cancellation on stage switch.

Actual installed v0.5.1, regular Premiere 26.5.2, disposable fixture: a five-second mouse hold at the Creative slider changed native intensity from 100% to 38% before mouse release. A host export taken during that hold differs from the 100% output. The after-release and save/reopen outputs match the during-hold output exactly. Native effect v0.2.0 is unchanged; no host restart was needed. Evidence: ignored `v051-*.png` and `v051-during-slider.json`.


## v0.5.2 release follow-up — 2026-11-12

The owner reports the updated app is working in their current testing and requested an official GitHub release. The earlier failure with linked audio was traced to counting audio items as additional video clips; the adapter now accepts exactly one video chain alongside audio. Failed application no longer changes the selected LUT indicator. This user report is distinct from the earlier controlled rendered-frame/save-reopen tests; it does not add new pixel comparisons or establish broad production coverage.

The installed v0.5.2 panel was visibly verified with 292 restored library entries. Its new binary preview cache wrote 48 files that decoded and passed their checksums. Node-only cache timings and automatic test coverage are recorded in PLAN.md; live-host latency remains unmeasured. Native effect v0.2.0 is unchanged.

GitHub v0.5.2 is a regular release, while the repository stays private. The Apple silicon bundle remains ad-hoc signed and unnotarized and retains its existing development plug-in identity to avoid breaking installations. Existing platform, color-management and portability limits still apply.
