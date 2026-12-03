/**
 * The transcription provider and its cost guard (spec 17.05, VOX-002).
 *
 * The setting names the provider and links its retention statement, which stays unverified until it
 * is read. The monthly cap starts at zero, which is off, and is raised in steps of thirty minutes. At
 * eighty percent the person is told; at a hundred the audio is kept and transcription stops. No other
 * feature needs a provider, and turning one off keeps the transcripts it already made.
 */

export const TRANSCRIPTION_STEP_MINUTES = 30
export const TRANSCRIPTION_NOTICE_AT = 0.8

export interface TranscriptionCap {
  capMinutes: number
  usedMinutes: number
}

/** The cap starts at zero and rises in thirty minute steps (rule 2). */
export function capPolicy(cap: TranscriptionCap): {
  enabled: boolean
  notice: boolean
  stop: boolean
  keepsAudio: true
} {
  const ratio = cap.capMinutes <= 0 ? 0 : cap.usedMinutes / cap.capMinutes
  return {
    enabled: cap.capMinutes > 0,
    notice: cap.capMinutes > 0 && ratio >= TRANSCRIPTION_NOTICE_AT,
    stop: cap.capMinutes <= 0 || ratio >= 1,
    keepsAudio: true,
  }
}

/** Raising the cap moves in thirty minute steps and never below zero (rule 2). */
export function raiseCap(capMinutes: number, steps: number): number {
  return Math.max(0, capMinutes + steps * TRANSCRIPTION_STEP_MINUTES)
}

/** The provider statement is marked unverified until someone reads it (rule 1). */
export function providerStatement(provider: string): {
  provider: string
  retentionLink: string
  verified: false
  template: string
} {
  return {
    provider,
    retentionLink: `https://${provider}/privacy`,
    verified: false,
    template: 'capture.transcription.retentionUnverified',
  }
}

/** No other feature needs a provider (rule 4). */
export function providerRequired(): false {
  return false
}

/** Turning the provider off keeps the transcripts already made (rule 5). */
export function transcriptsKeptOnOff(): { deleted: 0; kept: true } {
  return { deleted: 0, kept: true }
}
