<p align="center"><img src="assets/lut-navigator.svg" width="128" height="128" alt="LUT Navigator logo"></p>

# 🧭 LUT Navigator

A Premiere Pro extension for browsing `.cube` LUTs and applying them with the independent **LUT Navigator Color** effect.

![LUT Navigator showing eight preview tiles, a selected Creative LUT at 75% intensity, favorites, and Technical/Creative controls](assets/lut-navigator-preview.png)

*Browser demo with generated sample imagery and LUTs.*

- Search multiple folders/subfolders, favorites, recent selections and tags.
- Combine one Technical LUT with one Creative LUT; adjust Creative intensity.
- Lock a reference frame, resize previews and render visible cards or the whole collection.
- Hold for original in Premiere without changing thumbnails.
- English, Japanese, Spanish and German; compact Spectrum V1 controls.

## 📦 Install

Download the guided DMG or manual ZIP from [v0.5.2](https://github.com/bernhardsf/lut-navigator/releases/tag/v0.5.2). Requires Apple silicon, Creative Cloud and Premiere Pro 26+; tested with 26.5.2. Downloads are private and **unnotarized**.

[Installation and project transfer](docs/SECOND_MAC.md) · [Release notes](https://github.com/bernhardsf/lut-navigator/releases/tag/v0.5.2)

Select one timeline video clip (linked audio may stay selected), then click a LUT. The panel adds its native effect if needed and updates it directly—no dropdown automation. In development builds **v0.5.3+**, Creative intensity updates about every 100 ms while dragging and immediately on release. The published v0.5.2 download still uses a half-second pause.

## 🛠 Develop

Requires Node 22+, Python 3 and Google Chrome for browser tests.

```sh
npm ci
npm run dev           # Browser prototype: http://127.0.0.1:4173
npm test
npm run test:browser
npm run package       # Panel CCX; native effect built separately
```

[Development](docs/DEVELOPMENT.md) · [Native effect](native/color/README.md) · [Contributing](CONTRIBUTING.md) · [Release script](docs/RELEASING.md)

## ⚠️ Limits

3D `.cube` sizes 2–65 only. CPU rendering; Windows/Intel, HDR/wide gamut and broad production performance remain unverified. Captured previews include existing effects. Saved projects require the native effect **and external LUT asset library** on every rendering computer.

Rendered output, intensity, bypass, save/reopen and export passed controlled Premiere tests. The linked-audio fix has automated coverage and owner feedback, not a dedicated rendered-frame round trip. [Validation](docs/NATIVE_COLOR_VALIDATION.md) · [Roadmap](docs/PLAN.md) · [Windows port](docs/WINDOWS_PORT.md)

## 📄 License

[GPL-3.0](LICENSE). Independently implemented; [provenance and third-party notices](docs/PROVENANCE.md). No LUT packs are included.
