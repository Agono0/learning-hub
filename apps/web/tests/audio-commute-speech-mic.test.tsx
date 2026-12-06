import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, act } from '@testing-library/react'
import { en as socialCatalog } from '../../../packages/core/src/i18n/catalogs/lanes/l9-courses-social'

const audio = vi.hoisted(() => ({
  recognition: [] as Array<{ start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }>,
  utterance: null as { onend: (() => void) | null } | null,
  order: [] as string[],
}))

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    t: (key: string) => key,
    locale: 'en',
    dir: 'ltr',
  }),
}))
const store = vi.hoisted(() => ({ cardAudio: 'front' }))
vi.mock('@/lib/settings-store', () => ({
  // Key-aware, because the component reads the card-audio row and the locale and the rate through
  // the same hook: one value for all three is what let the old mock hide the ordering bug.
  useStoredSetting: (key: string) =>
    key === 'audio.autoplay-cards' ? store.cardAudio : key === 'language.locale' ? 'en' : 1,
  readStoredSetting: () => undefined,
  writeStoredSetting: () => {},
}))
vi.mock('../src/platform/haptics', () => ({ hapticLight: vi.fn(), hapticWarning: vi.fn() }))

import { AudioCommuteStudio } from '../src/components/AudioCommuteStudio'

class FakeRecognition {
  continuous = false
  interimResults = false
  lang = ''
  onresult: (() => void) | null = null
  onerror: (() => void) | null = null
  onend: (() => void) | null = null
  start = vi.fn(() => audio.order.push('recognition-start'))
  stop = vi.fn()
  constructor() {
    audio.recognition.push(this)
  }
}

class FakeUtterance {
  onend: (() => void) | null = null
  rate = 1
  pitch = 1
  lang = ''
  constructor(_text: string) {
    audio.utterance = this
  }
}

beforeEach(() => {
  store.cardAudio = 'front'
  audio.recognition = []
  audio.utterance = null
  audio.order = []
  Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: FakeRecognition })
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: {
      cancel: vi.fn(),
      speak: vi.fn(() => audio.order.push('speech-start')),
    },
  })
  Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
    configurable: true,
    value: FakeUtterance,
  })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('AudioCommuteStudio speech and recognition', () => {
  it('starts recognition only after the spoken card front finishes', async () => {
    render(
      <AudioCommuteStudio
        cards={[{ id: 1, front: 'Front prompt', back: socialCatalog['l9.buddies.check.answer'] }]}
      />,
    )

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 's4n.commute.playSession' }))
    })

    expect(audio.order).toEqual(['speech-start'])
    expect(audio.recognition).toHaveLength(0)

    await act(async () => {
      audio.utterance?.onend?.()
    })

    expect(audio.order).toEqual(['speech-start', 'recognition-start'])
    expect(audio.recognition).toHaveLength(1)
  })

  it('starts recognition at once when the card front is not spoken', async () => {
    store.cardAudio = 'back'
    render(<AudioCommuteStudio cards={[{ id: 1, front: 'Front prompt', back: socialCatalog['l9.buddies.check.answer'] }]} />)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 's4n.commute.playSession' }))
    })

    // Nothing is read out, so nothing has to finish before the mic may open: it opens immediately,
    // which is the path the branch's version had no case for at all.
    expect(audio.order).toEqual(['recognition-start'])
    expect(audio.recognition).toHaveLength(1)
  })
})
