import { describe, expect, it } from 'vitest'
import {
  DICTATION_MAX_CHARS,
  NOTHING_HEARD_MIN_CHARS,
  applyTranscript,
  dictationFailure,
  dictationLang,
  dictationPlan,
  failureFromErrorCode,
  isNothingHeard,
} from '../src/capture/dictation'

describe('dictationPlan', () => {
  it('offers the browser engine and says the audio may leave the device', () => {
    const plan = dictationPlan({ webSpeechAvailable: true })
    expect(plan.engine).toBe('webspeech')
    expect(plan.leavesDevice).toBe(true)
    expect(plan.noticeTemplate).toBe('capture.dictation.leavesDevice')
    expect(plan.fallbackTemplate).toBeNull()
  })

  it('offers no microphone without speech support and keeps the field as a typing field', () => {
    const plan = dictationPlan({ webSpeechAvailable: false })
    expect(plan.engine).toBe('none')
    expect(plan.leavesDevice).toBe(false)
    expect(plan.noticeTemplate).toBeNull()
    expect(plan.fallbackTemplate).toBe('capture.dictation.unsupported')
  })
})

describe('isNothingHeard', () => {
  it('treats silence, spaces and punctuation as nothing heard', () => {
    for (const transcript of ['', '   ', '\n\t', '...', '?!', ' - ']) {
      expect(isNothingHeard(transcript)).toBe(true)
    }
  })

  it('treats a single character as nothing heard', () => {
    expect(NOTHING_HEARD_MIN_CHARS).toBe(2)
    expect(isNothingHeard('a')).toBe(true)
  })

  it('accepts two letters in any script', () => {
    expect(isNothingHeard('ok')).toBe(false)
    expect(isNothingHeard('لا')).toBe(false)
    expect(isNothingHeard(' ٢٢ ')).toBe(false)
  })
})

describe('applyTranscript', () => {
  it('puts the transcript in an empty box', () => {
    const result = applyTranscript('', '  review chapter two  ')
    expect(result).toEqual({
      text: 'review chapter two',
      inserted: 'review chapter two',
      removedChars: 0,
      nothingHeard: false,
    })
  })

  it('appends to what was already typed, with one space between', () => {
    const result = applyTranscript('Buy milk  ', 'and bread')
    expect(result.text).toBe('Buy milk and bread')
    expect(result.inserted).toBe('and bread')
  })

  it('collapses the line breaks a recogniser sometimes returns', () => {
    const result = applyTranscript('', 'first line\n\nsecond   line')
    expect(result.text).toBe('first line second line')
  })

  it('never replaces what the learner typed when nothing was heard', () => {
    const result = applyTranscript('my own words', '   ')
    expect(result.text).toBe('my own words')
    expect(result.nothingHeard).toBe(true)
    expect(result.removedChars).toBe(0)
  })

  it('cuts a long transcript at a word boundary and says how much was dropped', () => {
    const result = applyTranscript('', 'one two three four', 8)
    expect(result.text).toBe('one two')
    expect(result.inserted).toBe('one two')
    expect(result.removedChars).toBe('one two three four'.length - 'one two'.length)
  })

  it('cuts a single unbroken run at the limit', () => {
    const result = applyTranscript('', 'abcdefghij', 4)
    expect(result.text).toBe('abcd')
    expect(result.removedChars).toBe(6)
  })

  it('counts the typed text against the limit instead of cutting it', () => {
    const result = applyTranscript('12345', 'abcdefgh', 10)
    // '12345' plus one space leaves four characters of room.
    expect(result.text).toBe('12345 abcd')
    expect(result.removedChars).toBe(4)
  })

  it('adds nothing when the box is already full', () => {
    const result = applyTranscript('1234567890', 'more words', 10)
    expect(result.text).toBe('1234567890')
    expect(result.inserted).toBe('')
    expect(result.removedChars).toBe('more words'.length)
  })

  it('does not split a surrogate pair in half', () => {
    const result = applyTranscript('', 'aa\u{1F600}bb', 3)
    expect(result.text).toBe('aa')
    expect(Array.from(result.text).length).toBe(2)
  })

  it('has a default limit that a spoken note fits inside', () => {
    expect(DICTATION_MAX_CHARS).toBe(2000)
    const long = 'word '.repeat(500).trim()
    const result = applyTranscript('', long)
    expect(result.text.length).toBeLessThanOrEqual(DICTATION_MAX_CHARS)
    expect(result.removedChars).toBeGreaterThan(0)
  })
})

describe('dictationFailure', () => {
  it('keeps the typed text in every failure', () => {
    for (const reason of [
      'unsupported',
      'permission-denied',
      'no-service',
      'device-unavailable',
      'nothing-heard',
    ] as const) {
      const failure = dictationFailure(reason)
      expect(failure.keepsTypedText).toBe(true)
      expect(failure.template.startsWith('capture.dictation.')).toBe(true)
    }
  })

  it('marks only the failures a second press can fix as retryable', () => {
    expect(dictationFailure('nothing-heard').retryable).toBe(true)
    expect(dictationFailure('no-service').retryable).toBe(true)
    expect(dictationFailure('permission-denied').retryable).toBe(false)
    expect(dictationFailure('unsupported').retryable).toBe(false)
    expect(dictationFailure('device-unavailable').retryable).toBe(false)
  })
})

describe('failureFromErrorCode', () => {
  it('reads the recogniser codes a learner actually hits', () => {
    expect(failureFromErrorCode('not-allowed')?.reason).toBe('permission-denied')
    expect(failureFromErrorCode('service-not-allowed')?.reason).toBe('permission-denied')
    expect(failureFromErrorCode('no-speech')?.reason).toBe('nothing-heard')
    expect(failureFromErrorCode('audio-capture')?.reason).toBe('device-unavailable')
    expect(failureFromErrorCode('network')?.reason).toBe('no-service')
  })

  it('does not call a deliberate abort a failure', () => {
    expect(failureFromErrorCode('aborted')).toBeNull()
  })

  it('treats an unknown code as a stopped engine rather than success', () => {
    expect(failureFromErrorCode('something-new')?.reason).toBe('no-service')
  })
})

describe('dictationLang', () => {
  it('keeps the browser region when it agrees with the interface language', () => {
    expect(dictationLang('ar', 'ar-EG')).toBe('ar-EG')
    expect(dictationLang('en-US', 'en-GB')).toBe('en-GB')
  })

  it('follows the interface language when the browser speaks a different one', () => {
    expect(dictationLang('ar', 'en-US')).toBe('ar')
    expect(dictationLang('en-US', 'ar-EG')).toBe('en-US')
  })

  it('falls back to the browser language when no locale is stored', () => {
    expect(dictationLang('', 'ar-EG')).toBe('ar-EG')
  })
})
