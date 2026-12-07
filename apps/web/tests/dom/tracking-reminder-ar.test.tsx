/**
 * The tracking-reminder dialog on an Arabic page (#5660, S3-51).
 *
 * A pixel check caught this before any test did: `Sheet`'s close button carried its default English
 * `closeLabel`, so a reader on an Arabic page would have heard "Close" in the corner of an otherwise
 * Arabic dialog. The dialog now passes the translated label, and this holds it there.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/tasks-panels.ar'

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => createTranslator('ar', { ar: laneAr, en: laneEn }),
}))
vi.mock('@/lib/transport', () => ({
  apiSend: vi.fn(async () => ({ ok: true })),
}))

import { TrackingReminderDialog } from '@/components/tasks/TrackingReminderDialog'

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    ),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TrackingReminderDialog
        open
        onClose={() => {}}
        day="2026-12-07"
        counters={[{ id: 2, label: 'صفحات' }]}
      />
    </QueryClientProvider>,
  )
}

describe('the tracking-reminder dialog on an Arabic page', () => {
  it('names its close button in Arabic, not with the Sheet default', () => {
    mount()
    expect(screen.getByRole('button', { name: laneAr['taskspanels.trackreminder.close'] })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
  })

  it('prints its own words from the catalog', () => {
    mount()
    expect(screen.getByText(laneAr['taskspanels.trackreminder.title']!)).toBeTruthy()
    expect(screen.getByText(laneAr['taskspanels.trackreminder.tap']!)).toBeTruthy()
  })
})
