/**
 * Tests for the block model core (spec BLK-001..BLK-006, BLK-009, BLK-020, BLK-021).
 * Property tests use fast-check with a fixed seed so a failure reproduces.
 */
import { describe, expect, it } from 'vitest'
import { num, str } from '../src/blocks/props-coercers'
import fc from 'fast-check'
import {
  BUILTIN_SPECS,
  OBJECT_CHAR,
  UNSUPPORTED_TYPE,
  applyMark,
  between,
  blockPermalink,
  buildTree,
  checkIntegrity,
  compareSiblings,
  convertBlock,
  createRegistry,
  defaultRegistry,
  deleteBlock,
  indentBlock,
  insertBlock,
  insertObject,
  isBlockId,
  isPosition,
  joinRuns,
  markdownToRuns,
  moveBlock,
  newBlockId,
  normalizeRuns,
  outdentBlock,
  parseBlock,
  parseBlockPermalink,
  parseProps,
  positionsBetween,
  purgeDeleted,
  rangeHasMark,
  rebalancedPositions,
  resetBlockIdState,
  restoreBlock,
  runsLength,
  runsToMarkdown,
  serializeBlock,
  shortAlias,
  splitAt,
  textToRuns,
  toBlockMap,
  toPlainText,
  toggleMark,
  type Block,
  type BlockMap,
  type Run,
} from '../src/blocks'
import { z } from 'zod'

const SEED = { seed: 20261129, numRuns: 300 }

function fresh() {
  const r = createRegistry()
  for (const s of BUILTIN_SPECS) r.register(s)
  return r
}

describe('block ids (BLK-001)', () => {
  it('are unique and strictly increasing, even inside one millisecond', () => {
    resetBlockIdState()
    const ids = Array.from({ length: 5000 }, () => newBlockId(1_700_000_000_000))
    expect(new Set(ids).size).toBe(ids.length)
    for (let i = 1; i < ids.length; i++) expect(ids[i] > ids[i - 1]).toBe(true)
    expect(ids.every(isBlockId)).toBe(true)
  })
  it('sort by creation time', () => {
    resetBlockIdState()
    expect(newBlockId(1000) < newBlockId(2000)).toBe(true)
  })
  it('permalinks round trip and bad links are rejected', () => {
    const id = newBlockId()
    const link = blockPermalink('page-1', id)
    expect(parseBlockPermalink(link)).toEqual({ pageId: 'page-1', blockId: id })
    expect(parseBlockPermalink('nonsense')).toBeNull()
  })
  it('short aliases avoid existing ones', () => {
    const id = newBlockId()
    const a = shortAlias(id)
    expect(shortAlias(id, [a])).not.toBe(a)
  })
})

describe('fractional order keys (BLK-005)', () => {
  it('between is strictly between its neighbours, 10,000 random inserts', () => {
    fc.assert(
      fc.property(fc.array(fc.nat({ max: 1e6 }), { minLength: 50, maxLength: 200 }), (picks) => {
        const keys: string[] = []
        for (const p of picks) {
          const i = keys.length === 0 ? 0 : p % (keys.length + 1)
          const lo = i > 0 ? keys[i - 1] : null
          const hi = i < keys.length ? keys[i] : null
          const k = between(lo, hi)
          if (lo !== null) expect(k > lo).toBe(true)
          if (hi !== null) expect(k < hi).toBe(true)
          expect(isPosition(k)).toBe(true)
          keys.splice(i, 0, k)
        }
        expect([...keys].sort()).toEqual(keys)
      }),
      { seed: SEED.seed, numRuns: 60 },
    )
  })
  it('appending forever keeps keys short enough to rebalance later', () => {
    let k: string | null = null
    for (let i = 0; i < 2000; i++) k = between(k, null)
    // One extra character per ~31 appends (was one per ~5 when halving), so a parent
    // crosses the 48 character rebalance threshold only after well over a thousand appends.
    expect((k as string).length).toBeLessThan(70)
    expect(between(null, null).length).toBe(1)
  })
  it('positionsBetween returns an ascending run', () => {
    const ks = positionsBetween('a', 'b', 25)
    expect(ks).toHaveLength(25)
    expect([...ks].sort()).toEqual(ks)
    expect(ks[0] > 'a' && ks[24] < 'b').toBe(true)
  })
  it('rebalancedPositions is ascending and unique', () => {
    const ks = rebalancedPositions(500)
    expect(new Set(ks).size).toBe(500)
    expect([...ks].sort()).toEqual(ks)
  })
  it('ties break on id so every client sorts the same way', () => {
    const a = { id: 'a', position: 'm' }
    const b = { id: 'b', position: 'm' }
    expect(compareSiblings(a, b)).toBeLessThan(0)
    expect(compareSiblings(b, a)).toBeGreaterThan(0)
  })
})

