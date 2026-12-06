/**
 * A repeated outcome still reaches the reader (#2904).
 *
 * The centre kept its own announcement string and rendered it in a local `role="status"` region.
 * Setting that state to the text it already held is a no-op for React, so the region never changed
 * and nothing was announced: a second save, or a second test send to the same channel, was silent.
 * The screen now announces through the app's own live region (`useAnnounce`), which clears the
 * region before each message and dedupes only a repeat inside 1500 ms.
 *
 * Reverting `NotificationCenter` to `useState` plus `setAnnounce` makes this file fail at the first
 * `waitFor`: the announcer is never called at all, so there is no first call to count.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  NOTIFICATION_CHANNEL_IDS,
  defaultNotificationPrefs,
} from '@learning-hub/core/notification-center'

const stub = vi.hoisted(() => ({
  get: vi.fn(),
  send: vi.fn(),
  announce: vi.fn(),
  deliver: vi.fn(),
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

vi.mock('@/platform/permissions', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/platform/permissions')>()
  return { ...original, deliverLocalNotification: stub.deliver }
})

// The pieces of `@/ui` this screen mounts, small enough to stand in for. `useAnnounce` is the
// subject of the test: it is the app's live region, and the assertion is that the screen asks it.
vi.mock('@/ui', () => ({
  Badge: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
  Button: ({
    children,
    onClick,
    disabled,
  }: {
    children?: React.ReactNode
    onClick?: () => void
    disabled?: boolean
  }) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  Callout: ({ title, children }: { title?: React.ReactNode; children?: React.ReactNode }) => (
    <div>
      {title}
      {children}
    </div>
  ),
  PermissionGate: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  SelectField: ({
    label,
    children,
  }: {
    label?: React.ReactNode
    children?: React.ReactNode
  }) => (
    <label>
      {label}
      <select>{children}</select>
    </label>
  ),
  TextField: ({ label }: { label?: React.ReactNode }) => (
    <label>
      {label}
      <input />
    </label>
  ),
  Toggle: ({
    checked,
    onChange,
    label,
  }: {
    checked?: boolean
    onChange?: (next: boolean) => void
    label?: React.ReactNode
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked ? 'true' : 'false'}
      aria-label={typeof label === 'string' ? label : undefined}
      onClick={() => onChange?.(!checked)}
    />
  ),
  Panel: ({ children }: { children?: React.ReactNode }) => <section>{children}</section>,
  useAnnounce: () => stub.announce,
}))

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string, params?: Record<string, unknown>) =>
      params && Object.keys(params).length > 0 ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))

// The three panels below the centre are other surfaces; they are not part of this assertion.
vi.mock('../../src/components/NotificationExtras', () => ({
  ChannelDetails: () => null,
  SuppressionFeed: () => null,
}))
vi.mock('../../src/components/NotificationSnooze', () => ({
  SnoozeButtons: () => null,
  SnoozedPanel: () => null,
}))
vi.mock('../../src/components/NotificationDigest', () => ({
  DigestPanel: () => null,
}))

// The DOM config transforms JSX with the classic runtime, so a source module that writes JSX
// without importing React resolves `React` from the global.
;(globalThis as unknown as { React: typeof React }).React = React

import { NotificationCenter } from '../../src/components/NotificationCenter'

function prefsWithEveryChannelOn() {
  const prefs = defaultNotificationPrefs()
  for (const id of NOTIFICATION_CHANNEL_IDS) {
    prefs.channels[id] = { enabled: true, viaOs: false }
  }
  return prefs
}

function renderCenter() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <NotificationCenter />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  stub.announce.mockReset()
  stub.deliver.mockReset()
  stub.deliver.mockResolvedValue(true)
  stub.send.mockReset()
  stub.send.mockResolvedValue({})
  const prefs = prefsWithEveryChannelOn()
  stub.get.mockReset()
  stub.get.mockImplementation((url: string) =>
    String(url).includes('/log')
      ? Promise.resolve({ ok: true, counts: {}, entries: [] })
      : Promise.resolve({ ok: true, prefs, defaults: prefs, deliveredToday: 0 }),
  )
})

afterEach(() => {
  cleanup()
})

describe('NotificationCenter announcements', () => {
  it('asks the announcer again when the same test send is repeated', async () => {
    renderCenter()

    const testButtons = await screen.findAllByRole('button', { name: 'notif.test' })
    expect(testButtons.length).toBeGreaterThan(0)

    fireEvent.click(testButtons[0]!)
    await waitFor(() => expect(stub.announce).toHaveBeenCalledTimes(1))

    fireEvent.click(testButtons[0]!)
    await waitFor(() => expect(stub.announce).toHaveBeenCalledTimes(2))

    const first = stub.announce.mock.calls[0]?.[0]
    const second = stub.announce.mock.calls[1]?.[0]
    expect(first).toBe(second)
    expect(String(first)).toContain('notif.announce.testSent')
  })
})
