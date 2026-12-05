import { describe, expect, it } from 'vitest'
import {
  CALENDAR_FEED_CACHE_STORAGE_KEY,
  CALENDAR_FEED_COLORS,
  CALENDAR_SUBSCRIPTION_STORAGE_KEY,
  EMBEDDING_DIM,
  EMBEDDING_MODEL_ID,
  READ_ALOUD_RATE,
  SPEECH_MAX_CHARS,
  STT_LADDER,
  STT_MODEL_ID,
  STT_SAMPLE_RATE_HZ,
  calendarFeedsFetches,
  cancelsBeforeSpeaking,
  corruptedSubscriptionRecord,
  embeddingStub,
  embeddingsLeaveTheMachine,
  speakableText,
  speechDegradesSilently,
  speechLanguage,
  speechLeavesTheMachine,
  sttLoadFailureIsNotAnError,
  sttResamplesTo16k,
  sttRung,
  sttSharesModelLoad,
  subscriptionIdValid,
  vectorsMatchDim,
} from '../src/platform-ondevice'

describe('speech degradation (PLAT-958)', () => {
  it('caps read-aloud text and fixes rate (rules 3-4)', () => {
    expect(SPEECH_MAX_CHARS).toBe(600)
    expect(speakableText('a'.repeat(2000)).length).toBe(600)
    expect(speakableText('short')).toBe('short')
    expect(READ_ALOUD_RATE).toBe(1)
  })

  it('goes silent without an engine and never leaves the machine (rules 1, 5)', () => {
    expect(speechDegradesSilently(false)).toBe(true)
    expect(speechDegradesSilently(true)).toBe(false)
    expect(speechLeavesTheMachine()).toBe(false)
    expect(cancelsBeforeSpeaking()).toBe(true)
  })

  it('defaults to the UI language (rule 4)', () => {
    expect(speechLanguage(undefined, 'ar-EG')).toBe('ar-EG')
    expect(speechLanguage('en-US', 'ar-EG')).toBe('en-US')
  })
})

describe('speech-to-text ladder (PLAT-959)', () => {
  it('walks whisper, web speech, text input in that order (rule 1)', () => {
    expect(STT_LADDER).toEqual(['whisper-on-device', 'web-speech', 'text-input'])
    expect(sttRung({ consented: true, whisperReady: true, webSpeechAvailable: true })).toBe(
      'whisper-on-device',
    )
    expect(sttRung({ consented: false, whisperReady: true, webSpeechAvailable: true })).toBe(
      'web-speech',
    )
    expect(sttRung({ consented: true, whisperReady: false, webSpeechAvailable: false })).toBe(
      'text-input',
    )
  })

  it('names an explicit English-only model and a 16 kHz contract (rules 3, 6)', () => {
    expect(STT_MODEL_ID).toBe('whisper-tiny.en')
    expect(STT_SAMPLE_RATE_HZ).toBe(16000)
    expect(sttResamplesTo16k()).toBe(true)
    expect(sttSharesModelLoad()).toBe(true)
    expect(sttLoadFailureIsNotAnError()).toBe(true)
  })
})

describe('embeddings engine (PLAT-960)', () => {
  it('declares the model and dimension, and degrades to a stub (rules 3-4)', () => {
    expect(EMBEDDING_MODEL_ID).toBe('all-MiniLM-L6-v2')
    expect(EMBEDDING_DIM).toBe(384)
    expect(embeddingStub()).toEqual({ model: EMBEDDING_MODEL_ID, dim: 0, ready: false })
    expect(
      vectorsMatchDim(
        [
          [0, 1],
          [1, 0],
        ],
        2,
      ),
    ).toBe(true)
    expect(vectorsMatchDim([[0, 1]], 384)).toBe(false)
    expect(embeddingsLeaveTheMachine()).toBe(false)
  })
})

describe('calendar subscription store (PLAT-961)', () => {
  it('is device-local with zod-validated reads (rules 1-2)', () => {
    expect(CALENDAR_SUBSCRIPTION_STORAGE_KEY).toBe('lh-calendar-subscriptions')
    expect(CALENDAR_FEED_CACHE_STORAGE_KEY).toBe('lh-calendar-feed-cache')
    expect(corruptedSubscriptionRecord()).toEqual([])
  })

  it('keeps ids bounded and never fetches (rules 3-4)', () => {
    expect(subscriptionIdValid('a')).toBe(true)
    expect(subscriptionIdValid('')).toBe(false)
    expect(subscriptionIdValid('x'.repeat(65))).toBe(false)
    expect(CALENDAR_FEED_COLORS).toContain('indigo')
    expect(calendarFeedsFetches()).toBe(false)
  })
})
