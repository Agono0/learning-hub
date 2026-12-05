#!/usr/bin/env node
/**
 * Write the app's real Tailwind stylesheet for the browser-render harness.
 *
 * `scripts/browser-render.mjs` serves a bare page with no stylesheet, so any spec that measures
 * layout (where a box lands, whether a panel scrolls, whether an action is inside the viewport)
 * gets the wrong answer from an unstyled DOM. Build the stylesheet once and point the spec at it:
 *
 *   node scripts/app-css.mjs            # writes .artifacts/app.css
 *   node scripts/browser-render.mjs <spec.mjs>   # spec: { css: '.artifacts/app.css' }
 */
import postcss from 'postcss'
import tw from '@tailwindcss/postcss'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const from = path.join(root, 'apps/web/app/globals.css')
const out = path.join(root, '.artifacts', 'app.css')
const result = await postcss([tw()]).process(readFileSync(from, 'utf8'), { from })
mkdirSync(path.dirname(out), { recursive: true })
writeFileSync(out, result.css)
console.log(`[app-css] ${out} (${result.css.length} bytes)`)
