/** Voice note transcripts (COL-693). */
import { describe, expect, it } from 'vitest'
import { REDACTION } from '../src/online'
import {
  applyTranscriptResult,
  editTranscript,
  requestTranscript,
  type TranscribedNote,
} from '../src/voice/transcript'

const note: TranscribedNote = { id: 'n1', authorId: 'a', transcript: null, transcriptOn: false }

describe('COL 693 transcripts for voice notes', () => {
  it('no transcript is created unless the member opted in for this note', () => {
    expect(requestTranscript(note, 'local')).toEqual({ ok: false, reason: 'not_opted_in' })
    expect(requestTranscript({ ...note, transcriptOn: true }, 'local')).toEqual({ ok: true })
  })

  it('only free or local engines are allowed', () => {
    const on = { ...note, transcriptOn: true }
    expect(requestTranscript(on, 'paid-cloud')).toEqual({ ok: false, reason: 'engine_not_allowed' })
  })

  it('a failed transcription leaves the note unchanged', () => {
    const on = { ...note, transcriptOn: true }
    expect(applyTranscriptResult(on, { ok: false })).toBe(on)
  })

  it('a successful transcript passes the safety filter before it is stored', () => {
    const on = { ...note, transcriptOn: true }
    const saved = applyTranscriptResult(on, { ok: true, text: 'say spam here' })
    expect(saved.transcript).toBe(`say ${REDACTION} here`)
  })

  it('only the author can edit the transcript', () => {
    const withText = { ...note, transcriptOn: true, transcript: 'hello' }
    expect(editTranscript(withText, 'b', 'changed').transcript).toBe('hello')
    expect(editTranscript(withText, 'a', 'changed').transcript).toBe('changed')
  })
})
