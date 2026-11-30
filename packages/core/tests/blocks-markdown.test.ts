/**
 * Block Markdown mapping (BLK-009, BLK-021): export, import and the lossless round trip.
 */
import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import {
  defaultRegistry,
  exportMarkdown,
  importMarkdown,
  insertBlock,
  newBlockId,
  parseBlock,
  resetBlockIdState,
  serializeBlock,
  textToRuns,
  toPlainText,
  UNSUPPORTED_TYPE,
  type Block,
  type BlockMap,
} from '../src/blocks'
import { parseBullets } from '../src/notes'

const reg = defaultRegistry
let counter = 0
const idFactory = () => `b${String(++counter).padStart(6, '0')}`

function roundTrip(blocks: BlockMap) {
  const md = exportMarkdown(reg, blocks)
  counter = 0
  const { blocks: back, warnings } = importMarkdown(reg, md, {
    pageId: 'p',
    newId: idFactory,
    now: 1,
  })
  return { md, back, warnings }
}

/** Shape of a tree without ids and timestamps, for comparing before and after. */
function shape(blocks: Iterable<Block>, parentId: string | null = null): unknown[] {
  const all = [...blocks]
  return all
    .filter((b) => b.parentId === parentId)
    .sort((a, b) =>
      a.position < b.position ? -1 : a.position > b.position ? 1 : a.id < b.id ? -1 : 1,
    )
    .map((b) => ({
      type: b.type,
      props: Object.fromEntries(Object.entries(b.props).filter(([k]) => k !== '_v')),
      text: b.text,
      children: shape(all, b.id),
    }))
}

function mk(
  items: Array<{ type: string; text?: string; props?: unknown; parent?: number }>,
): BlockMap {
  resetBlockIdState()
  let blocks: BlockMap = new Map()
  const ids: string[] = []
  items.forEach((it, i) => {
    const id = newBlockId(1000 + i)
    ids.push(id)
    blocks = insertBlock(reg, blocks, {
      id,
      pageId: 'p',
      type: it.type,
      props: it.props,
      parentId: it.parent === undefined ? null : ids[it.parent],
      text: it.text === undefined ? [] : textToRuns(it.text),
      now: 1,
    }).blocks
  })
  return blocks
}

describe('export', () => {
  it('writes the documented syntax', () => {
    const md = exportMarkdown(
      reg,
      mk([
        { type: 'heading', text: 'Title', props: { level: 2 } },
        { type: 'paragraph', text: 'Hello *world*' },
        { type: 'bulleted_list_item', text: 'one' },
        { type: 'to_do', text: 'done', props: { checked: true }, parent: 2 },
        { type: 'numbered_list_item', text: 'first' },
        { type: 'quote', text: 'quoted' },
        { type: 'callout', text: 'careful', props: { kind: 'warning' } },
        { type: 'code', text: 'a\nb', props: { language: 'ts' } },
        { type: 'divider' },
      ]),
    )
    expect(md).toContain('## Title')
    expect(md).toContain('Hello \\*world\\*')
    expect(md).toContain('- one\n  - [x] done')
    expect(md).toContain('1. first')
    expect(md).toContain('> quoted')
    expect(md).toContain('> [!warning] careful')
    expect(md).toContain('```ts\na\nb\n```')
    expect(md).toContain('---')
  })
  it('skips deleted blocks', () => {
    const blocks = new Map(
      mk([
        { type: 'paragraph', text: 'keep' },
        { type: 'paragraph', text: 'gone' },
      ]),
    )
    const second = [...blocks.values()][1]
    blocks.set(second.id, { ...second, deletedAt: 5 })
    expect(exportMarkdown(reg, blocks)).not.toContain('gone')
  })
})

