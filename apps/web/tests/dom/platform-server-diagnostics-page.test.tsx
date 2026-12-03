/**
 * The diagnostics page survives a Report it cannot use.
 *
 * Every value on /diagnostics/platform-server comes from one body. A body missing a field used to throw during render
 * and blank the whole screen — the worst answer for the one page whose job is to say what this deployment would do,
 * because an empty page cannot be told apart from a broken deployment. These render the real page against a body that
 * is missing `measuredAt` and the whole `server` block, and assert that the page still paints and says what it could
 * not read.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import PlatformServerDiagnosticsPage from '../../app/diagnostics/platform-server/page'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function stubBody(body: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    ),
  )
}

function renderPage() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <PlatformServerDiagnosticsPage />
    </QueryClientProvider>,
  )
}

describe('the platform server page with a Report it cannot use', () => {
  it('paints its heading and degrades the measurement line instead of throwing', async () => {
    stubBody({})
    renderPage()

    expect(await screen.findByRole('heading', { name: 'Platform server' })).toBeTruthy()
    await waitFor(() => {
      expect(screen.getByText(/at a time the report did not give/)).toBeTruthy()
    })
  })

  it('says which part it could not read instead of rendering nothing', async () => {
    stubBody({ measuredAt: new Date().toISOString() })
    const { container } = renderPage()

    expect(await screen.findByRole('heading', { name: 'Platform server' })).toBeTruthy()
    const notes = await screen.findAllByText(/could not be read/)
    expect(notes.length).toBeGreaterThanOrEqual(1)
    // The page is not blank: the header and its subtitle are still there.
    expect(container.textContent || '').toContain('What this server would do')
  })
})
