/** Voice note recording rules (COL-690). */
import { describe, expect, it } from 'vitest'
import {
  VOICE_NOTE_MAX_BYTES,
  VOICE_NOTE_MAX_SECONDS,
  checkNewVoiceNote,
  micOpen,
} from '../src/voice/note'

const base = { role: 'commenter', durationSeconds: 30, bytes: 1000, existingOnCardByMember: 0 }

describe('COL 690 recording a voice note on a card', () => {
  it('a note within the caps is accepted for a commenter', () => {
    expect(checkNewVoiceNote(base)).toEqual({ ok: true })
  })

  it('a note over 60 seconds is refused, and 60 exactly is allowed', () => {
    expect(checkNewVoiceNote({ ...base, durationSeconds: VOICE_NOTE_MAX_SECONDS + 1 })).toEqual({
      ok: false,
      reason: 'too_long',
    })
    expect(checkNewVoiceNote({ ...base, durationSeconds: VOICE_NOTE_MAX_SECONDS }).ok).toBe(true)
  })

  it('a note over 2 MB is refused', () => {
    expect(checkNewVoiceNote({ ...base, bytes: VOICE_NOTE_MAX_BYTES + 1 })).toEqual({
      ok: false,
      reason: 'too_large',
    })
  })

  it('a fourth note from one member on one card is refused', () => {
    expect(checkNewVoiceNote({ ...base, existingOnCardByMember: 3 })).toEqual({
      ok: false,
      reason: 'card_limit',
    })
  })

  it('a viewer and a guest cannot record', () => {
    expect(checkNewVoiceNote({ ...base, role: 'viewer' })).toEqual({
      ok: false,
      reason: 'no_comment_access',
    })
    expect(checkNewVoiceNote({ ...base, role: 'guest' }).ok).toBe(false)
  })

  it('the microphone is open only while held or toggled on', () => {
    expect(micOpen({ held: false, toggledOn: false })).toBe(false)
    expect(micOpen({ held: true, toggledOn: false })).toBe(true)
    expect(micOpen({ held: false, toggledOn: true })).toBe(true)
  })
})
