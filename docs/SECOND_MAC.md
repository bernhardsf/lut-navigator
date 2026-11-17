# 📦 Install on another Mac

**Panel 0.5.6 · native effect 0.2.0.** Requires Apple silicon, Creative Cloud and Premiere Pro 26+; tested with 26.5.2. Downloads are private, so sign into GitHub with access. No Node.js or Adobe SDKs are needed.

## 🍎 Guided installer

1. Download the installer DMG from [v0.5.6](https://github.com/bernhardsf/lut-navigator/releases/tag/v0.5.6).
2. Save your work and quit Premiere.
3. Mount the DMG, open **Install LUT Navigator.app**, then click **Install**.
4. Start Premiere → **Window → UXP Plugins → LUT Navigator (Development)**. Confirm **v0.5.6**.

Installation is per user and needs no administrator password. Existing same-version panels are retained; previous native effects are backed up in `~/Library/Application Support/LUT Navigator/Installer Backups/`.

The installer is **unnotarized**. A local v0.5.2 same-version install passed; a fresh second-Mac download/Gatekeeper flow remains unverified. If blocked, report the exact message rather than disabling macOS security.

## 🧰 Manual ZIP alternative

Download and extract `LUT-Navigator-0.5.6-macOS-arm64.zip` from the same release. Quit Premiere, open its `.ccx` in Creative Cloud, then copy the native effect:

```sh
cd ~/Downloads/LUT-Navigator-0.5.6-macOS-arm64
mkdir -p "$HOME/Library/Application Support/Adobe/Common/Plug-ins/7.0/MediaCore"
ditto LUTNavigatorColor.plugin "$HOME/Library/Application Support/Adobe/Common/Plug-ins/7.0/MediaCore/LUTNavigatorColor.plugin"
```

Restart Premiere and confirm the panel version. Closing only the panel may leave old code loaded.

## 🎬 First test

In a test project, select one video clip; linked audio may stay selected. Add a LUT folder and click a thumbnail. The panel adds **LUT Navigator Color** if needed. Creative intensity updates about every 100 ms during dragging or immediately on release. Hold ↔ to bypass Navigator LUTs; release restores them.

## 🚚 Moving graded projects

Install both components and copy this directory to the same location on the other Mac:

`~/Library/Application Support/LUT Navigator/Color/assets/`

Merge its `.lnclut` and `.name` files with any existing library; do not replace/delete that library. Move project media separately. Original `.cube` files are needed for browsing/reapplying, but saved grades render from these assets. Automatic project-specific collection is not implemented.

For source builds, see [development](https://github.com/bernhardsf/lut-navigator/blob/main/docs/DEVELOPMENT.md) and the [native effect](https://github.com/bernhardsf/lut-navigator/blob/main/native/color/README.md).
