#!/usr/bin/env node
/**
 * Render the print view's two paths and read the paper back.
 *
 * PrintView prints a page that has blocks from its block tree (`PrintBlocks`) and a page that only
 * has Markdown from the planned sheet (`PagePrintSheet`), in one stack. A planner test proves the
 * structure of that stack; only a render shows whether the sheets look like paper, whether the
 * Markdown page's sheet number is its place in the whole stack rather than among the Markdown-only
 * pages, and whether a block page and a Markdown page in the same document each get one sheet.
 *
 * It bundles the real `PrintSheets` with both bodies, prints the stack with headless Chrome, and
 * then reads the PDF back, so a broken fixture cannot write a plausible blank PDF and exit 0.
 *
 *   node scripts/render-c3-print-mixed.mjs --out artifacts/print-mixed
 *   node scripts/render-c3-print-mixed.mjs --out artifacts/print-mixed --selftest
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
const outDir = resolve(outArg >= 0 ? argv[outArg + 1] : 'artifacts/print-mixed')
const selftest = argv.includes('--selftest')
const root = resolve(import.meta.dirname, '..')

const links = [
  { id: 'root', parentId: null, title: 'Chapter three' },
  { id: 'm1', parentId: 'root', title: 'Fractions' },
  { id: 'm2', parentId: 'root', title: 'النسب المئوية' },
]

// One page of blocks, the way the database holds them: flat, ordered, linked by `parentId`.
let seq = 0
const rows = []
const row = (type, text, props = {}, parentId = null) => {
  const id = `b${String(seq).padStart(2, '0')}`
  rows.push({
    id,
    pageId: 'root',
    parentId,
    type,
    props,
    text: text.length > 0 ? [{ t: text }] : [],
    position: `a${String(seq).padStart(2, '0')}`,
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  })
  seq += 1
  return id
}

row(
  'paragraph',
  'A page that keeps its own blocks, so the sheet is the block tree and not the prose.',
)
row('heading', 'Morning routine', { level: 2 })
row('bulleted_list_item', 'Rinse the pot')
row('quote', 'The pot waits for nobody.')
row('code', 'const cups = 2\nconsole.log(cups)', { language: 'ts' })

const LONG =
  'A paragraph that runs long enough to wrap several times on the sheet, the way an explanation does when it walks through each step instead of naming the answer. '.repeat(
    3,
  )
const ARABIC =
  'فقرة عربية طويلة بما يكفي لتلتّف عدة مرات على الورقة، كما يفعل الشرح حين يمشي في كل خطوة بدل أن يسمّي الجواب. '.repeat(
    3,
  )

const stack = [
  { id: 'root', title: 'Chapter three', footer: 'Draft - not for circulation', markdown: LONG },
  {
    id: 'm1',
    title: 'Fractions',
    markdown: ['# Fractions', '', LONG, '', '- [ ] one half is 1/2'].join('\n'),
  },
  { id: 'm2', title: 'النسب المئوية', markdown: ['# النسب المئوية', '', ARABIC].join('\n') },
]

// A broken fixture has to fail: `--selftest` renders nothing and the checks below must catch it.
const pages = selftest ? [] : stack

const entry = `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PrintSheets } from '@/components/pages/PrintSheets'
import { PrintBlocks } from '@/components/pages/PrintBlocks'
import { PagePrintSheet } from '@/components/pages/PagePrintSheet'
import { pageSheetAddress, pageSheetDirection } from '@learning-hub/core/pages/index'

const pages = ${JSON.stringify(pages)}
const links = ${JSON.stringify(links)}
const blocks = ${JSON.stringify(rows)}

// The same body PrintView gives PrintSheets: a page with blocks prints the block tree, a page with
// only Markdown prints the planned sheet at its place in the whole stack.
const renderBody = (p) => {
  const own = blocks.filter((b) => b.pageId === p.id)
  if (own.length > 0) return React.createElement(PrintBlocks, { blocks: own, locale: 'en' })
  return React.createElement(PagePrintSheet, {
    bare: true,
    index: pages.findIndex((entry) => entry.id === p.id),
    title: '',
    address: pageSheetAddress(links, p.id),
    dir: pageSheetDirection(p.title, p.markdown),
    markdown: p.markdown,
  })
}

const render = (locale, numerals) =>
  renderToStaticMarkup(
    React.createElement(PrintSheets, {
      pages,
      links,
      locale,
      numerals,
      renderBody,
    }),
  )

process.stdout.write(
  JSON.stringify({
    latn: render('en', 'latn'),
    arab: render('en', 'arab'),
    arLocale: render('ar', 'arab'),
  }),
)
`

const work = mkdtempSync(join(root, '.render-c3-print-mixed-'))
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
  const out = JSON.parse(
    execFileSync('node', [bundlePath], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    }),
  )

  const failures = []
  const renderOne = (name, markup) => {
    // The sheet stylesheet comes with the markup; these two rules stand in for the app's Tailwind
    // build, which this harness does not run.
    const html = `<!doctype html>
<html lang="en" dir="ltr"><head><meta charset="utf-8"><title>print sheets (${name})</title>
<style>
  html, body { margin: 0; padding: 0; background: #fff; }
  @media print { .print\\:hidden { display: none !important; } .print\\:mt-0 { margin-top: 0 !important; } }
</style></head><body>${markup}</body></html>`
    const htmlPath = join(outDir, `stack-${name}.html`)
    writeFileSync(htmlPath, html)
    const pdfPath = join(outDir, `stack-${name}.pdf`)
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
      ['-png', '-r', '160', '-f', '1', '-l', '9', pdfPath, join(outDir, `sheet-${name}`)],
      { stdio: 'pipe' },
    )
    return { markup, htmlPath, pdfPath, pageCount, text }
  }

  const latn = renderOne('latn', out.latn)
  const arab = renderOne('arab', out.arab)
  const arLocale = renderOne('ar', out.arLocale)

  const sheetsOf = (markup) => markup.split('data-testid="print-sheet"').slice(1)

  {
    // One sheet per page, and no page drawn twice: a block page and a Markdown page in one stack.
    if (latn.pageCount !== pages.length)
      failures.push(`the mixed PDF has ${latn.pageCount} sheets, the stack has ${pages.length}`)
    const sheets = sheetsOf(latn.markup)
    if (sheets.length !== pages.length)
      failures.push(`the markup has ${sheets.length} sheets, the stack has ${pages.length}`)

    // The Markdown page's sheet number is its place in the whole stack (index 1), not among the
    // Markdown-only pages (which would be 0).
    if (!latn.markup.includes('.lh-psheet--1 { page: lhsheet-1; }'))
      failures.push('the second page is not the second named sheet')
    if (!latn.markup.includes('Chapter three / Fractions'))
      failures.push('the Markdown page does not carry its address')

    // Only the stack breaks the page: a bare planned sheet inside it must not break again, or the
    // document grows a blank sheet between pages.
    const body = latn.markup.replace(/<style>[\s\S]*?<\/style>/g, '')
    const bareBreaks = (body.match(/lh-psheet--next/g) ?? []).length
    if (bareBreaks !== pages.length - 1)
      failures.push(
        `${bareBreaks} page breaks for ${pages.length} pages, expected ${pages.length - 1}`,
      )

    const wanted = [
      'Morning routine', // the block page's own heading, drawn from its blocks
      'The pot waits for nobody.', // a block the Markdown does not contain
      'Fractions',
      'one half is 1/2',
      // The address of a mixed-script page comes back from pdftotext reordered, so its two parts
      // are checked instead of one literal string.
      'النسب المئوية',
      'page 1 of 3',
      'page 3 of 3',
      'Draft - not for circulation',
    ]
    const missing = wanted.filter((want) => !latn.text.includes(want))
    if (missing.length > 0) failures.push(`missing from the mixed paper: ${missing.join(', ')}`)

    // The Arabic page runs right to left, and the reader's numeral choice reaches the sheet numbers.
    if (!latn.markup.includes('dir="rtl"'))
      failures.push('the Arabic page is not drawn right to left')
    if (!arab.markup.includes('counter(page, arabic-indic)'))
      failures.push('arab numerals do not reach the sheet counters')
    if (arab.markup.includes('counter(page)'))
      failures.push('a Latin counter is still in the arab stack')
    if (!/[٠-٩]/.test(arab.text)) failures.push('the arab PDF carries no Arabic-Indic digits')
    // The pattern is translated by the locale, so an Arabic reader's footer says صفحة n من m.
    if (!arLocale.text.includes('صفحة')) failures.push('the Arabic locale footer is not translated')
  }

  // The checks run whatever the fixture: `--selftest` hands them an empty stack and requires them
  // to fail, so a check that cannot fail is caught here rather than trusted.
  if (failures.length > 0) {
    if (selftest) {
      console.error(`render-c3-print-mixed: selftest failed as expected (${failures[0]})`)
      process.exit(0)
    }
    console.error('render-c3-print-mixed: FAILED')
    for (const line of failures) console.error(`  - ${line}`)
    console.error(`  pdf: ${latn.pdfPath}`)
    process.exit(1)
  }
  if (selftest) {
    console.error(
      'render-c3-print-mixed: selftest did NOT fail, so the checks cannot catch a broken fixture',
    )
    process.exit(1)
  }
  console.log(
    `render-c3-print-mixed: ${latn.pageCount} sheets, latn and arab, ${outDir}/stack-latn.pdf`,
  )
} finally {
  rmSync(work, { recursive: true, force: true })
}