describe('round trip', () => {
  it('keeps structure, props and text for each built-in type', () => {
    const blocks = mk([
      { type: 'heading', text: 'T', props: { level: 3 } },
      { type: 'paragraph', text: 'p1' },
      { type: 'paragraph', text: 'p2 with\nbreak' },
      { type: 'paragraph' },
      { type: 'bulleted_list_item', text: 'a' },
      { type: 'numbered_list_item', text: 'n', parent: 4 },
      { type: 'to_do', text: 't', props: { checked: true } },
      { type: 'quote', text: 'q1\nq2' },
      { type: 'callout', text: 'c', props: { kind: 'tip' } },
      { type: 'code', text: 'x\n\ny', props: { language: 'py' } },
      { type: 'equation', props: { tex: 'a^2+b^2' } },
      { type: 'divider' },
      { type: 'image', props: { src: 'https://a.test/i.png', alt: 'an image' } },
    ])
    const { back } = roundTrip(blocks)
    expect(shape(back)).toEqual(shape(blocks.values()))
  })
  it('toggle and extra props use a carrier and survive', () => {
    const blocks = mk([
      { type: 'toggle', text: 'more', props: { open: true } },
      { type: 'paragraph', text: 'inside', parent: 0 },
      { type: 'callout', text: 'c', props: { kind: 'info', icon: 'star', color: 'red' } },
      { type: 'image', text: 'caption', props: { src: 's.png', alt: 'a', width: 300 } },
      { type: 'heading', text: 'h', props: { level: 1, anchor: 'x' } },
    ])
    const { md, back } = roundTrip(blocks)
    expect(md).toContain('<!--lh:block')
    expect(shape(back)).toEqual(shape(blocks.values()))
  })
  it('an unsupported block is written back as the original type', () => {
    const raw = {
      id: 'u1',
      pageId: 'p',
      type: 'future_widget',
      props: { k: [1, 2] },
      text: [{ t: 'hi' }],
      position: 'm',
      createdAt: 1,
      updatedAt: 1,
    }
    const block = parseBlock(reg, raw)
    expect(block.type).toBe(UNSUPPORTED_TYPE)
    const { back } = roundTrip(new Map([[block.id, block]]))
    expect(back).toHaveLength(1)
    const written = serializeBlock(back[0])
    expect(written.type).toBe('future_widget')
    expect(written.props).toEqual({ k: [1, 2] })
  })
  it('text that looks like syntax stays text', () => {
    const lines = [
      '# not heading',
      '- not bullet',
      '1. not number',
      '> not quote',
      '---',
      '```',
      '$$',
      '[ ] x',
      ' leading space',
      '<!--lh:block {}-->',
      '|a|b|',
    ]
    const blocks = mk(lines.map((text) => ({ type: 'paragraph', text })))
    const { back } = roundTrip(blocks)
    expect(shape(back)).toEqual(shape(blocks.values()))
  })
  it('Arabic text with marks and mixed direction round trips', () => {
    const blocks = mk([
      { type: 'heading', text: 'عنوان الدرس', props: { level: 1 } },
      { type: 'paragraph', text: 'مرحبا بكم في Learning Hub 123 وَ سَلام' },
      { type: 'bulleted_list_item', text: 'بند أول' },
    ])
    const { back } = roundTrip(blocks)
    expect(shape(back)).toEqual(shape(blocks.values()))
  })
  it('random trees round trip (property test)', () => {
    const types = [
      'paragraph',
      'heading',
      'bulleted_list_item',
      'numbered_list_item',
      'to_do',
      'quote',
      'callout',
      'code',
      'divider',
      'toggle',
      'equation',
    ]
    const text = fc.string({ maxLength: 12 })
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.constantFrom(...types), text, fc.nat({ max: 6 })), { maxLength: 14 }),
        (items) => {
          resetBlockIdState()
          let blocks: BlockMap = new Map()
          const ids: string[] = []
          for (const [type, t, p] of items) {
            const id = newBlockId(1000 + ids.length)
            try {
              const parentId = ids.length > 0 && p < ids.length ? ids[p] : null
              blocks = insertBlock(reg, blocks, {
                id,
                pageId: 'p',
                type,
                parentId,
                text: reg.get(type)?.holdsText ? textToRuns(t) : [],
                now: 1,
              }).blocks
              ids.push(id)
            } catch {
              // the model rejected this nesting; skip it
            }
          }
          const { back } = roundTrip(blocks)
          expect(shape(back)).toEqual(shape(blocks.values()))
        },
      ),
      { seed: 20261129, numRuns: 400 },
    )
  })
})

describe('import', () => {
  it('reads plain foreign Markdown', () => {
    counter = 0
    const { blocks } = importMarkdown(reg, '# Hi\n\nText here\n\n- a\n  - b\n- [ ] c\n', {
      pageId: 'p',
      newId: idFactory,
    })
    expect(blocks.map((b) => b.type)).toEqual([
      'heading',
      'paragraph',
      'bulleted_list_item',
      'bulleted_list_item',
      'to_do',
    ])
    expect(blocks[3].parentId).toBe(blocks[2].id)
    expect(blocks.every((b) => b.pageId === 'p')).toBe(true)
  })
  it('flattens nesting past the depth cap and warns', () => {
    const md = Array.from({ length: 20 }, (_, i) => `${'  '.repeat(i)}- n${i}`).join('\n')
    counter = 0
    const { blocks, warnings } = importMarkdown(reg, md, {
      pageId: 'p',
      newId: idFactory,
      maxDepth: 6,
    })
    expect(blocks).toHaveLength(20)
    expect(warnings.length).toBe(1)
    const depth = (b: Block): number =>
      b.parentId ? 1 + depth(blocks.find((x) => x.id === b.parentId)!) : 0
    expect(Math.max(...blocks.map(depth))).toBeLessThanOrEqual(5)
  })
  it('ignores a broken carrier but keeps the text', () => {
    counter = 0
    const { blocks } = importMarkdown(reg, '<!--lh:block {not json-->hello', {
      pageId: 'p',
      newId: idFactory,
    })
    expect(toPlainText(blocks[0].text)).toContain('hello')
  })
  it('never throws on hostile input', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (s) => {
        counter = 0
        importMarkdown(reg, s, { pageId: 'p', newId: idFactory })
      }),
      { seed: 20261129, numRuns: 1500 },
    )
  })
  it('positions are ordered inside each parent', () => {
    counter = 0
    const { blocks } = importMarkdown(reg, '- a\n- b\n- c\n- d', { pageId: 'p', newId: idFactory })
    const keys = blocks.map((b) => b.position)
    expect([...keys].sort()).toEqual(keys)
  })
})

