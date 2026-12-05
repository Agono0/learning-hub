/** Voice note storage, quota and retention (COL-695). */
import { describe, expect, it } from 'vitest'
import { countedBytes, fitsQuota, ownerSizeSummary, purgeNotes, trashCardNotes, type StoredVoiceNote } from '../src/voice/storage'

const notes: StoredVoiceNote[] = [
  { id: 'a', bytes: 100, stage: 'live' },
  { id: 'b', bytes: 200, stage: 'trashed' },
  { id: 'c', bytes: 400, stage: 'purged' },
]

describe('COL 695 storage and retention of voice notes', () => {
  it('notes count toward the quota until final deletion', () => {
    expect(countedBytes(notes)).toBe(300)
    expect(fitsQuota({ usedBytes: 300, addBytes: 100, quotaBytes: 400, voiceNotesOn: true })).toBe(true)
    expect(fitsQuota({ usedBytes: 300, addBytes: 101, quotaBytes: 400, voiceNotesOn: true })).toBe(false)
  })

  it('a workspace with voice notes switched off refuses new notes', () => {
    expect(fitsQuota({ usedBytes: 0, addBytes: 1, quotaBytes: 400, voiceNotesOn: false })).toBe(false)
  })

  it('deleting a card moves its live notes to trash, and final deletion purges them', () => {
    const trashed = trashCardNotes(notes)
    expect(trashed.find((n) => n.id === 'a')?.stage).toBe('trashed')
    const purged = purgeNotes(trashed)
    expect(countedBytes(purged)).toBe(0)
  })

  it('owners see the total size only', () => {
    expect(ownerSizeSummary(notes)).toEqual({ totalBytes: 300 })
  })
})
