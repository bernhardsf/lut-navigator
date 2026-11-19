# 🛠 Development

The product is a Premiere Pro UXP extension. The browser prototype shares its layout, styles, translations and LUT core, using generated demo content.

## ⚡ Local loop

Requires Node 22+ with npm and Google Chrome for browser tests. Panel packaging uses Node on both platforms; Python 3 remains required for macOS release verification.

```sh
npm ci
npm run dev           # http://127.0.0.1:4173
npm test
npm run test:browser
npm run check
```

Keep color logic in `src/core`, host APIs in `src/adapters`, and shared UI in `src/panel-layout.js`. Browser success does not establish UXP compatibility.

## 🔄 Get or update the source

Use a personal checkout outside the work directory and follow [AGENTS.md](../AGENTS.md). With `bernhardsf` authenticated in GitHub CLI:

```sh
# First checkout, from ~/code:
GH_TOKEN="$(gh auth token --hostname github.com --user bernhardsf)" gh repo clone bernhardsf/lut-navigator
# Later, from the repository:
GH_TOKEN="$(gh auth token --hostname github.com --user bernhardsf)" git -c credential.helper= -c 'credential.helper=!gh auth git-credential' pull --ff-only
```

Pulling source does not install either plug-in. Keep local changes when resolving update conflicts.

## 🎬 Premiere testing

- `npm run install:local`: package and install the panel through Creative Cloud.
- `npm run reload:local` (macOS): force panel reload without restarting Premiere; backs up/restores preferences and folder tokens under `.local/`. On Windows, quit Premiere and use `install:local`; uninstall-based reload is intentionally unsupported because it removes preferences and folder permissions.
- UXP Developer Tool: load `dist/manifest.json`; run `npm run dev:uxp` to watch builds.
- Build/install the [native effect](../native/color/README.md) separately. Replacing it requires a Premiere restart.

Use disposable projects. Confirm the displayed version, actual rendered output and save/reopen persistence. A normal panel install can leave the previous runtime loaded until reload/restart.

## 🎨 UI and preview rules

- Keep the compact Spectrum V1 layout: search and filters above the grid, Technical/Creative toggle, translucent card labels, size/render controls below. No hero preview or split view.
- Keep English, Japanese, Spanish and German aligned. Package icons locally; icon-only controls need accessible labels and tooltips.
- Technical precedes Creative. Each card replaces the active stage while retaining the other. Selection changes must not rebuild thumbnails; switching stages may redraw them.
- The first **No LUT / Original** tile clears only the active stage. **Hold for original** bypasses both Navigator stages in Premiere, leaving thumbnails unchanged.
- Creative intensity sends the latest value about every 100 ms during dragging and immediately on release. Host writes are serialized; intermediate values are skipped when Premiere is busy.
- Previews follow tile size, capped at the reference resolution/960-pixel long edge. Visible cards render first, then nearby rows; render-all is optional. Parsed LUT cache: 32 MiB memory/256 MiB disk; PNG cache: 24 MiB. These are not total process-memory limits.

Captured frames include existing effects. Use an ungraded or imported clean reference to avoid previewing a grade twice. Rescan after editing LUT files.

## 📦 Packaging

`npm run package` creates the panel CCX. With the native binary built, `node scripts/package-installer-mac.mjs` creates the installer DMG; `node scripts/test-installer-mac.mjs` checks its install flow with fixtures.

For the complete build/publish script, see [releasing](RELEASING.md). See [validation](NATIVE_COLOR_VALIDATION.md) and [roadmap](PLAN.md) for remaining work.

Windows x64 native builds use MSVC and Adobe's PiPL tool; see [Windows setup and validation](WINDOWS_PORT.md). macOS keeps its Apple silicon clang/Rez build and ZIP/DMG installers.

## 🔬 Why a custom effect?

Tested Lumetri setters changed labels without loading the grade. UI automation applied LUTs but was disruptive and failed with stale accessibility positions. Copying a configured Lumetri component preserved its grade through save/reopen, but required a prepared donor per LUT.

The shipped path therefore uses our own **LUT Navigator Color** effect and direct parameter writes. The retired Lumetri probes and UI helper are preserved in [Git history](https://github.com/bernhardsf/lut-navigator/tree/6bea3c987fe1d89721d512c40a85206c2296b1f3/experiments), together with their source, tests and build instructions. They are not installation components. These findings do not prove every possible Lumetri API route is impossible.

Panel selection readback is independent of reference-follow mode. It polls the selected clip every 1.2 seconds, verifies stable native IDs/intensity and checksum-verified assets, and restores labels/slider without writing host parameters. Imported filenames alone are not proof of a saved LUT. When the original cube is unavailable, the native asset supports previews and intensity; the optional manual Lumetri path is disabled.
