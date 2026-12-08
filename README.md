# dariocancelliere.it

My personal site: who I am, in code and in music. The story starts at today's desk and goes back, chapter by chapter, to the one I had in 2005.

The desk is a live 3D scene rendered by [DriftEngine](https://driftengine.dev), the engine I'm building. Scroll and the room goes back from today's ultrawide to a beige PC in 2005. Click the screen and you can type on it; from the 2010 desk on there's a synth you can play with the mouse, the keyboard or a MIDI controller; the lamp is the light switch for the whole page.

The pages are static HTML, so they read fine with JavaScript off. With reduced motion, on a slow connection or on a browser that can't run the scene, a still picture changes with each chapter instead; with JavaScript off you see today's desk.

## How it's built

A small static-site generator and no framework:

- `src/build/` is a small generator: Markdown and typed data in, static HTML out, in English and Italian, with feeds, a sitemap and `llms.txt`.
- `src/styles/` is the design system: plain CSS with tokens, no preprocessor.
- `src/client/` is the script every page loads: theme, the story's progress, the email link, the technology notes. A few KB.
- `src/room/` is the scene, loaded only when the room is about to be on screen: the layout of each era, the shell on the screen, the piano.
- `content/` holds the story, the introduction, the music page and the writing; `src/content/` the projects, the roles, the technologies and the interface text.

Vite bundles the client, the generator writes the pages around it, and GitHub Actions publishes `dist/` to GitHub Pages.

## Running it

```sh
npm ci
npm run dev        # the site with live reload
npm run build      # dist/
npm run serve      # serves dist/ like GitHub Pages does
npm test           # unit tests
npm run e2e        # browser tests against dist/
```

`npm run build` ends with a privacy scan over everything it produced. The terms it looks for are not in this repository: locally they come from a file in `.local/`, in CI from a secret. Without them the scan warns locally and fails in CI.

## How new posts get drafted

`.github/workflows/drafts.yml` looks at my public GitHub activity every morning and drafts short notes about anything new with Claude. I can also hand it the link to one of my LinkedIn posts through an issue form. The drafts from each run arrive together in one pull request: I rewrite the drafts I want to publish in my own words before I merge the pull request. If I don't want any of them, I close it.

## Credits

- Fonts: Lexend, Besley and Atkinson Hyperlegible Mono, under the SIL Open Font License (`public/fonts/OFL.txt`).
- Piano: Salamander Grand Piano by Alexander Holm, CC BY 3.0 (`public/audio/piano/CREDITS.txt`).
- Technology marks: [Simple Icons](https://simpleicons.org), CC0. Each mark belongs to its owner.
- The GitHub icon's outline follows [Feather](https://feathericons.com) (MIT); the other icons are drawn for this site.

The code is MIT licensed. The words and pictures are mine: see `CONTENT-LICENSE.md`.
