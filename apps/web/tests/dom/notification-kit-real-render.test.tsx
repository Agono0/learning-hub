/**
 * The notification kit panels and the transport panel render for real.
 *
 * `check:component-mocks` exists because two panels were dead on mount in every locale and the only
 * tests that named them stubbed them to `() => null` first: a stub that cannot render is not a test
 * of that component. The kit tests next door isolate the center from these panels on purpose, which
 * is legitimate, so this file is the other half of that: each panel rendered for real, through the
 * real translator, and asserted to paint copy rather than its own keys.
 *
 * The assertion is deliberately about keys, not exact sentences: a translator that is never bound
 * paints `notifications.extras.channels.title`, and that is the failure this file has to catch in
 * both locales.
 */
import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, expect, it, vi } from 'vitest'
import {
  NOTIFICATION_CHANNEL_IDS,
  defaultNotificationPrefs,
} from '@learning-hub/core/notification-center'

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...original,
    apiGet: async (path: string) =>
      path.includes('/snooze') ? { snoozes: [] } : { configured: false, models: [], features: [] },
    apiSend: async () => ({ ok: true }),
  }
})

import { CATALOGS } from '@learning-hub/core/i18n'
import { CHANNEL_POLICY } from '@learning-hub/core/notification-center/gate'
import { ChannelDetails, SuppressionFeed } from '@/components/NotificationExtras'
import { SnoozeButtons, SnoozedPanel } from '@/components/NotificationSnooze'
import { TransportPanel } from '@/components/TransportPanel'

afterEach(cleanup)

const wrap = (node: React.ReactNode) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>)
}

/** A heading that painted a catalog key instead of copy is the bug this file exists for. */
const expectCopy = (el: HTMLElement | null) => {
  expect(el).not.toBeNull()
  const text = (el?.textContent ?? '').trim()
  expect(text.length).toBeGreaterThan(0)
  expect(text).not.toMatch(/^[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)+$/)
}

it('ChannelDetails paints its channel copy', () => {
  wrap(<ChannelDetails prefs={defaultNotificationPrefs()} onHours={() => {}} />)
  expectCopy(screen.getByRole('heading', { level: 3 }))
})

it('SuppressionFeed paints its empty state', () => {
  wrap(<SuppressionFeed entries={[]} zone="UTC" />)
  expectCopy(screen.getByRole('heading', { level: 3 }))
  expect(screen.getByText((t) => t.length > 0 && !t.includes('.'))).toBeTruthy()
})

it('SnoozeButtons paints a snooze control per preset', () => {
  wrap(
    <SnoozeButtons
      channel={NOTIFICATION_CHANNEL_IDS[0]}
      title="Stand-up"
      body="In ten minutes"
      actionUrl={null}
    />,
  )
  expect(screen.getAllByRole('button').length).toBeGreaterThan(0)
})

it('SnoozedPanel paints its heading and empty state with no snoozes', async () => {
  wrap(<SnoozedPanel />)
  expectCopy(screen.getByRole('heading', { level: 3 }))
  await screen.findByText((t) => t.length > 0 && !t.includes('.'))
})

it('TransportPanel paints its own status line for a feature', async () => {
  wrap(<TransportPanel feature="tutor" />)
  // The panel's first paint is its status line; the header row follows the transport answer.
  const status = await screen.findByRole('status')
  expect(status.textContent?.trim().length).toBeGreaterThan(0)
  expect(status.textContent?.trim()).not.toMatch(/^[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)+$/)
})

/**
 * The channel sentences, not just the heading. `ChannelDetails` renders `t(pol.descriptionKey)`,
 * `t(pol.maxFrequencyKey)` and `t(pol.offConsequenceKey)` with no fallback, and those keys are built
 * from the channel id (`core/notification-center/gate.ts`), so a literal scan that deletes keys no
 * `t('literal')` call site mentions takes all 69 of them and this panel shows every one as its key.
 * The heading test above passed through exactly that.
 */
it('ChannelDetails paints every channel sentence, not its key', () => {
  wrap(<ChannelDetails prefs={defaultNotificationPrefs()} onHours={() => {}} />)
  const text = document.body.textContent ?? ''
  for (const id of NOTIFICATION_CHANNEL_IDS) {
    const pol = CHANNEL_POLICY[id]
    for (const key of [pol.descriptionKey, pol.maxFrequencyKey, pol.offConsequenceKey]) {
      const words = CATALOGS.en[key]
      expect(words, `no English copy for ${key}`).toBeTruthy()
      expect(text, `renders the key ${key}`).not.toContain(key)
      expect(text, `renders no copy for ${key}`).toContain(words)
    }
  }
})
