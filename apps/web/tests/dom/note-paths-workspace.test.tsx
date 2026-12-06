/**
 * `/notes/paths` asks `/api/pages` for the workspace it resolved (#3004).
 *
 * The screen rendered "The notes could not be loaded" on every load because the request went out
 * with no query string, and `pageScope` (server/handlers/pages/route.ts:81) refuses a request whose
 * `workspaceId` is missing with a 400. The page rendered either way, so nothing looked broken.
 *
 * Mounted rather than rendered to a string: the id arrives in an effect, so the request only goes
 * out after a flush. The resolver is mocked to a fixed id, which is the one thing this case is not
 * about - `lib/active-workspace.ts` has its own behaviour and its own callers.
 */
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

const requested: string[] = []

vi.mock('@/lib/transport', () => ({
  apiGet: async (url: string) => {
    requested.push(url)
    return { pages: [{ id: 'p1', title: 'Exams', updatedAt: '2026-12-01T10:00:00.000Z' }] }
  },
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/active-workspace', () => ({ loadActiveWorkspaceId: async () => 'W1' }))

import { NotePathsStudio } from '@/components/notes/NotePathsStudio'

describe('/notes/paths', () => {
  it('sends the workspace id the handler requires', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <NotePathsStudio />
      </QueryClientProvider>,
    )
    await waitFor(() => expect(requested.length).toBeGreaterThan(0))
    expect(requested[0]).toBe('/api/pages?workspaceId=W1')
  })
})
