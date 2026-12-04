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
 *   node scripts/render-print-sheets.mjs --out artifacts/print-sheets --bidi
 *
 * `--bidi` prints the two cross cases the footer's bidi isolation exists for: an Arabic page under
 * an English interface, and an English page under an Arabic interface. Each one prints its own
 * footer line to stdout, because a bidi fix is verified by reading the line, not by a test that
 * already agreed with itself.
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
const bidi = argv.includes('--bidi')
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
    title: 'النسب المئوية',
    markdown: ['# النسب المئوية', '', ARABIC, '', ARABIC].join('\n'),
  },
]

// One Arabic page under an English interface: the footer's words are English, the page runs right
// to left, and the counters must not reorder against the address.
const arabicPage = [
  {
    id: 'ar',
    title: 'النسب المئوية',
    markdown: ['# النسب المئوية', '', ARABIC, '', ARABIC].join('\n'),
  },
]
const arabicLinks = [{ id: 'ar', parentId: null, title: 'النسب المئوية' }]

// One English page under an Arabic interface: the footer's words are Arabic, the page runs left to
// right, and the counters must stay where the Arabic sentence puts them.
const englishPage = [
  {
    id: 'en',
    title: 'Fractions',
    markdown: ['# Fractions', '', LONG, '', LONG].join('\n'),
  },
]
const englishLinks = [{ id: 'en', parentId: null, title: 'Fractions' }]

const pages = selftest ? [] : stack

/** Build the entry once; each case passes its own fixture and locale to the same bundle. */
async function buildBundle(work) {
  const entry = `
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { PrintSheets } from '@/components/pages/PrintSheets'
const cfg = JSON.parse(process.argv[2])
const html = renderToStaticMarkup(
  React.createElement(PrintSheets, {
    pages: cfg.pages,
    links: cfg.links,
    locale: cfg.locale,
    numerals: cfg.numerals,
  }),
)
process.stdout.write(html)
`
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
    alias: { '@': join(root, 'apps/web/src') },
    external: ['react', 'react-dom', 'react-dom/server'],
    banner: {
      js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
    },
  })
  return bundlePath
}

/** Render one case to a PDF and read back its text and sheet count. */
function renderCase(bundlePath, name, fixture) {
  const markup = execFileSync('node', [bundlePath, JSON.stringify(fixture)], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  const html = `<!doctype html>
<html lang="en" dir="ltr"><head><meta charset="utf-8"><title>print sheets</title>
<style>
  html, body { margin: 0; padding: 0; background: #fff; }
  @media print { .print\\:hidden { display: none !important; } .print\\:mt-0 { margin-top: 0 !important; } }
</style></head><body>${markup}</body></html>`
  const htmlPath = join(outDir, `${name}.html`)
  writeFileSync(htmlPath, html)

  const pdfPath = join(outDir, `${name}.pdf`)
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
  const laidOut = execFileSync('pdftotext', ['-layout', pdfPath, '-'], { encoding: 'utf8' })
  execFileSync(
    'pdftoppm',
    ['-png', '-r', '80', '-f', '1', '-l', '4', pdfPath, join(outDir, name)],
    {
      stdio: 'pipe',
    },
  )
  // The footer is the last line the page carries; `-layout` keeps it in the order the eye reads it.
  const footerLine = laidOut
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .pop()
  return { pdfPath, text, footerLine, pageCount }
}

const work = mkdtempSync(join(root, '.render-print-sheets-'))
mkdirSync(outDir, { recursive: true })
try {
  const bundlePath = await buildBundle(work)

  if (bidi) {
    const cases = [
      {
        name: 'bidi-ar-page-en-ui',
        fixture: { pages: arabicPage, links: arabicLinks, locale: 'en' },
        want: ['page 1 of 1', 'النسب المئوية'],
      },
      {
        name: 'bidi-en-page-ar-ui',
        fixture: { pages: englishPage, links: englishLinks, locale: 'ar' },
        want: ['Fractions'],
      },
      {
        name: 'bidi-ar-page-en-ui-arab-digits',
        fixture: { pages: arabicPage, links: arabicLinks, locale: 'en', numerals: 'arab' },
        want: ['النسب المئوية'],
      },
      {
        name: 'bidi-ar-page-ar-ui-arab-digits',
        fixture: { pages: arabicPage, links: arabicLinks, locale: 'ar', numerals: 'arab' },
        want: ['النسب المئوية'],
      },
    ]
    const failures = []
    for (const one of cases) {
      const got = renderCase(bundlePath, one.name, one.fixture)
      if (got.pageCount !== 1) failures.push(`${one.name}: ${got.pageCount} sheets, expected 1`)
      const missing = one.want.filter((want) => !got.text.includes(want))
      if (missing.length > 0)
        failures.push(`${one.name}: missing from the paper: ${missing.join(', ')}`)
      console.log(`${one.name}: footer reads <<${got.footerLine}>> (${got.pdfPath})`)
    }
    if (failures.length > 0) {
      console.error('render-print-sheets: FAILED')
      for (const line of failures) console.error(`  - ${line}`)
      process.exit(1)
    }
    process.exit(0)
  }

  const got = renderCase(bundlePath, 'stack', { pages, links, locale: 'en' })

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
  const missing = expected.filter((want) => !got.text.includes(want))
  const failures = []
  if (missing.length > 0) failures.push(`missing from the paper: ${missing.join(', ')}`)
  if (!selftest && got.pageCount !== pages.length)
    failures.push(`the PDF has ${got.pageCount} sheets, the plan has ${pages.length}`)

  if (failures.length > 0) {
    console.error(`render-print-sheets: ${selftest ? 'selftest failed as expected' : 'FAILED'}`)
    for (const line of failures) console.error(`  - ${line}`)
    console.error(`  pdf: ${got.pdfPath}`)
    process.exit(selftest ? 0 : 1)
  }
  if (selftest) {
    console.error(
      'render-print-sheets: selftest did NOT fail, so the checks cannot catch a broken fixture',
    )
    process.exit(1)
  }
  console.log(`render-print-sheets: ${got.pageCount} sheets, ${outDir}/stack.pdf`)
  console.log(`  last sheet's footer reads <<${got.footerLine}>>`)
} finally {
  rmSync(work, { recursive: true, force: true })
}
