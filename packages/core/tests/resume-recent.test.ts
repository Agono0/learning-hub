import { describe, expect, it } from 'vitest'
import {
  RECENT_LIMIT,
  progressText,
  removeRecent,
  setPinned,
  touchRecent,
} from '../src/resume/recent'
import type { RecentEntry } from '../src/resume/recent'

const entry = (docId: string, openedAt: number): RecentEntry => ({
  docId,
  title: docId,
  percent: 0,
  openedAt,
  pinned: false,
})

describe('recently read (RSM-002)', () => {
  it('holds twenty items and drops the oldest unpinned one', () => {
    let list: RecentEntry[] = []
    for (let i = 0; i < RECENT_LIMIT; i++) list = touchRecent(list, entry(`d${i}`, i))
    list = touchRecent(list, entry('new', 99))
    expect(list).toHaveLength(RECENT_LIMIT)
    expect(list[0]!.docId).toBe('new')
    expect(list.map((e) => e.docId)).not.toContain('d0')
  })

  it('keeps a pinned entry when the cap is reached', () => {
    let list: RecentEntry[] = []
    for (let i = 0; i < RECENT_LIMIT; i++) list = touchRecent(list, entry(`d${i}`, i))
    list = setPinned(list, 'd0', true)
    list = touchRecent(list, entry('new', 99))
    expect(list.map((e) => e.docId)).toContain('d0')
    expect(list.map((e) => e.docId)).not.toContain('d1')
  })

  it('keeps the pin when the document is opened again', () => {
    let list = touchRecent([], entry('d1', 1))
    list = setPinned(list, 'd1', true)
    list = touchRecent(list, { ...entry('d1', 5) })
    expect(list[0]!.pinned).toBe(true)
    expect(list).toHaveLength(1)
  })

  it('removes one item and leaves the rest', () => {
    const list = touchRecent(touchRecent([], entry('d1', 1)), entry('d2', 2))
    expect(removeRecent(list, 'd1').map((e) => e.docId)).toEqual(['d2'])
  })

  it('carries the number beside the bar', () => {
    expect(progressText({ ...entry('d1', 1), percent: 42.6 })).toEqual({
      key: 'l6v.resume.progress',
      params: { percent: '43' },
    })
  })
})
