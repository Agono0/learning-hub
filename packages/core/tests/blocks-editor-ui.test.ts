import { describe, expect, it } from 'vitest'

/** True when every field the spec coerces accepts the value this table gives it. */
function acceptsProps(
  spec: {
    coerce: Record<string, (v: unknown) => { ok: boolean }>
    defaultProps?: Record<string, unknown>
  },
  props: Record<string, unknown>,
): boolean {
  const merged = { ...spec.defaultProps, ...props } as Record<string, unknown>
  return Object.entries(spec.coerce).every(([key, coerce]) => coerce(merged[key]).ok)
}

import {
  BLOCK_MENU_ITEMS,
  TABLE_LIMITS,
  TURN_INTO_TARGETS,
  addCard,
  archiveCard,
  createTable,
  defaultRegistry,
  deleteCol,
  deleteRow,
  detectAutoformat,
  detectBlockMenu,
  exportMarkdown,
  filterBlockMenu,
  importMarkdown,
  insertCol,
  insertRow,
  moveCard,
  moveCol,
  moveRow,
  newBlockId,
  nextCell,
  parseGrid,
  pasteGrid,
  readCards,
  readTable,
  removeCard,
  reviewable,
  setCell,
  toBlockMap,
  shuffled,
  tableToMarkdown,
  turnIntoOptions,
  turnIntoProps,
  turnIntoTarget,
  updateCard,
} from '../src/blocks/index'

describe('table model', () => {
  it('reads any props into a rectangular grid and never an empty one', () => {
    expect(readTable({}).cells).toEqual([['', '']])
    expect(readTable({ cells: [['a'], ['b', 'c']] }).cells).toEqual([
      ['a', ''],
      ['b', 'c'],
    ])
    expect(readTable({ cells: [] }).cells.length).toBe(1)
  })

  it('clamps cells, rows and columns to the limits', () => {
    const big = readTable({ cells: [['x'.repeat(TABLE_LIMITS.cell + 5)]] })
    expect(big.cells[0]![0]!.length).toBe(TABLE_LIMITS.cell)
    expect(createTable(999, 999).cells.length).toBe(TABLE_LIMITS.rows)
    expect(createTable(999, 999).cells[0]!.length).toBe(TABLE_LIMITS.cols)
    let t = createTable(1, 1)
    for (let i = 0; i < 400; i++) t = insertRow(t, 0)
    expect(t.cells.length).toBe(TABLE_LIMITS.rows)
    for (let i = 0; i < 40; i++) t = insertCol(t, 0)
    expect(t.cells[0]!.length).toBe(TABLE_LIMITS.cols)
  })

  it('edits, inserts, deletes and moves rows and columns', () => {
    let t = createTable(2, 2)
    t = setCell(t, 0, 0, 'a')
    t = setCell(t, 1, 1, 'd')
    t = insertRow(t, 1)
    expect(t.cells.map((r) => r.join('|'))).toEqual(['a|', '|', '|d'])
    t = moveRow(t, 2, 0)
    expect(t.cells[0]).toEqual(['', 'd'])
    t = insertCol(t, 0)
    expect(t.cells[0]).toEqual(['', '', 'd'])
    t = moveCol(t, 2, 0)
    expect(t.cells[0]).toEqual(['d', '', ''])
    t = deleteCol(t, 0)
    t = deleteRow(t, 0)
    expect(t.cells.length).toBe(2)
    expect(setCell(t, 9, 9, 'x')).toBe(t)
  })

  it('keeps one cell when the last row and column are deleted', () => {
    const t = createTable(1, 1)
    expect(deleteRow(t, 0)).toBe(t)
    expect(deleteCol(t, 0)).toBe(t)
  })

  it('moves between cells with the keyboard rules', () => {
    const t = createTable(2, 2)
    expect(nextCell(t, { row: 0, col: 1 }, 'tab')).toEqual({ row: 1, col: 0 })
    expect(nextCell(t, { row: 1, col: 1 }, 'tab')).toBe('end')
    expect(nextCell(t, { row: 1, col: 0 }, 'shift-tab')).toEqual({ row: 0, col: 1 })
    expect(nextCell(t, { row: 0, col: 0 }, 'shift-tab')).toEqual({ row: 0, col: 0 })
    expect(nextCell(t, { row: 0, col: 0 }, 'left')).toEqual({ row: 0, col: 0 })
    expect(nextCell(t, { row: 1, col: 1 }, 'enter')).toBe('end')
  })

  it('pastes a grid, growing the table to fit', () => {
    const grid = parseGrid('a\tb\tc\n1\t2\t3')
    expect(grid).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ])
    const t = pasteGrid(createTable(1, 1), { row: 0, col: 1 }, grid)
    expect(t.cells).toEqual([
      ['', 'a', 'b', 'c'],
      ['', '1', '2', '3'],
    ])
    expect(parseGrid('just words')).toEqual([])
    expect(parseGrid('a,b\nc,d')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ])
  })

  it('writes a Markdown table with escaped pipes', () => {
    const t = setCell(createTable(2, 2), 0, 0, 'a|b')
    expect(tableToMarkdown(t)).toBe('| a\\|b |  |\n| --- | --- |\n|  |  |')
  })
})

