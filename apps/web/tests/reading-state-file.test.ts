/**
 * The reading surface's state survives the trip to another device, or it does not leave (S15, READ-5).
 *
 * Nine device keys hold the lists, the due days, the saved views, the pins, the skips and the split
 * view's tabs and pairs. Nothing exported them and nothing reset them, so a reader who changed device
 * lost the lot. This is the round trip: the file the panel writes is the file the panel reads back,
 * and a file that is not that file is refused before anything on the device is overwritten.
 */
import { describe, expect, it } from 'vitest'
import {
  READING_STATE_KIND,
  buildReadingStateFile,
  parseReadingStateFile,
} from '@/components/reading/reading-state-file'
import { READING_DEVICE_KEYS } from '@/components/reading/reading-device-keys'
import type { ListsState } from '@/components/reading/lists/use-lists'

const state = {
  lists: [
    {
      id: 'list-a',
      title: 'Rivers',
      notes: 'read before the exam',
      items: [
        { docId: 'doc-1', note: 'chapter 2' },
        { docId: 'doc-2', note: '' },
      ],
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  ],
  due: [{ listId: 'list-a', docId: 'doc-1', dayKey: '2026-12-05' }],
  views: [{ id: 'view-1', name: 'Week of Dec 1', kind: 'due', value: '' }],
  pinned: ['doc-1'],
  skipped: ['doc-9'],
} as unknown as ListsState

const tabs = JSON.stringify({ tabs: [{ id: 'tab-1', docId: 'doc-1' }], activeId: 'tab-1' })
const pairs = JSON.stringify([{ left: 'doc-1', right: 'doc-2' }])

describe('the reading state file', () => {
  it('round-trips the lists, the due days, the views, the pins and the skips', () => {
    const parsed = parseReadingStateFile(buildReadingStateFile({ lists: state, tabs, pairs }))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.file.lists.lists).toEqual(state.lists)
    expect(parsed.file.lists.due).toEqual(state.due)
    expect(parsed.file.lists.views).toEqual(state.views)
    expect(parsed.file.lists.pinned).toEqual(state.pinned)
    expect(parsed.file.lists.skipped).toEqual(state.skipped)
  })

  it('round-trips the open tabs and the kept pairs', () => {
    const parsed = parseReadingStateFile(buildReadingStateFile({ lists: state, tabs, pairs }))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.file.tabs).toEqual(JSON.parse(tabs))
    expect(parsed.file.pairs).toEqual(JSON.parse(pairs))
  })

  it('refuses text that is not JSON, and a file of another kind, before anything is written', () => {
    expect(parseReadingStateFile('not json')).toEqual({ ok: false, reason: 'json' })
    expect(parseReadingStateFile(JSON.stringify({ kind: 'something-else', version: 1 }))).toEqual({
      ok: false,
      reason: 'kind',
    })
    expect(
      parseReadingStateFile(JSON.stringify({ kind: READING_STATE_KIND, version: 99, lists: {} })),
    ).toEqual({ ok: false, reason: 'version' })
  })

  it('refuses a list that no screen could open', () => {
    const broken = JSON.parse(buildReadingStateFile({ lists: state, tabs, pairs })) as {
      lists: { lists: unknown[] }
    }
    broken.lists.lists = [{ title: 'no id', items: [] }]
    expect(parseReadingStateFile(JSON.stringify(broken))).toEqual({ ok: false, reason: 'shape' })
  })

  it('names every device key the surface keeps', () => {
    // Ten since #2351: the pen curve at /reading/pen was the one key the reset could not clear.
    expect(READING_DEVICE_KEYS).toHaveLength(10)
    for (const key of READING_DEVICE_KEYS) expect(key.startsWith('reading.')).toBe(true)
  })
})
