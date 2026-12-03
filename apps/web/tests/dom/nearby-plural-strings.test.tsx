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
import { createTranslator } from '@learning-hub/core'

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
  it('renders at ar without throwing, with the Arabic plural for three events', async () => {
    const { t } = createTranslator('ar')
    render(<SyncHistorySection t={t} />)
    // The section's own heading, then its storage line, which is the first counted message.
    expect(await screen.findByText(t('nearby.historyStorage.title'))).toBeTruthy()
    expect(screen.getByText(/أحداث/)).toBeTruthy()
  })

  it('renders at en without throwing, and the storage line agrees with its counts', async () => {
    const { t } = createTranslator('en')
    render(<SyncHistorySection t={t} />)
    expect(await screen.findByText(t('nearby.historyStorage.title'))).toBeTruthy()
    // Three events and two sessions: the English line now pluralises like the Arabic one does.
    expect(screen.getByText(/3 events and 2 sessions/)).toBeTruthy()
  })

  it('passes a number to nearby.held.waiting, the panel held-stream line', () => {
    const ar = createTranslator('ar')
    expect(() => ar.t('nearby.held.waiting', { count: 3 })).not.toThrow()
    expect(ar.t('nearby.held.waiting', { count: 3 })).toContain('3')
    const en = createTranslator('en')
    expect(() => en.t('nearby.held.waiting', { count: 1 })).not.toThrow()
  })
})
