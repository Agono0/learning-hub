import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const transport = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: transport.get, apiSend: transport.send }))
vi.mock('@/lib/use-app-translator', async () => {
  const { createTranslator } = await import('@learning-hub/core/i18n')
  const { en } = await import('@learning-hub/core/i18n/catalogs/en')
  const { en: nouns } = await import('@learning-hub/core/i18n/catalogs/lanes/failure-what')
  return { useAppTranslator: () => createTranslator('en', { en: { ...en, ...nouns } }) }
})
import { ArchiveView } from '../../src/components/tasks/ArchiveView'
import { PlatformCapabilitiesPanel } from '../../src/components/PlatformCapabilitiesPanel'

beforeEach(() => {
  transport.get.mockReset()
  transport.send.mockReset()
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true })
})
afterEach(cleanup)

function archive() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <ArchiveView />
    </QueryClientProvider>,
  )
}

describe('shared read failure surfaces', () => {
  it('lets a failed archive read retry and clears the failure when it succeeds', async () => {
    transport.get.mockRejectedValueOnce(new Error('RAW_FAILURE')).mockResolvedValue({
      tasks: [],
      counts: { young: 0, old: 0, total: 0 },
    })
    archive()
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    await screen.findByText('Nothing archived')
    expect(document.body.textContent).not.toContain('RAW_FAILURE')
    expect(transport.get).toHaveBeenCalledTimes(2)
  })

  it('does not suggest retrying a permission refusal', async () => {
    transport.get.mockRejectedValue(Object.assign(new Error('RAW_FORBIDDEN'), { status: 403 }))
    archive()
    await screen.findByText(/Couldn't load/)
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
    expect(document.body.textContent).not.toContain('RAW_FORBIDDEN')
  })

  it('keeps a falsey rejection as a real failed report rather than loading forever', async () => {
    transport.get.mockRejectedValue(null)
    render(<PlatformCapabilitiesPanel />)
    await waitFor(() => expect(screen.getByText(/Couldn't load/)).toBeTruthy())
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
  })
})
