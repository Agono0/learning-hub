/**
 * /capture/share, the second place capture happens (spec 17.40 SNB-001).
 *
 * This page is the one surface the source-level guard cannot cover, because the guard only knows
 * that the page imports the button. So the test renders the page itself: the shared text lands in
 * the field, the Dictate button sits with it, and pressing it asks before anything opens - the
 * same gate as the HUD, on the surface a learner reaches from another app's share sheet.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

vi.mock('../../src/lib/capture-outbox-store', () => ({
  OUTBOX_ACCOUNT: 'local',
  clearOfflineCaches: vi.fn(async () => {}),
  drainLocalOutbox: vi.fn(async () => {}),
  localOutboxStore: { list: vi.fn(async () => []) },
}))

import CaptureSharePage from '../../app/capture/share/page'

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
  start() {
    FakeRecognition.last = this
  }
  stop() {}
  abort() {}
  say(transcript: string) {
    this.onresult?.({ resultIndex: 0, results: [[{ transcript }]] })
  }
  end() {
    this.onend?.()
  }
}

function setShareUrl(text: string) {
  window.history.replaceState({}, '', `/capture/share?title=Note&text=${encodeURIComponent(text)}`)
}

describe('/capture/share dictation', () => {
  beforeEach(() => {
    window.localStorage.clear()
    FakeRecognition.last = null
    ;(window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRecognition
    setShareUrl('a shared thought')
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
    delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition
    window.history.replaceState({}, '', '/')
  })

  it('shows the shared text and a Dictate button beside it', async () => {
    render(<CaptureSharePage />)

    await waitFor(() =>
      expect((screen.getByLabelText('Text to save') as HTMLTextAreaElement).value).toBe(
        'a shared thought',
      ),
    )
    expect(screen.getByRole('button', { name: 'Dictate' })).toBeTruthy()
  })

  it('asks before it opens the microphone on this surface too', async () => {
    render(<CaptureSharePage />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Dictate' })).toBeTruthy())

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))

    expect(screen.getByRole('dialog', { name: 'Use the microphone for dictation?' })).toBeTruthy()
    expect(FakeRecognition.last).toBeNull()
  })

  it('appends the spoken words to the shared text without saving anything', async () => {
    render(<CaptureSharePage />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Dictate' })).toBeTruthy())

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Use the microphone' }))
    })
    act(() => {
      FakeRecognition.last!.say('and a spoken addition')
      FakeRecognition.last!.end()
    })

    await waitFor(() =>
      expect((screen.getByLabelText('Text to save') as HTMLTextAreaElement).value).toContain(
        'and a spoken addition',
      ),
    )
    expect(window.localStorage.getItem('voice.speech-consent')).toBe('"granted"')
  })
})
