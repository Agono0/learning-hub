import { describe, expect, it } from 'vitest'
import { reconcile, sameJson, type ReconcileRules } from '../src/study-sync/reconcile'
import {
  EMPTY_CHUNK_PLAN,
  parseChunkPlan,
  reconcileChunkPlan,
  type ChunkPlanState,
} from '../src/study-sync/chunks-state'
import {
  EMPTY_RESURFACE,
  parseResurface,
  reconcileResurface,
  type ResurfaceState,
} from '../src/study-sync/resurface-state'

interface Doc {
  title: string
  items: { id: string; text: string }[]
}
const RULES: ReconcileRules<Doc> = {
  title: { kind: 'value' },
  items: { kind: 'list', idOf: (e) => e.id },
}
const doc = (title: string, ...items: [string, string][]): Doc => ({
  title,
  items: items.map(([id, text]) => ({ id, text })),
})

describe('sameJson', () => {
  it('ignores key order and treats absent as null, and compares arrays in order', () => {
    expect(sameJson({ a: 1, b: [1, 2] }, { b: [1, 2], a: 1 })).toBe(true)
    expect(sameJson({ a: 1, b: undefined }, { a: 1 })).toBe(true)
    expect(sameJson([1, 2], [2, 1])).toBe(false)
    expect(sameJson({ a: 1 }, { a: 2 })).toBe(false)
  })
})

describe('reconcile (three way)', () => {
  const base = doc('Book', ['a', 'one'])

  it('adopts what only the server changed', () => {
    const r = reconcile(base, base, doc('Book 2', ['a', 'one'], ['b', 'two']), RULES)
    expect(r.merged).toEqual(doc('Book 2', ['a', 'one'], ['b', 'two']))
    expect(r.report.adopted.sort()).toEqual(['items', 'title'])
    expect(r.needsWrite).toBe(false)
    expect(r.changedLocal).toBe(true)
  })

  it('keeps what only this device changed, and says a write is owed', () => {
    const local = doc('Book', ['a', 'one edited'])
    const r = reconcile(base, local, base, RULES)
    expect(r.merged).toEqual(local)
    expect(r.report.keptLocal).toEqual(['items'])
    expect(r.needsWrite).toBe(true)
  })

  it('keeps a part typed on one device and a part typed on the other', () => {
    const local = doc('Book', ['a', 'one'], ['phone', 'from phone'])
    const server = doc('Book', ['a', 'one'], ['laptop', 'from laptop'])
    const r = reconcile(base, local, server, RULES)
    expect(r.merged.items.map((i) => i.id).sort()).toEqual(['a', 'laptop', 'phone'])
    expect(r.needsWrite).toBe(true)
  })

  it('a deletion the server made stays deleted when this device left the entry alone', () => {
    const r = reconcile(base, base, doc('Book'), RULES)
    expect(r.merged.items).toEqual([])
  })

  it('an edit on one side beats a deletion on the other (typed words are not thrown away)', () => {
    const r = reconcile(base, doc('Book', ['a', 'edited']), doc('Book'), RULES)
    expect(r.merged.items).toEqual([{ id: 'a', text: 'edited' }])
    expect(r.report.conflicted).toEqual(['items:a'])
  })

  it('both changed the same entry: this device wins unless a resolver says otherwise', () => {
    const local = doc('Book', ['a', 'mine'])
    const server = doc('Book', ['a', 'theirs'])
    expect(reconcile(base, local, server, RULES).merged.items[0]!.text).toBe('mine')
    const longer: ReconcileRules<Doc> = {
      ...RULES,
      items: {
        kind: 'list',
        idOf: (e) => e.id,
        resolve: (l, s) => (l.text.length >= s.text.length ? l : s),
      },
    }
    expect(
      reconcile(base, local, doc('Book', ['a', 'theirs!!']), longer).merged.items[0]!.text,
    ).toBe('theirs!!')
  })

  it('with no base, differing scalars are a conflict and lists are unioned', () => {
    const r = reconcile(null, doc('Mine', ['x', '1']), doc('Theirs', ['y', '2']), RULES)
    expect(r.merged.title).toBe('Mine')
    expect(r.merged.items.map((i) => i.id).sort()).toEqual(['x', 'y'])
  })

  it('keeps this device order for entries both sides have', () => {
    const two = doc('Book', ['a', '1'], ['b', '2'])
    const r = reconcile(two, doc('Book', ['b', '2'], ['a', '1']), two, RULES)
    expect(r.merged.items.map((i) => i.id)).toEqual(['b', 'a'])
  })
})

const plan = (over: Partial<ChunkPlanState> = {}): ChunkPlanState => ({
  ...EMPTY_CHUNK_PLAN,
  parts: [
    { id: 'part-1', name: 'Part 1', start: 1, end: 60 },
    { id: 'part-2', name: 'Part 2', start: 61, end: 120 },
  ],
  done: [
    { id: 'part-1', doneAt: null, source: null, updatedAt: null },
    { id: 'part-2', doneAt: null, source: null, updatedAt: null },
  ],
  ...over,
})

