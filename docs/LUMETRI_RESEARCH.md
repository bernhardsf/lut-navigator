# Automatic Lumetri LUT application: research

Updated: 2026-11-08. Includes local SDK-helper and actual UI-dropdown validation on Premiere Beta 27.1.0. This is not a shipped application feature.

## Decision

The native control-surface menu route failed its rendered-output test on Premiere Beta 27.1.0. Do not integrate it as Apply. The actual Creative Look UI dropdown passed a separate installed-LUT pixel and persistence test on November 8. Prioritize a bounded UI-helper prototype; no route is validated as a product workflow yet. Preserving a configured component and automating native Browse remain alternatives. An independent rendering effect remains a separate option.

There is no verified arbitrary-file-to-Lumetri setter in our application. That is narrower than saying automatic Lumetri application is impossible. Adding the Lumetri effect, assigning a LUT to it, and preserving that LUT through export/save/reopen are separate capabilities.

## Evidence and confidence

| Route | Evidence | Assessment for LUT Navigator |
| --- | --- | --- |
| UXP effect creation and numeric parameters | Official factory, component-chain and parameter APIs | Available building blocks; not proof of LUT loading |
| Direct path or menu-index setter | Historical success claims conflict with newer rendered-frame failures | Low confidence; do not expose as Apply |
| Native Lumetri control-surface helper | Official 27.0 SDK compiled; local menu writes and pixel comparisons tested on Beta 27.1.0 | Creative menu labels changed, but the grade did not load or clear; failed before and after reopening |
| Copy a configured Lumetri component | UXP append/insert accepts Component objects | Small experiment worth doing; documentation does not promise cloning or preservation of embedded LUT assets |
| Lumetri presets | Excalibur reports fixes and also later version-specific failures | Possible in some configurations; not a dependable generic solution yet |
| Actual installed Creative Look UI dropdown | Two installed LUTs changed rendered pixels; replacement, None reset, project reopen and full restart passed locally | Working interactive proof; packaged automation and broader acceptance remain unverified |
| Automate native Browse | Adobe documents the UI workflow; existing automation project uses it | Plausible macOS fallback, requires a helper and UI-state validation |
| Source-media Input LUT ID | Official media/footage APIs | Different stage and scope; no discovered arbitrary-file registration API |
| Independent rendering effect | Separate Adobe effect SDK architecture | Fallback if native Lumetri routes fail; not required by the research so far |

## Local test result — 2026-11-07

An independently authored arm64 ControlSurface probe loaded successfully and exposed
16 menus and 66 parameters. Two original 17³ `.cube` fixtures (inversion and red/blue
swap) were installed in the user Creative LUT folder and appeared in the native menu.
Both changed the image when loaded through native Browse.

`ChangeMenuValue` returned status 0 and selected the correct fixture labels in the
intended clip's Lumetri effect. On a fresh effect, both exported frames remained
pixel-identical to the ungraded baseline. With a manually loaded inversion already
present, stepping to the swap LUT or resetting the menu retained the inversion's
pixels. Explicit `SetMode(Creative)` returned status 0 / mode 2 but did not fix it.

The manually loaded inversion survived a full Premiere restart unchanged. A fresh
effect with the helper-selected swap LUT was saved and reopened after another full
restart: its ready-media capture was still pixel-identical to the baseline, not the
manual swap control. One initial reopening capture showed Media pending and was
excluded; the replacement was inspected after media became ready. The manual swap
control differed from the baseline by mean **59.9167**, maximum **223** (8-bit RGB);
the automatic and reopened outputs differed from that control by the same amounts.

The native project-path suite was present but returned an empty path in this
callback context. Test commands instead required a short-lived attestation from a
UXP panel checking the exact disposable project, sequence, source and selection.
That is a bounded experiment, not production-grade target selection. The installed
probe was restored to read-only afterward; product code is unchanged.

This disproves this tested Creative menu workflow on this host. It does **not**
prove every native route, Basic Input LUT, another Premiere version or a configured
component transfer fails. Intensity, undo/redo, multiple clips, full video export
and helper-free rendering were not acceptance-tested after this initial failure.
See [reproduction and limits](../experiments/lumetri-helper/README.md).

