/**
 * CAP-11: the inbox row shows the photo a capture kept, and nothing when it kept none.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const state = vi.hoisted(() => ({ attachments: [] as { id: number; mimeType: string }[] }))

vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({ attachments: state.attachments })),
  hubFetch: vi.fn(async () => new Response(new Blob([new Uint8Array([1])], { type: 'image/png' }))),
}))

import { CaptureAttachments } from '@/components/capture/inbox/CaptureAttachments'

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <CaptureAttachments captureId={3} />
    </QueryClientProvider>,
  )
}

describe('CaptureAttachments', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('renders nothing for a capture with no attachment', async () => {
    state.attachments = []
    const { container } = show()
    await new Promise((r) => setTimeout(r, 20))
    expect(container.innerHTML).toBe('')
  })

  it('shows the stored photo', async () => {
    state.attachments = [{ id: 9, mimeType: 'image/png' }]
    URL.createObjectURL = vi.fn(() => 'blob:photo')
    URL.revokeObjectURL = vi.fn()
    show()
    const img = await waitFor(() => screen.getByAltText('Photo saved with this capture'))
    expect(img.getAttribute('src')).toBe('blob:photo')
  })
})
