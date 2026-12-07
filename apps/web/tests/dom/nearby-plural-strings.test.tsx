/**
 * The nearby panel's counted lines, in Arabic and in English.
 *
 * Seven places in apps/web/src/components/NearbyPanel.tsx pass `String(count)` into a message that
 * carries a plural block. On main that is a formatting bypass: the translator coerces the string, so the
 * Arabic plural - including the dual - still comes out right. Once a counted number has to be a number
 * (the strict formatter), the same seven throw at render, and only in the locales whose message is
 * plural, which is why English screens never showed it.
 *
 * This test mounts the real section with the real translator and fakes only the transport. Six of the
 * seven sites are in `SyncHistorySection`; the seventh, `nearby.held.waiting`, is in the panel's held
 * stream, which needs a live event stream to reach, so it is exercised through the same translator with
 * the exact arguments the panel passes there.
 */
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'

vi.mock('@/lib/transport', () => ({
  apiGet: (url: string) => {
    if (url === '/api/nearby/history')
      return Promise.resolve({
        storage: { events: { count: 3 }, sessions: { count: 2 } },
        gaps: [],
        peerHealth: [{ attention: 'stale' }],
        activity: [{ events: 2, sessions: 1 }],
      })
    if (url === '/api/nearby/preview')
      return Promise.resolve({ local: { totals: { tables: 4, rows: 9 } } })
    if (url.startsWith('/api/nearby/history/search')) return Promise.resolve({ matches: [1, 2] })
    return Promise.resolve({})
  },
  apiSend: () => Promise.resolve({}),
  HubApiError: class extends Error {},
}))

import { SyncHistorySection } from '@/components/NearbyPanel'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('the nearby history section with a counted number', () => {
  // A guard, not a demonstration: the section's counted lines must hand `t` a number. Under today's
  // formatter a string still renders, so only an assertion on the argument type can fail if the panel
  // goes back to String(). This is the failure the strict formatter would produce, caught now.
  it('hands t a number for every counted argument', async () => {
    const real = createTranslator('ar')
    const seen: { key: string; name: string; type: string }[] = []
    const spy = (key: string, params?: Record<string, string | number>) => {
      if (params)
        for (const [name, value] of Object.entries(params))
          seen.push({ key, name, type: typeof value })
      return real.t(key, params)
    }
    render(<SyncHistorySection t={spy} />)
    await screen.findByText(real.t('nearby.historyStorage.title'))
    const counted = seen.filter((s) =>
      ['events', 'sessions', 'count', 'rows', 'tables', 'days'].includes(s.name),
    )
    expect(counted.length).toBeGreaterThan(0)
    for (const arg of counted) expect(arg.type, `${arg.key}.${arg.name}`).toBe('number')
  })

  it('renders at ar without throwing, with the Arabic plural for three events', async () => {
    const { t } = createTranslator('ar')
    render(<SyncHistorySection t={t} />)
    expect(await screen.findByText(t('nearby.historyStorage.title'))).toBeTruthy()
    expect(screen.getByText(/أحداث/)).toBeTruthy()
  })

  it('renders at en without throwing, and the storage line agrees with its counts', async () => {
    const { t } = createTranslator('en')
    render(<SyncHistorySection t={t} />)
    expect(await screen.findByText(t('nearby.historyStorage.title'))).toBeTruthy()
    expect(screen.getByText(/3 events and 2 sessions/)).toBeTruthy()
  })

  // Site 7, nearby.held.waiting, is inside the panel's held stream, which needs a live event stream to
  // reach. This asserts the argument shape that site passes; it does not mount the panel.
  it('the argument shape the panel held line passes', () => {
    const ar = createTranslator('ar')
    expect(() => ar.t('nearby.held.waiting', { count: 3 })).not.toThrow()
    expect(ar.t('nearby.held.waiting', { count: 3 })).toContain('3')
  })
})
