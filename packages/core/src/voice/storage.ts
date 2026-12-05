/**
 * Voice note storage, quota and retention (COL-695).
 * Notes count toward the workspace quota. Deleting a card moves its notes to trash.
 */

export type VoiceNoteStage = 'live' | 'trashed' | 'purged'

export interface StoredVoiceNote {
  id: string
  bytes: number
  stage: VoiceNoteStage
}

/** Live and trashed notes both count until final deletion. Purged notes never count. */
export function countedBytes(notes: readonly StoredVoiceNote[]): number {
  return notes.reduce((sum, n) => (n.stage === 'purged' ? sum : sum + n.bytes), 0)
}

export function fitsQuota(input: {
  usedBytes: number
  addBytes: number
  quotaBytes: number
  voiceNotesOn: boolean
}): boolean {
  if (!input.voiceNotesOn) return false
  return input.usedBytes + input.addBytes <= input.quotaBytes
}

/** Deleting a card moves its notes to trash with it. */
export function trashCardNotes(notes: readonly StoredVoiceNote[]): StoredVoiceNote[] {
  return notes.map((n) => (n.stage === 'live' ? { ...n, stage: 'trashed' } : n))
}

/** Final deletion removes the notes for good. */
export function purgeNotes(notes: readonly StoredVoiceNote[]): StoredVoiceNote[] {
  return notes.map((n) => ({ ...n, stage: 'purged' }))
}

/** Owners see the total audio size only, never the content. */
export function ownerSizeSummary(notes: readonly StoredVoiceNote[]): { totalBytes: number } {
  return { totalBytes: countedBytes(notes) }
}
