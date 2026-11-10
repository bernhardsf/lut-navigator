# Regular Premiere validation — 0.3.1

2026-11-10 · Premiere Pro 26.5.2, English UI · macOS arm64 · private development build.

Tests used a newly created disposable five-second 384×256 RGB image sequence, one selected video clip, Motion/Opacity and one native Lumetri effect. The old Beta project was rejected as newer, so it was not reused. Installed third-party LUTs and project/image captures remain local and are not committed.

## Verified

| Check | Evidence |
| --- | --- |
| Installed-panel click → Creative Black 01 | Native dropdown selected; Creative intensity 100, Basic intensity unchanged at 50; rendered PNG exactly matches native A |
| Creative A → B → None | A and B differ (maximum RGB difference 17); corrected None returns exactly to baseline |
| Technical A → None | Technical A changes pixels; save/reopen matches exactly; None returns exactly to baseline |
| Creative intensity 0 / 50 / 100 | Production adapter readback and rendered captures pass; 0 exactly matches baseline, 100 exactly matches A |
| Project save/reopen | Creative and Technical PNGs match their pre-save frames exactly |
| Full Premiere restart, helper stopped | Saved Creative A at 50% matches its pre-restart PNG exactly |
| Helper restart | Fresh installed-panel click succeeds and matches A exactly; zero selected clips is rejected |
| Native Edit → Undo / Redo | Undo 50% → 100% and redo → 50% match their reference PNGs exactly |
| Short export with helper stopped | Native H.264 export, 384×256, 25 fps, 125 frames, five seconds; decoded video retains the grade |
| Remembered library | Installed panel restores 144 Creative LUTs after full Premiere restart |
| Both sections open | After reopening the fixture to refresh accessibility geometry, Creative clear and Technical apply route to the correct menus; Technical output matches its prior reference exactly |
| Automated checks | 33 core/adapter tests, 19 browser/simulated-host tests, syntax check and Swift compilation pass |

The H.264 first frame differs from the uncompressed 50% PNG by mean absolute RGB difference 5.0244 and maximum 34 on an 8-bit scale. Compared with the ungraded baseline, its mean difference is 20.914. This is export/persistence evidence, not a lossless color-match claim.

The CPU preview versus regular-Premiere Creative A differs by at most one RGB code value: mean 0.02561 at 100% and 0.01252 at 50%, with no channels differing by more than one. This small RGB fixture does not validate arbitrary LUTs, HDR, log or color-managed sequences.

## Bugs fixed during verification

- `exportSequenceFrame` can resolve before the PNG exists or finishes writing. Capture now waits up to five seconds for the complete PNG terminator, then reads the exported entry and cleans up its temporary file.
- Premiere 26 exposes Basic and Creative parameters both named Intensity. The adapter now finds the unique Intensity between Creative and Curves section markers and reads the numeric `keyframe.value.value`. It refuses ambiguous, animated or nonfinite values.
- Applying a Creative LUT now sets its stored intensity rather than inheriting a previous native setting.
- Up-arrow reset could retain the previous LUT because hover and committed selection differ. Home → Return targets the verified first None row and passed rendered baseline checks.
- Automatic section disclosure clicks were removed after Premiere supplied stale accessibility bounds. The user opens the required section; the helper identifies one or two visible LUT menus in section order.

## Observed failures and remaining gates

**Not ready for a stable release.** Collapsing/expanding Effect Controls sections can leave stale AX positions, even while hit testing and AXPress report success. This affected both disclosures and dropdowns. The expected popup failed to open; the helper stopped before sending popup keyboard input. Existing click safeguards do not guarantee correct geometry in that state. Saving/reopening this disposable project rebuilt valid positions, after which both-stage routing succeeded. Do not assume that recovery works universally or continue blind retries.

One Technical-clear request returned a generic protocol-validation error before a fresh manual retry succeeded. The cause was not established. There is no automatic retry or rollback; inspect Lumetri after any reported failure. Floating-panel focus also needs work because bringing the project window forward can obscure the panel.

Numeric intensity was verified through the production adapter and installed-panel selection initialization. A physical Spectrum slider drag was not completed. Also pending: long/offscreen menus, cancellation/focus races, fresh-machine permissions/Finder launch, multiple monitors, other host languages/Windows, complex timelines and broader unrelated-setting preservation. The native helper remains opt-in, and disconnected clicks preview only.

A reference captured from a graded sequence includes that grade. The panel does not infer native applied slots on reconnect, remove existing grades, or provide an authoritative inventory of project LUT dependencies. Use an ungraded frame or clean reference PNG when comparing looks.


## 0.3.2 missing-effect regression — 2026-11-10

The prior prepared-fixture checks did not prove automatic effect creation. The production bridge now adds `AE.ADBE Lumetri` with `VideoFilterFactory.createComponent` and a locked `createAppendComponentAction` transaction. It revalidates selection after the asynchronous factory and uses the post-add fingerprint for native intensity. It leaves a newly added effect in place after a later selection failure and reports that partial change explicitly.

Actual Premiere 26.5.2 tests removed Lumetri from the disposable clip before invoking the production bridge. Both Creative and Technical requests returned `addedLumetri: true`, selected the requested installed LUT, and changed 291,416 of 294,912 RGB channels compared with the no-effect frame. Each saved/reopened PNG was identical to its pre-save graded PNG. Repeated Creative selection returned `addedLumetri: false`. A closed Creative section was opened automatically and confirmed. The native helper uses a guarded mouse click, not AXPress, for the disclosure.

Negative observations: a duplicate Technical filename was rejected after the empty effect had been added; a far-down installed Technical menu entry could not be brought into view and failed explicitly. These are not supported-success cases. A transient lease/read failure interrupted another request; bounded JSON-read retries now handle partial in-place lease writes without replaying input or extending expiry. Stale geometry and arbitrary layouts remain release risks.

The installed **v0.3.2 panel** was then tested after a full regular-Premiere restart. The fixture had Lumetri removed again; a physical click on its Creative thumbnail added exactly one native Lumetri (Motion/Opacity/Lumetri chain), reported the selected native Look, and produced a PNG identical to the measured grade. Saving/reopening after that physical click also produced zero differing RGB channels. The helper now raises the uniquely identified floating LUT Navigator panel after successful dropdown verification; this was observed working in the physical-click pass. The connection remains opt-in and must be re-established after panel reload. Fresh-install folder tokens were reimported during this pass.
