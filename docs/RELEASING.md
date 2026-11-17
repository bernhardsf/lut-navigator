# 🚀 Releasing

Run from the personal `bernhardsf/lut-navigator` checkout on Apple silicon macOS. No agent is required.

## 🔧 Setup

Install Node 22+, Python 3, GitHub CLI, Google Chrome and Xcode Command Line Tools. Authenticate `gh` as **bernhardsf**; the script scopes authentication without switching the global account.

Download Adobe's After Effects and Premiere C++ SDKs separately. Add ignored `.local/release-config.json`:

```json
{
  "aeSdk": "/path/to/AfterEffectsSDK",
  "premiereSdk": "/path/to/Premiere Pro C++ SDK"
}
```

Both roots must contain `Examples/Headers`. Alternatively use `AE_SDK_PATH` and `PREMIERE_SDK_PATH`.

## 📦 Build and publish

1. Bump SemVer with `npm version patch --no-git-tag-version` (or `minor`), update version references and commit on `main`. Author and committer: `Bernhard Schmidt <1858271+bernhardsf@users.noreply.github.com>`.
2. From a clean checkout, run:

   ```sh
   npm run release:mac -- --dry-run
   ```

3. Review `builds/` and `.local/releases/v<version>.md`, then run:

   ```sh
   npm run release:mac -- --publish
   ```

Add `--notes path/to/notes.md` to supply custom notes; keep them committed or under `.local/`. Default notes summarize commits since the previous regular release.

`package.json` drives the displayed version, manifest, diagnostics and CCX name. Use patch for fixes; minor for features and incompatible 0.x changes. Version 1.0.0 will mark the first stable release. Never reuse a published version; the current development plug-in ID stays unchanged.

## ✅ What the script does

Checks account, private destination, commit identity and versions; installs locked dependencies; runs core, browser, native and installer tests; rebuilds the effect, CCX, ZIP and DMG; verifies payloads, signatures and checksums.

Publish mode pushes `main`, creates a draft, uploads/downloads and verifies every asset, then publishes the release. Existing tags/releases are rejected. Failed upload verification leaves the draft unpublished for inspection.

Dry-run builds locally and reads GitHub without publishing or installing. Live Premiere and fresh-Mac tests remain separate. Artifacts are ad-hoc signed and **unnotarized**; Windows/Intel builds are not included. Repository visibility is unchanged.
