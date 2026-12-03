#!/usr/bin/env node
/**
 * Render the printed page stack and check what landed on the paper.
 *
 * The print sheet is a visual artefact: a planner test proves the structure of the sheets, and only
 * a render shows whether a sheet looks like paper. This bundles the real `PrintSheets` with the real
 * `PagePrintSheet`, renders a four-sheet stack (a chapter and three sub-pages, the last one written
 * in Arabic) to HTML, prints it with headless Chrome, and then reads the PDF back. It fails loudly
 * when the paper does not carry what the plan promised, so a broken fixture cannot write a
 * plausible blank PDF and exit 0.
 *
 *   node scripts/render-print-sheets.mjs --out artifacts/print-sheets
 *   node scripts/render-print-sheets.mjs --out artifacts/print-sheets --selftest
 *
 * `--selftest` renders an empty stack and requires the checks to fail. Run it after changing the
 * checks: a script whose assertions cannot fail is not a check.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { build } from 'esbuild'

const argv = process.argv.slice(2)
const outArg = argv.indexOf('--out')
const outDir = resolve(outArg >= 0 ? argv[outArg + 1] : 'artifacts/print-sheets')
const selftest = argv.includes('--selftest')
const root = resolve(import.meta.dirname, '..')

const links = [
  { id: 'root', parentId: null, title: 'Chapter three' },
  { id: 'a', parentId: 'root', title: 'Fractions' },
  { id: 'b', parentId: 'root', title: 'Decimals' },
  { id: 'c', parentId: 'root', title: 'Percentages' },
]

const LONG =
  'A paragraph that runs long enough to wrap several times on the sheet, the way an explanation does when it walks through each step instead of naming the answer. '.repeat(
    4,
  )
const ARABIC =
  'فقرة عربية طويلة بما يكفي لتلتف عدة مرات على الورقة، كما يفعل الشرح حين يمشي في كل خطوة بدل أن يسمّي الجواب. '.repeat(
    5,
  )

const stack = [
  {
    id: 'root',
    title: 'Chapter three',
    footer: 'Draft - not for circulation',
    markdown: ['# Chapter three', '', LONG, '', LONG].join('\n'),
  },
  {
    id: 'a',
    title: 'Fractions',
    markdown: [
      '# Fractions',
      '',
      LONG,
      '',
      '- [ ] one half is 1/2',
      '- [x] one quarter is 1/4',
    ].join('\n'),
  },
  {
    id: 'b',
    title: 'Decimals',
    markdown: [
      '# Decimals',
      '',
      LONG,
      '',
      '| column | value |',
      '| --- | --- |',
      '| half | 0.5 |',
    ].join('\n'),
  },
  {
    id: 'c',
    title: 'Percentages',
    markdown: ['# النسب المئوية', '', ARABIC, '', ARABIC].join('\n'),
  },
]

// A broken fixture has to fail: `--selftest` renders nothing and the checks below must catch it.
const pages = selftest ? [] : stack

const entry = `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PrintSheets } from '@/components/pages/PrintSheets'
const html = renderToStaticMarkup(
  React.createElement(PrintSheets, {
    pages: ${JSON.stringify(pages)},
    links: ${JSON.stringify(links)},
    locale: 'en',
    numerals: 'latn',
  }),
)
process.stdout.write(html)
`

// Inside the repo, so the bundle resolves react and react-dom from node_modules.
const work = mkdtempSync(join(root, '.render-print-sheets-'))
mkdirSync(outDir, { recursive: true })
try {
  const entryPath = join(work, 'entry.tsx')
  writeFileSync(entryPath, entry)
  const bundlePath = join(work, 'bundle.mjs')
  await build({
    entryPoints: [entryPath],
    outfile: bundlePath,
    bundle: true,
    platform: 'node',
    format: 'esm',
    jsx: 'automatic',
    logLevel: 'error',
    // The installed lucide-react ships its ESM entry only as a source map on this checkout, so the
    // editor renderers cannot resolve it; the package's CommonJS build is the same code.
    alias: {
      '@': join(root, 'apps/web/src'),
      'lucide-react': join(root, 'node_modules/lucide-react/dist/cjs/lucide-react.js'),
    },
    external: ['react', 'react-dom', 'react-dom/server'],
    banner: {
      js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
    },
  })
  const markup = execFileSync('node', [bundlePath], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })

  // The sheet stylesheet comes with the markup; these two rules stand in for the app's Tailwind
  // build, which this harness does not run.
  const html = `<!doctype html>
<html lang="en" dir="ltr"><head><meta charset="utf-8"><title>print sheets</title>
<style>
  html, body { margin: 0; padding: 0; background: #fff; }
  @media print { .print\\:hidden { display: none !important; } .print\\:mt-0 { margin-top: 0 !important; } }
</style></head><body>${markup}</body></html>`
  const htmlPath = join(outDir, 'stack.html')
  writeFileSync(htmlPath, html)

  const pdfPath = join(outDir, 'stack.pdf')
  execFileSync(
    'google-chrome',
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--hide-scrollbars',
      '--virtual-time-budget=9000',
      '--no-pdf-header-footer',
      `--print-to-pdf=${pdfPath}`,
      `file://${htmlPath}`,
    ],
    { stdio: 'pipe' },
  )

  const info = execFileSync('pdfinfo', [pdfPath], { encoding: 'utf8' })
  const pageCount = Number(/^Pages:\s+(\d+)/m.exec(info)?.[1] ?? '0')
  const text = execFileSync('pdftotext', [pdfPath, '-'], { encoding: 'utf8' })

  execFileSync(
    'pdftoppm',
    ['-png', '-r', '80', '-f', '1', '-l', '4', pdfPath, join(outDir, 'sheet')],
    { stdio: 'pipe' },
  )

  const expected = selftest
    ? ['this must not be on the paper']
    : [
        'Chapter three',
        'Fractions',
        'Decimals',
        'page 1 of 4',
        'page 4 of 4',
        'Chapter three / Fractions',
        'Chapter three / Percentages',
        'Draft - not for circulation',
      ]
  const missing = expected.filter((want) => !text.includes(want))
  const failures = []
  if (missing.length > 0) failures.push(`missing from the paper: ${missing.join(', ')}`)
  if (!selftest && pageCount !== pages.length)
    failures.push(`the PDF has ${pageCount} sheets, the plan has ${pages.length}`)

  if (failures.length > 0) {
    console.error(`render-print-sheets: ${selftest ? 'selftest failed as expected' : 'FAILED'}`)
    for (const line of failures) console.error(`  - ${line}`)
    console.error(`  pdf: ${pdfPath}`)
    process.exit(selftest ? 0 : 1)
  }
  if (selftest) {
    console.error(
      'render-print-sheets: selftest did NOT fail, so the checks cannot catch a broken fixture',
    )
    process.exit(1)
  }
  console.log(`render-print-sheets: ${pageCount} sheets, ${outDir}/stack.pdf`)
} finally {
  rmSync(work, { recursive: true, force: true })
}
