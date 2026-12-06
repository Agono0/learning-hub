import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, expect, it, vi } from 'vitest'
vi.mock('@/lib/transport', async () => {
  const { defaultNotificationPrefs } = await import('@learning-hub/core/notification-center')
  return {
    apiGet: async (path: string) =>
      path.includes('/prefs')
        ? { prefs: defaultNotificationPrefs(), deliveredToday: 0 }
        : { entries: [] },
    apiSend: vi.fn(),
  }
})
vi.mock('@/ui/PermissionGate', () => ({ PermissionGate: () => null }))
vi.mock('@/components/NotificationExtras', () => ({
  ChannelDetails: () => null,
  SuppressionFeed: () => null,
}))
vi.mock('@/components/NotificationSnooze', () => ({
  SnoozeButtons: () => null,
  SnoozedPanel: () => null,
}))
vi.mock('@/components/NotificationDigest', () => ({ DigestPanel: () => null }))
import { NotificationCenter } from '@/components/NotificationCenter'
afterEach(cleanup)
it('uses named kit panels without skipping a heading level', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const { container } = render(
    <QueryClientProvider client={client}>
      <NotificationCenter />
    </QueryClientProvider>,
  )
  expect(await screen.findByRole('heading', { name: 'Notifications', level: 2 })).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Do not disturb', level: 2 })).toBeTruthy()
  expect(container.querySelector('h3')).toBeNull()
  expect(container.querySelectorAll('section.panel').length).toBeGreaterThan(3)
})