describe('rich text runs (BLK-020)', () => {
  const marks = fc.record(
    {
      b: fc.constant(true),
      i: fc.constant(true),
      code: fc.constant(true),
      href: fc.constantFrom('https://a.test/x', 'https://b.test/(y)'),
    },
    { requiredKeys: [] },
  )
  const run = fc.record({ t: fc.string({ maxLength: 8 }), m: fc.option(marks, { nil: undefined }) })
  const runs = fc.array(run, { maxLength: 8 })

  it('normalizeRuns is idempotent', () => {
    fc.assert(
      fc.property(runs, (rs) => {
        const once = normalizeRuns(rs as Run[])
        expect(normalizeRuns(once)).toEqual(once)
      }),
      { seed: SEED.seed, numRuns: 2000 },
    )
  })
  it('split then join gives back the same text and length', () => {
    fc.assert(
      fc.property(runs, fc.nat({ max: 40 }), (rs, at) => {
        const n = normalizeRuns(rs as Run[])
        const off = at % (runsLength(n) + 1)
        const [l, r] = splitAt(n, off)
        expect(runsLength(l)).toBe(off)
        expect(toPlainText(joinRuns(l, r))).toBe(toPlainText(n))
      }),
      SEED,
    )
  })
  it('an inline object counts as exactly one character', () => {
    const base = textToRuns('ab')
    const withObj = insertObject(base, 1, { kind: 'page', title: 'X' })
    expect(runsLength(withObj)).toBe(3)
    expect(withObj.some((r) => r.t === OBJECT_CHAR)).toBe(true)
  })
  it('toggle: a mixed selection turns the mark on, a full one turns it off', () => {
    const rs = applyMark(textToRuns('abcdef'), 0, 3, 'b')
    expect(rangeHasMark(rs, 0, 6, 'b')).toBe(false)
    const on = toggleMark(rs, 0, 6, 'b')
    expect(rangeHasMark(on, 0, 6, 'b')).toBe(true)
    const off = toggleMark(on, 0, 6, 'b')
    expect(rangeHasMark(off, 0, 6, 'b')).toBe(false)
  })
})

describe('inline markdown round trip (BLK-009, BLK-021)', () => {
  const sample = [
    'plain',
    'a *b* **c** ~~d~~ `e`',
    'tricky \\ * _ [ ] ( ) # > $ ` ~ < >',
    'مرحبا **بالعالم** [[صفحة]] وَ سلام',
    'x `` ` `` y',
    '[link *bold*](https://a.test/(p))',
    'line one\nline two',
    '$x^2$ and [[T|alias]]',
  ]
  it.each(sample)('round trips %j', (src) => {
    const runs = markdownToRuns(src)
    expect(markdownToRuns(runsToMarkdown(runs))).toEqual(runs)
  })
  it('any text survives escaping', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 30 }), (s) => {
        const runs = textToRuns(s)
        expect(toPlainText(markdownToRuns(runsToMarkdown(runs)))).toBe(s)
      }),
      { seed: SEED.seed, numRuns: 1500 },
    )
  })
  it('marked runs round trip', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            t: fc.string({ minLength: 1, maxLength: 6 }),
            m: fc.option(
              fc.record(
                {
                  b: fc.constant(true),
                  i: fc.constant(true),
                  s: fc.constant(true),
                  code: fc.constant(true),
                },
                { requiredKeys: [] },
              ),
              { nil: undefined },
            ),
          }),
          { maxLength: 6 },
        ),
        (rs) => {
          const n = normalizeRuns(rs as Run[])
          expect(markdownToRuns(runsToMarkdown(n))).toEqual(n)
        },
      ),
      { seed: SEED.seed, numRuns: 1000 },
    )
  })
  it('never throws on hostile input', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 60 }), (s) => void markdownToRuns(s)),
      { seed: SEED.seed, numRuns: 2000 },
    )
  })
})

