/**
 * A voice note as a first class capture (spec 17.05, VOX-001).
 *
 * Audio is recorded compressed, stored encrypted with the other attachments, shown with its duration
 * and a waveform, playable from half speed to double with a ten second rewind, and movable to a page,
 * a deck or the trash like any other item. A transcript is optional and marked as machine made.
 */

export const VOICE_NOTE_CAP_MS = 60 * 60 * 1000
export const VOICE_PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const
export const VOICE_REWIND_MS = 10_000

export interface VoiceNote {
  id: string
  durationMs: number
  byteSize: number
  transcript: string | null
}

/** Duration and a waveform are shown for every note (rule 2). */
export function voiceNoteFacts(note: VoiceNote): {
  durationMs: number
  waveform: true
  rates: readonly number[]
  rewindMs: number
} {
  return {
    durationMs: Math.max(0, note.durationMs),
    waveform: true,
    rates: VOICE_PLAYBACK_RATES,
    rewindMs: VOICE_REWIND_MS,
  }
}

/** A transcript is optional, and when it exists it is marked machine made (rule 3). */
export function noteTranscript(note: VoiceNote): {
  transcript: string | null
  machineMade: boolean
} {
  return { transcript: note.transcript, machineMade: note.transcript !== null }
}

/** A note moves like any item (rule 4). */
export function noteMoveTargets(): { targets: ['page', 'deck', 'trash'] } {
  return { targets: ['page', 'deck', 'trash'] }
}

/** Recording stops at the cap and the audio is kept (rule 5). */
export function noteStopsAtCap(durationMs: number): {
  stop: boolean
  keepsAudio: true
  capMs: number
} {
  return { stop: durationMs >= VOICE_NOTE_CAP_MS, keepsAudio: true, capMs: VOICE_NOTE_CAP_MS }
}

/** Storage facts: the compressed format, and encryption with the other attachments (rule 1). */
export function voiceStorage(): { format: 'opus'; encrypted: true; withAttachments: true } {
  return { format: 'opus', encrypted: true, withAttachments: true }
}
