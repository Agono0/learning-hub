'use client'

/**
 * The voice notes this device holds, and the retention pass over them (spec 17.05, VOX-003).
 *
 * A note is a row: when it was recorded, how many bytes its audio takes, its transcript, whether the
 * audio is still held, and whether the note is in the trash. Deleting the audio flips `audioHeld`
 * and keeps the transcript, which is what makes the note transcript-only (`deleteAudio` in
 * `@learning-hub/core/capture/audio-retention`). The retention pass deletes the audio of every note
 * past its day count and records a monthly summary, so a deletion it made is reported rather than
 * happening quietly. Audio in the trash keeps counting until the trash is emptied.
 *
 * The recorder is not wired to `recordAudio` yet: `VoiceCapturePanel` keeps its audio as an object
 * URL for the visit and uploads only the transcript, so a note never reaches this ledger today. The
 * section says so instead of showing a total that would be a lie, and this module is the store the
 * recorder writes to when it starts keeping audio.
 */

import {
  audioUsage,
  retentionPass,
  trashCountsTowardStorage,
  type RetentionChoice,
} from '@learning-hub/core/capture/audio-retention'

/** The one key every reader and writer of the ledger shares. */
export const AUDIO_LEDGER_KEY = 'lh.capture.audio.v1'

/** Broadcast after a write, so the section and any item row refresh together. */
export const AUDIO_LEDGER_EVENT = 'lh-capture-audio-changed'

export interface LedgerEntry {
  id: string
  recordedAt: number
  byteSize: number
  transcript: string | null
  /** False once the audio is deleted: the note is transcript only. */
  audioHeld: boolean
  inTrash: boolean
}

export interface RetentionSummary {
  count: number
  bytes: number
  at: number
}

interface Ledger {
  entries: LedgerEntry[]
  summary: RetentionSummary | null
}

const EMPTY: Ledger = { entries: [], summary: null }

function parse(raw: string | null): Ledger {
  if (raw === null) return { ...EMPTY }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ...EMPTY }
  }
  if (parsed === null || typeof parsed !== 'object') return { ...EMPTY }
  const value = parsed as Record<string, unknown>
  const entries = Array.isArray(value.entries) ? value.entries : []
  const kept = entries.filter((entry): entry is LedgerEntry => {
    const row = entry as LedgerEntry | null
    return (
      row !== null &&
      typeof row === 'object' &&
      typeof row.id === 'string' &&
      typeof row.recordedAt === 'number' &&
      typeof row.byteSize === 'number'
    )
  })
  const summary = value.summary as RetentionSummary | null
  return {
    entries: kept.map((row) => ({
      ...row,
      transcript: typeof row.transcript === 'string' ? row.transcript : null,
      audioHeld: row.audioHeld !== false,
      inTrash: row.inTrash === true,
    })),
    summary:
      summary !== null && typeof summary === 'object' && typeof summary.count === 'number'
        ? summary
        : null,
  }
}

function read(): Ledger {
  if (typeof window === 'undefined') return { ...EMPTY }
  try {
    return parse(window.localStorage.getItem(AUDIO_LEDGER_KEY))
  } catch {
    return { ...EMPTY }
  }
}

function write(ledger: Ledger): boolean {
  if (typeof window === 'undefined') return false
  try {
    window.localStorage.setItem(AUDIO_LEDGER_KEY, JSON.stringify(ledger))
  } catch {
    return false
  }
  window.dispatchEvent(new CustomEvent(AUDIO_LEDGER_EVENT))
  return true
}

/** Every note this device holds, oldest first. */
export function listAudio(): LedgerEntry[] {
  return read()
    .entries.slice()
    .sort((a, b) => a.recordedAt - b.recordedAt)
}

/** The ledger keeps a note the recorder finished with. False when the device refused it. */
export function recordAudio(entry: {
  id: string
  recordedAt: number
  byteSize: number
  transcript?: string | null
}): boolean {
  const ledger = read()
  const row: LedgerEntry = {
    id: entry.id,
    recordedAt: entry.recordedAt,
    byteSize: Math.max(0, entry.byteSize),
    transcript: entry.transcript ?? null,
    audioHeld: true,
    inTrash: false,
  }
  return write({ ...ledger, entries: [...ledger.entries.filter((e) => e.id !== row.id), row] })
}

/** Deletes one note's audio and keeps its transcript: the note becomes transcript only. */
export function deleteAudioFor(id: string): boolean {
  const ledger = read()
  let found = false
  const entries = ledger.entries.map((entry) => {
    if (entry.id !== id || !entry.audioHeld) return entry
    found = true
    return { ...entry, audioHeld: false }
  })
  return found ? write({ ...ledger, entries }) : false
}

/** The total, and each note's share of it. Audio in the trash counts until the trash is emptied. */
export function audioUsageNow(trashEmptied = false): {
  perItem: { id: string; byteSize: number }[]
  totalBytes: number
} {
  const counts = trashCountsTowardStorage(trashEmptied)
  const held = listAudio().filter((entry) => entry.audioHeld && (counts || !entry.inTrash))
  return audioUsage(held.map((entry) => ({ id: entry.id, byteSize: entry.byteSize })))
}

/** The last pass, or null when no pass has deleted anything yet. */
export function lastRetentionSummary(): RetentionSummary | null {
  return read().summary
}

/**
 * The pass the retention setting drives: every note past its day count loses its audio and keeps
 * its transcript, and the summary it leaves is what the section reports this month.
 */
export function runRetentionPass(
  choice: RetentionChoice,
  now: number = Date.now(),
): { deleted: number; bytes: number } {
  if (choice === null) return { deleted: 0, bytes: 0 }
  const ledger = read()
  const pass = retentionPass(ledger.entries, choice, now)
  if (pass.due.length === 0) return { deleted: 0, bytes: 0 }
  const due = new Set(pass.due.map((item) => item.id))
  const entries = ledger.entries.map((entry) =>
    due.has(entry.id) ? { ...entry, audioHeld: false } : entry,
  )
  write({
    entries,
    summary: { count: pass.summary.count, bytes: pass.summary.bytes, at: now },
  })
  return { deleted: pass.summary.count, bytes: pass.summary.bytes }
}

/** The trash was emptied: audio in it stops counting toward the total. */
export function markTrashEmptied(): boolean {
  const ledger = read()
  return write({
    ...ledger,
    entries: ledger.entries.filter((entry) => !entry.inTrash),
  })
}
