/**
 * The AI tutor shows a refused request as the plan-limit state (S6-AE, owner decision at 20:50 on
 * 4 Dec to wire the finished panels): the numbers and the reset date, with a way to the usage
 * section, instead of the raw error text. Any other failure keeps its plain message.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

let failWith: unknown = null

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: async () => ({}),
    apiSend: async () => ({}),
    apiStream: async () => {
      throw failWith
    },
  }
})

import { HubApiError } from '@/lib/transport'
import TutorPage from '../../app/tutor/page'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TutorPage />
    </QueryClientProvider>,
  )
}

async function ask() {
  const box = await waitFor(() => {
    const el = document.querySelector('form input') as HTMLInputElement | null
    expect(el).toBeTruthy()
    return el as HTMLInputElement
  })
  fireEvent.change(box, { target: { value: 'What is a fraction?' } })
  fireEvent.submit(box.closest('form')!)
}

afterEach(() => cleanup())

describe('the tutor page on a refused request', () => {
  it('names the plan limit with its numbers and a link to the usage section', async () => {
    failWith = new HubApiError(
      403,
      'plan.limit.exceeded',
      { limitKey: 'ai_requests_monthly', usage: 100, limit: 100, resetAt: '2026-12-31T00:00:00Z' },
      'plan.limit.exceeded',
    )
    mount()
    await ask()
    const link = await waitFor(() => {
      const a = document.querySelector('a[href="/billing#usage"]')
      expect(a).toBeTruthy()
      return a as HTMLAnchorElement
    })
    expect(link.closest('[role]')?.textContent ?? '').not.toContain('plan.limit.exceeded')
  })

  it('keeps the plain message for any other failure', async () => {
    failWith = new Error('network down')
    mount()
    await ask()
    // Fixed copy, never the error's own message (the transport builds that from the response body).
    expect(
      await screen.findByText('The reply could not be loaded. Try sending again.'),
    ).toBeTruthy()
    expect(screen.queryByText('network down')).toBeNull()
    expect(document.querySelector('a[href="/billing#usage"]')).toBeNull()
  })
})
