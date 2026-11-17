# ✅ Validation

Updated November 16, 2026. Panel **0.5.2**, native effect **0.2.0**. Host evidence below comes from disposable 384×256 RGB fixtures in regular Premiere **26.5.2 on Apple silicon**; it does not establish broad production compatibility.

## 🎬 Actual Premiere results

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

## 🎛 v0.5.3 intensity update

November 16: 64 core/adapter and 26 browser/simulated-host tests pass. The panel now sends the latest intensity every 100 ms during continuous dragging, flushes on release, skips duplicate writes, and keeps only the latest pending value during slow host calls. Stage changes cancel pending updates; unrelated thumbnails stay unchanged.

These timing checks use simulated Premiere APIs. The earlier real-host 500 ms test remains historical evidence; the new cadence still needs hands-on Premiere verification. Native effect v0.2.0 is unchanged.

## 🌐 v0.5.4 error translations

November 16: 65 core/adapter and 28 browser/simulated-host tests pass. Native selection, application, intensity, bypass and asset errors now translate into German, Spanish and Japanese, including nested failure reasons and existing messages after a language switch. Unknown host details remain verbatim for diagnosis. This is automated UI validation, not a new Premiere rendering pass.

## 🔍 Reproduce and extend

Run `npm test`, `npm run test:browser`, `npm run test:color` and `node scripts/test-installer-mac.mjs`. For host checks, use a disposable project and compare exported frames before/after application, bypass, save/reopen and full restart. Check export separately; dropdown labels and parameter readback alone are insufficient.

Private captures/logs remain ignored under `.local/regular-validation/` and `.local/native-color/`; no user projects or LUT packs are committed. Browser mocks do not replace Premiere testing.

Pending: HDR/wide gamut/alpha, 4K performance, host interaction stress, additional platforms and asset portability. See the [roadmap](PLAN.md).