describe('table and flashcard blocks in the registry', () => {
  it('registers both types and round trips them through Markdown', () => {
    expect(defaultRegistry.has('table')).toBe(true)
    expect(defaultRegistry.has('flashcard')).toBe(true)
    const md =
      '<!--lh:block {"type":"table","props":{"headerRow":true,"headerCol":false,"cells":[["a","b"],["c","d"]]}}-->\n'
    const blocks = importMarkdown(defaultRegistry, md, { pageId: 'p', newId: newBlockId }).blocks
    const table = blocks.find((b) => b.type === 'table')
    expect(table?.props.cells).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ])
    const again = importMarkdown(
      defaultRegistry,
      exportMarkdown(defaultRegistry, toBlockMap(blocks)),
      {
        pageId: 'p',
        newId: newBlockId,
      },
    ).blocks
    expect(again.find((b) => b.type === 'table')?.props.cells).toEqual(table?.props.cells)
  })
})

describe('flashcard model', () => {
  const base = [
    { id: 'a', front: 'A', back: 'a' },
    { id: 'b', front: 'B', back: 'b' },
  ]

  it('keeps ids stable across edits and moves', () => {
    let cards = updateCard(base, 'a', { front: 'A2' })
    cards = moveCard(cards, 'a', 1)
    expect(cards.map((c) => c.id)).toEqual(['b', 'a'])
    expect(cards[1]!.front).toBe('A2')
  })

  it('adds without repeating an id and archives instead of deleting', () => {
    expect(addCard(base, { id: 'a' })).toHaveLength(2)
    expect(addCard(base, { id: 'c', front: 'C' }, 0)[0]!.id).toBe('c')
    const archived = archiveCard(base, 'a')
    expect(archived[0]!.archived).toBe(true)
    expect(reviewable(archived).map((c) => c.id)).toEqual(['b'])
    expect(archiveCard(archived, 'a', false)[0]!.archived).toBeUndefined()
    expect(removeCard(base, 'a').map((c) => c.id)).toEqual(['b'])
  })

  it('reads only well formed cards and reviews only complete ones', () => {
    const cards = readCards({
      cards: [{ id: 'a', front: 'x', back: '' }, { id: 'a' }, { front: 'no id' }, 5],
    })
    expect(cards).toHaveLength(1)
    expect(reviewable(cards)).toHaveLength(0)
  })

  it('shuffles a copy and never the stored order', () => {
    const order = shuffled(base, () => 0)
    expect(base.map((c) => c.id)).toEqual(['a', 'b'])
    expect(order.map((c) => c.id)).toEqual(['b', 'a'])
  })
})