## Installed-LUT UI test — 2026-11-08

**Passed the bounded Creative Look test.** This used the actual dropdown in Effect
Controls → Lumetri Color → Creative → Look, driven with computer-use mouse/keyboard
input. It did not use `ChangeMenuValue` or a direct parameter setter. The installed
ControlSurface probe remained read-only. Host: Premiere Beta 27.1.0, macOS 15.7.5,
Apple Silicon; disposable RGB project, Direct Rec. 709 (SDR), one Lumetri effect,
384×256 frame-zero PNG exports, 8-bit RGB comparisons excluding alpha.

Two existing user-installed Creative LUTs, Black 01 and Black 02, were selected.
Their files were not copied into this repository. No new LUTs were installed.

| Comparison | Mean absolute RGB difference | Maximum |
| --- | ---: | ---: |
| Black 01 vs ungraded baseline | 39.3775 | 188 |
| Black 02 vs ungraded baseline | 39.7726 | 190 |
| Black 02 vs Black 01 | 3.5324 | 17 |
| Black 02 after project save/close/open vs before | 0 | 0 |
| Selecting None vs ungraded baseline | 0 | 0 |
| Black 02 selected from None vs Black 01 → Black 02 replacement | 0 | 0 |
| Black 02 after full Premiere quit/relaunch vs before | 0 | 0 |

The clean-selection comparison confirms that the two tested looks replaced each
other rather than accumulating. The restart result confirms persisted rendering,
not just a retained label. Captures and numeric evidence remain ignored under
`.local/lumetri-helper/` (`ui-menu-*.png`, `validation-ui-menu-2026-11-08.json`).

This establishes that actual UI selection of installed Creative LUTs can load and
persist the grade on this host. Restricting the library to installed files alone
still does not fix the failed SDK setter. No independent Browse reference for these
two commercial LUTs was captured in this pass; the checks compare the host's own
baseline, replacement, reset and reopened renders.

Automation was fragile: accessibility actions failed on visible custom controls,
some short clicks did nothing, and popup state/focus affected keyboard navigation.
Successful selections used observed coordinates, longer mouse presses and keyboard
navigation within the same interaction. The menu's current-look slot also changed
the starting selection. These are prototype observations, not a production recipe.
Codex computer-use tooling cannot be a shipped runtime dependency.

Next: implement and validate a bounded macOS UI helper with reliable clip/effect
identity, menu discovery, cancellation and explicit failure reporting. Basic Input
LUT, both stages together, intensity, undo/redo, unrelated-grade preservation,
multiple clips/effects, full video export, helper-absent rendering, other locales,
Windows and stable Premiere remain untested. The extension still previews only;
no Apply feature or library restriction was added by this experiment.

## 1. Current public UXP surface

Inspected the published `@adobe/premierepro` package version **27.0.0**, its complete TypeScript declarations, and Adobe's current online documentation/changelog. These declarations are not proof of the installed 27.1 Beta runtime's full capabilities.

