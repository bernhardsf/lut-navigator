# 🤝 Contributing

Start with the [development guide](docs/DEVELOPMENT.md). Use Node 22+, `npm ci` and the browser prototype for routine UI/core work. Before submitting behavioral changes, run `npm test`, `npm run test:browser` and `npm run check`.

- Keep LUT math in `src/core`, host APIs in `src/adapters`, and shared layout in `src/panel-layout.js`.
- Keep browser and Premiere controls aligned. Validate host changes in disposable projects with rendered output and save/reopen checks.
- Use focused Conventional Commits: `feat`, `fix`, `test`, `docs`, `build` or `chore`, optionally scoped.
- Include reproduction steps, browser/Premiere version and sanitized diagnostics in bug reports.
- Use generated fixtures; never commit private projects, LUT packs or Adobe SDKs. Preserve authorship and compatible license notices.

Follow [AGENTS.md](AGENTS.md) for personal GitHub identity and publication rules.