describe('compatibility with the current note bullets (BLK-009)', () => {
  it('a plain bullet note imports to one bullet block per line the old parser reads', () => {
    const note = '- alpha\n- beta\n  - gamma\n- delta'
    const old = parseBullets(note)
    counter = 0
    const { blocks } = importMarkdown(reg, note, { pageId: 'p', newId: idFactory })
    expect(blocks).toHaveLength(old.length)
  })
})

describe('block id tokens (^ID)', () => {
  const ID = '01HZX3K9M2Q4R5T6V7W8X9Y0ZA'
  const ID2 = '01HZX3K9M2Q4R5T6V7W8X9Y0ZB'
  const run = (md: string) => {
    counter = 0
    return importMarkdown(reg, md, { pageId: 'p', newId: idFactory })
  }

  it('adopts a trailing token on paragraphs, headings, list items, tasks and quotes', () => {
    const lower = ID2.toLowerCase()
    const { blocks, warnings } = run(
      `para ^${ID}\n\n# Head ^${lower}\n\n- item ^01HZX3K9M2Q4R5T6V7W8X9Y0ZC\n- [ ] task ^01HZX3K9M2Q4R5T6V7W8X9Y0ZD\n\n> quoted\n> more ^01HZX3K9M2Q4R5T6V7W8X9Y0ZE\n`,
    )
    expect(warnings).toEqual([])
    expect(blocks.map((b) => b.id)).toEqual([
      ID,
      ID2,
      '01HZX3K9M2Q4R5T6V7W8X9Y0ZC',
      '01HZX3K9M2Q4R5T6V7W8X9Y0ZD',
      '01HZX3K9M2Q4R5T6V7W8X9Y0ZE',
    ])
    expect(blocks.map((b) => toPlainText(b.text))).toEqual([
      'para',
      'Head',
      'item',
      'task',
      'quoted\nmore',
    ])
  })

  it('adopts an own-line token for the block above it, including fences', () => {
    const { blocks } = run(`text\n^${ID}\n\n\`\`\`js\ncode\n\`\`\`\n^${ID2}\n`)
    expect(blocks.map((b) => [b.type, b.id])).toEqual([
      ['paragraph', ID],
      ['code', ID2],
    ])
    expect(toPlainText(blocks[0].text)).toBe('text')
  })

  it('keeps the first of two equal ids and warns about the repeat', () => {
    const { blocks, warnings } = run(`one ^${ID}\n\ntwo ^${ID}\n`)
    expect(blocks[0].id).toBe(ID)
    expect(blocks[1].id).not.toBe(ID)
    expect(warnings.some((w) => w.includes('repeated block id'))).toBe(true)
  })

  it('leaves malformed, escaped and mid-line tokens as text', () => {
    const { blocks } = run(`a ^short\n\nb \\^${ID}\n\nc ^${ID} d\n`)
    expect(blocks.map((b) => b.id)).toEqual(['b000001', 'b000002', 'b000003'])
    expect(toPlainText(blocks[1].text)).toBe(`b ^${ID}`)
  })

  it('exports no tokens by default and tokens on request', () => {
    const { blocks } = run(`para ^${ID}\n\n# Head ^${ID2}\n\n---\n^01HZX3K9M2Q4R5T6V7W8X9Y0ZC\n`)
    const map: BlockMap = new Map(blocks.map((b) => [b.id, b]))
    expect(exportMarkdown(reg, map)).not.toContain('^')
    const md = exportMarkdown(reg, map, { blockIds: true })
    expect(md).toBe(`para ^${ID}\n\n# Head ^${ID2}\n\n---\n^01HZX3K9M2Q4R5T6V7W8X9Y0ZC\n`)
    const only = exportMarkdown(reg, map, { blockIds: new Set([ID2]) })
    expect(only).toContain(`# Head ^${ID2}`)
    expect(only).not.toContain(ID)
  })

  it('round trips ids through export and import, including nested items', () => {
    const md = `- parent ^${ID}\n  - child ^${ID2}\n`
    const first = run(md)
    const map: BlockMap = new Map(first.blocks.map((b) => [b.id, b]))
    expect(exportMarkdown(reg, map, { blockIds: true })).toBe(md)
  })

  it('escapes text that only looks like a token so a plain export never invents an id', () => {
    const block = parseBlock(
      reg,
      { id: 'x1', type: 'paragraph', text: textToRuns(`talk about ^${ID}`), position: 'a' },
      'p',
    )
    const map: BlockMap = new Map([[block.id, block]])
    const md = exportMarkdown(reg, map)
    counter = 0
    const back = importMarkdown(reg, md, { pageId: 'p', newId: idFactory })
    expect(back.blocks[0].id).toBe('b000001')
    expect(toPlainText(back.blocks[0].text)).toBe(`talk about ^${ID}`)
  })
})
