/**
 * The Dictate entry point, rendered (spec 18.71 WHS-003).
 *
 * This is the component every capture box uses, so the test is about the gate rather than the
 * words: no recogniser before the answer, the yes starts and appends, a no says what happened,
 * and a revoke makes the next press ask again instead of opening the microphone.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

interface ResultEvent {
  resultIndex: number
  results: ArrayLike<ArrayLike<{ transcript: string }>>
}

class FakeRecognition {
  static last: FakeRecognition | null = null
  lang = ''
  continuous = false
  interimResults = true
  onresult: ((event: ResultEvent) => void) | null = null
  onerror: ((event: { error?: string }) => void) | null = null
  onend: (() => void) | null = null
  stops = 0

  start() {
    FakeRecognition.last = this
  }

  stop() {
    this.stops += 1
  }

  abort() {}

  say(transcript: string) {
    this.onresult?.({ resultIndex: 0, results: [[{ transcript }]] })
  }

  end() {
    this.onend?.()
  }
}

function installRecognition() {
  FakeRecognition.last = null
  ;(window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRecognition
}

function removeRecognition() {
  delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition
  delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
}

import { DictateButton } from '../../src/components/capture/DictateButton'

function Harness({ initial = '' }: { initial?: string }) {
  const [text, setText] = React.useState(initial)
  return (
    <div>
      <textarea aria-label="capture" value={text} onChange={(e) => setText(e.target.value)} />
      <DictateButton value={text} onChange={setText} />
    </div>
  )
}

function field() {
  return screen.getByLabelText('capture') as HTMLTextAreaElement
}

describe('DictateButton', () => {
  beforeEach(() => {
    window.localStorage.clear()
    installRecognition()
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
    removeRecognition()
  })

  it('asks before it opens anything, and opens no recogniser until answered', () => {
    render(<Harness />)

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))

    expect(screen.getByRole('dialog', { name: 'Use the microphone for dictation?' })).toBeTruthy()
    expect(FakeRecognition.last).toBeNull()
  })

  it('starts on a yes and appends the words without submitting them', async () => {
    render(<Harness initial="typed first" />)

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Use the microphone' }))
    })

    expect(window.localStorage.getItem('voice.speech-consent')).toBe('"granted"')
    expect(FakeRecognition.last).not.toBeNull()

    act(() => {
      FakeRecognition.last!.say('and spoken')
      FakeRecognition.last!.end()
    })

    await waitFor(() => expect(field().value).toContain('and spoken'))
    expect(field().value).toContain('typed first')
  })

  it('says what a no means and leaves the typed text alone', () => {
    render(<Harness initial="my own note" />)

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    })

    expect(window.localStorage.getItem('voice.speech-consent')).toBe('"declined"')
    expect(
      screen.getByText('The microphone is off for dictation. Turn it on to speak.'),
    ).toBeTruthy()
    expect(FakeRecognition.last).toBeNull()
    expect(field().value).toBe('my own note')
  })

  it('asks again on the next press after a revoke, instead of starting', () => {
    window.localStorage.setItem('voice.speech-consent', JSON.stringify('declined'))
    render(<Harness />)

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))

    expect(screen.getByRole('dialog', { name: 'Use the microphone for dictation?' })).toBeTruthy()
    expect(FakeRecognition.last).toBeNull()
  })

  it('names a browser with no recogniser as a refusal, not a silent failure', () => {
    removeRecognition()
    window.localStorage.setItem('voice.speech-consent', JSON.stringify('granted'))
    render(<Harness />)

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))

    expect(
      screen.getByText('Dictation is not available in this browser. Type instead.'),
    ).toBeTruthy()
  })

  it('shows which engine is in play', () => {
    render(<Harness />)

    expect(screen.getByText('This browser\u2019s speech service')).toBeTruthy()
  })
})
