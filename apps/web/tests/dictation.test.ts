import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createDictation,
  type SpeechRecognitionCtor,
  type SpeechRecognitionLike,
  type SpeechResultEventLike,
} from '../src/lib/dictation'

/** A recogniser that records what the session asks of it and lets a test play its events. */
class FakeRecognition implements SpeechRecognitionLike {
  static last: FakeRecognition | null = null
  lang = ''
  continuous = false
  interimResults = true
  onresult: ((event: SpeechResultEventLike) => void) | null = null
  onerror: ((event: { error?: string }) => void) | null = null
  onend: (() => void) | null = null
  starts = 0
  stops = 0
  aborts = 0

  start() {
    this.starts += 1
    FakeRecognition.last = this
  }

  stop() {
    this.stops += 1
  }

  abort() {
    this.aborts += 1
  }

  /** One final result, the way Chrome delivers a finished phrase. */
  say(transcript: string) {
    this.onresult?.({ resultIndex: 0, results: [[{ transcript }]] })
  }

  fail(error: string) {
    this.onerror?.({ error })
  }

  end() {
    this.onend?.()
  }
}

const ctor = FakeRecognition as unknown as SpeechRecognitionCtor

function session(initialText: string, maxChars?: number) {
  let text = initialText
  const onText = vi.fn((next: { text: string; inserted: string; removedChars: number }) => {
    text = next.text
  })
  const onListening = vi.fn()
  const onFailure = vi.fn()
  const dictation = createDictation({
    lang: 'ar-EG',
    ctor,
    hasConsent: () => true,
    maxChars,
    handlers: {
      onText,
      onListening,
      onFailure,
      // Deliberately stale after the first chunk: the session must not read it back mid-session.
      currentText: () => initialText,
    },
  })
  return { dictation, onText, onListening, onFailure, text: () => text }
}

describe('createDictation', () => {
  beforeEach(() => {
    FakeRecognition.last = null
  })

  it('reports that it cannot dictate when the browser has no recogniser', () => {
    const onFailure = vi.fn()
    const dictation = createDictation({
      lang: 'en-US',
      ctor: null,
      hasConsent: () => true,
      handlers: { onText: vi.fn(), onListening: vi.fn(), onFailure, currentText: () => '' },
    })
    expect(dictation.supported).toBe(false)
    dictation.start()
    expect(onFailure).toHaveBeenCalledTimes(1)
    expect(onFailure.mock.calls[0]![0].reason).toBe('unsupported')
    expect(onFailure.mock.calls[0]![0].keepsTypedText).toBe(true)
  })

  it('refuses to open the microphone without consent, before any recogniser exists', () => {
    const onFailure = vi.fn()
    const onListening = vi.fn()
    const dictation = createDictation({
      lang: 'en-US',
      ctor,
      hasConsent: () => false,
      handlers: { onText: vi.fn(), onListening, onFailure, currentText: () => '' },
    })

    dictation.start()

    expect(FakeRecognition.last).toBeNull()
    expect(onListening).not.toHaveBeenCalled()
    expect(onFailure).toHaveBeenCalledTimes(1)
    expect(onFailure.mock.calls[0]![0].reason).toBe('consent-required')
  })

  it('reads the consent on every start, so a revoke stops the next press', () => {
    let granted = true
    const onFailure = vi.fn()
    const dictation = createDictation({
      lang: 'en-US',
      ctor,
      hasConsent: () => granted,
      handlers: { onText: vi.fn(), onListening: vi.fn(), onFailure, currentText: () => '' },
    })

    dictation.start()
    expect(FakeRecognition.last).not.toBeNull()

    granted = false
    const before = FakeRecognition.last
    dictation.stop()
    FakeRecognition.last!.end()
    dictation.start()

    expect(FakeRecognition.last).toBe(before)
    expect(onFailure.mock.calls.at(-1)![0].reason).toBe('consent-required')
  })

  it('opens the microphone in the requested language and reports listening', () => {
    const s = session('')
    s.dictation.start()
    expect(FakeRecognition.last?.lang).toBe('ar-EG')
    expect(FakeRecognition.last?.continuous).toBe(true)
    expect(FakeRecognition.last?.interimResults).toBe(false)
    expect(s.onListening).toHaveBeenCalledWith(true)
  })

  it('lands the transcript in the field without saving it', () => {
    const s = session('typed ')
    s.dictation.start()
    FakeRecognition.last!.say('ملاحظة جديدة')
    expect(s.onText).toHaveBeenCalledTimes(1)
    expect(s.text()).toBe('typed ملاحظة جديدة')
  })

  it('composes several results even though the field state lags behind', () => {
    const s = session('')
    s.dictation.start()
    FakeRecognition.last!.say('first part')
    FakeRecognition.last!.say('second part')
    expect(s.text()).toBe('first part second part')
  })

  it('ignores a result that heard nothing', () => {
    const s = session('keep me')
    s.dictation.start()
    FakeRecognition.last!.say('   ')
    expect(s.onText).not.toHaveBeenCalled()
    expect(s.text()).toBe('keep me')
  })

  it('reports nothing heard when the microphone closes without a word', () => {
    const s = session('')
    s.dictation.start()
    FakeRecognition.last!.end()
    expect(s.onListening).toHaveBeenLastCalledWith(false)
    expect(s.onFailure).toHaveBeenCalledTimes(1)
    expect(s.onFailure.mock.calls[0]![0].reason).toBe('nothing-heard')
  })

  it('does not report a failure when it heard something and then ended', () => {
    const s = session('')
    s.dictation.start()
    FakeRecognition.last!.say('hello')
    FakeRecognition.last!.end()
    expect(s.onFailure).not.toHaveBeenCalled()
    expect(s.onListening).toHaveBeenLastCalledWith(false)
  })

  it('turns a denied microphone into a permission failure and stops listening', () => {
    const s = session('my note')
    s.dictation.start()
    FakeRecognition.last!.fail('not-allowed')
    FakeRecognition.last!.end()
    expect(s.onFailure).toHaveBeenCalledTimes(1)
    expect(s.onFailure.mock.calls[0]![0].reason).toBe('permission-denied')
    expect(s.onListening).toHaveBeenLastCalledWith(false)
    // The typed text is untouched by the failure.
    expect(s.text()).toBe('my note')
  })

  it('tells the learner how much of a long dictation was dropped', () => {
    const s = session('', 12)
    s.dictation.start()
    FakeRecognition.last!.say('one two three four five')
    expect(s.text()).toBe('one two')
    expect(s.onText.mock.calls[0]![0].removedChars).toBeGreaterThan(0)
  })

  it('stops once, and stopping before it started is harmless', () => {
    const s = session('')
    s.dictation.stop()
    expect(FakeRecognition.last).toBeNull()
    s.dictation.start()
    s.dictation.stop()
    s.dictation.stop()
    expect(FakeRecognition.last!.stops).toBe(1)
  })

  it('does not open a second microphone while one is listening', () => {
    const s = session('')
    s.dictation.start()
    const first = FakeRecognition.last
    s.dictation.start()
    expect(first!.starts).toBe(1)
  })
})
