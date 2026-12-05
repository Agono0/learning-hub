#!/usr/bin/env node
/**
 * Emits app/theme-palettes.css from src/ui/theme/palettes.json.
 *
 * The palettes used to exist twice in globals.css: once near the top and once
 * again a few hundred lines later, hand-copied, so a palette change had to be
 * made in two places and a drift between them was invisible until someone
 * compared the files. They now live once, in the JSON, and this script is the
 * only thing that turns them into CSS.
 *
 * Run: node apps/web/scripts/emit-theme-css.mjs
 * The test apps/web/tests/theme-palettes.test.ts fails when the committed CSS
 * and the JSON disagree, so a palette edit without a re-emit cannot land.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const WEB = join(here, '..')
const SOURCE = join(WEB, 'src/ui/theme/palettes.json')
const OUT = join(WEB, 'app/theme-palettes.css')

const data = JSON.parse(readFileSync(SOURCE, 'utf8'))

/** `:root` carries the default palette so a page with no data-theme still resolves one. */
function selector(name) {
  return name === data.default ? `:root,\n[data-theme='${name}']` : `[data-theme='${name}']`
}

export function emitPaletteCss() {
  const head = [
    '/* GENERATED FILE - do not edit by hand.',
    ' *',
    ' * Source: apps/web/src/ui/theme/palettes.json',
    ' * Emit:   node apps/web/scripts/emit-theme-css.mjs',
    ' *',
    ' * One block per palette. The default palette also lands on :root so a page',
    ' * with no data-theme still resolves every token. apps/web/tests/theme-palettes.test.ts',
    ' * fails when this file and the JSON disagree.',
    ' */',
    '',
  ]
  const blocks = data.order.map((name) => {
    const vars = data.palettes[name]
    const lines = Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`)
    return `${selector(name)} {\n${lines.join('\n')}\n}\n`
  })
  return head.join('\n') + blocks.join('\n')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync(OUT, emitPaletteCss())
  console.log(`wrote ${OUT} (${data.order.length} palettes)`)
}
