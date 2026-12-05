import { describe, expect, it } from 'vitest'
import { textToRuns } from '../src/blocks/text'
import {
  COLLAPSE_MS,
  HistoryError,
  contentHash,
  documentOrder,
  encodeSnapshot,
  isFullVersion,
  reconstruct,
  shouldSnapshot,
  stableBlock,
  type SnapshotPageProps,
  type SnapshotPayload,
  type StoredBlock,
} from '../src/history/index'

const props: SnapshotPageProps = { title: 'T', icon: null, cover: null, properties: {} }

function block(
  id: string,
  text: string,
  position: string,
  extra: Partial<StoredBlock> = {},
): StoredBlock {
  return {
    id,
    pageId: 'p',
    parentId: null,
    type: 'paragraph',
    props: {},
    text: textToRuns(text),
    position,
    createdAt: 1,
    updatedAt: 1,
    deletedAt: null,
    ...extra,
  }
}

/** Revision r of a 30 block page. Every revision stamps every block with a new updatedAt. */
function revision(r: number): StoredBlock[] {
  const blocks: StoredBlock[] = []
  for (let i = 0; i < 30; i++) {
    if (r % 7 === 0 && i === r % 30) continue // a block disappears in this revision
    const text = i === r % 30 ? `line ${i} edited in ${r}` : `line ${i}`
    blocks.push(
      block(`b${String(i).padStart(2, '0')}`, text, String(i).padStart(4, '0'), {
        updatedAt: 1000 + r,
      }),
    )
  }
  if (r % 5 === 0)
    blocks.push(
      block(`n${r}`, `new in ${r}`, String(r).padStart(4, '0') + 'x', { updatedAt: 1000 + r }),
    )
  return blocks
}

const stable = (blocks: readonly StoredBlock[]) => documentOrder(blocks).map((b) => stableBlock(b))

describe('full snapshot cadence', () => {
  it('stores version 1 and every 50th version in full', () => {
    expect([1, 2, 49, 50, 51, 99, 100, 101, 150].map(isFullVersion)).toEqual([
      true,
      false,
      false,
      true,
      false,
      false,
      true,
      false,
      true,
    ])
  })
})

describe('120 version fixture', () => {
  it('rebuilds every version, full at 1, 50 and 100, and deltas elsewhere', () => {
    const chain: SnapshotPayload[] = []
    let prev: StoredBlock[] | null = null
    for (let v = 1; v <= 120; v++) {
      const next = revision(v)
      chain.push(encodeSnapshot(prev, next, v))
      prev = next
    }
    expect(chain.map((s, i) => (s.kind === 'full' ? i + 1 : 0)).filter(Boolean)).toEqual([
      1, 50, 100,
    ])
    for (let v = 1; v <= 120; v++) {
      let start = v
      while (chain[start - 1].kind !== 'full') start--
      const rebuilt = reconstruct(chain.slice(start - 1, v))
      expect(stable(rebuilt)).toEqual(stable(revision(v)))
      expect(contentHash(rebuilt, props)).toBe(contentHash(revision(v), props))
    }
    // A delta stores far less than the whole page.
    expect(chain[10].blocks.length).toBeLessThan(5)
  })

  it('does not treat a new updatedAt on every block as a change', () => {
    const a = revision(3)
    const b = a.map((x) => ({ ...x, updatedAt: 99999, createdAt: 5 }))
    expect(contentHash(a, props)).toBe(contentHash(b, props))
    const delta = encodeSnapshot(a, b, 2)
    expect(delta.kind).toBe('delta')
    expect(delta.blocks).toEqual([])
    expect(delta.removedIds).toEqual([])
  })

  it('sees a text, position, parent or deleted change as a change', () => {
    const a = [block('a', 'x', '0001')]
    for (const changed of [
      block('a', 'y', '0001'),
      block('a', 'x', '0002'),
      block('a', 'x', '0001', { parentId: 'q' }),
      block('a', 'x', '0001', { deletedAt: 5 }),
    ])
      expect(contentHash([changed], props)).not.toBe(contentHash(a, props))
    expect(contentHash(a, { ...props, title: 'Other' })).not.toBe(contentHash(a, props))
  })

  it('records removed ids in a delta and keeps soft-deleted blocks in a full snapshot', () => {
    const a = [block('a', 'x', '1'), block('b', 'y', '2')]
    const gone = encodeSnapshot(a, [a[0]], 2)
    expect(gone.removedIds).toEqual(['b'])
    const deleted = block('b', 'y', '2', { deletedAt: 9 })
    expect(encodeSnapshot(null, [a[0], deleted], 1).blocks.map((b) => b.id)).toEqual(['a', 'b'])
  })
})

describe('reconstruct', () => {
  it('needs a full snapshot first', () => {
    const delta = encodeSnapshot([block('a', 'x', '1')], [block('a', 'y', '1')], 2)
    expect(() => reconstruct([delta])).toThrow(HistoryError)
    expect(() => reconstruct([])).toThrow(HistoryError)
  })

  it('puts a parent before its children and orders siblings by position', () => {
    const out = documentOrder([
      block('c', 'child', '1', { parentId: 'p1' }),
      block('p2', 'second', '2'),
      block('p1', 'first', '1'),
    ])
    expect(out.map((b) => b.id)).toEqual(['p1', 'c', 'p2'])
  })
})

describe('shouldSnapshot (60 second collapse)', () => {
  const latest = { createdAt: 1_000_000, reason: 'save' as const, pinned: false, contentHash: 'h1' }
  it('writes the first snapshot', () => {
    expect(shouldSnapshot({ latest: null, now: 5, contentHash: 'h' })).toBe('new')
  })
  it('writes nothing for the same content', () => {
    expect(
      shouldSnapshot({ latest, now: latest.createdAt + 10 * COLLAPSE_MS, contentHash: 'h1' }),
    ).toBe('none')
  })
  it('replaces the latest save inside the window and adds a version at the edge', () => {
    expect(
      shouldSnapshot({ latest, now: latest.createdAt + COLLAPSE_MS - 1, contentHash: 'h2' }),
    ).toBe('replace')
    expect(shouldSnapshot({ latest, now: latest.createdAt + COLLAPSE_MS, contentHash: 'h2' })).toBe(
      'new',
    )
  })
  it('never replaces a baseline, a restore or a pinned snapshot', () => {
    for (const l of [
      { ...latest, reason: 'baseline' as const },
      { ...latest, reason: 'restore' as const },
      { ...latest, pinned: true },
    ])
      expect(shouldSnapshot({ latest: l, now: l.createdAt + 1, contentHash: 'h2' })).toBe('new')
  })
})
