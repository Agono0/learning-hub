#!/usr/bin/env node
/**
 * Compile the app's stylesheet for `scripts/browser-render.mjs`.
 *
 * Why this exists: a spec that renders a real component renders unstyled DOM without it. Every
 * class in this app is Tailwind plus tokens from `apps/web/app/globals.css`, and a bundle of a
 * component on its own carries none of them, so a screenshot without this file is a screenshot of
 * markup rather than of the page. Compile once, then name the output in a spec's `css` array.
 *
 * Usage:
 *   node scripts/build-render-css.mjs [--out FILE]
 *
 * Default output: .artifacts/render-css/globals.css (gitignored).
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// Resolve Tailwind and PostCSS where the app declares them, not from this script's folder.
const require = createRequire(path.join(repoRoot, 'apps/web/package.json'))
const postcss = require('postcss')
const tailwind = require('@tailwindcss/postcss')

const outIndex = process.argv.indexOf('--out')
const outFile = path.resolve(
  repoRoot,
  outIndex === -1 ? '.artifacts/render-css/globals.css' : process.argv[outIndex + 1],
)
const sourceFile = path.join(repoRoot, 'apps/web/app/globals.css')

const source = await import('node:fs').then((fs) => fs.readFileSync(sourceFile, 'utf8'))
const result = await postcss([tailwind()]).process(source, { from: sourceFile })
mkdirSync(path.dirname(outFile), { recursive: true })
writeFileSync(outFile, result.css)
console.log(`${path.relative(repoRoot, outFile)}  ${result.css.length} bytes`)