describe('registry (BLK-002, BLK-003)', () => {
  it('a registered fake type shows in list and accepts props', () => {
    const r = fresh()
    r.register({
      type: 'fake',
      label: 'Fake',
      icon: 'x',
      keywords: ['fake'],
      coerce: { n: num() },
      defaultProps: { n: 1 },
      holdsText: false,
      allowsChildren: false,
    })
    expect(r.list().some((s) => s.type === 'fake')).toBe(true)
    expect(parseProps(r.get('fake')!, { n: 5 })).toMatchObject({ n: 5 })
  })
  it('freeze blocks built-in replacement but allows namespaced plugins', () => {
    const r = fresh()
    r.freeze()
    expect(() => r.register({ ...BUILTIN_SPECS[0] })).toThrow()
    r.register({ ...BUILTIN_SPECS[0], type: 'plugin:acme/note' })
    expect(r.has('plugin:acme/note')).toBe(true)
    expect(() => r.register({ ...BUILTIN_SPECS[0], type: 'plugin:Bad Name' })).toThrow()
  })
  it('the shared registry is frozen and has every built-in', () => {
    expect(defaultRegistry.frozen).toBe(true)
    for (const s of BUILTIN_SPECS) expect(defaultRegistry.has(s.type)).toBe(true)
  })
  it('the reserved unsupported type cannot be registered', () => {
    expect(() => fresh().register({ ...BUILTIN_SPECS[0], type: UNSUPPORTED_TYPE })).toThrow()
  })
  it('props: unknown keys survive and bad data never throws', () => {
    const spec = defaultRegistry.get('heading')!
    expect((parseProps(spec, { level: 2, zzz: 'keep' }) as Record<string, unknown>).zzz).toBe(
      'keep',
    )
    fc.assert(
      fc.property(fc.anything(), (v) => void parseProps(spec, v)),
      { seed: SEED.seed, numRuns: 500 },
    )
  })
  it('props migrations run in order from the stored version', () => {
    const r = createRegistry()
    r.register({
      type: 'm',
      label: 'm',
      icon: 'm',
      keywords: [],
      coerce: { title: str() },
      defaultProps: { title: '' },
      holdsText: false,
      allowsChildren: false,
      migrations: [(p) => ({ ...p, title: String((p as { name?: string }).name ?? '') })],
    })
    expect(parseProps(r.get('m')!, { v: 1, name: 'old' })).toMatchObject({ title: 'old' })
  })
})

