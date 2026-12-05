/**
 * The sound pack screen (AUDIO-1): listings render with their state and a withdraw action, the
 * update check shows the rule that decided each pack, and a refused submission prints every refusal
 * the route returned at once and nothing is reported as published. The transport is a stub: this
 * proves what the screen sends and shows, not that the routes answer (sound-packs-api.test.ts does).
 *
 * The words are catalog keys, so the second half checks the catalog: every key the screen, the
 * refusal mapper and the core review can produce exists in English and in Arabic with the same
 * placeholders.
 */
import React from 'react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/audio-packs-S6-AC'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/audio-packs-S6-AC.ar'

const stub = vi.hoisted(() => ({
  get: vi.fn(),
  send: vi.fn(),
}))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('@/lib/use-app-translator', () => ({
  // The hook returns a Translator: the screen destructures `t` off it, so a bare
  // function here made every render throw "t is not a function".
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string, params?: Record<string, unknown>) =>
      params && Object.keys(params).length > 0 ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))
vi.mock('@/lib/pack-store', () => ({
  readInstalledPacks: () => [{ id: 'rain-pack', version: 1 }],
}))

import { HubApiError } from '@/lib/transport'
import { AudioPacksScreen } from '@/components/audio-packs/AudioPacksScreen'
import { placeholders } from '../../../scripts/i18n-placeholders.mjs'

const listing = {
  packId: 'rain-pack',
  kind: 'sound',
  name: 'Rain on a roof',
  author: 'Mona',
  license: 'CC0',
  currentVersion: 2,
  state: 'available',
}

function mountScreen() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <AudioPacksScreen />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  stub.get.mockResolvedValue({ listings: [listing] })
  stub.send.mockImplementation(async (path: string) => {
    if (path.endsWith('/updates')) {
      return {
        rows: [
          {
            packId: 'rain-pack',
            decision: { apply: true, reason: 'applies_between_sessions', targetVersion: 2 },
            withdrawal: { disabledReason: null, updatesStopped: false },
            fallback: null,
          },
        ],
      }
    }
    return {}
  })
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('AudioPacksScreen', () => {
  it('lists the published pack with its state and a withdraw action', async () => {
    mountScreen()
    await screen.findByText(/audioPacks\.listings\.row/)
    expect(screen.getByText('audioPacks.state.available')).toBeTruthy()
    expect(screen.getByText('audioPacks.withdraw')).toBeTruthy()
    expect(screen.getByText('audioPacks.withdraw.safety')).toBeTruthy()
  })

  it('checks updates on open with the marketplace_open trigger and shows the deciding rule', async () => {
    mountScreen()
    await screen.findByText('audioPacks.updates.reason.applies_between_sessions')
    const call = stub.send.mock.calls.find(([path]) => String(path).endsWith('/updates'))!
    expect(call[2]).toMatchObject({
      trigger: 'marketplace_open',
      installed: [{ packId: 'rain-pack', installedVersion: 1, pinnedVersion: null }],
    })
    expect(screen.getByText(/audioPacks\.updates\.installed/)).toBeTruthy()
  })

  /**
   * Fill the submission form with one valid pack. The form replaced the JSON textarea the three
   * submit tests used to drive, so they fill its fields and press its button instead.
   */
  function fillValidForm(measurements = '{"peakDb":-6,"maxTransientDb":-3}') {
    fireEvent.change(screen.getByLabelText(/^audioPacks\.form\.id(audioPacks\.form\.idHint)?$/), {
      target: { value: 'rain-pack' },
    })
    fireEvent.change(screen.getByLabelText(/^audioPacks\.form\.name$/), {
      target: { value: 'Rain on a roof' },
    })
    fireEvent.change(
      screen.getByLabelText(/^audioPacks\.form\.license(audioPacks\.form\.licenseHint)?$/),
      {
        target: { value: 'CC0' },
      },
    )
    fireEvent.change(screen.getByLabelText(/^audioPacks\.form\.path$/), {
      target: { value: 'rain.ogg' },
    })
    fireEvent.change(screen.getByLabelText(/^audioPacks\.form\.bytes$/), {
      target: { value: '1024' },
    })
    fireEvent.change(screen.getByLabelText(/^audioPacks\.form\.sha256$/), {
      target: { value: 'a'.repeat(64) },
    })
    fireEvent.change(
      screen.getByLabelText(
        /^audioPacks\.form\.measurements(audioPacks\.form\.measurementsHint)?$/,
      ),
      {
        target: { value: measurements },
      },
    )
  }

  it('refuses invalid JSON without calling the route', async () => {
    mountScreen()
    await screen.findByText(/audioPacks\.listings\.row/)
    fillValidForm('{')
    fireEvent.click(screen.getByText('audioPacks.submit.action'))
    await screen.findByText('audioPacks.form.errJson')
    expect(stub.send.mock.calls.some(([path]) => path === '/api/marketplace/sound-packs')).toBe(
      false,
    )
  })

  it('prints every refusal from a 422 and does not say the pack was published', async () => {
    stub.send.mockImplementation(async (path: string) => {
      if (path.endsWith('/updates')) return { rows: [] }
      throw new HubApiError(422, 'pack-refused', {
        refusals: [
          { key: 'audioPacks.refuse.nameTerms', params: { terms: 'best' } },
          { key: 'audioPacks.refuse.audio', params: { layer: 1, failures: 'clipping' } },
        ],
        changeRefusals: ['peak_volume_raised'],
      })
    })
    mountScreen()
    await screen.findByText(/audioPacks\.listings\.row/)
    fillValidForm()
    fireEvent.click(screen.getByText('audioPacks.submit.action'))
    await screen.findByText(/audioPacks\.refuse\.nameTerms/)
    expect(screen.getByText(/audioPacks\.refuse\.audio/)).toBeTruthy()
    expect(screen.getByText('audioPacks.change.peak_volume_raised')).toBeTruthy()
    expect(screen.getByText('audioPacks.submit.refused')).toBeTruthy()
    expect(screen.queryByText(/audioPacks\.submit\.published/)).toBeNull()
  })

  it('reports a published pack with its change note', async () => {
    stub.send.mockImplementation(async (path: string) => {
      if (path.endsWith('/updates')) return { rows: [] }
      return { listing, version: 2, changeNote: 'audio' }
    })
    mountScreen()
    await screen.findByText(/audioPacks\.listings\.row/)
    fillValidForm()
    fireEvent.click(screen.getByText('audioPacks.submit.action'))
    await waitFor(() => expect(screen.getByText(/audioPacks\.submit\.published/)).toBeTruthy())
  })
})

