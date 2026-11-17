# 🔬 Native Lumetri helper experiment

> Historical experiment, superseded by [LUT Navigator Color](../../native/color/README.md). These instructions describe the old experimental workflow, not the current release.

**SDK-helper result: Creative LUT application failed** on November 7, 2026, in Premiere Beta
27.1.0 on macOS 15.7.5 / Apple Silicon. Native loading and menu access work, but
changing the LUT menu through the SDK does not load the corresponding grade in this tested workflow.
This is not part of the shipped extension. The installed probe was restored to
read-only after testing. See [research](https://github.com/bernhardsf/lut-navigator/blob/0c685db187c5921258556cfe73c301c882dd94d9/docs/LUMETRI_RESEARCH.md).

A separate [actual UI-dropdown test on November 8](https://github.com/bernhardsf/lut-navigator/blob/0c685db187c5921258556cfe73c301c882dd94d9/docs/LUMETRI_RESEARCH.md#installed-lut-ui-test--2026-11-08) passed Creative LUT rendering, replacement/reset, project reopen and full restart. It used mouse/keyboard automation, not this SDK mutation harness. The result below remains a failure of the SDK route.

## Observed SDK results

The disposable `Helper-Probe.prproj` contains one original RGB image, a five-second
384×256 / 25 fps sequence named `Helper probe RGB`, and one native `AE.ADBE Lumetri`
effect (three components including Motion and Opacity). All captures use frame zero
at 384×256 with unchanged sequence color settings. No personal media is needed.

| Test | Observed result |
| --- | --- |
| Connect and enumerate | Success: 16 menus, 66 parameters |
| Discover installed synthetic Creative LUTs | Both unique filenames appeared in the menu |
| Native Browse → A-Invert | Visible inversion; mean RGB difference from baseline 138.5556 / max 255 |
| Native Browse → B-SwapRedBlue | Visible channel swap; mean difference 59.9167 / max 223 |
| Helper selects A or B on a fresh effect | Status 0 and correct label, but pixels exactly equal baseline |
| Helper changes A → B after manually loading A | Label changes, pixels still exactly match manual A |
| Helper resets after manually loading A | Menu resets to None, pixels still match A |
| Explicit `SetMode(Creative)` before commands | Status 0, resulting mode 2; no improvement |
| Save and fully restart Premiere with manual A | Reopened pixels exactly match manual A |
| Save and fully restart with helper-selected B on a fresh effect | Ready-media capture exactly matches baseline; differs from manual B by mean 59.9167 / max 223 |
| Restored read-only build | Snapshot reports read-only; test panel refuses mutation requests |

The comparator therefore exits **1**, with `pass: false`. One immediate reopening
capture contained **Media pending** and was discarded, then recaptured and inspected
once the RGB media was ready. Alpha is excluded from comparisons.

This is a failure of the tested Creative menu path, not proof that every native API
or Premiere version fails. Basic Input LUT application, intensity, undo/redo,
multiple clips, duplicate names, full video export and rendering with the helper
absent remain unverified. Do not extend this SDK mutation route without new evidence; UI-helper acceptance is tracked separately.

## Build and install

Download Adobe's official Premiere Pro C++ SDK separately. This probe was compiled
against version 27.0 (October 2026). Do not commit SDK headers or binaries.

```sh
node experiments/lumetri-helper/build.mjs '/path/to/Premiere Pro 27.0 C++ SDK'
```

Requires Xcode command-line tools and Node 22+. The default build is **read-only**.
It creates an ad-hoc signed arm64 bundle and a disposable UXP test panel under
ignored `.local/lumetri-helper/`. Diagnostic and test paths are compiled/generated
for this checkout; this is not a distributable installer.

Install `NavigatorLumetriProbe.bundle` in
`/Library/Application Support/Adobe/Common/Plug-ins/ControlSurface/`, restart
Premiere, then add **LUT Navigator Probe (read-only)** in Settings → Control Surface.
That system path was discovered in this host; neither tested user-level spelling
(`Plugins` or `Plug-ins`) was. Quit Premiere before replacing a loaded bundle.
Remove the device entry and installed bundle to undo the installation.

The probe writes `entry.json`, `startup.json`, `connection.json`, and `snapshot.json`
as lifecycle stages occur, then polls every two seconds. Reports can contain LUT
names and must stay local. There is no network listener.

## Reproduce the bounded mutation test

1. Generate original fixtures:

   ```sh
   node experiments/lumetri-helper/fixtures.mjs
   ```

2. Copy `A-Invert.cube` and `B-SwapRedBlue.cube` to the user Creative LUT folder,
   named `Navigator-Probe-A-Invert.cube` and `Navigator-Probe-B-SwapRedBlue.cube`.
   On macOS that folder is `~/Library/Application Support/Adobe/Common/LUTs/Creative/`.
   Restart after adding them. Do not change files inside Premiere's app bundle.
   The four temporary fixture copies used in Creative/Technical folders during
   this experiment were removed afterward; originals remain in `.local`.
3. Explicitly build with `--enable-mutations`, install it while Premiere is closed,
   and restart. This build labels itself **LUT Navigator Probe (experimental)**.
4. Load `.local/lumetri-helper/test-panel/manifest.json` with UXP Developer Tools.
   This development panel requests full filesystem access solely for the local
   experiment. Create the disposable project, or open it if it already exists.
   The create action refuses to overwrite an existing Premiere project.
5. Wait until the original RGB image is visible, then capture `baseline.png`.
   Use native Browse to apply the exact A or B fixture at 100%, and capture
   `manual.png`. Inspect the image; a dropdown label is insufficient.
6. Restore a genuinely ungraded effect before the automatic test. **The helper's
   Reset command did not clear the loaded grade.** In our test we removed the
   disposable Lumetri component and appended a new one through UXP, then verified
   its capture exactly matched the baseline.
7. Use the test panel's stage, relative menu step and expected-current-label fields
   to select the installed fixture. Indices depend on the local LUT library; do
   not hardcode the tested machine's offsets. Inspect `result.json` and capture
   `automatic.png`. A status of zero only confirms the API call returned success.
8. Save, close/reopen or fully restart Premiere, wait for media readiness, and
   capture `reopened.png`. The panel's reopen action actually saves and closes the
   project before reopening; a full app restart is a separate check.

   ```sh
   node experiments/lumetri-helper/compare.mjs \
     .local/lumetri-helper/baseline.png \
     .local/lumetri-helper/manual.png \
     .local/lumetri-helper/automatic.png \
     .local/lumetri-helper/reopened.png
   ```

9. Restore the default read-only build, remove any pending command/attestation and
   remove only your authored test LUT copies from the shared LUT folders.

The comparator requires a substantial manual control change and a close match to
that control before and after reopening. It rejects differing dimensions and
non-8-bit RGB/RGBA inputs. It cannot detect Media pending or a wrong clip: inspect
captures and verify the project, source, sequence and effect separately.

## Command restrictions and limitations

Only `step` and `reset` for the two allowlisted Lumetri LUT menus are accepted.
Integer menu deltas are bounded to ±500. Commands expire within five seconds,
are consumed before execution, and support an expected-current-label precondition.
The test panel checks the exact project/sequence/source, one selected test clip,
and exactly one native Lumetri effect, then writes a matching short-lived
attestation. Requests are never automatically retried.

The native project-path suite was available but returned an empty string in the
ControlSurface callback. Suite availability is **not** proof of target identity.
The UXP attestation bounds this supervised disposable experiment; it does not
eliminate a project/selection switch race or provide production authentication.
The fixed file transport can also time out on a partial write. Do not use this
harness on real editing projects or ship it as an application bridge.

The default compiled build does not process commands at all. The SDK menu API
accepts relative steps, not arbitrary file paths; no file-loader capability was
established. A successful menu readback must never be surfaced as “Applied.”
