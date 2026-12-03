/**
 * Wraps the two locked-screen renders in the app's own stylesheet, compiled by the same Tailwind
 * plugin the app builds with, so the screenshot shows the real type scale and not an unstyled list.
 *
 *   npx tsx apps/web/scripts/render-focus-lock-css.mts
 *
 * Reads /tmp/focus-lock-<name>.body.html (written by render-focus-lock.tsx) and writes
 * /tmp/focus-lock-<name>.html next to it.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

const src = new URL('../app/globals.css', import.meta.url)
const css = (
  await postcss([tailwind()]).process(readFileSync(src, 'utf8'), { from: src.pathname })
).css

for (const name of ['a', 'b']) {
  const body = readFileSync(`/tmp/focus-lock-${name}.body.html`, 'utf8')
  writeFileSync(
    `/tmp/focus-lock-${name}.html`,
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${css}</style></head>` +
      `<body class="bg-(--hub-bg) text-(--hub-text)">${body}</body></html>`,
  )
}

console.log(`[render] css ${css.length} bytes, two pages wrapped`)
