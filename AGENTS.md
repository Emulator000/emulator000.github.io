# Notes for coding agents

- Commands: `npm run dev`, `npm run build`, `npm test`, `npm run e2e` (after a build), `npm run lint`, `npm run typecheck`.
- Layout: generator in `src/build/`, styles in `src/styles/`, page script in `src/client/`, the 3D room in `src/room/`, words in `content/` and `src/content/`.
- Copy is written by hand, in first person, and reviewed before it ships. Don't rewrite it in a different voice; flag what you'd change.
- `npm run build` must end with a clean privacy scan. Never print or commit the scan's terms.
- Images keep their own proportions; crop only with `object-fit` in boxes meant to crop.
- The room is the only thing on the page that moves by itself. No fade-in-on-scroll, no parallax.
- Commits carry no AI co-author or session trailers.
