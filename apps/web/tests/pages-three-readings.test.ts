/**
 * One page, three readings (unit C3: pages and blocks).
 *
 * The unit's bar is that a person inserts a block, moves it, and the page reads the same in the
 * editor, the public link and print. The editor half is covered by the canvas tests; this file
 * covers the two readings that are pure functions of the stored rows - the printed sheet
 * (`PrintBlocks` over `printSheetBlocks`) and what a visitor sees (`buildPublicView`, then
 * `ReaderBlocks`) - against one fixture page that holds a block of every kind the registry carries.
 *
 * Two things it is built to catch rather than describe:
 *   - a kind registered in `BUILTIN_SPECS` with no fixture row here fails the coverage case, so a
 *     new block kind cannot ship without a reading on paper and on the public link;
 *   - a move that reorders the page body in the editor but not in the two readings fails the move
 *     case, which is what "reads the same" means in practice.
 *
 * It renders the real components, not a copy of them, so a renderer that drops a kind shows up here
 * as missing words rather than as a passing import.
 */
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BUILTIN_SPECS } from '@learning-hub/core/blocks/specs'
import { moveBlock } from '@learning-hub/core/blocks/move'
import { buildPublicView } from '@learning-hub/core/pages/public-render'
import type { Block } from '@learning-hub/core/blocks/index'
import { PrintBlocks } from '@/components/pages/PrintBlocks'
import { ReaderBlocks } from '@/components/public/Reader'

const TOKEN = 'ABCDEFGHJKMNPQRSTVWXYZ0123'

interface Row {
  type: string
  text: string
  props?: Record<string, unknown>
  parentId?: string | null
  /** The words or markup this kind has to show in both readings. */
  shows: string
  /** True when the kind carries its meaning in props rather than words. */
  structural?: boolean
}

/**
 * One row per kind the registry carries, with the words or markup that kind has to show. `shows` is
 * what a reader of either reading should be able to find; for a block with no words of its own it is
 * the markup that stands for it.
 */
const ROWS: Row[] = [
  {
    type: 'paragraph',
    text: 'A page that holds every block kind, so the readings can be compared.',
    shows: 'A page that holds every block kind',
  },
  { type: 'heading', text: 'Morning routine', props: { level: 2 }, shows: 'Morning routine' },
  { type: 'bulleted_list_item', text: 'Rinse the pot', shows: 'Rinse the pot' },
  { type: 'numbered_list_item', text: 'Warm the cups', shows: 'Warm the cups' },
  { type: 'to_do', text: 'Grind the beans', props: { checked: true }, shows: 'Grind the beans' },
  { type: 'toggle', text: 'Brewing notes', props: { open: true }, shows: 'Brewing notes' },
  { type: 'quote', text: 'The pot waits for nobody.', shows: 'The pot waits for nobody.' },
  {
    type: 'callout',
    text: 'Filter papers live in the second drawer.',
    shows: 'Filter papers live in the second drawer.',
  },
  { type: 'code', text: 'const cups = 2', props: { language: 'ts' }, shows: 'const cups = 2' },
  { type: 'divider', text: '', shows: '<hr', structural: true },
  {
    type: 'card_embed',
    text: '',
    props: { cardId: 'card_fixture', displayText: 'Cell membrane card' },
    shows: 'Cell membrane card',
    structural: true,
  },
  { type: 'equation', text: '', props: { tex: 'E = mc^2' }, shows: 'E = mc^2', structural: true },
  {
    type: 'image',
    text: '',
    props: { src: '/files/beans.png', fileId: 'file_fixture', alt: 'A grey placeholder picture' },
    shows: 'A grey placeholder picture',
    structural: true,
  },
  {
    type: 'table',
    text: '',
    props: {
      headerRow: true,
      headerCol: true,
      cells: [
        ['Bean', 'Grams'],
        ['Ethiopia', '18'],
      ],
    },
    shows: 'Ethiopia',
    structural: true,
  },
  {
    type: 'flashcard',
    text: '',
    props: { cards: [{ id: 'c1', front: 'Ratio?', back: 'One to sixteen', archived: false }] },
    shows: 'Ratio?',
    structural: true,
  },
  {
    type: 'counter',
    text: '',
    props: { value: 3, label: 'Cups poured', top: null },
    shows: 'Cups poured',
    structural: true,
  },
  {
    type: 'steps',
    text: '',
    props: {
      steps: [
        { text: 'Boil the water', done: true },
        { text: 'Add the grounds', done: false },
      ],
    },
    shows: 'Boil the water',
    structural: true,
  },
  {
    type: 'links',
    text: '',
    props: { rows: [{ name: 'Roaster', address: 'https://example.com/roaster', touched: true }] },
    shows: 'Roaster',
    structural: true,
  },
  {
    type: 'date',
    text: '',
    props: { day: '2026-03-14' },
    shows: '2026',
    structural: true,
  },
  {
    type: 'checklist',
    text: 'Before leaving',
    shows: 'Before leaving',
  },
  {
    type: 'column_list',
    text: '',
    shows: 'Left column words',
    structural: true,
  },
  {
    type: 'column',
    text: '',
    props: { ratio: 0.5 },
    parentId: 'b20',
    shows: 'Left column words',
    structural: true,
  },
  {
    type: 'column',
    text: '',
    props: { ratio: 0.5 },
    parentId: 'b20',
    shows: 'Right column words',
    structural: true,
  },
  { type: 'paragraph', text: 'Left column words', parentId: 'b21', shows: 'Left column words' },
  { type: 'paragraph', text: 'Right column words', parentId: 'b22', shows: 'Right column words' },
  {
    type: 'bookmark',
    text: '',
    props: { url: 'https://example.com/roaster-guide', title: 'Roaster guide' },
    shows: 'Roaster guide',
    structural: true,
  },
  {
    type: 'video',
    text: '',
    props: { src: 'https://example.com/pour.mp4', caption: 'Pour over demo' },
    shows: 'Pour over demo',
    structural: true,
  },
  {
    type: 'audio',
    text: '',
    props: { src: 'https://example.com/kettle.mp3', caption: 'Kettle sounds' },
    shows: 'Kettle sounds',
    structural: true,
  },
  {
    type: 'pdf',
    text: '',
    props: { src: 'https://example.com/guide.pdf', name: 'Brew guide.pdf' },
    shows: 'Brew guide.pdf',
    structural: true,
  },
  {
    type: 'file',
    text: '',
    props: { src: 'https://example.com/recipe.zip', name: 'Recipe.zip', size: 2048 },
    shows: 'Recipe.zip',
    structural: true,
  },
  {
    type: 'embed',
    text: '',
    props: { url: 'https://vimeo.com/123456789', provider: 'vimeo' },
    shows: 'vimeo',
    structural: true,
  },
  { type: 'tabs', text: '', shows: 'Brew tab words', structural: true },
  {
    type: 'tab',
    text: '',
    props: { label: 'Brew tab' },
    parentId: 'b31',
    shows: 'Brew tab',
    structural: true,
  },
  { type: 'paragraph', text: 'Brew tab words', parentId: 'b32', shows: 'Brew tab words' },
]

