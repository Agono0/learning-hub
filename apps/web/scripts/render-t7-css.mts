import { readFileSync, writeFileSync } from 'node:fs'
import postcss from 'postcss'
import tailwind from '@tailwindcss/postcss'
const src = new URL('../app/globals.css', import.meta.url)
const css = (await postcss([tailwind()]).process(readFileSync(src, 'utf8'), { from: src.pathname }))
  .css
for (const n of ['scene', 'bookmarks', 'quotes']) {
  const body = readFileSync(`/tmp/t7-${n}.body.html`, 'utf8')
  writeFileSync(
    `/tmp/t7-${n}.html`,
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${css}</style></head><body class="bg-(--hub-bg) text-(--hub-text)">${body}</body></html>`,
  )
}
console.log('ok', css.length)
