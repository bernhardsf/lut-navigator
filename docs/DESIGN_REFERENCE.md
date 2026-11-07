# Visual reference and product boundary

User correction, 2026-11-05: the deliverable is a Premiere Pro extension. Preserve the existing LUT Browser layout and the user's design updates. The browser is only a test harness. A standalone dashboard/sidebar/hero preview is not the approved direction.

Reference inspected: the customized local panel's HTML structure and visual style declarations. These were consulted to identify layout and appearance requirements; the new markup, CSS and behavior were authored independently. The vendor logo, publisher branding, translations, application logic and native effect are not carried over.

## Preserve

- Compact name/summary header, small version/control area.
- Sequence connection strip with Add folder, Add LUTs and follow/lock.
- Dismissible usage tips; contextual Lumetri Browse/path guidance.
- Search alongside S/M/L/Fit preview controls.
- Compact filter/favorites and hide-labels controls.
- Scrollable grid occupying the available panel space; no large hero preview.
- Per-card favorite and Input LUT actions; card click for Creative Look.
- Footer preview-size slider, size label and operation status.
- Dark blue-gray palette, fine borders, rounded cards, blue selection accents and restrained typography.
- Narrow/short docking support. English/Japanese dropdown in the top-right header, with a remembered preference and a GitHub project link.

## Add without replacing the layout

Recent selections, user tags, original hold and preview stage configuration stay in compact secondary controls. No split view. Use freshly written text and implementation. Native/browser transport differs but the panel structure should stay aligned.

## Review gates

Browser wide/narrow screenshots and interaction tests; actual Premiere UXP layout at 300 px, 600 px and wide dock sizes; short-panel scrolling; Spectrum controls; capture lock behavior; no clipping of footer; native Browse and project-save persistence. Browser tests alone do not pass the native gate.

## Spectrum V1 icon treatment

Use the first-generation Adobe icon set: grid-density/fit buttons instead of S/M/L text, magnifier in the search field, folder/import actions, outlined/filled favorites, lock/unlock, visibility, history, copy and information. Icon-only controls retain accessible labels and hover titles. Update glyphs along with state; do not replace them with Unicode symbols during rerenders. Package icons locally for offline Premiere use. Native rendering still requires an actual UXP visual check; simulated-host tests do not render Adobe's built-in icon widgets.

## Compact prototype review — 2026-11-06, evening

Latest user direction prioritizes preview space and asks to iterate the browser prototype first. Browser-only composition now puts All LUTs, Recent and Favorites to the right of Search, replaces visible stage dropdowns with a Technical/Creative toggle, and retains both role selections with the active role highlighted in the grid. Per-card Input LUT buttons are removed in this prototype. Each candidate replaces the active stage while preserving the other stage. Tags, explanation, browser tools and Lumetri instructions live in a collapsed footer Details section; size controls also move to the footer. Help opens on demand. This initial review was browser-only; the product integration below supersedes that scope.

## Product integration — 2026-11-06

The compact review is now shared by the browser and UXP build via src/panel-layout.js. LUT names overlay the image bottom on a translucent dark background. Footer presets and continuous scale have a vertical divider. Project on GitHub precedes the language picker. Native Spectrum controls and an explicit Details disclosure replace browser-only controls.
