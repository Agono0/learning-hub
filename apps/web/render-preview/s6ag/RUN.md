# S6-AG render harness

Photographs the operator console, the invite accept screen (before and after the `terms_required`
refusal, then with the box ticked), `/print` (deck sheet), `/settings/accessibility` and the inbox
with the conversion report and snapshot panel, in English LTR and Arabic RTL, light and dark, at 390
and 1280. No dev server: esbuild bundles one entry, Chromium opens `page.html` from disk.

```bash
cd apps/web
node render-preview/s6ag/build.mjs                       # bundle.js and panel.css, about 4 s
node render-preview/s6ag/shoot.cjs [operator,invite,invite-terms,print,a11y,inbox]
```

Shots land in `/downloads/s6ag/`; the probe results (page overflow, elements outside the viewport,
clipped boxes, page errors) in `/tmp/s6ag-results.json`. Needs `playwright` resolvable (NODE_PATH to the
repo `node_modules`) and Chrome at `/usr/bin/google-chrome`. The Arabic catalog loads on demand in the
app, so `entry.tsx` registers it up front; the locale is written to localStorage by `page.html`
before the bundle runs, because the settings store reads it at module load.
