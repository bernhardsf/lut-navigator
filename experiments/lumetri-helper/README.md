# Native Lumetri helper experiment

Status: **native loading and read-only Lumetri access verified** on November 7,
2026 in Premiere Beta 27.1 on Apple Silicon. Compiled against Adobe's official
Premiere Pro 27.0 C++ SDK (October 2026). System installation at
`/Library/Application Support/Adobe/Common/Plug-ins/ControlSurface/` followed by
a restart and adding the device in Preferences succeeded. Neither user-level
folder spelling (`Plugins` or `Plug-ins`) was discovered in this test. Do not
commit Adobe SDK files or binaries.

The proposed helper controls Premiere's own Lumetri effect. It does not provide a
new rendering effect. The research lead is `ControlSurfaceHostLumetriSuite`, whose
menu API cycles entries rather than accepting an arbitrary LUT path; this is now
confirmed in Adobe's SDK headers. **Mutation and grade persistence remain
unverified; this probe has no mutation commands.**
See [research](../../docs/LUMETRI_RESEARCH.md).

## Build the read-only probe (macOS arm64)

Download the official SDK through Adobe Developer Console, then run:

```sh
node experiments/lumetri-helper/build.mjs '/path/to/Premiere Pro 27.0 C++ SDK'
```

Requires Xcode command-line tools. The build uses external SDK headers and creates
an ad-hoc signed `NavigatorLumetriProbe.bundle` in `.local/lumetri-helper/`. It
embeds that local output path for diagnostic reports; this is a development build,
not a distributable installer. It has no mutation commands, network listener, or
panel integration. On connection it queries Lumetri menus and parameters every two
seconds, writing `entry.json`, `startup.json`, `connection.json`, and `snapshot.json`
as the respective lifecycle stages are reached. Menu values can contain LUT names;
keep these reports local.

The SDK [installation guide](https://ppro-plugins.docsforadobe.dev/intro/plugin-installation/)
documents a shared ControlSurface directory. The system `Plug-ins` path above
worked in the tested host. After restarting Premiere, add **LUT Navigator Probe (read-only)**
in Settings → Control Surface. Remove that entry and the installed bundle to undo
the installation. A bundle appearing in the list is not evidence of LUT application.

## Prepare fixtures

From the repository root:

```sh
node experiments/lumetri-helper/fixtures.mjs
```

This creates an original RGB test image, an identity LUT, an inversion LUT, and a
red/blue swap LUT in ignored `.local/lumetri-helper/`. No personal media or third-party
LUTs are needed. Create a **disposable** Premiere project there, import the image,
and wait until media is ready before capturing anything.

## Probe sequence

1. Build the official SDK's smallest ControlSurface sample. First add read-only
   reporting of host version, Lumetri menus, entries, and parameter identifiers.
   Verify how the surface targets a clip and a particular Lumetri instance.
2. Establish a native Browse control: capture the ungraded sequence frame as
   `baseline.png`, then manually apply A-Invert at 100% in Creative and capture
   `manual.png`. Keep frame, color management, and export settings identical.
3. Reset the disposable clip to its baseline. Use the helper to select that same
   LUT and capture `automatic.png`. Do not count successful calls or menu labels as
   evidence of application. If custom files cannot be discovered in the menu,
   record that limitation before attempting any registration workaround.
4. Save, close, reopen the project, wait for media readiness, and capture
   `reopened.png`. Compare decoded image pixels:

```sh
node experiments/lumetri-helper/compare.mjs \
  .local/lumetri-helper/baseline.png \
  .local/lumetri-helper/manual.png \
  .local/lumetri-helper/automatic.png \
  .local/lumetri-helper/reopened.png
```

The comparator requires a visible manual control change and a close match to that
control before and after reopening. It ignores alpha, rejects mismatched dimensions
or non-8-bit RGB captures, and exits nonzero on failure. It cannot identify a media
pending slate or prove the correct clip was targeted: inspect each capture and
record project/clip/instance identity separately.

5. Repeat for B-SwapRedBlue and verify A is replaced rather than stacked. Test None,
   Basic Correction Input LUT, independent Creative intensity, undo/redo, existing
   corrections, multiple selected clips, and duplicate LUT names. Verify a short
   export and a restart with the helper disabled.

Only integrate into the panel after these checks pass. A passing pixel comparison
alone does not establish targeting, undo behavior, arbitrary-file support, or
portability. Keep the shipped preview/manual workflow unchanged during this probe.

## Verified host result

- The probe appears in Premiere's Control Surface device list.
- SDK entry and startup succeeded; opening the disposable `Helper-Probe.prproj`
  established a Lumetri connection (status 0).
- Read-only enumeration returned 16 menus and 66 parameters.
- `Lumetri.Basic.InputLUT` and `Lumetri.Creative.Look` both returned `None`
  successfully in the ungraded test.
- No automatic LUT selection, pixel-change test, undo test, or persistence test
  has been performed with this helper yet.
