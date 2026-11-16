# macOS release command

Run from the personal `bernhardsf/lut-navigator` checkout on Apple silicon macOS. Source changes, release notes and a version bump are prepared and committed before releasing. No agent is required to run this workflow.

## One-time setup

Install Node.js 22+, Python 3, GitHub CLI, Google Chrome (browser tests), and Xcode Command Line Tools. Authenticate `gh` as **bernhardsf**; the script scopes its token to its own operations and never switches the global account.

Obtain the Adobe After Effects and Premiere C++ SDKs separately. Create ignored `.local/release-config.json`:

```json
{
  "aeSdk": "/path/to/AfterEffectsSDK",
  "premiereSdk": "/path/to/Premiere Pro C++ SDK"
}
```

Each path must contain `Examples/Headers`. Alternatively set `AE_SDK_PATH` and `PREMIERE_SDK_PATH` in your shell. SDKs, tokens and this local configuration are never included in packages. This Mac is already configured.

## Prepare and publish

1. Finish and commit changes on `main`. Bump numeric SemVer with `npm version patch --no-git-tag-version` (or `minor`), update the README/install guide version references, and commit those files too. The author and committer must both be `Bernhard Schmidt <1858271+bernhardsf@users.noreply.github.com>`.
2. Build and verify without publishing:

   ```sh
   npm run release:mac -- --dry-run
   ```

3. Review `.local/releases/v<version>.md` and the generated files in `builds/`. Publish:

   ```sh
   npm run release:mac -- --publish
   ```

To use edited/custom notes, add `--notes path/to/notes.md` to the command. Store notes under `.local/` or commit them first. Without `--notes`, the script generates notes from commits since the previous regular GitHub release, with installation steps and current distribution limits. Default invocation without flags is also a dry run.

## What runs automatically

- Verify personal checkout, origin, branch, clean source, author/committer, numeric version consistency, scoped authenticated user and private GitHub owner.
- Install locked dependencies with `npm ci`; run core, browser, native kernel/parity and installer fixture checks.
- Rebuild the native effect from source with the configured Adobe SDKs; build the panel, manual ZIP and guided installer DMG.
- Extract/mount packages, verify signatures, payload checksums, panel version and source identity; generate SHA-256 sums and release notes.
- In publish mode only: push tested `main`, create a draft release, upload ZIP/DMG/checksums, download and verify every asset, then publish as the latest regular release and verify its tag/commit.

A dry run performs authenticated read-only GitHub checks and local builds; it never pushes, tags, uploads, installs into Premiere, or creates a release. It can check an already published version. Publishing refuses an existing tag or release (including an unfinished draft); it never force-overwrites one. If upload verification fails, the draft stays unpublished for inspection—do not rerun with a new version just to hide a failure.

Live Premiere testing remains separate. Automated checks do not establish rendered-output, save/reopen or fresh-computer compatibility. This command also does not sign with Developer ID, notarize, change repository visibility, or publish Windows binaries. macOS artifacts remain ad-hoc signed and unnotarized until that distribution work is configured.
