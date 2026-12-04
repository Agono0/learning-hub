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

/** One note as the settings section sees it: what it is, when it was recorded, and its size. */
export interface AudioItem {
  id: string
  recordedAt: number
  byteSize: number
  transcript: string | null
}

/** The stored choice: null (off), or one of the three day counts. */
export type RetentionChoice = RetentionDays | null

/**
 * The stored retention value, validated: "off", null, a number or its decimal string. Anything else
 * is off, because a retention setting nobody can read must never delete a recording.
 */
export function parseRetention(raw: unknown): RetentionChoice {
  if (raw === null || raw === undefined || raw === 'off') return null
  const value = typeof raw === 'string' ? Number(raw) : raw
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return (RETENTION_CHOICES as readonly number[]).includes(value) ? (value as RetentionDays) : null
}

/** The catalog key for the choice, so the switch reads "90 days" and never a bare number. */
export function retentionLabelKey(choice: RetentionChoice): string {
  return `capture.settings.audio.retention.${choice === null ? 'off' : choice}`
}

/**
 * The pass the setting drives: every note past its day count is due, everything else is kept. The
 * caller deletes the due audio and keeps each transcript (rule 2), then reports the summary (rule 4).
 * Trash is not part of the decision: audio in the trash still counts until the trash is emptied
 * (`trashCountsTowardStorage`), so it is passed in like any other note.
 */
export function retentionPass(
  items: AudioItem[],
  choice: RetentionChoice,
  now: number,
): {
  due: { id: string; byteSize: number }[]
  kept: AudioItem[]
  summary: { count: number; bytes: number; template: string }
} {
  const due: { id: string; byteSize: number }[] = []
  const kept: AudioItem[] = []
  for (const item of items) {
    if (retentionDue(item.recordedAt, choice, now).due)
      due.push({ id: item.id, byteSize: item.byteSize })
    else kept.push(item)
  }
  return { due, kept, summary: monthlySummary(due) }
}
