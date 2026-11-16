<p align="center"><img src="assets/lut-navigator.svg" width="128" height="128" alt="LUT Navigator logo"></p>

# LUT Navigator

An Adobe Premiere Pro UXP extension for comparing `.cube` LUTs on the current sequence frame.

- Browse multiple folders and their subfolders with search, favorites, recents and tags.
- Choose one Technical LUT and one Creative LUT; use the first **No LUT / Original** tile to clear the active stage.
- Lock the reference frame and render visible previews with nearby-row preloading, or the whole collection at the displayed thumbnail size.
- Hold for original bypasses both Navigator LUT stages on the selected clip in Premiere; thumbnails stay unchanged.
- Compact panel with English, Japanese, Spanish and German interfaces.

**Release v0.5.2:** select one timeline video clip (linked audio may stay selected) and click a LUT. Our independent **LUT Navigator Color** native effect is added if needed, then updated directly through the API—no dropdown clicks or Accessibility helper. Technical and Creative stages are supported. Creative intensity updates Premiere after a 0.5-second pause while dragging, or immediately on release.

Parsed LUTs are cached locally (up to 256 MiB) to reduce repeat loading; changed files are detected on rescan. The first pass still parses each LUT. This disposable preview cache is separate from the LUT assets required by saved projects.

Tested in regular Premiere 26.5.2 on Apple silicon: actual thumbnail application, rendered frames, stage replacement/reset, intensity, save/reopen and a ProRes export. This is a CPU development build; HDR, wider host support and production performance remain unverified. [Validation and limits](docs/NATIVE_COLOR_VALIDATION.md).

The v0.5.2 linked-audio fix and cache/preloading pass automated tests. The owner reports the updated app is working in their current testing. Broader host validation and measured Premiere performance remain open.

The v0.5.0 comparison and Effect Controls name fields require native effect v0.2.0 and a Premiere restart. Verified in the disposable Premiere 26.5.2 project: both stage names, physical hold/release, exact original/restored frames, and save/reopen persistence.

Install the [native effect](native/color/README.md) as well as the panel. Projects depend on the effect and its LUT asset library; copy both when moving to another computer. No LUT packs are included.

## Install on another Mac

Use the private [v0.5.2 Apple silicon release](https://github.com/bernhardsf/lut-navigator/releases/tag/v0.5.2), which includes the panel and native effect. Choose the guided installer DMG or the manual ZIP; the installer is currently unnotarized. [Installation, project transfer, and clone/pull instructions](docs/SECOND_MAC.md). No Adobe SDKs are needed for the prebuilt download.

## Build and test

Requires Node.js 22+, Python 3, and Premiere Pro 26+. Native fixture testing covers macOS Premiere 26.5.2; other host versions and layouts need validation.

```sh
npm ci
npm run dev           # Browser prototype: http://127.0.0.1:4173
npm test              # Core and adapter tests
npm run test:browser  # UI and simulated-host tests; requires Google Chrome
npm run package       # builds/LUT-Navigator-<version>-dev.ccx
```

On macOS, `npm run install:local` installs the extension through Creative Cloud. Open **Window → UXP Plugins → LUT Navigator (Development)**. Use `npm run reload:local` to rebuild and reload without restarting Premiere.

See [development workflow](docs/DEVELOPMENT.md), [validation notes](docs/TEST_REPORT.md), and [contributing](CONTRIBUTING.md).

## Versions

The panel shows its SemVer beside the title. `package.json` is the source for the panel, diagnostics, manifest and CCX filename. Builds and the dev server synchronize it automatically.

Use `npm version patch --no-git-tag-version` for fixes or `npm version minor --no-git-tag-version` for features, then test and commit the synchronized files. During 0.x development, incompatible changes also increment the minor version. Version 1.0.0 will mark the first stable release. Keep published version numbers immutable; development builds retain the separate development plugin ID.

## License

[GPL-3.0](LICENSE). Independent implementation; see [source provenance and third-party notices](docs/PROVENANCE.md). No LUT packs are included.
