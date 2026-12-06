/**
 * Dictation in the quick capture box on /inbox (spec 18.71 WHS-003, spec 17.02 QCP-001).
 *
 * The inbox is the surface a learner actually lands on, and its box is the first place capture
 * happens. This test mounts the real page, not the panel, because the thing that can go wrong is
 * the page: the box is one of a dozen panels there, and a button wired into the component but not
 * into the page would pass every unit test and reach nobody.
 *
 * Three claims: the button is beside the field on the real page, pressing it asks before the
 * microphone opens, and the transcript arrives as a draft - the same path typing takes, so the
 * draft is written and nothing is saved until Capture is pressed.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const apiGet = vi.fn(async (path: string) => {
  if (path.startsWith('/api/capture/items'))
    return { items: [], counts: { new: 0, later: 0, done: 0 } }
  if (path.startsWith('/api/capture/inbox-deferred-next')) return { items: [] }
  if (path.startsWith('/api/decks')) return { decks: [] }
  if (path.startsWith('/api/capture/usage')) return { usage: { today: 0 } }
  // The page also mounts the snapshot retention panel, whose route always answers with a view.
  if (path.startsWith('/api/snapshots'))
    return {
      workspaceId: 'w-1',
      setting: { keepSource: false, updatedAt: '2026-12-01T00:00:00.000Z', updatedBy: null },
      defaultKeepSource: false,
      explainerKey: 's6l.snapshot.settingExplainer',
      retentionDays: 30,
      items: [],
      totalBytes: 0,
    }
  return {}
})
const apiSend = vi.fn(async () => ({ ok: true }))

vi.mock('../../src/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
  apiSend: (...args: unknown[]) => apiSend(...(args as [])),
}))

import InboxPage from '../../app/inbox/page'

/** The page reads through react-query, so it needs a client of its own; retries off so a mocked
 *  response is not asked for three times before the assertion runs. */
function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <InboxPage />
    </QueryClientProvider>,
  )
}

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

describe('/inbox quick capture dictation', () => {
  beforeEach(() => {
    // The DOM config compiles JSX with the classic transform, so a component that does not import
    // React itself resolves it from the global scope. `app/inbox/page.tsx` is the one client
    // component in the app without that import; Next compiles it with the automatic runtime, so the
    // page is fine in the app and only the harness needs the name.
    ;(globalThis as unknown as { React: unknown }).React = React
    window.localStorage.clear()
    FakeRecognition.last = null
    ;(window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRecognition
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
    delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition
  })

  it('puts the Dictate button beside the box the learner lands on', async () => {
    renderPage()

    const field = await screen.findByLabelText('Quick capture')
    expect(field).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Dictate' })).toBeTruthy()
  })

  it('asks before it opens the microphone from the inbox', async () => {
    renderPage()
    await screen.findByLabelText('Quick capture')

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))

    expect(screen.getByRole('dialog', { name: 'Use the microphone for dictation?' })).toBeTruthy()
    // Nothing was opened while the question is on screen.
    expect(FakeRecognition.last).toBeNull()
  })

  it('lands the spoken words in the box as a draft, and saves nothing', async () => {
    renderPage()
    const field = (await screen.findByLabelText('Quick capture')) as HTMLTextAreaElement

    fireEvent.click(screen.getByRole('button', { name: 'Dictate' }))
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Use the microphone' }))
    })
    act(() => {
      FakeRecognition.last!.say('a spoken thought')
      FakeRecognition.last!.end()
    })

    await waitFor(() => expect(field.value).toContain('a spoken thought'))
    expect(window.localStorage.getItem('voice.speech-consent')).toBe('"granted"')

    // Dictation takes the same path as typing: it is a draft, and the capture is not sent.
    await waitFor(() =>
      expect(window.localStorage.getItem('lh.capture.draft.v1')).toContain('a spoken thought'),
    )
    expect(apiSend).not.toHaveBeenCalled()
  })
})
