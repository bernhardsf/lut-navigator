<p align="center"><img src="assets/lut-navigator.svg" width="128" height="128" alt="LUT Navigator logo"></p>

# LUT Navigator

An Adobe Premiere Pro UXP extension for comparing `.cube` LUTs on the current sequence frame.

- Browse multiple folders and their subfolders with search, favorites, recents and tags.
- Choose one Technical LUT and one Creative LUT; use the first **No LUT / Original** tile to clear the active stage.
- Lock the reference frame, hold to compare the original, and render visible previews or the whole collection.
- Compact panel with English, Japanese, Spanish and German interfaces.

**Development preview:** by default, selecting a LUT does not change your timeline. Open **Details → Show Lumetri instructions**, then confirm the file in Lumetri’s native Browse dialog. Captures include existing effects; color matching is still being validated. LUT files must be re-imported after reloading the extension.

An opt-in [experimental macOS helper](experiments/lumetri-ui-helper/README.md) connects Creative thumbnail requests to native Lumetri. Live adapter tests passed LUT replacement, clearing and save/reopen with exact rendered matches. It requires installed Creative LUTs, English Premiere Beta 27 and one existing Lumetri effect. Physical clicks in the installed panel and broader compatibility still need validation; see the [test results](docs/LUMETRI_RESEARCH.md#guarded-ui-helper--2026-11-08).

## Build and test

Requires Node.js 22+, Python 3, and Premiere Pro 26+ (tested in macOS Premiere Pro Beta 27.1).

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
