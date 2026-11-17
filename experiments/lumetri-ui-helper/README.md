# 🔬 Experimental Lumetri UI helper

> Historical experiment, superseded by [LUT Navigator Color](../../native/color/README.md). These instructions describe the old experimental workflow, not the current release.

Independent macOS helper that selects an **installed Technical or Creative LUT** through Premiere's actual Lumetri dropdown. Premiere renders the effect; this does not add a custom color effect or use the failed SDK menu setter.

## 0.3.2 validation boundary

Protocol 2 recognizes regular Premiere 26 (`com.adobe.PremierePro.26`) and Beta 27 and binds each command to its advertised process. Regular Premiere 26.5.2 passed installed-panel Creative application, Technical routing, None reset, intensity adapter transactions, save/reopen, restart, undo/redo and short export checks. See [measured results and remaining failures](https://github.com/bernhardsf/lut-navigator/blob/0c685db187c5921258556cfe73c301c882dd94d9/docs/REGULAR_PREMIERE_VALIDATION.md).

**Experimental:** Premiere can report stale accessibility positions after layout/section changes. The helper opens the requested Basic Correction or Creative section and verifies the resulting state. Keep Effect Controls visible and inspect the effect after errors. Both sections may remain open. Reopening the disposable project restored correct positions in testing; this does not make arbitrary layouts reliable. A transient protocol failure and physical slider interaction remain unresolved validation items.

From the repo, run `npm run helper:check` for a read-only host/Accessibility preflight, `npm run helper:start` to build/run, or `npm run package:helper` for a versioned development ZIP. Control-C stops the foreground process. A menu-bar **LUT** item provides Show connection folder, Accessibility settings and Quit; it never grants permission itself. The default bridge is `~/Library/Application Support/LUT Navigator/bridge`. Connect to that folder from panel Details. Explicit `--serve` overrides still work.

The ZIP is ad-hoc signed, not notarized. Finder launch and first-run onboarding need validation; a production installer is not claimed. No permissions are granted automatically. The helper executable and panel must both use protocol 2.

## Historically tested scope

Tested on macOS 15.7.5 arm64, **Premiere Pro Beta 27.1.0 with English host UI**, one selected timeline video clip, Motion + Opacity + exactly one existing Lumetri effect. Show that clip in Effect Controls with Lumetri expanded. Keep its controls visible and unobstructed. The panel now creates a missing Lumetri through an undoable Adobe transaction before asking the helper to select the LUT. Existing effects are reused.

Only uniquely named `.cube` / `.look` files already registered in the requested Premiere menu are eligible. Creative uses these roots; Technical uses the corresponding `LUTs/Technical` directories:

- `~/Library/Application Support/Adobe/Common/LUTs/Creative`
- `/Library/Application Support/Adobe/Common/LUTs/Creative`

The panel currently imports `.cube` previews only. Arbitrary folders, duplicate names, multiple selections/effects, non-English host layouts and Windows are unsupported. Offscreen-menu scrolling is bounded but not yet validated across large collections. A failure requires inspecting Lumetri before retrying; cancellation does not undo a selection that already completed.

## Run locally

Requires Xcode command-line tools and Node 22+. From the repository root:

```sh
node experiments/lumetri-ui-helper/build.mjs
'.local/lumetri-ui/LUT Navigator Helper.app/Contents/MacOS/LUTNavigatorHelper' \
  --serve "$PWD/.local/lumetri-ui/bridge"
```

Keep this process running; Control-C stops it. No administrator installation, launch agent, network listener or Adobe SDK is used. The build is ad-hoc signed, not a notarized release. Accessibility authorization must already be available to the launching process/helper; the helper never changes permission settings or accepts prompts. Independent Finder launch and first-run permission onboarding remain untested.

1. In a **disposable saved project**, select one video clip. Show its timeline Effect Controls. The panel adds native Lumetri when absent; a clip with additional effects or multiple Lumetri instances is rejected.
2. With Creative Look set to None, capture an ungraded reference in LUT Navigator and import the installed Creative LUT folder. Captures include existing effects; this helper does not improve preview color matching.
3. Open **Details → Connect Lumetri helper**. In the folder picker, choose the repository's `.local/lumetri-ui/bridge` directory (Cmd-Shift-G can enter the full path).
4. The panel locks its reference frame. Thumbnail clicks request the active stage’s native LUT selection; **No LUT / Original** requests None in that slot. Only the requested stage is targeted. The helper brings Premiere forward once; subsequent focus loss stops input. After successful selection, a uniquely identified floating LUT Navigator panel is raised again.
5. **Disconnect Lumetri helper** returns to preview-only clicks. The reference stays locked until explicitly unlocked. **Cancel LUT selection** stops further input once the lease is revoked; it cannot roll back input already sent.

Normal disconnected behavior and the browser prototype remain preview-only. No connection permission or bridge folder is remembered after reload. Connect the helper again before applying. If an error occurs after creating Lumetri, the panel explicitly reports the added effect; it remains available for inspection or Undo.

## Guards and protocol

UXP fingerprints the saved project, sequence, selected clip, timeline position, source and component chain. It renews a short lease while that identity is unchanged. The helper validates the project window, active clip's Effect Controls tab, expected Lumetri structure, unique installed filename and popup contents. Mouse coordinates come from current accessibility bounds and hit-testing, never hard-coded screen positions. Keyboard input is limited to the validated None/current-Look popup slots.

Requests expire after 12 seconds, responses carry request IDs, only one request runs at a time, and there is no automatic retry. Old requests are not replayed on helper startup. A lease limits stale input but is not an atomic host transaction: do not interact with the timeline, menu or other apps while selection is underway. The helper verifies the final dropdown value; it does **not** compare rendered pixels on every click.

The local bridge contains project/media paths for identity checks. It is ignored by Git and created with user-only permissions. `--inspect` produces a local accessibility dump that may contain filenames; do not publish it. Product diagnostic copying still excludes these paths.

## Validation

See the [regular-Premiere report](https://github.com/bernhardsf/lut-navigator/blob/0c685db187c5921258556cfe73c301c882dd94d9/docs/REGULAR_PREMIERE_VALIDATION.md) for historical evidence and failures in the 0.3.x workflow. Earlier Beta results are historical evidence only. Successful dropdown readback is not a per-click pixel validation; the test suite separately compared rendered frames and saved projects.
