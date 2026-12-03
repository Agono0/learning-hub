/**
 * The voice surface's rules, without a browser (spec 18.71 WHS-001..003).
 *
 * Two engines ask for different things and every refusal needs a sentence, so the mapping is
 * worth testing on its own: if `consentBodyKey` ever returns the download sentence for the
 * browser's recogniser, the dialog tells a true sentence about something that is not happening.
 */
import { describe, expect, it } from 'vitest'

import {
  consentBodyKey,
  engineLabelKey,
  parseConsent,
  pickEngine,
  refusalFromDictation,
  refusalMessageKey,
  shouldAskForConsent,
  type SpeechRefusal,
} from '../src/lib/speech-engine-ui'

describe('parseConsent', () => {
  it('accepts only the two answered values', () => {
    expect(parseConsent('granted')).toBe('granted')
    expect(parseConsent('declined')).toBe('declined')
  })

  it('treats anything else as never asked', () => {
    expect(parseConsent(undefined)).toBe('unasked')
    expect(parseConsent('')).toBe('unasked')
    expect(parseConsent('yes')).toBe('unasked')
    expect(parseConsent(true)).toBe('unasked')
  })
})

describe('pickEngine', () => {
  it('prefers a model that is already loaded', () => {
    expect(pickEngine({ whisperReady: true, browserSpeechAvailable: true })).toBe('whisper')
    expect(pickEngine({ whisperReady: true, browserSpeechAvailable: false })).toBe('whisper')
  })

  it('falls back to the browser recogniser, then to the only path left', () => {
    expect(pickEngine({ whisperReady: false, browserSpeechAvailable: true })).toBe('webspeech')
    // No browser recogniser and no model yet: the on-device download is the only engine that
    // could work, so that is the engine whose question the learner is asked.
    expect(pickEngine({ whisperReady: false, browserSpeechAvailable: false })).toBe('whisper')
  })
})

describe('consent sentences follow the engine', () => {
  it('asks the browser engine about the voice leaving the device', () => {
    expect(consentBodyKey('webspeech')).toBe('capture.dictation.leavesDevice')
  })

  it('asks the on-device engine about the download instead', () => {
    expect(consentBodyKey('whisper')).toBe('capture.speech.consentDownload')
  })

  it('says the truth when there is no engine at all', () => {
    expect(consentBodyKey('none')).toBe('capture.dictation.unsupported')
  })

  it('labels each engine', () => {
    expect(engineLabelKey('whisper')).toBe('capture.speech.engineWhisper')
    expect(engineLabelKey('webspeech')).toBe('capture.speech.engineBrowser')
    expect(engineLabelKey('none')).toBe('capture.speech.engineNone')
  })
})

describe('shouldAskForConsent', () => {
  it('asks until the answer is yes, and again after a no', () => {
    expect(shouldAskForConsent('unasked')).toBe(true)
    expect(shouldAskForConsent('declined')).toBe(true)
    expect(shouldAskForConsent('granted')).toBe(false)
  })
})

describe('refusal sentences', () => {
  const REFUSALS: SpeechRefusal[] = [
    'consent-required',
    'unsupported-language',
    'nothing-heard',
    'permission-denied',
    'no-microphone',
    'no-service',
    'engine-not-ready',
    'unsupported',
  ]

  it('gives every refusal its own key, and none of them repeats', () => {
    const keys = REFUSALS.map(refusalMessageKey)
    expect(new Set(keys).size).toBe(REFUSALS.length)
    for (const key of keys) expect(key.startsWith('capture.')).toBe(true)
  })

  it('maps the dictation session reasons onto those refusals', () => {
    expect(refusalFromDictation('consent-required')).toBe('consent-required')
    expect(refusalFromDictation('permission-denied')).toBe('permission-denied')
    expect(refusalFromDictation('device-unavailable')).toBe('no-microphone')
    expect(refusalFromDictation('nothing-heard')).toBe('nothing-heard')
    expect(refusalFromDictation('no-service')).toBe('no-service')
    expect(refusalFromDictation('unsupported')).toBe('unsupported')
  })
})
