/**
 * The 3D world settings section reads what is stored from `/api/world/settings` and seeds its
 * pickers from the answer. When that read failed the pickers fell back to the component's own
 * initial values, so the section painted a state the account does not have ("this is what you
 * chose") and offered per-change writes against it. These assert that a failed read is said with a
 * retry instead of shown as a state, that the retry re-reads, and that a read that answers still
 * paints the pickers.
 */
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAppTranslator } from '../../src/lib/app-translator'
import { Accordion } from '../../src/components/ui/accordion'
import { WorldSettingsSection } from '../../app/settings/page'

const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))

vi.mock('@/lib/transport', () => ({
  apiGet: transport.apiGet,
  apiSend: transport.apiSend,
}))

const t = createAppTranslator('en', 'latn')

const stored = {
  ok: true,
  settings: {
    viewMode: 'hybrid',
    timerTheme: 'forest',
    integrationMode: 'off',
    soundscape: 'none',
  },
}

const mount = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <Accordion type="single" defaultValue="settings-world" collapsible>
        <WorldSettingsSection />
      </Accordion>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  cleanup()
  transport.apiGet.mockReset()
  transport.apiSend.mockReset()
})

describe('world settings section on a failed read', () => {
  it('says the read failed instead of showing the defaults as the stored state', async () => {
    transport.apiGet.mockRejectedValue(new Error('boom'))
    mount()

    expect(await screen.findByTestId('localized-load-failure')).toBeTruthy()
    // The pickers are the claim: without the stored values they must not be offered at all.
    expect(screen.queryAllByRole('radiogroup')).toHaveLength(0)
    expect(screen.queryByText(t.t('settings.world.camera'))).toBeNull()
  })

  it('offers a retry that re-reads and paints the stored values', async () => {
    transport.apiGet.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(stored)
    mount()

    const retry = await screen.findByRole('button', { name: t.t('s4.failure.retry') })
    fireEvent.click(retry)

    expect(await screen.findByText(t.t('settings.world.camera'))).toBeTruthy()
    expect(screen.getAllByRole('radiogroup').length).toBeGreaterThan(0)
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('paints the pickers when the read answers', async () => {
    transport.apiGet.mockResolvedValue(stored)
    mount()

    expect(await screen.findByText(t.t('settings.world.camera'))).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
