# Install on another Mac

The repository and release downloads are private. Sign in with a GitHub account that has access. Current release: panel **0.5.2**, native effect **0.2.0**.

Requires an **Apple silicon Mac** (M1 or newer), Adobe Creative Cloud, and regular Premiere Pro 26+. Actual host verification used Premiere 26.5.2. This binary does not support Intel Macs. It is an ad-hoc signed, unnotarized development build.

## Guided macOS installer

The v0.5.2 release also has `LUT-Navigator-0.5.2-macOS-arm64-installer.dmg` (added November 16, 2026). Mount the DMG, open **Install LUT Navigator.app**, and click **Install** after saving your work and quitting Premiere. It installs both components for your current Mac account without an administrator password. Creative Cloud must already be installed. If the same panel version is already registered and present, it keeps that installation. The previous native effect is backed up under `~/Library/Application Support/LUT Navigator/Installer Backups/`.

The installer is ad-hoc signed and **not notarized**. Its normal local install flow is tested; first-download Gatekeeper behavior on another Mac is not verified. If macOS blocks it, report the exact message instead of disabling system security. The manual ZIP below remains available. Signing and notarization require a Developer ID certificate, which is not configured on the build Mac.

## Install the release download

No Node.js or Adobe SDK installation is needed for this route.

1. Download `LUT-Navigator-0.5.2-macOS-arm64.zip` from the private [v0.5.2 release](https://github.com/bernhardsf/lut-navigator/releases/tag/v0.5.2) and extract it.
2. Save your work and quit Premiere.
3. Open `LUT-Navigator-0.5.2-dev.ccx` from the extracted folder; let Creative Cloud install the panel.
4. In Terminal, copy the native effect into your user plug-in folder (adjust the first path if you extracted elsewhere):

```sh
cd ~/Downloads/LUT-Navigator-0.5.2-macOS-arm64
mkdir -p "$HOME/Library/Application Support/Adobe/Common/Plug-ins/7.0/MediaCore"
ditto LUTNavigatorColor.plugin "$HOME/Library/Application Support/Adobe/Common/Plug-ins/7.0/MediaCore/LUTNavigatorColor.plugin"
```

If updating an existing install, quit Premiere before installing the CCX: closing the panel alone can leave the previous version loaded. The native effect remains v0.2.0; an existing v0.2.0 installation can be retained.

5. Start Premiere and open **Window → UXP Plugins → LUT Navigator (Development)**. The panel title should show **v0.5.2**.
6. Open a test project, select one video clip (linked audio may stay selected), add your local LUT folder and click a LUT. The panel adds **LUT Navigator Color** automatically. Creative intensity updates after a half-second pause or immediately on release. Hold ↔ for the original timeline image; release restores the grade.

If Creative Cloud or macOS blocks this development build, record the exact message; do not disable system security protections. This package contains no LUT packs, personal settings, test media or Adobe SDK files.

## Moving an existing graded project

Also copy this folder from the original Mac to the same location on the other Mac, keeping the `.lnclut` and `.name` files:

`~/Library/Application Support/LUT Navigator/Color/assets/`

Merge the contents if the destination already has assets; do not replace/delete its existing library. Move the project's media separately. Original `.cube` files are needed for browsing/reapplying LUTs, but the native effect renders existing grades from the asset library. New tests made entirely on the second Mac do not need this transfer.

## Clone or pull the source

Install GitHub CLI and authenticate your **personal bernhardsf account** first if it is not already available (`gh auth login`). Keep this project outside your work directory. These commands scope authentication to the personal account without switching a shared default.

First checkout:

```sh
mkdir -p ~/code
cd ~/code
GH_TOKEN="$(gh auth token --hostname github.com --user bernhardsf)" gh repo clone bernhardsf/lut-navigator
cd lut-navigator
```

Existing checkout:

```sh
cd ~/code/lut-navigator
GH_TOKEN="$(gh auth token --hostname github.com --user bernhardsf)" git -c credential.helper= -c 'credential.helper=!gh auth git-credential' pull --ff-only
```

If there are local changes, keep them; resolve the Git message before updating. Pulling source does **not** install either plug-in. Use the release download above, or follow the [native build instructions](https://github.com/bernhardsf/lut-navigator/blob/main/native/color/README.md) for SDK-based development. Node.js 22+ and Python 3 are required for source builds.
