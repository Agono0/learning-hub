/**
 * Wraps the locked-screen renders in the app's own stylesheet, compiled by the same Tailwind
 * plugin the app builds with, so the screenshot shows the real type scale and not an unstyled list.
 *
 *   npx tsx apps/web/scripts/render-focus-lock-css.mts
 *
 * Reads /tmp/focus-lock-<name>.body.html (written by render-focus-lock.tsx) and writes
 * /tmp/focus-lock-<name>.html next to it.
 *
 * The page frame is written here rather than taken from the app's layout: Tailwind scans source
 * files, not generated HTML, so a utility class in this wrapper would not compile. The frame is
 * therefore inline CSS, and the dark page carries the `dark` class the app's own variant looks for.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'

const src = new URL('../app/globals.css', import.meta.url)
const css = (await postcss([tailwind()]).process(readFileSync(src, 'utf8'), { from: src.pathname }))
  .css

/** name: [language, direction, dark] */
const pages: Record<string, [string, 'ltr' | 'rtl', boolean]> = {
  a: ['en', 'ltr', false],
  b: ['en', 'ltr', false],
  c: ['en', 'ltr', false],
  d: ['en', 'ltr', false],
  e: ['ar', 'rtl', false],
  f: ['en', 'ltr', true],
}

const LIGHT = 'background:#fafafa;color:#171717;'
const DARK = 'background:var(--hub-bg);color:var(--hub-text);'

for (const [name, [lang, dir, dark]] of Object.entries(pages)) {
  const body = readFileSync(`/tmp/focus-lock-${name}.body.html`, 'utf8')
  writeFileSync(
    `/tmp/focus-lock-${name}.html`,
    `<!doctype html><html lang="${lang}" dir="${dir}"${dark ? ' class="dark"' : ''}>` +
      `<head><meta charset="utf-8"><style>${css}</style></head>` +
      `<body style="margin:0;font-family:ui-sans-serif,system-ui,sans-serif;${dark ? DARK : LIGHT}">` +
      `${body}</body></html>`,
  )
}

console.log(`[render] css ${css.length} bytes, ${Object.keys(pages).length} pages wrapped`)
