# ✅ Validation

Updated November 16, 2026. Panel **0.5.2**, native effect **0.2.0**. Host evidence comes from disposable 384×256 RGB fixtures in regular Premiere **26.5.2 on Apple silicon** and **27.0.0.88 on Windows x64**; it does not establish broad production compatibility.

## 🎬 macOS Premiere results

| Workflow | Observed result |
| --- | --- |
| Thumbnail click with no effect | Added LUT Navigator Color and changed rendered pixels; no dropdown automation. |
| Technical/Creative replace and clear | One effect reused; clearing Creative restored Technical-only output exactly. |
| Save/reopen and full restart | Saved grade matched prior rendered frames exactly. Native 0.1→0.2 migration also retained the grade. |
| Native stage names | Both read-only LUT names persisted after reopen. |
| Hold for original | Physical panel hold matched the ungraded fixture exactly; release restored the grade exactly. Thumbnail content stayed stable. |
| Live Creative intensity | In v0.5.1, a held slider changed 100%→38% before release; release and save/reopen matched the during-hold output. |
| Export | Five-second ProRes 4444 retained the grade; decoded RGB differed from the reference by mean 0.547/max 1.615 on an 8-bit scale, including codec/conversion rounding. |
| v0.5.2 library/cache | Installed panel restored 292 entries; 48 written cache files decoded and passed checksums. |

The owner reported v0.5.2 working. Its linked-audio fix has automated coverage, but that report is not a new controlled pixel/save-reopen test for linked audio. Live preview latency remains unmeasured.

## 🧪 Automated checks

The November 16 release dry-run passed **64 core/adapter tests**, **25 browser/simulated-host tests**, native kernel/parity checks and **six installer scenarios**. Native/JS parity covered 4,096 samples with maximum error **1.79e-7**.

Coverage includes selection guards, unchanged thumbnails, intensity debounce/cancellation, bypass restoration, cache corruption/eviction and nearby-row priority. Installer fixtures cover fresh/repeat installs and failure paths. ZIP/DMG payloads, versions, source identity, signatures and checksums were verified.

The real installer also completed a same-version install on the build Mac. A fresh second-Mac installation and downloaded-file Gatekeeper flow remain untested.

## 🪟 Windows Premiere results

Tested on this PC using generated PNG/LUT fixtures in `.local/windows-validation/`; no existing user project was opened. Both installed components loaded in Premiere 27.0.0.88.

| Workflow | Observed result |
| --- | --- |
| Native apply and both stages | Panel added one effect; Creative inversion changed Program Monitor pixels. Technical identity retained Creative; both native LUT names persisted. |
| Full intensity and 49% panel slider | Exported BMP RGB values matched the expected transforms exactly: 294,912 values per frame, zero differences. |
| Native bypass, undo/redo and restoration | Bypassed exports matched the baseline exactly; undo restored the 49% grade, redo restored the baseline. Releasing a quick Hold-original click reported successful restoration; sustained-hold pixels were not captured. |
| Clear Creative | Export matched the baseline exactly while Technical identity remained in the effect. Reapplying Creative reused the same effect. |
| Save/reopen and full Premiere restart | Both exported frames matched the prior 49% grade exactly, with zero changed values. |
| H.264 video export | Five seconds at 384×256/29.97 fps exported successfully. Reimported Source Monitor frame differed from the lossless 49% reference by mean 0.4105/max 3 on an 8-bit RGB scale. |
| Windows paths and references | Imported the folder `LUT fixtures 色`; access and both LUTs survived restart. Clean reference PNG import succeeded. |

Panel v0.5.4 fixes the session-local selection indicators: it reads actual saved asset IDs/intensity from the selected native effect, verifies the asset checksum and resolves a matching source LUT or the saved native asset. No host transaction is issued by readback. Full Premiere restart restored Technical identity, Creative invert and 75% automatically; lossless exported pixels matched the expected 75% transform exactly. Adjusting the restored slider to 47% without reapplying also matched exactly (294,912 RGB values per frame). The implementation is shared with macOS, but the new host check ran only on Windows. Captured previews include timeline effects; a clean imported reference avoids grading the already-graded capture twice.

Additional v0.5.4 checks:

- Linked H.264 video/AAC stereo selection: applying a 33-point inverse LUT succeeded with video and audio selected. Rendered output differed by at most 2/255 from inversion of the already quantized baseline (YUV input); save/reopen matched the graded frame exactly. This silent AAC fixture tests selection and video persistence, not non-silent audio fidelity.
- 3840×2160 RGB PNG extended to 30 seconds at 29.97 fps, Creative inverse 33-point LUT: lossless BMP matched inversion exactly across 24,883,200 RGB values. Playback advanced without a crash at the monitor default 1/2 resolution; dropped frames and full-resolution playback were not measured.
- Entire 30-second 4K sequence exported through H.264 Nvidia hardware encoding (75.90 Mbps target), completed within the 15.2-second observation interval, and reimported. File size 20,074,143 bytes. A decoded frame at 00:00:14:14 had mean RGB error 0.6633/max 62 versus lossless, including sharp chroma checker edges; this is lossy 4:2:0 output, not lossless parity or a moving-footage benchmark.
- All 73 core and 27 browser/simulated-host tests passed. The browser reload test verifies zero parameter writes, restored intensity, external changes, deselection/reselection and unavailable original cube files. Decoder tests reject corrupt/mismatched assets.

Still pending: Mac-created project/asset transfer (no fixture supplied), missing/corrupt asset host errors, sustained hold-original pixel capture, HDR/wide gamut/alpha, non-silent audio fidelity and moving-footage 4K performance. The open disposable project includes all three sequences; the original 49% persistence snapshot is retained separately. No existing user project was opened.

## 🎛 v0.5.3 intensity update

November 16: 64 core/adapter and 26 browser/simulated-host tests pass. The panel now sends the latest intensity every 100 ms during continuous dragging, flushes on release, skips duplicate writes, and keeps only the latest pending value during slow host calls. Stage changes cancel pending updates; unrelated thumbnails stay unchanged.

These timing checks use simulated Premiere APIs. The earlier real-host 500 ms test remains historical evidence; the new cadence still needs hands-on Premiere verification. Native effect v0.2.0 is unchanged.

## 🌐 v0.5.4 error translations

November 16: 65 core/adapter and 28 browser/simulated-host tests pass. Native selection, application, intensity, bypass and asset errors now translate into German, Spanish and Japanese, including nested failure reasons and existing messages after a language switch. Unknown host details remain verbatim for diagnosis. This is automated UI validation, not a new Premiere rendering pass.

## 🔍 Reproduce and extend

Windows x64 development checks: Adobe AE/Premiere 27.0 SDK compilation, actual DLL/PiPL/entry-point smoke test, 66 core tests, 26 Chrome/simulated-host tests and 4,096 native/JS samples passed (maximum error 1.79e-7). Windows hashing and Unicode asset reads passed. See [Windows build](WINDOWS_PORT.md) for setup and the controlled host results above for the tested scope.

Run `npm test`, `npm run test:browser`, `npm run test:color` and `node scripts/test-installer-mac.mjs`. For host checks, use a disposable project and compare exported frames before/after application, bypass, save/reopen and full restart. Check export separately; dropdown labels and parameter readback alone are insufficient.

Private captures/logs remain ignored under `.local/regular-validation/` and `.local/native-color/`; no user projects or LUT packs are committed. Browser mocks do not replace Premiere testing.

Pending: HDR/wide gamut/alpha, moving-footage 4K performance, host interaction stress, additional platforms and asset portability. See the [roadmap](PLAN.md).

## Final Windows integration v0.5.5

Merged current main, including the 100 ms slider and README image. Passed 73 core tests, 28 browser tests, 4,096 native/JS parity samples, native hash/Unicode/path tests and actual Windows DLL/PiPL/EffectMain smoke test. The clock-based browser tests now pause the mocked clock explicitly so elapsed test-driver time does not cross a 100 ms deadline.

Installed through Adobe UPIA and restarted Premiere 27.0.0.88. The panel shows v0.5.5; selecting the saved 4K clip restores Creative invert 33 and its intensity. Dragging to 47% without reapplying produced an exported 3840×2160 BMP that matched the expected blend exactly across all 24,883,200 RGB values. This verifies the merged slider output, not a measured 100 ms host latency. The disposable project was saved at 47%. macOS host regression and Mac-created project transfer remain untested.