describe('turn into', () => {
  it("leaves out the block's own kind and keeps headings of other levels", () => {
    const options = turnIntoOptions({ type: 'heading', props: { level: 2 } }).map((t) => t.id)
    expect(options).not.toContain('h2')
    expect(options).toContain('h1')
    expect(options).toContain('text')
  })

  it('refuses leaf targets for a block with children and non text blocks entirely', () => {
    const ids = turnIntoOptions({ type: 'paragraph', props: {} }, { hasChildren: true }).map(
      (t) => t.id,
    )
    expect(ids).not.toContain('h1')
    expect(ids).not.toContain('code')
    expect(ids).toContain('quote')
    expect(turnIntoOptions({ type: 'table', props: {} })).toEqual([])
    expect(turnIntoOptions({ type: 'divider', props: {} })).toEqual([])
  })

  it('carries small settings across the same type and starts fresh across types', () => {
    const todo = turnIntoTarget('todo')!
    expect(turnIntoProps({ type: 'to_do', props: { checked: true } }, todo)).toEqual({
      checked: true,
    })
    expect(turnIntoProps({ type: 'paragraph', props: {} }, todo)).toEqual({ checked: false })
    const callout = turnIntoTarget('callout')!
    expect(
      turnIntoProps({ type: 'callout', props: { kind: 'tip', icon: 'x', color: '' } }, callout),
    ).toMatchObject({ kind: 'tip', icon: 'x' })
  })

  it('names only registered types with props the registry accepts', () => {
    for (const t of TURN_INTO_TARGETS) {
      const spec = defaultRegistry.get(t.type)!
      expect(spec, t.id).toBeDefined()
      expect(acceptsProps(spec, t.props), t.id).toBe(true)
    }
  })
})

describe('autoformat', () => {
  const run = (text: string, type = 'paragraph') => detectAutoformat(type, text, text.length)

  it('turns a typed prefix into the block it names', () => {
    expect(run('# ')).toMatchObject({ type: 'heading', props: { level: 1 }, text: '' })
    expect(run('### ')).toMatchObject({ props: { level: 3 } })
    expect(run('- ')).toMatchObject({ type: 'bulleted_list_item' })
    expect(run('* ')).toMatchObject({ type: 'bulleted_list_item' })
    expect(run('12. ')).toMatchObject({ type: 'numbered_list_item' })
    expect(run('[] ')).toMatchObject({ type: 'to_do', props: { checked: false } })
    expect(run('[x] ')).toMatchObject({ type: 'to_do', props: { checked: true } })
    expect(run('> ')).toMatchObject({ type: 'quote' })
    expect(run('+> ')).toMatchObject({ type: 'toggle' })
    expect(run('!> ')).toMatchObject({ type: 'callout' })
  })

  it('opens code, a divider and an equation on the last typed character', () => {
    expect(run('```')).toMatchObject({ type: 'code' })
    expect(run('---')).toMatchObject({ type: 'divider', followWithParagraph: true })
    expect(run('$$')).toMatchObject({ type: 'equation' })
  })

  it('ignores prefixes that are not at the start, not followed by a space, or in code', () => {
    expect(run('a # ')).toBeNull()
    expect(run('#')).toBeNull()
    expect(run('# ', 'code')).toBeNull()
    expect(run('- ', 'bulleted_list_item')).toBeNull()
    expect(detectAutoformat('paragraph', '# hello', 2)).toMatchObject({ text: 'hello' })
  })

  it('lets a heading change level', () => {
    expect(run('## ', 'heading')).toMatchObject({ props: { level: 2 } })
  })
})

describe('block menu', () => {
  it('opens only on a slash command with the caret at its end', () => {
    expect(detectBlockMenu('/', 1)).toEqual({ query: '' })
    expect(detectBlockMenu('/hea', 4)).toEqual({ query: 'hea' })
    expect(detectBlockMenu('a/hea', 5)).toBeNull()
    expect(detectBlockMenu('/hea', 2)).toBeNull()
    expect(detectBlockMenu('/he a', 5)).toBeNull()
  })

  it('ranks label prefixes, then keywords, then inner matches', () => {
    expect(filterBlockMenu('')).toHaveLength(BLOCK_MENU_ITEMS.length)
    expect(filterBlockMenu('tab')[0]!.id).toBe('table')
    expect(filterBlockMenu('todo')[0]!.id).toBe('todo')
    expect(filterBlockMenu('zzzz')).toEqual([])
    expect(filterBlockMenu('card')[0]!.id).toBe('flashcards')
  })

  it('names registered types with props the registry accepts and unique ids', () => {
    expect(new Set(BLOCK_MENU_ITEMS.map((i) => i.id)).size).toBe(BLOCK_MENU_ITEMS.length)
    for (const item of BLOCK_MENU_ITEMS) {
      const spec = defaultRegistry.get(item.type)!
      expect(spec, item.id).toBeDefined()
      expect(acceptsProps(spec, item.props)).toBe(true)
    }
  })
})
