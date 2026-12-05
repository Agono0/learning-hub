/**
 * The capture tools on `/capture/share` (spec 17.02 QCP-001, QCP-008, 17.05 VOX-001, 17.01 CLP-010,
 * 17.04 TPL-001..TPL-008).
 *
 * Seven tabs, one job each, and until now not one of them had a test: a panel can be mounted, look
 * finished and reach nobody, and a rule module can be correct while the button that should call it
 * calls nothing. This file drives each tab the way a person does - type, press, choose - and checks
 * the effect rather than the markup: what was written, what was queued, what was refused and why.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

const apiGet = vi.fn(async (_path: string) => ({ decks: [] }) as Record<string, unknown>)
const apiSend = vi.fn(
  async (_path: string, _method: string, _body?: unknown): Promise<unknown> => ({ ok: true }),
)

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import CaptureSharePage from '../../app/capture/share/page'

const OUTBOX_KEY = 'lh.capture.outbox.v1'
const DRAFT_KEY = 'lh.quick.draft.v1'

function queued(): Array<Record<string, unknown>> {
  return JSON.parse(window.localStorage.getItem(OUTBOX_KEY) ?? '[]') as Array<
    Record<string, unknown>
  >
}

/** Panels past the quick box are lazy chunks (18182e6ab), so the heading arrives after the tab opens. */
async function panel(title: string): Promise<HTMLElement> {
  const heading = await screen.findByText(title, { selector: 'h2' })
  const section = heading.closest('section')
  if (section === null) throw new Error(`no panel titled ${title}`)
  return section as HTMLElement
}

function openTab(name: string): HTMLElement {
  fireEvent.click(screen.getByRole('tab', { name }))
  return document.body
}