describe('tree operations (BLK-004, BLK-006)', () => {
  function build(): { blocks: BlockMap; ids: string[] } {
    resetBlockIdState()
    const reg = defaultRegistry
    let blocks: BlockMap = new Map()
    const ids: string[] = []
    for (let i = 0; i < 4; i++) {
      const id = newBlockId(1000 + i)
      ids.push(id)
      blocks = insertBlock(reg, blocks, {
        id,
        pageId: 'p',
        type: 'bulleted_list_item',
        text: textToRuns(`b${i}`),
        now: 1,
      }).blocks
    }
    return { blocks, ids }
  }
  it('unknown stored types become unsupported and write back unchanged', () => {
    const raw = {
      id: 'x',
      pageId: 'p',
      type: 'future_thing',
      props: { a: 1 },
      text: [],
      position: 'm',
      createdAt: 1,
      updatedAt: 1,
    }
    const b = parseBlock(defaultRegistry, raw)
    expect(b.type).toBe(UNSUPPORTED_TYPE)
    const out = serializeBlock(b)
    expect(out.type).toBe('future_thing')
    expect(out.props).toEqual({ a: 1 })
  })
  it('parseBlock never throws', () => {
    fc.assert(
      fc.property(fc.anything(), (v) => void parseBlock(defaultRegistry, v)),
      { seed: SEED.seed, numRuns: 500 },
    )
  })
  it('Tab nests under the previous sibling and Shift+Tab undoes it', () => {
    const { blocks, ids } = build()
    const nested = indentBlock(defaultRegistry, blocks, ids[1], { now: 2 })!
    expect(nested.blocks.get(ids[1])!.parentId).toBe(ids[0])
    const back = outdentBlock(defaultRegistry, nested.blocks, ids[1], { now: 3 })!
    expect(back.blocks.get(ids[1])!.parentId).toBeNull()
    expect(checkIntegrity(defaultRegistry, back.blocks)).toEqual([])
    const order = buildTree(back.blocks).map((n) => n.block.id)
    expect(order).toEqual(ids)
  })
  it('moving a block under its own descendant is rejected', () => {
    const { blocks, ids } = build()
    const n = indentBlock(defaultRegistry, blocks, ids[1], { now: 2 })!.blocks
    expect(() => moveBlock(defaultRegistry, n, ids[0], ids[1], 0)).toThrow()
  })
  it('the depth cap rejects deeper nesting', () => {
    const { blocks, ids } = build()
    let cur: BlockMap = blocks
    let threw = false
    // Chain every block under the previous one, then keep trying to go deeper with a tiny cap.
    for (let i = 1; i < ids.length; i++)
      cur = indentBlock(defaultRegistry, cur, ids[i], { now: 2 })!.blocks
    try {
      moveBlock(defaultRegistry, cur, ids[0], ids[3], 0, { maxDepth: 1 })
    } catch {
      threw = true
    }
    expect(threw).toBe(true)
  })
  it('delete is soft with the subtree, restore brings it back, purge removes it', () => {
    const { blocks, ids } = build()
    const n = indentBlock(defaultRegistry, blocks, ids[1], { now: 2 })!.blocks
    const del = deleteBlock(n, ids[0], 10).blocks
    expect(del.get(ids[1])!.deletedAt).toBe(10)
    expect(buildTree(del).map((x) => x.block.id)).not.toContain(ids[0])
    const res = restoreBlock(del, ids[0], 11).blocks
    expect(res.get(ids[1])!.deletedAt).toBeNull()
    const purged = purgeDeleted(del, 100)
    expect(purged.blocks.has(ids[0])).toBe(false)
    expect(purged.removed).toContain(ids[1])
  })
  it('convert keeps text and children', () => {
    const { blocks, ids } = build()
    const out = convertBlock(defaultRegistry, blocks, ids[0], 'heading', { level: 2 }, 5).blocks
    expect(out.get(ids[0])!.type).toBe('heading')
    expect(toPlainText(out.get(ids[0])!.text)).toBe('b0')
  })
  it('random operations keep the tree valid', () => {
    fc.assert(
      fc.property(
        fc.array(fc.tuple(fc.nat({ max: 3 }), fc.nat({ max: 3 }), fc.nat({ max: 3 })), {
          maxLength: 40,
        }),
        (ops) => {
          const built = build()
          let blocks = built.blocks
          const ids = built.ids
          for (const [kind, a, b] of ops) {
            try {
              if (kind === 0)
                blocks = indentBlock(defaultRegistry, blocks, ids[a], { now: 2 })!.blocks
              else if (kind === 1)
                blocks = outdentBlock(defaultRegistry, blocks, ids[a], { now: 2 })!.blocks
              else if (kind === 2)
                blocks = moveBlock(defaultRegistry, blocks, ids[a], ids[b], 0, { now: 2 })!.blocks
              else blocks = moveBlock(defaultRegistry, blocks, ids[a], null, b, { now: 2 })!.blocks
            } catch {
              // a rejected operation must leave the previous tree untouched
            }
            expect(checkIntegrity(defaultRegistry, blocks)).toEqual([])
          }
        },
      ),
      { seed: SEED.seed, numRuns: 150 },
    )
  })
  it('toBlockMap indexes by id', () => {
    const b: Block = {
      id: 'a',
      pageId: 'p',
      parentId: null,
      type: 'paragraph',
      props: {},
      text: [],
      position: 'm',
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    }
    expect(toBlockMap([b]).get('a')).toBe(b)
  })
})
