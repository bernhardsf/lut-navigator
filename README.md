# LUT Navigator

An Adobe Premiere Pro UXP extension for browsing LUTs on the current frame. The existing customized LUT Browser panel is the visual reference: compact controls, a scrollable preview grid and a footer size slider. This is an independent implementation, not a standalone web product.

## Build the Premiere extension

Requires Node.js 22+ and Python 3 for packaging. Run `npm ci`, then `npm run package` to create `builds/LUT-Navigator-0.1.0-dev.ccx`. On macOS with Creative Cloud installed, `npm run install:local` installs it through Adobe’s installer. Open **Window → UXP Plugins → LUT Navigator (Development)** in Premiere. Use a disposable test project. This development plugin has a separate ID and does not replace the old extension.

For edits while Premiere stays open, run `npm run reload:local`. This packages, removes and reinstalls only the development plugin, and preserves other local plugin registrations with a backup under `.local/`. Re-import your LUTs after a reload. Alternatively, with UXP Developer Tool already configured, add `dist/manifest.json`, use **Load & Watch**, and run `npm run dev:uxp`.

The native build includes active-sequence discovery, PNG frame capture, folder/file import, LUT preview cards, follow/lock, original hold, search, favorites, tags and a native Lumetri Browse guide. It does not add or change effects automatically. Captured frames include existing sequence effects, so previews can double-apply a transform already on the timeline.

**Validation status (2026-11-06):** 11 core/adapter/translation tests and 9 browser/simulated-host tests pass. Installed and smoke-tested in Premiere Pro Beta 27.1 on macOS: no-sequence state, live sequence capture, file import, visible transformed cards, favorites filtering, size controls, lock toggle and Creative Look guide/path verified. Native language popup selection, full keyboard flow and Basic Correction Browse confirmation still need hands-on validation. See docs/TEST_REPORT.md. Native library persistence, performance on large collections and color matching remain in progress. An English/Japanese/Spanish/German dropdown remembers the UI language; user LUT names, tags and paths remain unchanged. The header links to bernhardsf/lut-navigator, the intended new project URL; it will become available after publication.

## Test without restarting Premiere

`npm run dev` opens the same panel layout at http://127.0.0.1:4173 with a sample frame and browser-only image tools. This is a development harness, not the deliverable. `npm run reload:local` is the tested macOS real-host loop; UDT Load & Watch is an alternative when configured.

- `npm test`: core, PNG transport and host-adapter tests.
- `npm run test:browser`: builds the extension, then checks browser interaction and the native bundle with **simulated** Adobe APIs in Chrome.
- `npm run check`: syntax checks.

3D .cube sizes 2–65 only; no 1D/shaper LUTs yet. The browser uses worker rendering and content-hash metadata; the initial native adapter uses per-card yielding and path-based metadata. Both require re-import after reload. Project-used LUT export is an investigation, not an implemented feature.

See [plan](docs/PLAN.md), [visual reference](docs/DESIGN_REFERENCE.md), [provenance](docs/PROVENANCE.md), and [contributor guide](CONTRIBUTING.md).

## Shared compact panel

The browser harness and Premiere extension share src/panel-layout.js and the compact-panel styles: filters beside Search, a Technical/Creative toggle with separate selections, selected-card highlighting, translucent name overlays, and footer sizing controls with a divider. The project link sits left of the language picker. Details contains tags and the role-specific native Lumetri Browse instructions. Selecting or clearing a card changes the preview only.

The compact UXP build was installed and its header, controls, empty state and reference lock inspected in Premiere Beta on 2026-11-06. Native file-picker automation was interrupted during this pass, so the updated card/role flow is covered by the simulated-host test and still needs a complete native smoke pass. Earlier native capture/import validation above predates this compact UI update.

## Preview rendering

The browser and Premiere footers include **Render all previews** (off by default, preference remembered). Off renders cards when they enter the grid viewport. On queues the current filtered grid, visible cards first, then offscreen cards. The browser uses a worker; Premiere renders one card per cooperative batch. Newly visible cards move ahead of pending background work. Changing the frame, stage or filter cancels obsolete queued work; switching the option off removes pending offscreen work. One in-flight worker job may finish. Pre-rendering trades more CPU work for less waiting when scrolling; lock the reference for a stable comparison. The native option uses a Spectrum checkbox and the same footer divider. Native batches are canceled when the frame, stage or filter changes; switching the option pauses/resumes pending offscreen work without clearing completed previews. Native thumbnails reserve their image height before rendering so visibility calculations remain stable.
