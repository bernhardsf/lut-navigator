# Contributing

The deliverable is a Premiere UXP panel, following docs/DESIGN_REFERENCE.md. Use `npm run build` and load dist/manifest.json in UDT; `npm run dev:uxp` watches native builds. Start routine UI/core work with the browser harness; Premiere is not required for core and interface work. Use Node 22+, `npm install`, `npm run dev`. Before a change is ready, run `npm test`, `npm run test:browser` (Google Chrome installed), and `npm run check`.

Keep LUT/color logic in `src/core`, host calls behind `src/adapters`, and browser orchestration in `src/app.js`. New source/assets must have clear authorship or compatible licenses. Do not submit personal projects or third-party LUT packs. Synthetic fixtures are preferred.

Report whether a bug occurs in the browser harness or Premiere, plus minimal reproduction steps. Include the sanitized diagnostic report where helpful.

Use Conventional Commits (`feat`, `fix`, `test`, `docs`, `chore`) with an optional scope, and keep each commit focused on one change. Shared layout belongs in `src/panel-layout.js`; keep browser and native controls aligned.
