# Development workflow

The deliverable is a Premiere Pro UXP panel. The browser prototype uses the same layout, styles, translations and core LUT logic, with synthetic demo images and LUTs for fast testing.

## Local setup

Use Node 22 (`nvm use`) and run `npm ci`. `npm run dev` serves the prototype at http://127.0.0.1:4173 and reloads when source or asset files change. Routine UI and color-core work does not require Premiere.

Run `npm test`, `npm run test:browser` and `npm run check`. Browser tests use installed Google Chrome. The simulated-host tests execute the bundled native entrypoint against Adobe API mocks; they do not establish UXP compatibility or color accuracy.

## Native extension

`npm run package` builds `dist/` and creates a development CCX in `builds/`. Python 3 is required for packaging. On macOS with Creative Cloud installed, `npm run install:local` invokes Adobe’s installer. `npm run reload:local` removes and reinstalls only this development extension while Premiere remains open. Other plugin registrations are preserved. Reload now backs up and restores this panel’s preferences and persistent folder tokens in `.local/`; Adobe’s uninstall otherwise clears them. A normal install may leave the old runtime loaded until a forced reload or Premiere restart.

For UXP Developer Tool, load `dist/manifest.json` and run `npm run dev:uxp` to rebuild on source changes. Use a disposable project for host validation. Confirm the visible version after reloading. Saved folders and preferences are restored; inaccessible locations can be re-added if Adobe invalidates their access tokens.

## Preview behavior

Each stage has one selected LUT. Technical conversion precedes the Creative look. Each grid card substitutes its LUT into the active stage, keeping the other stage fixed. Clicking a card or clearing that stage changes its highlight and details without replacing thumbnails or restarting their queue. Switching stages can change the preview pipeline and legitimately redraw the grid.

The first **No LUT / Original** tile bypasses the active stage. The other stage stays selected; with neither selected, it shows the captured reference. The tile stays first through search and filters and is excluded from LUT counts and favorites.

**Render all previews** is off by default and remembered. Visible cards always take priority. The browser uses a worker; native rendering yields between cards. Offscreen rendering trades CPU work for less waiting when scrolling. Lock the reference frame for stable comparisons. Captured frames include existing sequence effects, which can cause a transform to appear twice if it is also previewed here.

## Current limits

3D `.cube` sizes 2–65 only; no 1D/shaper LUTs. Native previews are not yet validated as a color-accurate match to Lumetri. Rescan folders after editing LUT files. Parsed-LUT disk caching and nearby-row preloading are implemented; grid virtualization, project-used LUT export, and a broader host/platform test matrix remain planned.

## Prototype Creative intensity

The browser prototype adds a 0–100% slider over the selected Creative card. It blends that LUT's output with the image entering the Creative stage, after any Technical conversion. Each LUT remembers its prototype strength with its local metadata. Adjusting it updates only the chosen thumbnail and the reference preview, keeping the rest of the grid and queue intact. Technical cards and the No LUT tile have no intensity slider.

This is a preview design experiment, not a validated match to Lumetri's intensity calculation. It is not yet exposed in the native extension and never changes timeline effects. The hold-original control uses the same Spectrum V1 Switch icon in both hosts.

## Guided macOS installer

`npm run package` builds the CCX. With the native binary already built, run `node scripts/package-installer-mac.mjs` to build an AppKit installer in an Apple silicon DMG, then `node scripts/test-installer-mac.mjs`. The shell flow uses Adobe UPIA as the current user, stages the native effect, verifies registration, retains unrelated registrations and backs up the previous effect. It never uninstalls the panel or deletes the project asset library.

The installer tests use disposable homes and a simulated Adobe executable for fresh/repeat install, failure, missing-registration, running-host and corrupted-payload cases. On November 16, 2026 the real AppKit Install button completed a same-version installation on the build Mac with Premiere closed. The installed v0.5.2 panel was retained and the native effect replaced/backed up successfully. A genuinely fresh second-Mac install and downloaded-file Gatekeeper behavior remain unverified. No Developer ID identity is configured; the build is ad-hoc signed and unnotarized.

## Release automation

Run `npm run release:mac -- --dry-run` to rebuild and validate all macOS artifacts without publishing. Use `--publish` for a new version after reviewing the results. See [RELEASING.md](RELEASING.md) for SDK setup, release notes, account checks and publication behavior.