describe('/capture/share - the capture tools', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { React: unknown }).React = React
    cleanup()
    window.localStorage.clear()
    window.history.replaceState({}, '', '/capture/share')
    apiGet.mockClear()
    apiSend.mockClear()
    apiSend.mockImplementation(async () => ({ ok: true }))
  })

  it('saves from the quick box on Enter, clears the draft and sends it', async () => {
    render(<CaptureSharePage />)
    const field = screen.getByLabelText('Capture')
    fireEvent.change(field, { target: { value: 'A thought worth keeping' } })
    await act(async () => {
      fireEvent.keyDown(field, { key: 'Enter' })
    })

    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    const [, method, body] = apiSend.mock.calls[0] as [string, string, Record<string, unknown>]
    expect(method).toBe('POST')
    expect(body.text).toBe('A thought worth keeping')
    expect(window.localStorage.getItem(DRAFT_KEY)).toBeNull()
    await waitFor(() =>
      expect((screen.getByLabelText('Capture') as HTMLInputElement).value).toBe(''),
    )
  })

  it('keeps the text as a draft on Escape instead of saving it', async () => {
    render(<CaptureSharePage />)
    const field = screen.getByLabelText('Capture')
    fireEvent.change(field, { target: { value: 'Half a thought' } })
    await act(async () => {
      fireEvent.keyDown(field, { key: 'Escape' })
    })

    expect(window.localStorage.getItem(DRAFT_KEY)).toBe('Half a thought')
    expect(apiSend).not.toHaveBeenCalled()
    expect((await panel('Quick capture')).textContent).toContain('Draft kept: Half a thought')
  })

  it('saves a selection with its source and quote, and undo takes the queued item back', async () => {
    // A failed send keeps the item on the device, which is when Undo has something to remove.
    apiSend.mockImplementation(async () => {
      throw new Error('offline')
    })
    render(<CaptureSharePage />)
    openTab('From a selection')

    fireEvent.change(await screen.findByLabelText('Selected text'), {
      target: { value: 'The mitochondrion is the powerhouse of the cell.' },
    })
    fireEvent.change(screen.getByLabelText('Page address'), {
      target: { value: 'https://example.com/article' },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save selection' }))
    })

    await waitFor(() => expect(queued()).toHaveLength(1))
    const saved = queued()[0] as { body: Record<string, unknown> }
    expect(saved.body.text).toContain('mitochondrion')
    expect(saved.body.sourceUrl).toBe('https://example.com/article')
    expect(String(saved.body.quote)).toContain('powerhouse')

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    })
    await waitFor(() => expect(queued()).toHaveLength(0))
  })

  it('says the microphone is missing rather than recording nothing, and the cap starts off', async () => {
    render(<CaptureSharePage />)
    openTab('Voice')
    const voice = await panel('Voice capture')
    expect(within(voice).getByText('transcription off')).toBeTruthy()

    await act(async () => {
      fireEvent.click(within(voice).getByRole('button', { name: 'Record' }))
    })
    // The first Record press asks once, in our own words (CAP-23); Allow then opens the device.
    await act(async () => {
      fireEvent.click(within(voice).getByRole('button', { name: 'Allow' }))
    })
    await waitFor(() =>
      expect(voice.textContent).toContain(
        'This browser has no microphone access, so nothing was recorded.',
      ),
    )

    await act(async () => {
      fireEvent.click(within(voice).getByRole('button', { name: 'Add 30 minutes' }))
    })
    await waitFor(() => expect(voice.textContent).toContain('0 / 30 min'))
  })

  it('shows the real outbox in the queue tab instead of a form that invents rows', async () => {
    window.localStorage.setItem(
      OUTBOX_KEY,
      JSON.stringify([
        {
          clientId: 'c-parked',
          accountId: 'local',
          path: '/api/hud/capture',
          body: { text: 'a capture that failed' },
          queuedAt: 1_700_000_000_000,
          tries: 5,
          state: 'failed',
        },
      ]),
    )
    render(<CaptureSharePage />)
    openTab('Queue')
    const queue = await panel('Capture queue')
    await waitFor(() => expect(within(queue).getAllByTestId('capture-console-row').length).toBe(1))
    // The demo form that let a person type a URL into the queue is gone, and no row shows its text.
    expect(within(queue).queryByLabelText('Clip address')).toBeNull()
    expect(queue.textContent).not.toContain('a capture that failed')
  })

  it('installs a gallery template as a copy, refuses a paid one, and blocks apply until it has a title', async () => {
    render(<CaptureSharePage />)
    openTab('Templates')
    const templates = await panel('Capture templates')

    const lectureRow = within(templates)
      .getByText(/Lecture note · v1\.0\.0/)
      .closest('li')
    if (lectureRow === null) throw new Error('no gallery row for Lecture note')
    await act(async () => {
      fireEvent.click(within(lectureRow as HTMLElement).getByRole('button', { name: 'Install' }))
    })
    expect(templates.textContent).toContain(
      'Lecture note installed as a copy; a later gallery change will not reach it.',
    )

    const paidRow = within(templates)
      .getByText(/Paid theme note · v2\.0\.0/)
      .closest('li')
    if (paidRow === null) throw new Error('no gallery row for Paid theme note')
    await act(async () => {
      fireEvent.click(within(paidRow as HTMLElement).getByRole('button', { name: 'Install' }))
    })
    expect(templates.textContent).toContain(
      'Paid theme note needs a paid pack, so it was not installed.',
    )

    const apply = within(templates).getByRole('button', {
      name: 'Apply template',
    }) as HTMLButtonElement
    expect(apply.disabled).toBe(true)
    fireEvent.change(within(templates).getByLabelText('Title'), { target: { value: 'Lecture 3' } })
    await waitFor(() => expect(apply.disabled).toBe(false))
  })

  it('marks a broken template and fixes it in one click', async () => {
    render(<CaptureSharePage />)
    openTab('Template structure')
    const structure = await panel('Template structure')

    await act(async () => {
      fireEvent.click(within(structure).getByRole('button', { name: 'Simulate a schema change' }))
    })
    expect(structure.textContent).toContain(
      'The template was marked the moment the schema changed.',
    )
    expect(structure.textContent).toContain('blocked, not applied in part')

    await act(async () => {
      fireEvent.click(within(structure).getByRole('button', { name: /^Remove/ }))
    })
    expect(structure.textContent).toMatch(/Removed \w+ from the body/)
  })

  it('clips a page through the real request and shows the outcome', async () => {
    apiSend.mockImplementation(async () => ({ markdown: '# The page' }))
    render(<CaptureSharePage />)
    openTab('Clip a page')
    const clip = await panel('Clip a page')

    fireEvent.change(within(clip).getByLabelText('Page address'), {
      target: { value: 'https://example.com/article' },
    })
    await act(async () => {
      fireEvent.click(within(clip).getByRole('button', { name: 'Clip it' }))
    })

    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(clip.textContent).toContain('Saved to the reader.'))
  })
})
