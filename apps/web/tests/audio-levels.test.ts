/**
 * The three volume rows on settings > audio and playback (spec 13.81 VLM-001/003).
 *
 * They were rendered as sliders for months and nothing read them: the engine used a constant
 * amplitude, so moving a slider changed nothing. `audioLevelFor` is the single place a play path
 * asks for its level, and these tests pin what it answers and that the two play paths use it.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { audioLevelFor, playChime, speakText } from '../src/lib/audio-engine'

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
const originalUtterance = Object.getOwnPropertyDescriptor(globalThis, 'SpeechSynthesisUtterance')

/** Captures what the engine asked the speech synthesiser to say. */
class FakeUtterance {
  static last: FakeUtterance | null = null
  text: string
  rate = 1
  pitch = 1
  lang = ''
  volume = 1
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(text: string) {
    this.text = text
    FakeUtterance.last = this
  }
}

function stored(id: string, value: number) {
  store.set(id, JSON.stringify(value))
}

beforeEach(() => {
  store.clear()
  FakeUtterance.last = null
  ;(globalThis as Record<string, unknown>).window = {
    localStorage: fakeLocalStorage,
    speechSynthesis: {
      cancel: () => {},
      speak: (utterance: FakeUtterance) => utterance.onend?.(),
    },
  }
  Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
    value: FakeUtterance,
    configurable: true,
    writable: true,
  })
})

afterEach(() => {
  if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow)
  else delete (globalThis as Record<string, unknown>).window
  if (originalUtterance)
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', originalUtterance)
  else delete (globalThis as Record<string, unknown>).SpeechSynthesisUtterance
})

describe('audioLevelFor', () => {
  it('answers the registry default when nothing was chosen', () => {
    expect(audioLevelFor('vlm.speech-volume')).toBe(1)
    expect(audioLevelFor('vlm.ui-sounds-volume')).toBe(0.5)
  })

  it('answers the stored level', () => {
    stored('vlm.speech-volume', 0.4)
    expect(audioLevelFor('vlm.speech-volume')).toBe(0.4)
  })

  it('holds the level under the headphone safety ceiling', () => {
    stored('vlm.speech-volume', 0.9)
    stored('vlm.safety-ceiling', 0.3)
    expect(audioLevelFor('vlm.speech-volume')).toBeCloseTo(0.27)
  })

  it('answers a card audio level for the card player', () => {
    stored('vlm.card-audio-volume', 0.25)
    stored('vlm.safety-ceiling', 0.6)
    expect(audioLevelFor('vlm.card-audio-volume')).toBeCloseTo(0.15)
  })

  it('keeps a silent channel silent whatever the ceiling says', () => {
    stored('vlm.speech-volume', 0)
    stored('vlm.safety-ceiling', 0.8)
    expect(audioLevelFor('vlm.speech-volume')).toBe(0)
  })
})

describe('the play paths use the level', () => {
  it('speaks at the reader speech level', async () => {
    stored('vlm.speech-volume', 0.6)
    await speakText('hello')
    expect(FakeUtterance.last?.volume).toBe(0.6)
  })

  it('lets a caller override the level for its own channel', async () => {
    stored('vlm.speech-volume', 0.6)
    await speakText('hello', { volume: 0.2 })
    expect(FakeUtterance.last?.volume).toBe(0.2)
  })

  it('applies the safety ceiling to speech', async () => {
    stored('vlm.speech-volume', 1)
    stored('vlm.safety-ceiling', 0.5)
    await speakText('hello')
    expect(FakeUtterance.last?.volume).toBe(0.5)
  })

  it('leaves the chime silent without a window to play it in', () => {
    // No AudioContext in this environment: the chime path swallows the failure rather than
    // throwing at a caller that is only giving feedback. It must not reject or throw here.
    expect(() => playChime('success')).not.toThrow()
  })
})

describe('the playback speed setting', () => {
  it('speaks at the speed the reader chose', async () => {
    store.set('audio.playback-speed', JSON.stringify(1.5))
    await speakText('hello')
    expect(FakeUtterance.last?.rate).toBe(1.5)
  })

  it('keeps a caller override above the stored speed', async () => {
    store.set('audio.playback-speed', JSON.stringify(1.5))
    await speakText('hello', { rate: 1 })
    expect(FakeUtterance.last?.rate).toBe(1)
  })
})