`VideoFilterFactory.createComponent(matchName)` creates an effect. `VideoComponentChain` can append, insert and remove components. `ComponentParam` exposes typed keyframes and value actions. None of the inspected signatures supplies a dedicated Lumetri LUT-file loader or effect-preset importer. An export/sequence preset API is not an effect-preset API. [Adobe types](https://github.com/adobe/premierepro-types/blob/main/src/premierepro.d.ts), [factory](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/videofilterfactory), [parameters](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/componentparam), [changelog](https://developer.adobe.com/premiere-pro/uxp/changelog/).

An Adobe community response from May 2026 points LUT developers to generic effect and parameter manipulation, without supplying a file-loading method. This is evidence of the gap, not proof that every native or undocumented route is impossible. [Adobe response](https://community.adobe.com/questions-729/how-to-apply-an-input-lut-to-a-clip-using-uxp-1560260).

## 2. Why the older scripting recipes are not enough

A March 2022 developer report describes setting a hidden Lumetri parameter to a path and changing an Input LUT index. That is a real historical lead, but hardcoded indices and host versions matter. [Original report](https://community.adobe.com/questions-729/with-extendscript-how-to-set-the-input-file-or-look-in-lumetri-with-a-external-blob-1388974).

The author of `premiere-cli` reports a July 2026 test on Premiere 26.3.0/macOS where index writes read back correctly but four exported frames were identical. Their findings file also retains an older, contradictory paragraph claiming index selection works. Prefer the explicit pixel test over the value-readback claim; this remains someone else's version-specific experiment. [Test findings](https://github.com/stefanwebb/premiere-cli/blob/main/docs/BUILD_FINDINGS.md).

`PremiereProMCP` also records the inability to load a LUT path through UXP on its tested 26.x workflow. Its source still contains a best-effort setter and an inaccurate comment placing Input LUT in Creative. The presence of an `applyLut` function is not evidence that application works. [Release notes](https://github.com/CaYatur/PremiereProMCP/releases), [implementation](https://github.com/CaYatur/PremiereProMCP/blob/main/plugin/src/handlers/color.js).

Conclusion: switching the entire panel from UXP to CEP would not, by itself, solve this. Neither menu readback nor a successful setter return is an acceptance test.

## 3. Native helper controlling real Lumetri

This is distinct from writing a new image-processing effect. A helper would ask Premiere to change Lumetri's own controls; Premiere would continue rendering the grade.

The `premiere-xpress` integration repository describes `ControlSurfaceHostLumetriSuite`, with menu discovery/readback and `ChangeMenuValue`, plus numeric parameter controls. Its documented menu operation advances by a relative number of entries; it is not an arbitrary-file loader. The official 27.0 SDK headers now confirm these signatures; the local runtime test above failed to load the grade. [Integration's interface description](https://github.com/alexlinde/premiere-xpress/blob/main/CONTROL_SURFACE.md).

Separately, Loupedeck's own Premiere manual documents controls for cycling Input LUTs and Creative Looks. That establishes a historical product capability, not that Loupedeck uses this particular suite or that all custom LUTs work in current Premiere. [Loupedeck manual](https://support.loupedeck.com/hubfs/User_Guide_Loupedeck%2B%20for%20Premiere%20Pro_LD4.2c6eb.pdf?hsLang=en).

Experiment completed for Creative selection, replacement/reset and save/reopen; see the failed pixel test above. Broader acceptance testing is deferred until a route actually loads LUT data.

Open issues: custom-file discovery, duplicate display names, selection of the intended Lumetri instance, large-list navigation, menu changes between versions, installation/configuration, and communications with the UXP panel. A hybrid UXP addon can run native code, but does not automatically grant access to every Premiere SDK suite. [Adobe hybrid documentation](https://developer.adobe.com/premiere-pro/uxp/plugins/hybrid-plugins/).

If LUTs must be registered in Premiere's standard folders, that adds setup and potentially a restart; it does not immediately cover arbitrary imported folders. Use Adobe's supported locations, not modifications inside Premiere's application bundle. [Adobe LUT installation](https://helpx.adobe.com/premiere/desktop/correct-color/add-color-effects/install-custom-look-up-table-files.html).

## 4. Presets and configured components

Excalibur's historical changelog reports a fix for LUTs in Lumetri presets in version 1.2.8, dated February 2025. A later developer forum thread reports failure in version 1.2.9 on Premiere 25.2.3/Windows; the developer could reproduce success on an older host but did not resolve the newer case there. This makes presets a credible but inconsistent lead. [Changelog](https://manuscript.knightsoftheeditingtable.com/extensions/excalibur/change-log), [later failure discussion](https://forum.knightsoftheeditingtable.com/d/650-excalibur-not-applying-luts-from-presets).

Generating or parsing `.prfpset` files does not automatically solve importing, applying, or preserving embedded LUT assets. Replaying only exposed parameters can lose opaque effect data. Avoid assuming a third-party preset command is equivalent to Premiere's native preset application.

A smaller UXP experiment is to configure a donor Lumetri instance through native Browse, then pass that Component to another clip's `createAppendComponentAction`. The documented argument accepts Component, but does not specify whether an attached component is cloned, moved, rejected, or copied with its full asset state. Verify donor preservation as well as recipient rendering. [Component-chain API](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/videocomponentchain).

Even successful copying solves reuse of previously prepared LUTs; it does not automatically load a newly discovered arbitrary file. A template library would need an explicit preparation/import process and separate Technical/Creative behavior.

## 5. Native Browse automation

A helper could verify the intended clip/effect, open the appropriate native Browse dialog, choose the exact file, and confirm completion. This preserves Lumetri as the rendering effect. Adobe documents both native LUT selection and loading an external file through Browse. [Adobe workflow](https://helpx.adobe.com/premiere/desktop/correct-color/add-color-effects/add-look-up-tables.html).

The `gradekit` author describes a companion that performs this via screen automation. It is evidence of a proposed/implemented UI workflow, not a packaged library we have validated for this extension. [Author's README](https://github.com/Joona-t/gradekit).

For a distributable app, Codex computer-use tools cannot be a runtime dependency. A macOS helper would need suitable accessibility access and robust UI discovery; Windows needs its own implementation. Apple notes that applications may not implement every accessibility operation. UXP's external-launch APIs also involve manifest permissions and consent, so we cannot promise a seamless helper launch on every click. [Apple accessibility API](https://developer.apple.com/documentation/applicationservices/axuielement_h), [Adobe external processes](https://developer.adobe.com/uxp/guides/how-to/recipes/external-process/).

Prefer accessible elements and observed dialog state over fixed coordinates. If the target or dialog cannot be confirmed, stop before making a change. Test cancellation, focus changes, multiple monitors and English/German/Japanese/Spanish Premiere UI separately from our panel language.

## 6. Other APIs that should not be confused with this feature

`ClipProjectItem.createSetInputLUTIDAction` and footage interpretation's LUT-ID setter operate on source-media interpretation and take an ID. They do not take an arbitrary `.cube` path and do not represent Lumetri Creative Look. Changing source interpretation can affect multiple uses of the media, unlike changing one timeline clip's effect. No suitable file-to-ID registration API was found in the inspected public types. [ClipProjectItem](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/clipprojectitem), [FootageInterpretation](https://developer.adobe.com/premiere-pro/uxp/ppro-reference/classes/footageinterpretation).

Pre-rendering graded replacement media is technically a different workflow, but would sacrifice the requested editable Lumetri workflow. Editing saved project XML or undocumented blobs is not recommended as the production application path.

## 7. Audit of our previous local experiment

Reviewed the existing scratch scripts and exported PNGs; did not run a new live Premiere mutation during this research pass.

- The file named `before.png` displays **Media pending**. It is not a valid baseline for judging LUT output. This weakens the earlier experiment and must be corrected in the next test.
- `pair34.png` visibly differs from `reopenedPair.png`: maximum decoded channel difference 148; mean absolute difference approximately 34.31 across RGBA channels at 320×180.
- `reopenedPair.png` is pixel-identical to `param7.png` and `param35.png` from the earlier probe.
- These artifacts show non-equivalent captured states after reopening. They do not establish that the selected filename was rendered correctly before saving, nor prove that every Lumetri API route fails.

Do not use these old assets as a complete acceptance suite or publish personal reference imagery with the research.

## 8. Next experiments and stopping criteria

1. **Native control-surface menu selection:** verify current Adobe headers; use a minimal helper and one installed synthetic LUT. Test Input and Creative independently. If the relevant menu is not exposed or rendered output does not match Browse, record the exact limitation.
2. **Configured-component transfer:** native Browse loads the synthetic LUT onto a donor; append to a second clip. Check source unchanged, destination changed, both effects independent, and reopen retains the result.
3. **Preset pathway:** only continue beyond a small probe if a current-host example preserves the embedded LUT. A historical vendor fix is insufficient.
4. **UI helper fallback:** prove the exact-file Browse flow on macOS, including cancellation and wrong-target prevention. Separate a successful interactive demo from unattended repeatability.

Use a disposable project with synthetic ready-to-render color patches, an identity LUT and two unmistakably different LUTs. Save a stable ungraded baseline and a native-Browse reference for each LUT. Reject pending/offline/error frames. Compare decoded pixels against the corresponding native reference, not the browser preview renderer.

For every candidate, require: A → B replacement without stacking; clear only the intended slot; preserve unrelated grades; Technical + Creative together; Creative intensity; undo/redo; short video export; project close/reopen; Premiere restart; and rendering with our panel/helper unloaded. Test both current stable Premiere and the installed Beta before broad compatibility claims. Record exact host build, UXP version, OS, color-management configuration and effect counts.

Release decision: retain native Lumetri if one approach passes these tests with acceptable setup and reliability. Otherwise evaluate an independently implemented rendering effect with explicit project portability requirements. Product code and repository visibility remain unchanged. Live mutations were confined to the disposable RGB test project.


## Guarded UI helper — 2026-11-08

Implemented a fresh Swift macOS helper and UXP file bridge; no vendor code, SDK headers or LUT pack files were added. The panel exposes opt-in connection in Details, freezes its reference while connected, and sends Creative selection/None requests. The helper selects the real accessible dropdown; it does not use `ChangeMenuValue`.

Live environment: macOS 15.7.5 arm64, Premiere Pro Beta 27.1.0, English UI, the disposable 384×256 RGB fixture with Direct Rec.709 and one Lumetri effect. Two already-installed Creative files (Black 01 and Black 02) were used without copying them into the repository.

| Test through actual UXP adapter and helper | Result |
| --- | --- |
| Select Black 01 | Exact native UI reference; max/mean RGB difference 0 |
| Replace with Black 02 | Exact second reference; no added effect |
| Clear Creative to None | Exact original baseline |
| Save, close and reopen project after helper selected Black 02 | Exact second reference |
| Request same displayed name with a non-installed file path | Rejected before UI mutation; exact previous frame |
| Clear using final rebuilt helper | Exact original baseline |

Successful selections took roughly 1.3–2.1 seconds in this layout. This is a small development sample, not a reliability or large-library benchmark. Native control discovery was narrowed to Effect Controls after broad accessibility scans caused intermittent timeouts. Premiere's popup AX selected value marks the committed entry, not the moving keyboard highlight; ordinary LUT selection therefore clicks the exact accessible row. None uses the verified adjacent current-Look/None slots.

Seven new adapter tests cover identity changes, cancellation, expired health, wrong responses, concurrent requests, timeout and error propagation. A bundled native-entrypoint browser test covers connect, thumbnail selection, unchanged preview nodes/pixels, reset, Technical preview-only behavior, cancellation and disconnect against simulated Adobe/helper APIs. Current automated totals: 21 unit tests and 17 browser tests passing; Swift compilation and extension packaging/reinstallation pass.

**Not yet verified:** physical thumbnail clicks in the installed floating panel (the automation surface exposed only the main project window); independently launched helper Accessibility onboarding; new-helper full Premiere restart; large/offscreen lists; unrelated grade preservation beyond this fixture; UI focus/cancel races in a live session; undo/redo, video export, multiple monitors, stable Premiere, other host languages, Technical LUT and intensity. The earlier manual-UI test passed a full Premiere restart, but that does not substitute for testing this helper's lifecycle.

Result: a working, narrowly validated native application route and opt-in panel integration, **not a production-ready universal Lumetri API**. The helper's normal acknowledgment is dropdown readback; frame comparison was performed separately for the acceptance tests. Setup and guards are documented in the [helper README](../experiments/lumetri-ui-helper/README.md).


## Configured component copy — 2026-11-10

Copying an existing, genuinely graded Lumetri Component through UXP append preserves rendered pixels and survives save/reopen in regular Premiere 26.5.2. It still requires a configured donor for each LUT and does not prove first-time LUT loading without UI. See [the experiment and independent-effect validation](NATIVE_COLOR_VALIDATION.md).
