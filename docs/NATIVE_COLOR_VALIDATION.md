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

Panel stage selection indicators are session-local: after a full restart they showed None until a LUT was reapplied, although native names/parameters and the rendered grade persisted. Captured previews include timeline effects; a clean imported reference avoids grading the already-graded capture twice.

Still pending on Windows: linked-audio rendered round trip, Mac project/asset transfer, missing/corrupt asset host errors, sustained hold-original pixel capture, HDR/wide gamut/alpha and 4K performance. The final open disposable project shows Creative at 100%; the tested 49% persistence snapshot is retained separately under `.local/windows-validation/`.

## 🔍 Reproduce and extend

Windows x64 development checks: Adobe AE/Premiere 27.0 SDK compilation, actual DLL/PiPL/entry-point smoke test, 66 core tests, 26 Chrome/simulated-host tests and 4,096 native/JS samples passed (maximum error 1.79e-7). Windows hashing and Unicode asset reads passed. See [Windows build](WINDOWS_PORT.md) for setup and the controlled host results above for the tested scope.

Run `npm test`, `npm run test:browser`, `npm run test:color` and `node scripts/test-installer-mac.mjs`. For host checks, use a disposable project and compare exported frames before/after application, bypass, save/reopen and full restart. Check export separately; dropdown labels and parameter readback alone are insufficient.

Private captures/logs remain ignored under `.local/regular-validation/` and `.local/native-color/`; no user projects or LUT packs are committed. Browser mocks do not replace Premiere testing.

Pending: HDR/wide gamut/alpha, 4K performance, host interaction stress, additional platforms and asset portability. See the [roadmap](PLAN.md).
