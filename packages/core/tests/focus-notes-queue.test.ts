import { describe, expect, it } from 'vitest'
import {
  planFlush,
  readQueue,
  syncWarningKey,
  unsyncedDays,
  upsertQueued,
  writeQueue,
  type QueuedNote,
} from '../src/focus/notes/note-sync'
import { attachBody, subjectDisplay } from '../src/focus/notes/note-subject'
import {
  clearSharedNotes,
  readSharedNotes,
  saveSharedNote,
} from '../src/focus/notes/shared-device-notes'

function memory() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

const q = (over: Partial<QueuedNote> = {}): QueuedNote => ({
  id: 'note-12345678',
  text: 'local',
  updatedAt: '2026-12-04T10:00:00.000Z',
  pendingDelete: false,
  synced: false,
  kind: 'note',
  offsetSeconds: 1,
  inBreak: false,
  sessionKey: 's',
  queuedAt: '2026-12-04T10:00:00.000Z',
  baseAt: null,
  ...over,
})

describe('the offline queue', () => {
  it('round-trips through storage and reads a damaged store as empty', () => {
    const store = memory()
    expect(writeQueue(store, [q()])).toBe(true)
    expect(readQueue(store)).toHaveLength(1)
    store.setItem('lh.focus.notes.queue.v1', '{not json')
    expect(readQueue(store)).toEqual([])
    expect(readQueue(null)).toEqual([])
    expect(writeQueue(null, [q()])).toBe(false)
  })

  it('keeps the first queue time and base when a note is edited again', () => {
    const first = q({ baseAt: 'base', queuedAt: '2026-12-01T00:00:00.000Z' })
    const next = upsertQueued([first], q({ text: 'edited', baseAt: null, queuedAt: 'later' }))
    expect(next).toHaveLength(1)
    expect(next[0]).toMatchObject({ text: 'edited', baseAt: 'base', queuedAt: first.queuedAt })
  })

  it('warns from day 7 and not before', () => {
    const now = Date.parse('2026-12-11T10:00:00.000Z')
    expect(syncWarningKey(unsyncedDays(q(), now))).toBe('focus.notes.unsyncedWarning')
    expect(syncWarningKey(unsyncedDays(q(), now - 86_400_000))).toBeNull()
  })
})

describe('planFlush', () => {
  it('writes plainly when the server has nothing, the same text, or the version it started from', () => {
    expect(planFlush(q(), null).action).toBe('write')
    expect(planFlush(q(), { id: 'x', text: 'local', updatedAt: 'z' }).action).toBe('write')
    expect(planFlush(q({ baseAt: 'v1' }), { id: 'x', text: 'old', updatedAt: 'v1' }).action).toBe(
      'write',
    )
  })

  it('keeps both versions, the newer shown, when the server changed in between', () => {
    const newerLocal = planFlush(q({ baseAt: 'v1' }), {
      id: 'x',
      text: 'remote',
      updatedAt: '2026-12-04T09:00:00.000Z',
    })
    expect(newerLocal.action).toBe('conflict')
    const newerRemote = planFlush(q({ baseAt: 'v1' }), {
      id: 'x',
      text: 'remote',
      updatedAt: '2026-12-04T12:00:00.000Z',
    })
    expect(newerRemote.action).toBe('keep-remote')
    if (newerRemote.action === 'keep-remote') {
      expect(newerRemote.conflictCopy.id).toMatch(/-conflict-/)
      expect(newerRemote.conflictCopy.text).toBe('local')
    }
  })

  it('sends a pending delete as a delete', () => {
    expect(planFlush(q({ pendingDelete: true }), null)).toEqual({
      action: 'delete',
      id: 'note-12345678',
    })
  })
})

describe('the subject on a note', () => {
  it('builds the one PATCH body and shows a link only while the subject exists', () => {
    const subject = { kind: 'course', id: 'c1', label: 'Algebra' } as const
    expect(attachBody(subject)).toEqual({ subject })
    expect(subjectDisplay({ subjectLabel: null })).toBeNull()
    expect(
      subjectDisplay({ subjectLabel: 'Algebra', subjectId: 'c1', subjectKind: 'course' }),
    ).toEqual({ label: 'Algebra', href: '/courses/course?id=c1' })
    expect(subjectDisplay({ subjectLabel: 'Algebra', subjectId: null, subjectKind: null })).toEqual(
      {
        label: 'Algebra',
        href: null,
      },
    )
  })
})

describe('the shared-device store', () => {
  it('saves, reads and clears, and the clear claims nothing about backups', () => {
    const store = memory()
    const note = {
      id: 'a',
      sessionId: 's',
      text: 't',
      deviceLabel: null,
      kept: false,
      offsetSeconds: 0,
      inBreak: false,
      createdAt: 'x',
    }
    expect(saveSharedNote(store, note)).toBe(true)
    expect(saveSharedNote(store, { ...note, text: 'u' })).toBe(true)
    expect(readSharedNotes(store)).toHaveLength(1)
    expect(clearSharedNotes(store, 'manual')).toMatchObject({
      removedCount: 1,
      claimsBackupErased: false,
    })
    expect(readSharedNotes(store)).toEqual([])
  })
})
