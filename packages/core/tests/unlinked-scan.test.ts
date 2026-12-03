import { describe, expect, it } from 'vitest'
import type { Block } from '../src/blocks/tree'
import type { Run } from '../src/blocks/text'
import { foldName, scanUnlinkedMentions, type ScanPage } from '../src/links/unlinked-scan'

let n = 0
const block = (pageId: string, runs: Run[] | string, type = 'paragraph'): Block => ({
  id: `b${++n}`,
  pageId,
  parentId: null,
  type,
  props: {} as Block['props'],
  text: typeof runs === 'string' ? [{ t: runs }] : runs,
  position: String(n).padStart(4, '0'),
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
})
const pages: ScanPage[] = [
  { id: 'src', title: 'Source', aliases: [] },
  { id: 'ml', title: 'Machine Learning', aliases: ['ML basics'] },
  { id: 'ai', title: 'AI', aliases: [] },
  { id: 'x1', title: 'Mercury', aliases: [] },
  { id: 'x2', title: 'Mercury', aliases: [] },
  { id: 'ar', title: 'الإحصاء', aliases: [] },
]

describe('unlinked mention scan', () => {
  it('matches a whole phrase case-insensitively and reports the text as written', () => {
    const r = scanUnlinkedMentions(pages, [block('src', 'I read about machine learning today')])
    expect(r.findings).toHaveLength(1)
    expect(r.findings[0]).toMatchObject({ match: 'machine learning', index: 13 })
    expect(r.findings[0]!.candidates).toEqual([{ pageId: 'ml', title: 'Machine Learning' }])
  })

  it('skips names shorter than 3 characters', () => {
    expect(scanUnlinkedMentions(pages, [block('src', 'AI is everywhere')]).findings).toEqual([])
  })

  it('skips links and code, and inline code spans', () => {
    const blocks = [
      block('src', [
        { t: 'see ' },
        { t: '\ufffc', ref: { kind: 'page', title: 'Machine Learning' } as Run['ref'] },
      ]),
      block('src', [{ t: 'machine learning', m: { code: true } }]),
      block('src', 'machine learning', 'code'),
    ]
    expect(scanUnlinkedMentions(pages, blocks).findings).toEqual([])
  })

  it('never matches a page against its own names', () => {
    expect(scanUnlinkedMentions(pages, [block('ml', 'machine learning notes')]).findings).toEqual(
      [],
    )
  })

  it('does not match inside a longer word', () => {
    expect(scanUnlinkedMentions(pages, [block('src', 'machine learnings')]).findings).toEqual([])
  })

  it('caps matches per target at 3 and counts the rest', () => {
    const blocks = Array.from({ length: 5 }, () => block('src', 'machine learning'))
    const r = scanUnlinkedMentions(pages, blocks)
    expect(r.findings).toHaveLength(3)
    expect(Object.values(r.more)).toEqual([2])
  })

  it('lists both candidates when two pages share a title', () => {
    const r = scanUnlinkedMentions(pages, [block('src', 'Mercury rising')])
    expect(r.findings[0]!.candidates.map((c) => c.pageId)).toEqual(['x1', 'x2'])
  })

  it('matches an alias', () => {
    const r = scanUnlinkedMentions(pages, [block('src', 'some ML basics here')])
    expect(r.findings[0]!.candidates[0]!.pageId).toBe('ml')
  })

  it('folds Arabic marks and alef variants and maps back to the written offset', () => {
    const r = scanUnlinkedMentions(pages, [block('src', 'درست الاحصاء اليوم')])
    expect(r.findings).toHaveLength(1)
    expect(r.findings[0]!.match).toBe('الاحصاء')
    expect(foldName('الإحصاء')).toBe(foldName('الاحصاء'))
  })

  it('drops ignored matches and counts them', () => {
    const blocks = [block('src', 'machine learning and Mercury')]
    const target = scanUnlinkedMentions(pages, blocks, [
      { sourcePageId: 'src', targetPageId: 'ml', scope: 'target', matchText: '' },
    ])
    expect(target.findings.map((f) => f.match)).toEqual(['Mercury'])
    expect(target.ignored).toBe(1)
    const one = scanUnlinkedMentions(pages, blocks, [
      { sourcePageId: 'src', targetPageId: 'ml', scope: 'match', matchText: 'Machine Learning' },
    ])
    expect(one.ignored).toBe(1)
  })

  it('skips deleted blocks and is deterministic', () => {
    const gone = { ...block('src', 'machine learning'), deletedAt: 1 }
    expect(scanUnlinkedMentions(pages, [gone]).findings).toEqual([])
    const blocks = [block('src', 'machine learning'), block('src', 'Mercury')]
    expect(scanUnlinkedMentions(pages, blocks)).toEqual(
      scanUnlinkedMentions(pages, [...blocks].reverse()),
    )
  })
})

describe('the order blocks are scanned in', () => {
  it('keeps the capped mentions in page order, where I comes before a01', () => {
    // One page, one target, four mentions, and a cap of three: which mention is dropped depends on
    // which block is scanned first. Page order compares base-62 keys as plain strings, so the block
    // at 'I' (73) is before the block at 'a01' (97). A collator reverses the two and drops a
    // mention from the other block, so the page showed a different set of links.
    const early = { ...block('src', 'machine learning one, machine learning two'), id: 'aaa' }
    early.position = 'I'
    const late = { ...block('src', 'machine learning three, machine learning four'), id: 'zzz' }
    late.position = 'a01'
    const r = scanUnlinkedMentions(pages, [late, early])
    expect(r.findings.map((f) => f.blockId)).toEqual(['aaa', 'aaa', 'zzz'])
    expect(Object.values(r.more)).toEqual([1])
  })
})

describe('two blocks that share a position', () => {
  it('scans them in block-id order, so the capped mention comes from the same block every time', () => {
    // A merge can leave two blocks at one key (BLK-004). The tie-break is the block id, so 'aaa'
    // is scanned before 'zzz' even though 'zzz' was written first, and the mention the cap drops
    // does not depend on the order the blocks arrived in.
    const first = { ...block('src', 'machine learning one, machine learning two'), id: 'zzz' }
    first.position = 'a0'
    const second = { ...block('src', 'machine learning three, machine learning four'), id: 'aaa' }
    second.position = 'a0'
    const r = scanUnlinkedMentions(pages, [first, second])
    expect(r.findings.map((f) => f.blockId)).toEqual(['aaa', 'aaa', 'zzz'])
  })
})
