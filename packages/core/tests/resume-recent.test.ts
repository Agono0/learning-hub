import { describe, expect, it } from 'vitest'
import {
  RECENT_LIMIT,
  progressPercent,
  recordOpen,
  removeRecent,
  togglePin,
  type RecentDocument,
} from '../src/resume/recent'

const doc = (
  id: string,
  openedAt: string,
  extra: Partial<RecentDocument> = {},
): RecentDocument => ({
  id,
  title: `Doc ${id}`,
  percent: 10,
  openedAt,
  ...extra,
})

describe('recently read', () => {
  it('keeps the newest first', () => {
    const list = recordOpen([doc('a', '2026-12-01T10:00:00Z')], doc('b', '2026-12-01T11:00:00Z'))
    expect(list.map((d) => d.id)).toEqual(['b', 'a'])
  })

  it('moves a document to the top when it is opened again', () => {
    const list = recordOpen(
      [doc('a', '2026-12-01T10:00:00Z'), doc('b', '2026-12-01T09:00:00Z')],
      doc('b', '2026-12-01T12:00:00Z'),
    )
    expect(list.map((d) => d.id)).toEqual(['b', 'a'])
  })

  it('caps the list at twenty', () => {
    let list: RecentDocument[] = []
    for (let i = 0; i < RECENT_LIMIT + 5; i += 1) {
      list = recordOpen(list, doc(`d${i}`, `2026-12-01T${String(i).padStart(2, '0')}:00:00Z`))
    }
    expect(list).toHaveLength(RECENT_LIMIT)
  })

  it('keeps a pinned document when the list fills up', () => {
    let list = recordOpen([], doc('pinned', '2026-01-01T00:00:00Z', { pinned: true }))
    for (let i = 0; i < RECENT_LIMIT + 3; i += 1) {
      list = recordOpen(list, doc(`d${i}`, `2026-12-01T${String(i).padStart(2, '0')}:00:00Z`))
    }
    expect(list.map((d) => d.id)).toContain('pinned')
    expect(list).toHaveLength(RECENT_LIMIT)
  })

  it('removes and pins by id', () => {
    const list = [doc('a', '2026-12-01T10:00:00Z'), doc('b', '2026-12-01T09:00:00Z')]
    expect(removeRecent(list, 'a').map((d) => d.id)).toEqual(['b'])
    expect(togglePin(list, 'a')[0]!.pinned).toBe(true)
  })

  it('rounds progress for the label', () => {
    expect(progressPercent(43.7)).toBe(44)
    expect(progressPercent(Number.NaN)).toBe(0)
    expect(progressPercent(140)).toBe(100)
  })
})
