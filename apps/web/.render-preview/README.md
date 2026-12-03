# Rendering components outside the app

How to photograph a component with the app's real stylesheet, as used for the page-building chrome.

1. Build the CSS. From `apps/web`:

   ```
   node .render-preview/build-css.mjs /tmp/preview/app.css /tmp/preview
   ```

   The output is about 390 KB. Two things matter and both are in the script: the plugin is given
   `from` = the real `app/globals.css` (a copy in /tmp cannot resolve `@import "tailwindcss"`), and
   the `katex/dist/katex.min.css` import is stripped (no postcss-import in the chain).

2. Render markup with `renderToStaticMarkup` in a `tsx` script, or mount a fixture with a bundle.
   Do not try to bundle the app's panels for the browser: the workspace packages pull `node:fs`.

3. Photograph it with Playwright chromium at 1280x900 and 390x844, `deviceScaleFactor: 2`.

   The Playwright browser cache is not present on the build box, so pass
   `executablePath: '/usr/bin/google-chrome'` and `args: ['--no-sandbox']`.

## Light mode

The app is dark by default: `app/layout.tsx` puts `className="dark"` and `data-theme="atelier"` on
`<html>`. Light mode is the absence of `.dark`, and the base utilities then win (`bg-white`,
`border-neutral-200`) while the `--hub-*` tokens stay dark and are only used under `dark:` variants.
So a fixture that paints `bg-hub-bg` or uses a dark-only class renders dark even without `.dark`;
use the same containers the real page uses instead.
