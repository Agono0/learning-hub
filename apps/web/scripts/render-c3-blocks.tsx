/**
 * Renders one page twice - through the printed sheet and through the public reader - so the pair can
 * be compared side by side on a box where the app server does not come up.
 *
 * What it draws is the real components with fixture blocks: `PrintBlocks` (what `/pages/print` puts on
 * paper) and `ReaderBlocks` (what `/p/<token>` shows a visitor, after `buildPublicView` shaped the
 * same rows). Both read the same eighteen-kind page, inside the app's own stylesheet compiled by the
 * same Tailwind plugin the app uses.
 *
 * The picture block points at `./c3-fixture.svg` next to the output file, so a small svg has to sit
 * there too; a file:// page loads it without a network.
 *
 * What it does not prove: the routes' own wiring (which query feeds which prop), and anything that
 * only happens after hydration - a formula shows its stored tex here because KaTeX arrives later.
 *
 *   npx tsx apps/web/scripts/render-c3-blocks.tsx /tmp/c3-blocks.html
 *   google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars \
 *     --screenshot=/downloads/c3-blocks-print-and-public.png --window-size=1440,2400 \
 *     file:///tmp/c3-blocks.html
 */
import { writeFileSync } from 'node:fs'
import * as React from 'react'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { buildPublicView } from '@learning-hub/core/pages/public-render'
import type { Block } from '@learning-hub/core/blocks/index'
import { PrintBlocks } from '@/components/pages/PrintBlocks'
import { ReaderBlocks } from '@/components/public/Reader'

// `tsx` compiles JSX here with the classic runtime, while the app's own files rely on the automatic
// one and import no `React`; the global gives them the name their compiled JSX asks for.
;(globalThis as unknown as { React: typeof React }).React = React

const out = process.argv[2] ?? '/tmp/c3-blocks.html'

let seq = 0
const rows: Block[] = []

