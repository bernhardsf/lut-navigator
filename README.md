<p align="center"><img src="assets/lut-navigator.svg" width="128" height="128" alt="LUT Navigator logo"></p>

# LUT Navigator

An Adobe Premiere Pro UXP extension for comparing `.cube` LUTs on the current sequence frame.

- Browse multiple folders and their subfolders with search, favorites, recents and tags.
- Choose one Technical LUT and one Creative LUT; use the first **No LUT / Original** tile to clear the active stage.
- Lock the reference frame, hold to compare the original, and render visible previews or the whole collection.
- Compact panel with English, Japanese, Spanish and German interfaces.

**Development build · v0.3.1:** folder/file access is remembered across reloads. Details contains rescan/remove controls and clean reference PNG import. Creative intensity works in previews; captures include existing effects.

The optional [macOS Lumetri helper](experiments/lumetri-ui-helper/README.md) now targets English Premiere 26 / Beta 27, installed Technical/Creative LUTs and one existing Lumetri effect. Native intensity updates are guarded and reject keyframed values. Regular Premiere 26.5.2 passed the fixture checks for application, intensity, save/reopen, restart and export. **The helper is still experimental:** layout changes can leave stale accessibility positions. Open the required Lumetri section yourself; inspect failures before retrying. Disconnected use remains preview-only with native Browse instructions. See [release status and measured results](docs/RELEASE_STATUS.md).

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
