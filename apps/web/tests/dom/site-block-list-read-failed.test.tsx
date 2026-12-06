/**
 * A failed read of the block list is not an empty list (#3723).
 *
 * The panel answered a failed load with "No blocked sites yet", so a 500, a timeout or a dropped
 * connection told a person their block list was empty when nothing had been read at all. Empty and
 * failed shared one branch; they do not now.
 *
 * The expected sentence is built with the production notice function, never typed here, and both
 * halves are asserted: an assertion on the failure sentence alone would pass on a component that
 * printed both.
 */
import React from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { LANE_EN } from '@learning-hub/core/i18n/catalogs/lanes'
import { createAppTranslator } from '@/lib/app-translator'
import { loadFailureNotice } from '@/lib/load-failure'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

import { SiteBlockList } from '../../src/components/focus/SiteBlockList'

/** The app's own translator over every English lane, so the notice is computed the app's way. */
const t = createAppTranslator('en', '', { catalogs: { en: LANE_EN } }).t

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
  stub.get.mockRejectedValue(new Error('Request failed (500)'))
})
afterEach(cleanup)

it('says the list could not be read, and does not say it is empty', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <SiteBlockList />
    </QueryClientProvider>,
  )

  const notice = loadFailureNotice(new Error('Request failed (500)'), {
    what: t('focus.block.title'),
    online: true,
    t,
  })

  expect(await screen.findByText(notice.description)).toBeTruthy()
  expect(screen.queryByText(LANE_EN['focus.block.empty.title']!)).toBeNull()
  expect(screen.queryByText(LANE_EN['focus.block.empty.body']!)).toBeNull()
})