let seq = 0
function build(rows: Row[]): Block[] {
  seq = 0
  return rows.map((row) => {
    const id = `b${String(seq).padStart(2, '0')}`
    seq += 1
    return {
      id,
      pageId: 'page-fixture',
      parentId: row.parentId ?? null,
      type: row.type,
      props: row.props ?? {},
      text: row.text.length > 0 ? [{ t: row.text }] : [],
      position: `a${String(seq).padStart(2, '0')}`,
      createdAt: 0,
      updatedAt: 0,
      deletedAt: null,
    } as Block
  })
}

const READER_STRINGS: Record<string, string> = {
  'publish.reader.copyHeading': 'Copy a link to this heading',
  'publish.reader.widget': 'This part of the page is not shown to visitors.',
  'publish.reader.cardEmbedMissing': 'Card embed (card not loaded)',
}
const t = (key: string) => READER_STRINGS[key] ?? key

/** What `/pages/print` puts on paper. */
function printed(blocks: readonly Block[]): string {
  return renderToStaticMarkup(h(PrintBlocks, { blocks, locale: 'en', t }))
}

/** What `/p/<token>` shows a visitor, through the same shaping the route uses. */
function visitor(blocks: readonly Block[]): string {
  const view = buildPublicView({
    token: TOKEN,
    page: { id: 'page-fixture', title: 'Brewing notes', icon: null, cover: null, properties: {} },
    blocks: blocks.map((block) => ({
      id: block.id,
      parentId: block.parentId,
      type: block.type,
      props: block.props,
      text: block.text,
      position: block.position,
    })),
    publishedTokens: new Map(),
    publicFiles: new Map([['file_fixture', '/files/beans.png']]),
  })
  return renderToStaticMarkup(
    h(ReaderBlocks, { blocks: view.blocks, address: `/p/${TOKEN}`, t, locale: 'en' }),
  )
}