describe('chunks plan state', () => {
  it('parses a stored plan and refuses one that is not a plan', () => {
    expect(parseChunkPlan(plan())).toEqual(plan())
    expect(parseChunkPlan({ ...plan(), pageCount: 0 })).toBeNull()
    expect(
      parseChunkPlan({ ...plan(), parts: [{ id: '', name: 'x', start: 1, end: 2 }] }),
    ).toBeNull()
    expect(parseChunkPlan('nope')).toBeNull()
  })

  it('fills fields an older cache lacked from the empty plan', () => {
    expect(parseChunkPlan({ title: 'Only a title' })).toEqual({
      ...EMPTY_CHUNK_PLAN,
      title: 'Only a title',
    })
  })

  it('part 1 done on the phone and a summary typed on the laptop both survive', () => {
    const base = plan()
    const phone = plan({
      done: [
        {
          id: 'part-1',
          doneAt: '2026-12-04T10:00:00.000Z',
          source: 'manual',
          updatedAt: '2026-12-04T10:00:00.000Z',
        },
        base.done[1]!,
      ],
    })
    const laptop = plan({ summaries: [{ id: 'part-2', text: 'about trees' }] })
    const r = reconcileChunkPlan(base, phone, laptop)
    expect(r.merged.done[0]!.doneAt).toBe('2026-12-04T10:00:00.000Z')
    expect(r.merged.summaries).toEqual([{ id: 'part-2', text: 'about trees' }])
    expect(r.needsWrite).toBe(true)
  })

  it('an undo made later beats a done made earlier on the other device', () => {
    const base = plan({
      done: [
        {
          id: 'part-1',
          doneAt: '2026-12-04T09:00:00.000Z',
          source: 'manual',
          updatedAt: '2026-12-04T09:00:00.000Z',
        },
        { id: 'part-2', doneAt: null, source: null, updatedAt: null },
      ],
    })
    const undone = plan({
      done: [
        { id: 'part-1', doneAt: null, source: null, updatedAt: '2026-12-04T10:05:00.000Z' },
        base.done[1]!,
      ],
    })
    const redone = plan({
      done: [
        {
          id: 'part-1',
          doneAt: '2026-12-04T10:00:00.000Z',
          source: 'manual',
          updatedAt: '2026-12-04T10:00:00.000Z',
        },
        base.done[1]!,
      ],
    })
    expect(reconcileChunkPlan(base, undone, redone).merged.done[0]!.doneAt).toBeNull()
    expect(reconcileChunkPlan(base, redone, undone).merged.done[0]!.doneAt).toBeNull()
  })

  it('a re-cut elsewhere drops done marks for parts that no longer exist', () => {
    const base = plan()
    const recut = plan({
      parts: [{ id: 'part-1', name: 'Part 1', start: 1, end: 120 }],
      done: [{ id: 'part-1', doneAt: null, source: null, updatedAt: null }],
    })
    const r = reconcileChunkPlan(base, base, recut)
    expect(r.merged.parts).toHaveLength(1)
    expect(r.merged.done.map((d) => d.id)).toEqual(['part-1'])
  })

  it('a device that never synced and typed nothing adopts the server plan whole', () => {
    const server = plan({ title: 'Real plan' })
    const r = reconcileChunkPlan(null, { ...EMPTY_CHUNK_PLAN }, server)
    expect(r.merged).toEqual(server)
    expect(r.needsWrite).toBe(false)
  })
})

const row = (id: number, text: string, over: Partial<ResurfaceState['rows'][number]> = {}) => ({
  id,
  sourceId: 0,
  text,
  strength: 0.3,
  triaged: 0 as const,
  lastReviewedAt: null,
  ...over,
})

describe('resurface state', () => {
  it('parses and refuses', () => {
    expect(parseResurface({ rows: [row(1, 'a')], queue: null })).toEqual({
      rows: [row(1, 'a')],
      queue: null,
    })
    expect(parseResurface({ rows: [row(1, 'a', { strength: 3 })], queue: null })).toBeNull()
    expect(parseResurface({})).toEqual(EMPTY_RESURFACE)
  })

  it('an excerpt added on each device is kept on both', () => {
    const base: ResurfaceState = { rows: [row(1, 'shared')], queue: null }
    const r = reconcileResurface(
      base,
      { rows: [row(1, 'shared'), row(2, 'phone')], queue: null },
      { rows: [row(1, 'shared'), row(3, 'laptop')], queue: null },
    )
    expect(r.merged.rows.map((x) => x.id).sort()).toEqual([1, 2, 3])
  })

  it('an item decided on one device is gone from the shared queue of the day', () => {
    const items = [1, 2, 3].map((id) => ({ id, text: `t${id}`, sourceId: 0, weight: 1 }))
    const base: ResurfaceState = {
      rows: [row(1, 'a'), row(2, 'b'), row(3, 'c')],
      queue: { day: '2026-12-04', items },
    }
    const phone: ResurfaceState = { ...base, queue: { day: '2026-12-04', items: items.slice(1) } }
    const laptop: ResurfaceState = {
      ...base,
      queue: { day: '2026-12-04', items: [items[0]!, items[1]!] },
    }
    const r = reconcileResurface(base, phone, laptop)
    expect(r.merged.queue!.items.map((i) => i.id)).toEqual([2])
  })

  it('a newer day replaces an older queue', () => {
    const q = (day: string) => ({ day, items: [{ id: 1, text: 't', sourceId: 0, weight: 1 }] })
    const base: ResurfaceState = { rows: [row(1, 'a')], queue: q('2026-12-02') }
    const r = reconcileResurface(
      base,
      { ...base, queue: q('2026-12-03') },
      { ...base, queue: q('2026-12-04') },
    )
    expect(r.merged.queue!.day).toBe('2026-12-04')
  })
})
