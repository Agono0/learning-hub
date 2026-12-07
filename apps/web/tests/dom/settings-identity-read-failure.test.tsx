/**
 * A failed identity read cannot save its defaults (census: 38 failed-read surfaces).
 *
 * The online identity form starts at defaults: mode `offline`, an empty alias, both preferences
 * on. It drew those defaults whether or not the read had answered, and its one button posts the
 * whole form. So a 500 on `/api/online/identity` produced a form that looked like the reader's
 * own settings, and pressing Update wrote mode=offline, the fallback alias and `serverUrl:
 * undefined` over the real identity. Every other surface in the census misleads or falls silent;
 * this one destroys something.
 *
 * So the assertions are not that a notice appears. They are that the write has nowhere to come
 * from: no Update button, no fields, and no POST. The second case keeps the guard honest in the
 * other direction — when the read answers, the form and its button are back.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as settingsEn } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

import { Accordion } from '../../src/components/ui/accordion'
import { OnlineIdentitySection } from '../../app/settings/page'

const identity = {
  ok: true,
  identity: {
    id: 1,
    mode: 'device_key' as const,
    userId: 'u-1',
    alias: 'ag',
    pubKey: null,
  },
  prefs: { showOnLeaderboard: false, allowBuddyRequests: true, sharePresence: false },
  server: 'https://learning-hub-engagement.workers.dev',
}

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <Accordion type="single" collapsible defaultValue="settings-online">
        <OnlineIdentitySection />
      </Accordion>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  stub.get.mockReset()
  stub.send.mockReset()
})
afterEach(cleanup)

describe('a failed identity read', () => {
  beforeEach(() => {
    stub.get.mockImplementation((path: string) =>
      path === '/api/online/identity'
        ? Promise.reject(new Error('Request failed (500)'))
        : Promise.reject(new Error(`unexpected read ${path}`)),
    )
  })

  it('states the failure in place of the form, naming what did not load', async () => {
    mount()
    const failure = await screen.findByTestId('localized-load-failure')
    expect(failure.textContent).toContain(failureEn['failure.what.onlineIdentity'])
  })

  it('leaves the save with nowhere to come from', async () => {
    mount()
    await screen.findByTestId('localized-load-failure')
    expect(screen.queryByRole('button', { name: settingsEn['settings.online.update'] })).toBeNull()
    expect(screen.queryByLabelText(settingsEn['settings.online.alias.label'])).toBeNull()
    expect(stub.send).not.toHaveBeenCalled()
  })
})

describe('an identity read that answers', () => {
  beforeEach(() => {
    stub.get.mockResolvedValue(identity)
  })

  it('draws the form and its one button', async () => {
    mount()
    expect(
      await screen.findByRole('button', { name: settingsEn['settings.online.update'] }),
    ).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
