# Experimental Lumetri UI helper

Independent macOS helper that selects an **installed Technical or Creative LUT** through Premiere's actual Lumetri dropdown. Premiere renders the effect; this does not add a custom color effect or use the failed SDK menu setter.

## 0.3.0 changes and validation boundary

Protocol 2 recognizes regular Premiere 26 (`com.adobe.PremierePro.26`) and Beta 27, binds each command to its advertised process, and adds Technical routing. The panel can set numeric Creative intensity after a confirmed Creative selection; it refuses keyframed values. These additions compile and pass simulated tests but have **not passed live regular-Premiere verification**. Premiere is currently blocked in its startup recovery dialog. See [release status](../../docs/RELEASE_STATUS.md).

From the repo, run `npm run helper:check` for a read-only host/Accessibility preflight, `npm run helper:start` to build/run, or `npm run package:helper` for a versioned development ZIP. Control-C stops the foreground process. A menu-bar **LUT** item provides Show connection folder, Accessibility settings and Quit; it never grants permission itself. The default bridge is `~/Library/Application Support/LUT Navigator/bridge`. Connect to that folder from panel Details. Explicit `--serve` overrides still work.

The ZIP is ad-hoc signed, not notarized. Finder launch and first-run onboarding need validation; a production installer is not claimed. No permissions are granted automatically. The helper executable and panel must both use protocol 2.

## Historically tested scope

Tested on macOS 15.7.5 arm64, **Premiere Pro Beta 27.1.0 with English host UI**, one selected timeline video clip, Motion + Opacity + exactly one existing Lumetri effect. Show that clip in Effect Controls with Lumetri expanded. Keep its controls visible and unobstructed. The helper can collapse Basic and expand Creative, but cannot create the effect.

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

1. In a **disposable saved project**, select one clip with one native Lumetri effect. Show its timeline Effect Controls.
2. With Creative Look set to None, capture an ungraded reference in LUT Navigator and import the installed Creative LUT folder. Captures include existing effects; this helper does not improve preview color matching.
3. Open **Details → Connect Lumetri helper**. In the folder picker, choose the repository's `.local/lumetri-ui/bridge` directory (Cmd-Shift-G can enter the full path).
4. The panel locks its reference frame. Thumbnail clicks request the active stage’s native LUT selection; **No LUT / Original** requests None in that slot. Only the requested stage is targeted. The helper brings Premiere forward once; subsequent focus loss stops input.
5. **Disconnect Lumetri helper** returns to preview-only clicks. The reference stays locked until explicitly unlocked. **Cancel LUT selection** stops further input once the lease is revoked; it cannot roll back input already sent.

Normal disconnected behavior and the browser prototype remain preview-only. No connection permission or bridge folder is remembered after reload.

## Guards and protocol

UXP fingerprints the saved project, sequence, selected clip, timeline position, source and component chain. It renews a short lease while that identity is unchanged. The helper validates the project window, active clip's Effect Controls tab, expected Lumetri structure, unique installed filename and popup contents. Mouse coordinates come from current accessibility bounds and hit-testing, never hard-coded screen positions. Keyboard input is limited to the validated None/current-Look popup slots.

Requests expire after 12 seconds, responses carry request IDs, only one request runs at a time, and there is no automatic retry. Old requests are not replayed on helper startup. A lease limits stale input but is not an atomic host transaction: do not interact with the timeline, menu or other apps while selection is underway. The helper verifies the final dropdown value; it does **not** compare rendered pixels on every click.

The local bridge contains project/media paths for identity checks. It is ignored by Git and created with user-only permissions. `--inspect` produces a local accessibility dump that may contain filenames; do not publish it. Product diagnostic copying still excludes these paths.

## Validation

Live UXP adapter → Swift helper → native Lumetri passed A → B replacement, None reset, save/project reopen and invalid-path rejection. Decoded RGB captures exactly matched native UI references (maximum difference 0). The effect count remained one Lumetri. The new helper's full Premiere restart, video export, undo/redo, large-menu and multi-monitor coverage remain pending.

The bundled panel's connect/click/clear/cancel/disconnect wiring and stable thumbnails pass a **simulated-host browser test**. A physical thumbnail click in the installed floating UXP panel has not yet been verified end to end; the live tests invoked the same bridge adapter from the developer test panel. See [research results](../../docs/LUMETRI_RESEARCH.md#guarded-ui-helper--2026-11-08).
