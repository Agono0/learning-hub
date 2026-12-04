/**
 * A failing reading call shows a translated sentence, keeps the status distinguishable, and never
 * leaves the box empty.
 */
import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l6-learning-capture.ar'
import { writeStoredSetting } from '@/lib/settings-store'

const send = vi.fn()
vi.mock('@/lib/transport', async (importActual) => ({
  ...(await importActual<typeof import('@/lib/transport')>()),
  apiSend: (...args: unknown[]) => send(...args),
}))

import { HubApiError } from '@/lib/transport'
import { readingErrorKey } from '@/components/reading/reading-errors'
import { ReadingSourceTools } from '@/components/reading/ReadingSourceTools'

const source = {
  id: 1,
  title: 'Doc',
  kind: 'text',
  content: 'hello world',
  position: 0,
  status: 'unread',
}

async function failDelete(error: unknown) {
  send.mockRejectedValueOnce(error)
  const { container } = render(
    <ReadingSourceTools
      source={source}
      highlights={[]}
      onChanged={() => {}}
      onDeleted={() => {}}
    />,
  )
  act(() => {
    writeStoredSetting('language.locale', 'ar')
  })
  await waitFor(() => expect(container.textContent).toContain(ar['l6.rcopy.srcStores']))
  fireEvent.click(screen.getByRole('button', { name: /Doc/ }))
  fireEvent.click(await screen.findByRole('button', { name: ar['l6.rcopy.srcDelete'] }))
  return container.querySelector('[data-source-tools-note]') as HTMLElement | null
}

beforeEach(() => {
  window.localStorage.clear()
  send.mockReset()
})
afterEach(cleanup)

describe('reading errors', () => {
  it('keeps 413 and 422 apart', () => {
    const a = readingErrorKey(new HubApiError(413, 'too big'))
    const b = readingErrorKey(new HubApiError(422, 'bad'))
    expect(a).toBe('l6.rcopy.err.tooLarge')
    expect(b).toBe('l6.rcopy.err.unprocessable')
    expect(readingErrorKey(new HubApiError(503, 'x'))).toBe('l6.rcopy.err.server')
    expect(readingErrorKey(new HubApiError(418, 'teapot'))).toBeNull()
  })

  it('shows the Arabic sentence for a keyed failure and keeps the server detail aside', async () => {
    await failDelete(new HubApiError(413, 'payload too large'))
    const note = await screen.findByText(ar['l6.rcopy.err.tooLarge'])
    expect(note.textContent).not.toContain('payload too large')
    expect(note.getAttribute('data-error-detail')).toContain('413')
    expect(note.getAttribute('data-error-detail')).toContain('payload too large')
  })

  it('shows the server text when there is no key, and the specific fallback when there is no text', async () => {
    await failDelete(new HubApiError(418, 'teapot says no'))
    expect(await screen.findByText('teapot says no')).toBeTruthy()
    cleanup()
    send.mockReset()
    await failDelete(new HubApiError(418, ''))
    expect(await screen.findByText(ar['l6.rcopy.srcDeleteFail'])).toBeTruthy()
  })
})
