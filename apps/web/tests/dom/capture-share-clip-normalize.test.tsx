/**
 * The clipper's address handling on `/capture/share` (spec 17.01 CLP-007).
 *
 * `url-normalize` was a module with no caller: the rules for a canonical address and a duplicate
 * check were written, tested on their own and reached by nothing, so the same page could be saved
 * twice under two spellings and nobody was told. This mounts the clipper and checks the three things
 * that follow from wiring it: the address that is sent is the canonical one, a page already saved is
 * named instead of quietly duplicated, and what a clip saves is recorded where the queue looks.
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

const SAVED_KEY = 'lh.clip.saved.v1'
const TRACKED = 'https://Example.com:443/paper?utm_source=news&b=2&a=1#top'
const CANONICAL = 'https://example.com/paper?a=1&b=2'

/** The clipper is a lazy chunk (18182e6ab): its heading arrives after the tab opens. */
async function clipper(): Promise<HTMLElement> {
  const heading = await screen.findByText('Clip a page', { selector: 'h2' })
  const section = heading.closest('section')
  if (section === null) throw new Error('no clipper panel')
  return section as HTMLElement
}

function saved(): string[] {
  return JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? '[]') as string[]
}

describe('/capture/share - the clipper normalises the address', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { React: unknown }).React = React
    cleanup()
    window.localStorage.clear()
    window.history.replaceState({}, '', '/capture/share')
    apiGet.mockClear()
    apiSend.mockClear()
    apiSend.mockImplementation(async () => ({ markdown: '# The paper' }))
  })

  it('sends the canonical address instead of the tracked one and says so first', async () => {
    render(<CaptureSharePage />)
    fireEvent.click(screen.getByRole('tab', { name: 'Clip a page' }))
    const clip = await clipper()

    fireEvent.change(within(clip).getByLabelText('Page address'), { target: { value: TRACKED } })
    await waitFor(() =>
      expect(clip.textContent).toContain(`The address is cleaned before it is sent: ${CANONICAL}`),
    )

    await act(async () => {
      fireEvent.click(within(clip).getByRole('button', { name: 'Clip it' }))
    })
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    const [path, , body] = apiSend.mock.calls[0] as [string, string, Record<string, unknown>]
    expect(path).toBe('/api/reading/ingest')
    expect(body.url).toBe(CANONICAL)
  })

  it('names a page that is already saved instead of duplicating it silently', async () => {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify([CANONICAL]))
    render(<CaptureSharePage />)
    fireEvent.click(screen.getByRole('tab', { name: 'Clip a page' }))
    const clip = await clipper()

    // A different spelling of the same page: the duplicate is caught on the canonical form.
    fireEvent.change(within(clip).getByLabelText('Page address'), {
      target: { value: 'https://example.com/paper?b=2&a=1&utm_campaign=x' },
    })

    await waitFor(() =>
      expect(clip.textContent).toContain(
        'This page is already saved, so clipping it again would make a second item.',
      ),
    )
    const clipButton = within(clip).getByRole('button', { name: 'Clip it' }) as HTMLButtonElement
    expect(clipButton.disabled).toBe(true)
    expect(apiSend).not.toHaveBeenCalled()

    // The refusal is a named choice, not a wall: a person can still take a second copy.
    await act(async () => {
      fireEvent.click(within(clip).getByRole('button', { name: 'Clip it anyway' }))
    })
    await waitFor(() => expect(clipButton.disabled).toBe(false))
    await act(async () => {
      fireEvent.click(clipButton)
    })
    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
  })

  it('records the saved address where the clip queue already looks', async () => {
    render(<CaptureSharePage />)
    fireEvent.click(screen.getByRole('tab', { name: 'Clip a page' }))
    const clip = await clipper()

    fireEvent.change(within(clip).getByLabelText('Page address'), { target: { value: TRACKED } })
    await act(async () => {
      fireEvent.click(within(clip).getByRole('button', { name: 'Clip it' }))
    })

    await waitFor(() => expect(saved()).toContain(CANONICAL))
  })
})
