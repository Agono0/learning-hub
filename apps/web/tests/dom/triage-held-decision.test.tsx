import React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n'
import HighlightTriagePage from '../../app/triage/page'

const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(), toast: vi.fn() }))
vi.mock('@/lib/transport', () => transport)
vi.mock('@/ui', () => ({
  useToast: () => ({ toast: transport.toast }),
  Button: ({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
  PageHeader: () => <h1>Triage</h1>,
  Skeleton: () => <p>Loading</p>,
  EmptyState: ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div>
      {title}
      {children}
    </div>
  ),
}))
vi.mock('@/ui/LoadFailure', () => ({ LoadFailure: () => <p>Load failed</p> }))
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('triage decisions held during a write (#3196 lead 9)', () => {
  it('sends the held second decision for the next highlight after the first write settles', async () => {
    transport.apiGet.mockResolvedValue({
      highlights: [
        { id: 11, text: 'First highlight' },
        { id: 22, text: 'Second highlight' },
      ],
    })
    let finish!: () => void
    transport.apiSend
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            finish = resolve
          }),
      )
      .mockResolvedValueOnce({ ok: true })
    render(<HighlightTriagePage />)
    await screen.findByText('First highlight')
    fireEvent.keyDown(window, { key: 'k' })
    await waitFor(() => expect(transport.apiSend).toHaveBeenCalledTimes(1))
    fireEvent.keyDown(window, { key: 'd' })
    expect(transport.apiSend).toHaveBeenCalledTimes(1)
    await act(async () => {
      finish()
    })
    await waitFor(() => expect(transport.apiSend).toHaveBeenCalledTimes(2))
    expect(transport.apiSend.mock.calls.map((call) => call.slice(0, 3))).toEqual([
      ['/api/highlights/bulk', 'POST', { action: 'keep', ids: [11] }],
      ['/api/highlights/bulk', 'POST', { action: 'discard', ids: [22] }],
    ])
    // The empty state shows the copy, not the key. Asserting the key demanded that the page print
    // `s4.el.triage.emptyTitle` on screen, which is the opposite of what it should do.
    // The empty state shows the copy, not the key, and its title shares an element with the
    // "2 decided" line, so the matcher is a regex over that element rather than an exact string.
    await screen.findByText(new RegExp(createTranslator('en').t('s4.el.triage.emptyTitle')))
    expect(transport.toast).not.toHaveBeenCalled()
  })
})