/** One page body row, the way the database holds it: flat, ordered, linked by `parentId`. */
function row(
  type: string,
  text: string,
  props: Record<string, unknown> = {},
  parentId: string | null = null,
): string {
  const id = `b${String(seq).padStart(2, '0')}`
  rows.push({
    id,
    pageId: 'page-fixture',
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

// Every kind the registry carries, in the order a person would read them.
row('paragraph', 'A short page that holds every block kind, so the two readings can be compared.')
row('heading', 'Morning routine', { level: 2 })
row('bulleted_list_item', 'Rinse the pot')
row('numbered_list_item', 'Warm the cups')
row('to_do', 'Grind the beans', { checked: true })
const toggle = row('toggle', 'Brewing notes', { open: true })
row('paragraph', 'Water at 93 degrees, one minute per ten grams.', {}, toggle)
row('quote', 'The pot waits for nobody.')
row('callout', 'Filter papers live in the second drawer.')
row('code', 'const cups = 2\nconsole.log(cups)', { language: 'ts' })
row('divider', '')
row('equation', '', { tex: 'E = mc^2' })
const checklist = row('checklist', 'Before leaving')
row('to_do', 'Switch the pot off', { checked: true }, checklist)
row('to_do', 'Wipe the counter', { checked: false }, checklist)
row('image', '', {
  src: './c3-fixture.svg',
  fileId: 'file_fixture',
  alt: 'A grey placeholder picture',
})
row('table', '', {
  headerRow: true,
  headerCol: true,
  cells: [
    ['Bean', 'Grams'],
    ['Ethiopia', '18'],
    ['Brazil', '20'],
  ],
})
row('flashcard', '', {
  cards: [
    { id: 'c1', front: 'Ratio?', back: 'One to sixteen', archived: false },
    { id: 'c2', front: 'Grind?', back: 'Medium', archived: false },
    { id: 'c3', front: 'Retired card', back: 'Never shown', archived: true },
  ],
})
row('counter', '', { value: 3, label: 'Cups poured', top: null })
row('steps', '', {
  steps: [
    { text: 'Boil the water', done: true },
    { text: 'Add the grounds', done: false },
    { text: 'Wait four minutes', done: false },
  ],
})
row('link_list', '', {
  rows: [
    { name: 'Roaster', address: 'https://example.com/roaster', touched: true },
    { name: 'Note to self', address: 'the blue tin', touched: true },
  ],
})

const view = buildPublicView({
  token: 'ABCDEFGHJKMNPQRSTVWXYZ0123',
  page: { id: 'page-fixture', title: 'Brewing notes', icon: null, cover: null, properties: {} },
  blocks: rows.map((b) => ({
    id: b.id,
    parentId: b.parentId,
    type: b.type,
    props: b.props,
    text: b.text,
    position: b.position,
  })),
  publishedTokens: new Map(),
  // A picture reaches a visitor only when its file is published; this fixture's picture is.
  publicFiles: new Map([['file_fixture', './c3-fixture.svg']]),
})

// The reader asks the translator for two strings. The app's catalogs are not loaded here, so the two
// words it needs are spelled out; a key with no word behind it is a bug the image should show.
const READER_STRINGS: Record<string, string> = {
  'publish.reader.copyHeading': 'Copy a link to this heading',
  'publish.reader.widget': 'This part of the page is not shown to visitors.',
}
const t = (key: string) => READER_STRINGS[key] ?? key

const column = (title: string, subtitle: string, body: React.ReactNode) =>
  h(
    'section',
    { className: 'col' },
    h(
      'h2',
      { className: 'mb-1 text-sm font-bold uppercase tracking-wide text-neutral-500' },
      title,
    ),
    h('p', { className: 'mb-4 text-xs text-neutral-500' }, subtitle),
    h('div', { className: 'sheet' }, body),
  )

const body = renderToStaticMarkup(
  h(
    'main',
    { className: 'page' },
    h('h1', { className: 'mb-6 text-xl font-bold' }, 'Unit C3: one page, two readings'),
    h(
      'div',
      { className: 'pair' },
      column(
        'print',
        '/pages/print -> PrintBlocks (printSheetBlocks over the page body)',
        h(PrintBlocks, { blocks: rows, locale: 'en' }),
      ),
      column(
        'public link',
        '/p/<token> -> Reader (buildPublicView, then ReaderBlocks)',
        h(ReaderBlocks, {
          blocks: view.blocks,
          address: '/p/ABCDEFGHJKMNPQRSTVWXYZ0123',
          t,
          locale: 'en',
        }),
      ),
    ),
  ),
)

const markup = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>C3 blocks: print and public link</title>
<style>__CSS__</style></head>
<body class="bg-neutral-100 text-neutral-900">${body}</body>
</html>
`

/**
 * The app's own stylesheet would be compiled here through `@tailwindcss/postcss`, the way the app
 * builds it. On this box that plugin dies with SIGBUS before it returns anything, even on a two line
 * input, so the pair below is framed by a small sheet of its own instead: same page width, same body
 * text, no utility classes. What the screenshots then show is the structure and the content of both
 * readings, not the styled result.
 */
const sheet = `
  body { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; background: #f5f5f5; color: #171717; }
  main { max-width: 1440px; margin: 0 auto; padding: 32px; }
  h1 { font-size: 20px; margin: 0 0 24px; }
  h2 { font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: #737373; margin: 0 0 4px; }
  .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; }
  section > p { font-size: 12px; color: #737373; margin: 0 0 16px; }
  .sheet { background: #fff; border: 1px solid #e5e5e5; border-radius: 8px; padding: 24px; max-width: 720px; }
  .sheet table { border-collapse: collapse; }
  .sheet td, .sheet th { border: 1px solid #a3a3a3; padding: 2px 6px; font-size: 12px; }
  .sheet img { max-width: 100%; }
  .sheet ol, .sheet ul { padding-inline-start: 24px; }
  .sheet pre { white-space: pre-wrap; font-size: 12px; background: #f5f5f5; padding: 8px; }
  .sheet blockquote { border-inline-start: 2px solid #d4d4d4; margin: 8px 0; padding-inline-start: 12px; }
  .sheet hr { border: 0; border-top: 1px solid #a3a3a3; }
  /* The heading's copy-anchor is revealed on hover in the app; a still image shows it at rest. */
  .sheet h1 a, .sheet h2 a, .sheet h3 a, .sheet h4 a, .sheet h5 a, .sheet h6 a { opacity: 0; }
`

/**
 * The equation block loads KaTeX after hydration, so a static render holds its stored tex. The harness
 * draws the formula with the same KaTeX the editor uses, so the pair shows what a browser shows.
 */
async function formula(markupHtml: string): Promise<string> {
  try {
    const katex = (await import('katex')).default
    const html = katex.renderToString('E = mc^2', { displayMode: true, throwOnError: false })
    return markupHtml.replace(/<code dir="ltr"[^>]*>E = mc\^2<\/code>/g, html)
  } catch {
    return markupHtml
  }
}

async function katexCss(): Promise<string> {
  try {
    const { readFileSync } = await import('node:fs')
    return readFileSync(
      new URL('../../../node_modules/katex/dist/katex.min.css', import.meta.url),
      'utf8',
    )
  } catch {
    return ''
  }
}

async function main(): Promise<void> {
  const css = sheet + (await katexCss())
  const page = await formula(markup.replace('__CSS__', css))
  writeFileSync(out, page)
  console.log(`[render] wrote ${out} (${css.length} bytes of css)`)
}

void main().catch((error) => {
  console.error('[render] failed:', error)
  process.exitCode = 1
})
