/**
 * The notification channel rows, read rather than looked at.
 *
 * Two defects in one panel, both of them worse heard than seen:
 *
 * - `NotificationExtras.tsx:45` printed the core English channel name and never asked the catalog,
 *   so an Arabic reader got an English row name between Arabic labels, and the row name is the only
 *   thing that says which channel the row is about.
 * - the two allowed-hours fields were named "Only between" (the group label, via `aria-labelledby`)
 *   and "and" (the connector between them), so neither name said which field it was.
 */
import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n'
import {
  NOTIFICATION_CHANNEL_IDS,
  NOTIFICATION_CHANNELS,
  defaultNotificationPrefs,
} from '@learning-hub/core/notification-center'

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...original,
    apiGet: async () => ({ configured: false }),
    apiSend: async () => ({ ok: true }),
  }
})

import { ChannelDetails } from '@/components/NotificationExtras'

// The expected names are read from the catalog by key: a test that types them would pass even
// if the panel stopped asking the catalog, and it would compare the catalog to itself.
const en = CATALOGS.en as Record<string, string>
const ar = CATALOGS.ar as Record<string, string>

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

const wrap = (node: React.ReactNode) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>)
}

it('names the two allowed-hours fields for what each one sets', () => {
  wrap(<ChannelDetails prefs={defaultNotificationPrefs()} onHours={() => {}} />)
  const rows = document.querySelectorAll('li')
  expect(rows.length).toBe(NOTIFICATION_CHANNEL_IDS.length)

  const first = rows[0] as HTMLElement
  const fields = Array.from(first.querySelectorAll('input[type="time"]')) as HTMLInputElement[]
  expect(fields.length).toBe(2)

  const names = fields.map((field) => field.getAttribute('aria-label'))
  // A name on each field, and not the same name on both: "Only between" and "and" named the group
  // and the word between the fields, which leaves a reader with two fields they cannot tell apart.
  expect(names).toEqual([en['focus.history.from'], en['notif.quiet.until']])
  expect(screen.queryAllByLabelText(en['notifications.extras.channels.hours'])).toHaveLength(0)
})

it('asks the catalog for the channel name instead of printing the core English one', () => {
  // The restore that puts these keys back in the catalogs is not merged yet, so the test supplies
  // the key the panel is supposed to read and asserts it wins over the English literal. Before this
  // change the panel never asked, so the supplied key could not appear.
  const key = 'notif.channel.review_due.title'
  const previous = ar[key]
  const supplied = ar['widgets.content.due']
  ar[key] = supplied
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))

  try {
    wrap(<ChannelDetails prefs={defaultNotificationPrefs()} onHours={() => {}} />)
    expect(screen.getByText(supplied)).toBeTruthy()
    expect(screen.queryByText(NOTIFICATION_CHANNELS.review_due.title)).toBeNull()
  } finally {
    if (previous === undefined) delete ar[key]
    else ar[key] = previous
  }
})
