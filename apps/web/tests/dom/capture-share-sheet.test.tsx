/**
 * The share sheet on `/capture/share` (spec 17.03 SHR-001..SHR-010).
 *
 * A share arrives in the address bar, which is the only way content from another app reaches this
 * app. The sheet's job is narrow and load-bearing: turn that payload into exactly one item, refuse
 * what it cannot take with a reason the person can read, and never save something it should not.
 *
 * Claims: a shared text is saved with its title and reaches the network; a sheet opened with nothing
 * shared offers no save; an address this app cannot open is refused instead of saved; a file type the
 * target does not declare is refused before any save button exists.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

const apiGet = vi.fn(async (_path: string) => ({ decks: [] }) as Record<string, unknown>)
const apiSend = vi.fn(async (_path: string, _method: string, _body?: unknown) => ({ ok: true }))

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => apiGet(...(args as [string])),
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import CaptureSharePage from '../../app/capture/share/page'

function sheet(): HTMLElement {
  const heading = screen.getByText('Share sheet', { selector: 'h2' })
  const section = heading.closest('section')
  if (section === null) throw new Error('no share sheet panel')
  return section as HTMLElement
}

function open(query: string) {
  window.history.replaceState({}, '', `/capture/share${query}`)
  render(<CaptureSharePage />)
}

describe('/capture/share - the share sheet', () => {
  beforeEach(() => {
    ;(globalThis as unknown as { React: unknown }).React = React
    cleanup()
    window.localStorage.clear()
    apiGet.mockClear()
    apiSend.mockClear()
    apiSend.mockImplementation(async () => ({ ok: true }))
  })

  it('saves a shared text with its title and sends it', async () => {
    open('?text=Read%20the%20paper%20on%20sleep&title=Paper')

    const field = within(sheet()).getByLabelText('What will be saved') as HTMLTextAreaElement
    expect(field.value).toBe('Read the paper on sleep')

    await act(async () => {
      fireEvent.click(within(sheet()).getByRole('button', { name: 'Save' }))
    })

    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    const [path, method, body] = apiSend.mock.calls[0] as [string, string, Record<string, unknown>]
    expect(path).toBe('/api/hud/capture')
    expect(method).toBe('POST')
    expect(body.text).toBe('Read the paper on sleep')
    // A text share is a note, not a copy of a page, so it carries no source title or address: the
    // payload's title belongs to the app it came from, and inventing a source would be worse than
    // leaving it out.
    expect(body.sourceTitle).toBeUndefined()
    expect(body.sourceUrl).toBe('')
    await waitFor(() => expect(sheet().textContent).toContain('Saved. Open the inbox'))
  })

  it('keeps the address and the title of a shared link', async () => {
    open('?url=https%3A%2F%2Fexample.com%2Fpaper&title=The%20paper')

    await act(async () => {
      fireEvent.click(within(sheet()).getByRole('button', { name: 'Save' }))
    })

    await waitFor(() => expect(apiSend).toHaveBeenCalledTimes(1))
    const [, , body] = apiSend.mock.calls[0] as [string, string, Record<string, unknown>]
    expect(body.text).toBe('https://example.com/paper')
    expect(body.sourceUrl).toBe('https://example.com/paper')
    expect(body.sourceTitle).toBe('The paper')
  })

  it('offers no save when nothing was shared', () => {
    open('')
    expect(sheet().textContent).toContain('Nothing was shared with this screen.')
    const save = within(sheet()).getByRole('button', { name: 'Save' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
    expect(apiSend).not.toHaveBeenCalled()
  })

  it('refuses an address this app cannot open instead of saving it', async () => {
    open('?url=javascript%3Aalert(1)')

    await act(async () => {
      fireEvent.click(within(sheet()).getByRole('button', { name: 'Save' }))
    })

    expect(sheet().textContent).toContain(
      'That address is not one this app can open, so it was not saved.',
    )
    expect(apiSend).not.toHaveBeenCalled()
  })

  it('refuses a file type the share target does not declare, before any save', () => {
    open('?file=holiday.mp4&mime=video%2Fmp4&bytes=1200')

    expect(sheet().textContent).toContain(
      'This app shared a file type the capture target cannot take.',
    )
    const save = within(sheet()).getByRole('button', { name: 'Save' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
  })

  it('reads a POST handoff and saves one file item with its type and size', async () => {
    const id = 'a'.repeat(32)
    apiGet.mockImplementation(async (path: string) =>
      path === '/capture/share-target'
        ? {
            id,
            title: null,
            text: null,
            url: null,
            fileName: 'sleep.pdf',
            mimeType: 'application/pdf',
            byteSize: 2048,
            sourceApp: null,
          }
        : { decks: [] },
    )
    open(`?handoff=${id}`)

    await waitFor(() => expect(sheet().textContent).toContain('sleep.pdf'))
    expect(sheet().textContent).toContain('2 KB')
    await act(async () => {
      fireEvent.click(within(sheet()).getByRole('button', { name: 'Save' }))
    })
    await waitFor(() => expect(apiSend).toHaveBeenCalled())
    const [, , body] = apiSend.mock.calls.find((c) => c[1] === 'POST') as [
      string,
      string,
      Record<string, unknown>,
    ]
    expect(body).toMatchObject({
      kind: 'file',
      surface: 'share',
      mimeType: 'application/pdf',
      byteSize: 2048,
    })
    await waitFor(() => expect(apiSend.mock.calls.some((c) => c[1] === 'DELETE')).toBe(true))
    apiGet.mockImplementation(async () => ({ decks: [] }))
  })

  it('names the 25 MB limit when the route refused the share', () => {
    open('?refused=too-large&bytes=30000000&file=big.pdf')
    expect(sheet().textContent).toContain('larger than 25 MB')
    const save = within(sheet()).getByRole('button', { name: 'Save' }) as HTMLButtonElement
    expect(save.disabled).toBe(true)
  })
})
