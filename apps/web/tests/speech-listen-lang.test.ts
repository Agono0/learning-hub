/**
 * The recogniser language of `listenForSpeech` (spec 13, dictation language).
 *
 * The voice tutor and the review card answer with the microphone. An Arabic learner speaks Arabic,
 * and the recogniser has to be told that; it used to be pinned to 'en-US'. These tests pin the rule
 * the capture box already follows through `dictationLang`: the interface language decides, the
 * browser's regional tag refines it when the base language agrees.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { listenForSpeech } from '../src/lib/audio-engine'

/** A recogniser that reports its language and answers with one transcript the moment it starts. */
class FakeRecognition {
  static last: FakeRecognition | null = null
  lang = ''
  continuous = true
  interimResults = true
  onresult: ((event: unknown) => void) | null = null
  onerror: ((event: unknown) => void) | null = null
  onend: (() => void) | null = null
  constructor() {
    FakeRecognition.last = this
  }
  start() {
    this.onresult?.({ results: [[{ transcript: 'spoken' }]], resultIndex: 0 })
  }
  stop() {}
  abort() {}
}

const store = new Map<string, string>()

const fakeLocalStorage = {
  getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
  setItem: (key: string, value: string) => {
    store.set(key, value)
  },
  removeItem: (key: string) => {
    store.delete(key)
  },
  clear: () => store.clear(),
  key: (index: number) => [...store.keys()][index] ?? null,
  get length() {
    return store.size
  },
}

const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')

function deviceSays(language: string) {
  Object.defineProperty(globalThis, 'navigator', {
    value: { language, languages: [language] },
    configurable: true,
    writable: true,
  })
}

function storedLocale(tag: string) {
  store.set('language.locale', JSON.stringify(tag))
}

beforeEach(() => {
  store.clear()
  FakeRecognition.last = null
  ;(globalThis as Record<string, unknown>).window = {
    SpeechRecognition: FakeRecognition,
    localStorage: fakeLocalStorage,
  }
  deviceSays('en-US')
})

afterEach(() => {
  if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow)
  else delete (globalThis as Record<string, unknown>).window
  if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator)
  else delete (globalThis as Record<string, unknown>).navigator
})

describe('listenForSpeech recogniser language', () => {
  it('listens in the interface language when the device speaks another one', async () => {
    storedLocale('ar')
    deviceSays('en-US')
    const heard = await listenForSpeech(1000)
    expect(FakeRecognition.last?.lang).toBe('ar')
    expect(heard).toBe('spoken')
  })

  it('keeps the regional tag when the device agrees with the interface language', async () => {
    storedLocale('ar')
    deviceSays('ar-EG')
    await listenForSpeech(1000)
    expect(FakeRecognition.last?.lang).toBe('ar-EG')
  })

  it('takes the device region for an English interface', async () => {
    storedLocale('en')
    deviceSays('en-GB')
    await listenForSpeech(1000)
    expect(FakeRecognition.last?.lang).toBe('en-GB')
  })

  it('lets the caller pass the language explicitly, for a surface that knows better', async () => {
    storedLocale('en')
    deviceSays('en-US')
    await listenForSpeech(1000, 'ar')
    expect(FakeRecognition.last?.lang).toBe('ar')
  })
})
