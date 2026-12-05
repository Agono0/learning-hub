# Rendering a component with the app's real stylesheet

For when a layout question has to be answered in pixels: a panel at 390 and 1280, a button variant,
a table that "looks fine" in the code. The point of this recipe is that the CSS is the app's own
`apps/web/app/globals.css`, compiled the same way the app compiles it, so what you see is what ships.

Three steps: compile the stylesheet, render the component to static markup, screenshot it.

## 1. Compile the stylesheet

Nothing to install: `postcss` and `@tailwindcss/postcss` (4.3.5) are already in `apps/web`.

```js
// apps/web/.render-preview/build-css.mjs
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

const web = path.resolve(import.meta.dirname, '..')
const from = path.join(web, 'app/globals.css') // must be INSIDE apps/web
const source = fs.readFileSync(from, 'utf8').replace(/@import\s+['"]katex[^'"]*['"];?/g, '') // no postcss-import in this chain
const sources = [
  path.join(web, '.render-preview/entry.tsx'), // your render entry
  path.join(web, 'src/ui'), // and the components it uses
]
  .map((p) => `@source ${JSON.stringify(p)};`)
  .join('\n')

const result = await postcss([tailwind()]).process(`${source}\n${sources}\n`, { from })
fs.writeFileSync(path.join(import.meta.dirname, 'panel.css'), result.css)
```

Run it from `apps/web`: `node .render-preview/build-css.mjs`.

Two things make this work and both are about location, not packages:

- **`from` must be a real path inside `apps/web`.** `@tailwindcss/postcss` resolves
  `@import "tailwindcss"` and every `@source` against the CSS file's own location. Point it at a copy
  in `/tmp` and the run dies, because that file cannot see the project's `node_modules` or sources.
- **Strip the katex `@import`.** There is no `postcss-import` in the chain, so the plugin tries to
  resolve `katex/dist/katex.min.css` as CSS and fails.

`@source` is explicit because automatic content detection is rooted at the project: anything you
generate outside it (a render entry) is not scanned, and a class used only there will be missing.

## 2. Render to static markup

A `tsx` script, not a browser bundle:

```tsx
// apps/web/.render-preview/entry.tsx
import { renderToStaticMarkup } from 'react-dom/server'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { ReportQueueView } from '@/components/marketplace/ReportQueuePanel'

const html = renderToStaticMarkup(<div className="mx-auto max-w-3xl p-6">{/* ... */}</div>)
writeFileSync(
  path.join(import.meta.dirname, 'variants.html'),
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="./panel.css"></head><body>${html}</body></html>`,
)
```

Run from `apps/web`: `npx tsx --tsconfig tsconfig.json .render-preview/entry.tsx`.

Do **not** try to bundle the component for the browser with esbuild. The workspace packages import
`node:fs`, `node:path` and `node:module`, so a `--platform=browser` build fails to resolve them and a
`--platform=node` build leaves `require` calls that throw at load (`require is not defined`).
`renderToStaticMarkup` in node has none of those problems, and the markup is the same markup the
tests read.

## 3. Screenshot

```js
// apps/web/.render-preview/shoot.cjs
const path = require('node:path')
const { chromium } = require('playwright')

;(async () => {
  const browser = await chromium.launch()
  for (const [width, height, name] of [
    [1280, 900, 'panel-1280'],
    [390, 844, 'panel-390'],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 2,
      colorScheme: 'light',
    })
    await page.goto(`file://${path.join(__dirname, 'variants.html')}`, { waitUntil: 'load' })
    await page.screenshot({ path: `/downloads/${name}.png`, fullPage: true })
    await page.close()
  }
  await browser.close()
})()
```

`node .render-preview/shoot.cjs`, then look at the PNG. Read the image; do not infer layout from the
class names. Every layout fault worth finding shows up at 390 first.

## Traps

- The page loads `panel.css`; write the CSS you just built to that same file. Building one file and
  shooting another is how a stale render looks like a working fix.
- Both widths, every time, light mode. `dark` is a class on `<html>`, so an unstyled page is light.
- The render is the component with the app's stylesheet, not a screenshot of the running app. Say so
  when you show it.
- Delete `.render-preview/`, `apps/web/.render-preview.css` and any generated entry before committing.

A worked pass over a toolbar, a dialog and a settings panel, with the measuring rules: [`layering-pass.md`](layering-pass.md).
