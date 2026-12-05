/**
 * Voice notes on shared cards: recording rules (COL-690).
 * Pure checks only. The recorder UI and the upload route are not built here.
 */

export const VOICE_NOTE_MAX_SECONDS = 60
export const VOICE_NOTE_MAX_BYTES = 2 * 1024 * 1024
export const VOICE_NOTES_PER_CARD_PER_MEMBER = 3

/** Roles that can record: comment access and above. Guests never can. */
const RECORD_ROLES = new Set(['commenter', 'editor', 'owner'])

export type VoiceNoteRefusal =
  | 'no_comment_access'
  | 'too_long'
  | 'too_large'
  | 'card_limit'
  | 'invalid_input'

export interface NewVoiceNoteInput {
  role: string
  durationSeconds: number
  bytes: number
  /** Notes this member already has on this card (not counting trashed ones). */
  existingOnCardByMember: number
}

export type VoiceNoteCheck = { ok: true } | { ok: false; reason: VoiceNoteRefusal }

export function checkNewVoiceNote(input: NewVoiceNoteInput): VoiceNoteCheck {
  if (!Number.isFinite(input.durationSeconds) || !Number.isFinite(input.bytes)) {
    return { ok: false, reason: 'invalid_input' }
  }
  if (input.durationSeconds <= 0 || input.bytes <= 0) return { ok: false, reason: 'invalid_input' }
  if (!RECORD_ROLES.has(input.role)) return { ok: false, reason: 'no_comment_access' }
  if (input.durationSeconds > VOICE_NOTE_MAX_SECONDS) return { ok: false, reason: 'too_long' }
  if (input.bytes > VOICE_NOTE_MAX_BYTES) return { ok: false, reason: 'too_large' }
  if (input.existingOnCardByMember >= VOICE_NOTES_PER_CARD_PER_MEMBER) {
    return { ok: false, reason: 'card_limit' }
  }
  return { ok: true }
}

/**
 * The microphone is open only while the record control is held or toggled on.
 * Any other state, including a page that has just loaded, keeps it closed.
 */
export function micOpen(control: { held: boolean; toggledOn: boolean }): boolean {
  return control.held || control.toggledOn
}