describe('the catalog for the sound pack screen', () => {
  const root = join(__dirname, '..', '..', '..')
  const source = [
    'apps/web/src/components/audio-packs/AudioPacksScreen.tsx',
    // The submit form moved out of the screen into its own component; it owns the
    // `audioPacks.form.*` keys, so the scan has to read it too.
    'apps/web/src/components/audio-packs/AudioPackSubmitForm.tsx',
    'apps/web/src/components/audio-packs/refusals.ts',
    'packages/core/src/audio/marketplace/review.ts',
  ]
    .map((file) => readFileSync(join(root, file), 'utf8'))
    .join('\n')

  const literalKeys = new Set(
    [...source.matchAll(/'(audioPacks\.[A-Za-z_.0-9]+)'/g)].map((m) => m[1]!),
  )
  const reviewCodes = [...source.matchAll(/refuse\('([A-Za-z]+)'/g)].map(
    (m) => `audioPacks.refuse.${m[1]}`,
  )
  const dynamic = [
    ...['sound', 'scene'].map((k) => `audioPacks.listings.kind.${k}`),
    ...['available', 'withdrawn', 'withdrawn_safety'].map((s) => `audioPacks.state.${s}`),
    ...[
      'no_update',
      'pinned',
      'held_by_session',
      'applies_between_sessions',
      'check_trigger_only',
    ].map((r) => `audioPacks.updates.reason.${r}`),
    ...[
      'kind_changed',
      'data_kinds_changed',
      'license_changed',
      'author_changed',
      'peak_volume_raised',
      'sudden_sound_added',
      'structure_changed_needs_new_submission',
    ].map((c) => `audioPacks.change.${c}`),
    // Refusals the store raises rather than the review.
    'audioPacks.refuse.withdrawn',
    'audioPacks.refuse.versionNotHigher',
  ]
  const needed = [...new Set([...literalKeys, ...reviewCodes, ...dynamic])]

  it('has every key the screen and the review can produce, in English and Arabic', () => {
    expect(needed.length).toBeGreaterThan(40)
    for (const key of needed) {
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
    }
  })

  it('has no key that nothing reads, and the two languages carry the same keys', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    for (const key of Object.keys(en)) expect(needed, key).toContain(key)
  })

  it('keeps the placeholders the same in Arabic, and writes Arabic', () => {
    const names = placeholders
    for (const key of Object.keys(en)) {
      expect(names(ar[key]!), key).toEqual(names(en[key]!))
      expect(ar[key], key).toMatch(/[\u0600-\u06FF]/)
    }
  })
})
