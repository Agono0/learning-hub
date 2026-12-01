/**
 * Audio retention and how audio counts against storage (spec 17.05, VOX-003).
 *
 * The item shows its audio size and settings show the total. Deleting the audio keeps the transcript
 * and marks the item as transcript only. A retention setting can delete audio after 30, 90 or 365
 * days and is off by default; a deletion it makes is reported in a monthly summary rather than
 * happening quietly, and audio in the trash still counts until the trash is emptied.
 */

export const RETENTION_CHOICES = [30, 90, 365] as const
export type RetentionDays = (typeof RETENTION_CHOICES)[number]

const DAY_MS = 24 * 60 * 60 * 1000

/** The setting is off until the person picks a number of days (rule 3). */
export function retentionDue(
  recordedAt: number,
  choice: RetentionDays | null,
  now: number,
): { due: boolean; days: number | null } {
  if (choice === null) return { due: false, days: null }
  return { due: now - recordedAt >= choice * DAY_MS, days: choice }
}

/** Deleting audio keeps the transcript and marks the item transcript only (rule 2). */
export function deleteAudio(item: { transcript: string | null }): {
  transcript: string | null
  transcriptOnly: true
  audioDeleted: true
} {
  return { transcript: item.transcript, transcriptOnly: true, audioDeleted: true }
}

/** Size per item and the total, which is what settings show (rule 1). */
export function audioUsage(items: { id: string; byteSize: number }[]): {
  perItem: { id: string; byteSize: number }[]
  totalBytes: number
} {
  const perItem = items.map((item) => ({ id: item.id, byteSize: Math.max(0, item.byteSize) }))
  return { perItem, totalBytes: perItem.reduce((total, item) => total + item.byteSize, 0) }
}

/** A retention deletion is reported in a monthly summary, never silently (rule 4). */
export function monthlySummary(deleted: { id: string; byteSize: number }[]): {
  count: number
  bytes: number
  template: string
} {
  return {
    count: deleted.length,
    bytes: deleted.reduce((total, item) => total + item.byteSize, 0),
    template: 'capture.audio.retentionSummary',
  }
}

/** Audio in the trash counts toward storage until the trash is emptied (rule 5). */
export function trashCountsTowardStorage(trashEmptied: boolean): boolean {
  return !trashEmptied
}
