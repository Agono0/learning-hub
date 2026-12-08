/**
 * A capture whose photos could not be read looked like a capture that kept none.
 *
 * The strip is drawn from `GET /api/capture/attachments`, and an empty list draws nothing at all,
 * which is right for a capture with no photo. A failed read took the same branch, so photos that
 * exist were absent from the row with nothing said.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhat } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

const transport = vi.hoisted(() => ({
  apiGet: vi.fn(),
  hubFetch: vi.fn(async () => new Response(new Blob([new Uint8Array([1])], { type: 'image/png' }))),
}))
vi.mock('@/lib/transport', () => transport)

import { CaptureAttachments } from '@/components/capture/inbox/CaptureAttachments'

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <CaptureAttachments captureId={3} />
    </QueryClientProvider>,
  )
}

describe('the photos on a capture', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('says the photos could not be read instead of drawing nothing', async () => {
    transport.apiGet.mockRejectedValue(new Error('Request failed (500)'))
    show()
    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(failureWhat['failure.what.captureAttachments'])
    expect(screen.queryByTestId('capture-attachments')).toBeNull()
  })

  it('offers a retry that re-reads and then shows the photos', async () => {
    transport.apiGet
      .mockRejectedValueOnce(new Error('Request failed (500)'))
      .mockResolvedValue({ attachments: [{ id: 9, mimeType: 'image/png' }] })
    show()
    const failure = await screen.findByTestId('localized-load-failure')
    fireEvent.click(within(failure).getByRole('button'))
    await waitFor(() => expect(screen.getByTestId('capture-attachments')).toBeTruthy())
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