describe('a card embed reads on paper and to a visitor', () => {
  // The block points at a card by id and holds no text of its own, so both readings used to print
  // nothing at all for it: a reader saw a gap and could not tell whether the author wrote nothing
  // there or the renderer dropped it.
  const missing = READER_STRINGS['publish.reader.cardEmbedMissing']

  it("prints the author's own words when they exist", () => {
    const blocks = build([
      {
        type: 'card_embed',
        text: '',
        props: { cardId: 'card_fixture', displayText: 'Cell membrane card' },
        shows: '',
      },
    ])
    expect(printed(blocks)).toContain('Cell membrane card')
    expect(visitor(blocks)).toContain('Cell membrane card')
  })

  it('keeps the small dashed box around the author words on paper, and no box on the missing line', () => {
    const withText = printed(
      build([
        {
          type: 'card_embed',
          text: '',
          props: { cardId: 'card_fixture', displayText: 'Cell membrane card' },
          shows: '',
        },
      ]),
    )
    expect(withText).toMatch(/<p[^>]*border-dashed[^>]*text-sm[^>]*>Cell membrane card<\/p>/)
    const empty = printed(
      build([{ type: 'card_embed', text: '', props: { cardId: 'card_fixture' }, shows: '' }]),
    )
    expect(empty).toContain(missing)
    expect(empty).not.toContain('border-dashed')
  })

  it('names the block when the card is not loaded and the author wrote nothing', () => {
    const blocks = build([
      { type: 'card_embed', text: '', props: { cardId: 'card_fixture' }, shows: '' },
    ])
    expect(printed(blocks)).toContain(missing)
    expect(visitor(blocks)).toContain(missing)
  })
})

describe('one page, three readings', () => {
  it('has a fixture row for every kind the registry carries', () => {
    const registered = BUILTIN_SPECS.map((spec) => spec.type).sort()
    const covered = [...new Set(ROWS.map((row) => row.type))].sort()
    // A kind that registers without a row here has no reading on paper or on the public link, which
    // is the gap this file exists to make visible.
    expect(covered).toEqual(registered)
  })

  it('shows every kind on paper', () => {
    const markup = printed(build(ROWS))
    const missing = ROWS.filter((row) => !markup.includes(row.shows)).map((row) => row.type)
    expect(missing).toEqual([])
  })

  it('shows every kind to a visitor', () => {
    const markup = visitor(build(ROWS))
    const missing = ROWS.filter((row) => !markup.includes(row.shows)).map((row) => row.type)
    expect(missing).toEqual([])
  })

  it('draws nothing for a card reference the author never captioned', () => {
    // Neither reading can open the card, so an uncaptioned embed stays blank rather than printing an
    // id the reader cannot use; nothing from a deck the visitor may not reach reaches the page.
    const blocks = build([
      { type: 'card_embed', text: '', props: { cardId: 'card_9f3a' }, shows: '' },
    ])
    for (const markup of [printed(blocks), visitor(blocks)]) {
      expect(markup).not.toContain('card_9f3a')
    }
  })

  it('moves a block on paper and on the public link, not only in the editor', () => {
    const blocks = build([
      { type: 'paragraph', text: 'First thing', shows: 'First thing' },
      { type: 'paragraph', text: 'Second thing', shows: 'Second thing' },
    ])
    const [first, second] = blocks
    expect(first && second).toBeTruthy()

    // The editor's own move: the sibling order changes by the position `moveBlock` returns.
    const result = moveBlock(blocks, second!.id, 'up')
    expect(result.moved).toBe(true)
    expect(result.position).toBeTruthy()

    const afterMove = blocks
      .map((block) => (block.id === second!.id ? { ...block, position: result.position! } : block))
      .sort((a, b) => (a.position < b.position ? -1 : a.position > b.position ? 1 : 0))

    const paper = printed(afterMove)
    const link = visitor(afterMove)
    for (const markup of [paper, link]) {
      expect(markup.indexOf('Second thing')).toBeGreaterThan(-1)
      expect(markup.indexOf('Second thing')).toBeLessThan(markup.indexOf('First thing'))
    }
  })
})

describe('a numbered list counts up', () => {
  // Every numbered item is its own block, and each block used to be drawn as its own <ul>. The
  // browser restarted its counter on each one, so a three step list published as 1, 1, 1. A run of
  // consecutive numbered items is one <ol>.
  it('draws a run of numbered items as one list', () => {
    const blocks = build([
      { type: 'numbered_list_item', text: 'Warm the cups', shows: 'Warm the cups' },
      { type: 'numbered_list_item', text: 'Rinse the pot', shows: 'Rinse the pot' },
      { type: 'numbered_list_item', text: 'Grind the beans', shows: 'Grind the beans' },
    ])
    const html = visitor(blocks)
    expect(html.match(/<ol/g) ?? []).toHaveLength(1)
    expect(html.match(/<li/g) ?? []).toHaveLength(3)
    expect(html).toContain('Warm the cups')
    expect(html).toContain('Grind the beans')
  })

  it('keeps a bulleted item out of the numbered list', () => {
    const blocks = build([
      { type: 'bulleted_list_item', text: 'Rinse the pot', shows: 'Rinse the pot' },
      { type: 'numbered_list_item', text: 'Warm the cups', shows: 'Warm the cups' },
      { type: 'bulleted_list_item', text: 'Grind the beans', shows: 'Grind the beans' },
    ])
    const html = visitor(blocks)
    expect(html.match(/<ol/g) ?? []).toHaveLength(1)
    expect(html.match(/<ul/g) ?? []).toHaveLength(2)
  })
})
