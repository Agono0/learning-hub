/**
 * A failed read must not be drawn as a fact about the reader.
 *
 * Four surfaces drew "nothing here yet" for a read that never answered, which is a statement about
 * the person's own data made from silence: no distractions set, no pauses, no feeds, no snoozes.
 * Each now draws the failure state and stops there.
 *
 * The assertions are on the render, not on the presence of a guard: the failure notice is on the
 * screen, and the empty sentence is not.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(async () => ({ ok: true })) }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))

import { SnoozedPanel } from '@/components/NotificationSnooze'
import { FeedsPanel, PausesPanel } from '../../app/settings/sections/PausesAndFeeds'
import { DistractionAppsPanel } from '../../app/focus/page'

/** The keys as text: the empty sentence renders as its key, so its absence is exact. */
const t = ((key: string) => key) as never

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

beforeEach(() => {
  h.apiGet.mockReset()
  h.apiGet.mockImplementation(async (path: string) => {
    throw new Error(`Request failed (500) for ${path}`)
  })
})
afterEach(() => cleanup())

describe('a failed read is not an empty answer', () => {
  it('SnoozedPanel says the snoozes could not be loaded, not that there are none', async () => {
    mount(<SnoozedPanel />)
    await screen.findByTestId('localized-load-failure')
    expect(screen.queryByText('notifications.snooze.empty')).toBeNull()
  })

  it('PausesPanel says the pauses could not be loaded, not that there are none', async () => {
    mount(<PausesPanel t={t} zone="Africa/Cairo" dayStartHour={0} />)
    await screen.findByTestId('localized-load-failure')
    expect(screen.queryByText('settings.calendar.pauses.empty')).toBeNull()
  })

  it('FeedsPanel says the feeds could not be loaded, not that there are none', async () => {
    mount(<FeedsPanel t={t} />)
    await screen.findByTestId('localized-load-failure')
    expect(screen.queryByText('settings.calendar.feeds.empty')).toBeNull()
  })

  it('DistractionAppsPanel says the list could not be loaded, not that it is empty', async () => {
    mount(<DistractionAppsPanel />)
    await screen.findByTestId('localized-load-failure')
    expect(screen.queryByText('focusRoute.distraction.empty')).toBeNull()
  })
})
