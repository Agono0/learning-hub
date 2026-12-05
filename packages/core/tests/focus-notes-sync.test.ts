/** Notes offline and on a second device (AMB-2604). */
import { describe, expect, it } from 'vitest'
import {
  SYNC_WARNING_DAYS,
  deleteOffline,
  deletesConflictCopyAutomatically,
  dropsContent,
  resolveConflict,
  syncWarning,
  writeLocal,
  type SyncNote,
} from '../src/focus/notes/note-sync'

const note = (over: Partial<SyncNote> = {}): SyncNote => ({
  id: 'n1',
  text: 'first version',
  updatedAt: '2026-12-01T10:00:00Z',
  pendingDelete: false,
  synced: true,
  ...over,
})

describe('AMB-2604 note sync', () => {
  it('writes locally first with no network', () => {
    expect(writeLocal({ id: 'n1', text: 'a', updatedAt: '2026-12-01T10:00:00Z' })).toEqual({
      id: 'n1',
      text: 'a',
      updatedAt: '2026-12-01T10:00:00Z',
      pendingDelete: false,
      synced: false,
    })
  })

  it('keeps both versions on a conflict and shows the newer', () => {
    const result = resolveConflict(
      note({ id: 'n1', text: 'local', updatedAt: '2026-12-02T10:00:00Z' }),
      note({ id: 'n1', text: 'remote', updatedAt: '2026-12-01T10:00:00Z' }),
    )
    expect(result.shown.text).toBe('local')
    expect(result.conflictCopy.text).toBe('remote')
    expect(result.conflictCopy.id).toContain('conflict')
    expect(result.otherNotesBlocked).toBe(false)
  })

  it('never deletes a conflict copy by itself', () => {
    expect(deletesConflictCopyAutomatically()).toBe(false)
  })

  it('warns only after the threshold', () => {
    expect(syncWarning(SYNC_WARNING_DAYS - 1)).toBeNull()
    expect(syncWarning(SYNC_WARNING_DAYS)).toMatch(/not synced/i)
  })

  it('keeps an offline delete visible and pending', () => {
    expect(deleteOffline(note())).toMatchObject({ pendingDelete: true, synced: false })
  })

  it('drops no content', () => {
    expect(dropsContent()).toBe(false)
  })
})
