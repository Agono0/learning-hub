/**
 * Three surfaces where a failed read was drawn as a fact about the reader.
 *
 * - `SceneHandoff` fell through to "No scene chosen on this device yet." when the scene list did
 *   not load: a statement about the reader's own choices, made from a read that never arrived.
 * - `ImmersiveFocusScene` did the same inside the focus frame ("no scene"), by design and with a
 *   comment saying so; the comment was right that a spinner that never ends is worse, and wrong
 *   that "no scene" is the other option.
 * - `DigestPanel` read the digest status, and a failed read left `waiting` at 0, so "Send now" sat
 *   disabled as if nothing were queued.
 *
 * Each now says the read failed and offers the retry for that read. Mounted against a stubbed
 * transport; no browser run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { en as focusSceneEn } from '@learning-hub/core/i18n/catalogs/lanes/c4-focus-scene'
import { en as retryLaneEn } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'
import { en as collabEn } from '@learning-hub/core/i18n/catalogs/lanes/l4c-collab'

const h = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn(async () => ({ ok: true })) }))

vi.mock('@/lib/transport', () => ({ apiGet: h.apiGet, apiSend: h.apiSend }))
vi.mock('@/lib/pages-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/pages-api')>()),
  pagesRequest: vi.fn(async () => ({ workspaces: [{ id: '01J8ZQ4K3M5N7P9R1S3T5V7X9A' }] })),
}))

import { SceneHandoff } from '@/components/focus/SceneHandoff'
import { ImmersiveFocusScene } from '@/components/focus/ImmersiveFocusScene'
import { DigestPanel } from '@/components/NotificationDigest'

function mount(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

beforeEach(() => h.apiGet.mockReset())
afterEach(() => cleanup())

describe('a failed scene or digest read', () => {
  it('SceneHandoff says the scene could not be loaded, not that none was chosen', async () => {
    h.apiGet.mockImplementation(async (path: string) => {
      if (String(path).includes('/api/scenes')) throw new Error('Request failed (500)')
      return {}
    })
    mount(<SceneHandoff />)

    const retry = await screen.findByRole('button', { name: retryLaneEn['s4.failure.retry']! })
    expect(screen.getByText(focusSceneEn['focScene.handoff.failed']!)).toBeTruthy()
    expect(screen.queryByText(focusSceneEn['focScene.handoff.none']!)).toBeNull()
    expect(document.querySelector('[data-scene-handoff="unknown"]')).not.toBeNull()

    const reads = () =>
      h.apiGet.mock.calls.filter(([p]) => String(p).includes('/api/scenes')).length
    expect(reads()).toBe(1)
    fireEvent.click(retry)
    await waitFor(() => expect(reads()).toBe(2))
  })

  it('ImmersiveFocusScene says the scene could not be loaded, not "no scene"', async () => {
    h.apiGet.mockImplementation(async (path: string) => {
      if (String(path).includes('/api/scenes')) throw new Error('Request failed (500)')
      return {}
    })
    mount(<ImmersiveFocusScene running={false} />)

    const retry = await screen.findByRole('button', { name: retryLaneEn['s4.failure.retry']! })
    expect(screen.getByText(focusSceneEn['c4.immersive.loadFailed']!)).toBeTruthy()
    expect(screen.queryByText(focusSceneEn['c4.immersive.noScene']!)).toBeNull()
    fireEvent.click(retry)
    await waitFor(() =>
      expect(h.apiGet.mock.calls.filter(([p]) => String(p).includes('/api/scenes')).length).toBe(2),
    )
  })

  it('DigestPanel names the digest status it could not read and retries it', async () => {
    h.apiGet.mockImplementation(async (path: string) => {
      if (String(path).includes('/api/notifications/prefs')) throw new Error('Request failed (500)')
      return {}
    })
    mount(
      <DigestPanel
        prefs={{ digest: { frequency: 'daily', hour: 9 } } as never}
        onChange={() => {}}
      />,
    )

    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.digestStatus']!)
    expect(notice.textContent).not.toContain('Request failed')

    // The notice is not contradicted below it: no "no next digest scheduled", no empty preview.
    expect(screen.queryByText(collabEn['notif.digest.nextNone']!)).toBeNull()
    expect(screen.queryByText(collabEn['notif.digest.empty']!)).toBeNull()

    const statusReads = () =>
      h.apiGet.mock.calls.filter(([p]) => String(p).includes('/api/notifications/prefs')).length
    expect(statusReads()).toBe(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(statusReads()).toBe(2))
  })
})
