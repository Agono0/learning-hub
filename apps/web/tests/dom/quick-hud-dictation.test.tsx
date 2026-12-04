/**
 * Dictation in the quick capture box (spec 18.71 WHS-003).
 *
 * A learner opens the HUD, presses Dictate, speaks, and the words appear in the capture field as
 * editable text; nothing is saved until Capture is pressed. The microphone that is not available
 * in this browser, and the microphone that hears nothing, both leave the typed text alone and say
 * what happened.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({ ok: true }))
const apiGet = vi.fn(async () => ({ ok: true, cards: [] }))

vi.mock('../../src/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [])),
  apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
}))

vi.mock('../../src/lib/embeddings-client', () => ({
  getEmbeddingEngine: async () => ({ ready: false, embed: async () => [] }),
}))

import { QuickHudModal } from '../../src/components/QuickHudModal'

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
  ;(window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition = FakeRecognition
}

function removeRecognition() {
  delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition
  delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
}

/** Opens the HUD and switches to the capture tab, the way a learner does. */
function openCaptureTab() {
  render(<QuickHudModal />)
  fireEvent.keyDown(window, { key: ' ', code: 'Space', ctrlKey: true, shiftKey: true })
  fireEvent.click(screen.getByRole('button', { name: /quick capture/i }))
  return screen.getByPlaceholderText(/capture quick thought/i) as HTMLTextAreaElement
}

/** The learner grants the microphone once, the way the dialog asks. */
function grantMicrophone() {
  fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))
  fireEvent.click(screen.getByRole('button', { name: 'Use the microphone' }))
}

beforeEach(() => {
  window.localStorage.clear()
  FakeRecognition.last = null
  apiSend.mockClear()
  apiGet.mockClear()
})

afterEach(() => {
  cleanup()
  removeRecognition()
})

describe('quick capture dictation', () => {
  it('puts the spoken words in the field and saves nothing until Capture is pressed', async () => {
    installRecognition()
    const field = openCaptureTab()

    grantMicrophone()
    expect(FakeRecognition.last?.lang).toMatch(/^en/)
    expect(screen.getByRole('button', { name: 'Listening…' })).toBeTruthy()

    act(() => {
      FakeRecognition.last!.say('spaced repetition tomorrow at nine')
      FakeRecognition.last!.end()
    })

    await waitFor(() => expect(field.value).toBe('spaced repetition tomorrow at nine'))
    expect(apiSend).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: /^capture$/i }))
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    expect(apiSend.mock.calls[0]![2]).toMatchObject({ text: 'spaced repetition tomorrow at nine' })
  })

  it('appends dictation to what the learner already typed', async () => {
    installRecognition()
    const field = openCaptureTab()

    fireEvent.change(field, { target: { value: 'read chapter' } })
    grantMicrophone()
    act(() => {
      FakeRecognition.last!.say('three twice')
      FakeRecognition.last!.end()
    })

    await waitFor(() => expect(field.value).toBe('read chapter three twice'))
  })

  it('keeps the typed text and explains itself when the browser cannot dictate', async () => {
    removeRecognition()
    const field = openCaptureTab()

    fireEvent.change(field, { target: { value: 'my own note' } })
    grantMicrophone()

    await waitFor(() =>
      expect(
        screen.getByText('Dictation is not available in this browser. Type instead.'),
      ).toBeTruthy(),
    )
    expect(field.value).toBe('my own note')
    expect(apiSend).not.toHaveBeenCalled()
  })

  it('says nothing was heard and keeps the field when the microphone picks up no speech', async () => {
    installRecognition()
    const field = openCaptureTab()

    fireEvent.change(field, { target: { value: 'my own note' } })
    grantMicrophone()
    act(() => {
      FakeRecognition.last!.end()
    })

    await waitFor(() =>
      expect(screen.getByText('Nothing heard. Try again, or type instead.')).toBeTruthy(),
    )
    expect(field.value).toBe('my own note')
    expect(apiSend).not.toHaveBeenCalled()
  })

  it('asks before it touches the microphone and opens no recogniser until answered', () => {
    installRecognition()
    openCaptureTab()

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))

    expect(screen.getByText('Use the microphone for dictation?')).toBeTruthy()
    expect(screen.getByText(/may send your voice/)).toBeTruthy()
    expect(FakeRecognition.last).toBeNull()
  })

  it('remembers the answer and does not ask again', async () => {
    installRecognition()
    const field = openCaptureTab()

    grantMicrophone()
    expect(window.localStorage.getItem('voice.speech-consent')).toBe('"granted"')
    act(() => {
      FakeRecognition.last!.say('remembered')
      FakeRecognition.last!.end()
    })
    await waitFor(() => expect(field.value).toBe('remembered'))

    fireEvent.click(screen.getByRole('button', { name: 'Stop using the microphone' }))
    expect(window.localStorage.getItem('voice.speech-consent')).toBe('"declined"')

    const before = FakeRecognition.last
    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))
    expect(screen.getByText('Use the microphone for dictation?')).toBeTruthy()
    // Revoking stops the next start: the same recogniser is still the last one opened.
    expect(FakeRecognition.last).toBe(before)
  })

  it('stops the microphone when the HUD closes, so the browser indicator goes off', async () => {
    installRecognition()
    openCaptureTab()

    grantMicrophone()
    const recognition = FakeRecognition.last!
    fireEvent.keyDown(window, { key: 'Escape' })

    await waitFor(() => expect(recognition.stops).toBe(1))
  })
})
