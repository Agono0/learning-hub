# S6-AO render harness

Photographs the editor surfaces that had only ever been rendered in DOM tests: the block editor
(writable and read-only), the live-preview editor with its callout, math, footnote and mermaid
renderers, the comment threads panel, the note-side ink region panel and the remote-cursor overlay.
Every screen at 360 and 1280, light and dark, English LTR and Arabic RTL.

```bash
cd apps/web
node render-preview/s6ao/build.mjs          # bundle.js, panel.css (+ katex.css and its fonts), about 4 s
node render-preview/s6ao/shoot.cjs          # all six screens
node render-preview/s6ao/shoot.cjs live     # or one
```

Shots land in `/downloads/s6ao/`; probe results (overflow, elements outside the viewport, clipped
boxes, page errors) in `/tmp/s6ao-results.json`.

Needs `playwright` resolvable from the repo `node_modules` and Chrome at `/usr/bin/google-chrome`.
`page.html` sets the locale, the `dark` class, `data-theme="atelier"` and `color-scheme` before the
bundle runs, the way `app/layout.tsx`'s boot script does: without `color-scheme` a native checkbox
draws white on the dark card and looks like a defect.
