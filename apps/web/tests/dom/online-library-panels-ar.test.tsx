/**
 * The Community Library's panels in Arabic. LibraryPanels.tsx had no translator at all, so in an
 * Arabic page its five panels and the library card badges were English. Every word here is read
 * back from the lane catalogs (imported, never typed), so the test says "the Arabic value is on
 * screen and the English one is not". Putting one literal back into the component turns it red.
 *
 * This is a render of the real components with transport stubbed; it is not a browser run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// Wire codes, taken from the catalog keys that name them so no word is typed here.
const REASON_CODE = 'online.hub.library.panel.status.reason.maintenance'.match(/[a-z]+$/)?.[0]
const KIND_CODE = 'online.hub.library.panel.type.deck'.match(/[a-z]+$/)?.[0]

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: async (path: string) => {
      const p = String(path)
      if (p.includes('/api/online/status')) return { ok: true, open: false, reason: REASON_CODE }
      if (p.includes('/api/online/themes')) {
        return {
          ok: true,
          themes: [
            {
              themeId: 't1',
              name: 'Dusk',
              version: '2.0.0',
              author: 'a',
              license: 'CC0',
              rtl: true,
              previousVersion: '1.0.0',
              rollbackAvailable: true,
              updatedAt: '2026-12-01',
            },
          ],
        }
      }
      if (p.includes('/api/online/insights')) {
        return {
          ok: true,
          visibleUntil: '2026-12-04',
          items: [
            {
              id: 'x',
              kind: KIND_CODE,
              series: {
                buckets: [{ day: 'd', installs: 7, activeInstalls: 7 }],
                empty: false,
                visibleUntil: 'd',
              },
            },
          ],
        }
      }
      if (p.includes('/api/online/library/governance')) {
        return {
          ok: true,
          complete: false,
          remaining: [],
          rows: [
            { item: 'default_design', verified: true, satisfied: true },
            { item: 'exit_plan', verified: false, satisfied: false },
          ],
        }
      }
      if (p.includes('/ratings')) return { ok: true, score: 4, count: 3 }
      return {}
    },
  }
})

import { ensureCatalog } from '@learning-hub/core/i18n/index'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/online-hub'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/online-hub.ar'
import {
  BundleImportPanel,
  GovernanceChecklistPanel,
  InstalledThemesPanel,
  LibraryPublishPanel,
  LibraryRating,
  LibraryStatusChip,
  PublisherInsightsPanel,
  licenceLabel,
} from '../../src/components/online/LibraryPanels'

const PREFIX = 'online.hub.library.panel.'
const keys = Object.keys(en).filter((k) => k.startsWith(PREFIX))
/** Plain keys only: a value with a placeholder or plural is checked by its fixed first run. */
const plain = (v: string) => !/[{}]/.test(v)

function mount(node: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>)
}

function screenText(root: HTMLElement): string {
  const attrs = Array.from(root.querySelectorAll('[placeholder],[aria-label],[title]')).map(
    (el) =>
      `${el.getAttribute('placeholder') ?? ''} ${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('title') ?? ''}`,
  )
  return `${root.textContent ?? ''} ${attrs.join(' ')}`.replace(/\s+/g, ' ')
}

beforeEach(async () => {
  cleanup()
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  await ensureCatalog('ar')
})
afterEach(() => window.localStorage.removeItem('language.locale'))

describe('the library panels in Arabic', () => {
  it('ships an Arabic value for every panel key, none identical to its English', () => {
    expect(keys.length).toBeGreaterThan(60)
    for (const k of keys) {
      expect(ar[k], k).toBeTruthy()
      if (plain(en[k]!) && /[A-Za-z]{4,}/.test(en[k]!)) expect(ar[k], k).not.toBe(en[k])
    }
  })

  it('paints each panel heading and its controls from the Arabic catalog', async () => {
    const { container } = mount(
      <>
        <LibraryPublishPanel onPublished={() => {}} />
        <InstalledThemesPanel />
        <PublisherInsightsPanel />
        <BundleImportPanel />
        <GovernanceChecklistPanel />
        <LibraryRating itemId="i" installed={true} />
        <LibraryStatusChip />
      </>,
    )
    const wanted = [
      'publish.title',
      'publish.field.title',
      'publish.field.titlePlaceholder',
      'publish.type.deck',
      'publish.field.licence',
      'publish.action',
      'lic.CC-BY-4.0',
      'themes.title',
      'themes.remove',
      'themes.rtl',
      'insights.title',
      'insights.intro',
      'bundle.title',
      'bundle.file',
      'bundle.action',
      'gov.title',
      'gov.action',
      'gov.row.default_design',
      'gov.row.exit_plan',
      'gov.state.verifiedYes',
      'gov.state.answeredNo',
      'rating.yours',
      'status.closedReason',
      'status.reason.maintenance',
    ]
    await waitFor(() => expect(screenText(container)).toContain(ar[PREFIX + 'gov.title']!))
    await waitFor(() => expect(screenText(container)).toContain(ar[PREFIX + 'themes.remove']!))
    await waitFor(() =>
      expect(screenText(container)).toContain(ar[PREFIX + 'status.reason.maintenance']!),
    )
    const text = screenText(container)
    for (const k of wanted) {
      const value = ar[PREFIX + k]!
      const run = value.split(/\{[^}]*\}/)[0]!.trim()
      expect(text, k).toContain(run)
    }
  })

  it('leaves no English panel string on screen', async () => {
    const { container } = mount(
      <>
        <LibraryPublishPanel onPublished={() => {}} />
        <InstalledThemesPanel />
        <PublisherInsightsPanel />
        <BundleImportPanel />
        <GovernanceChecklistPanel />
        <LibraryStatusChip />
      </>,
    )
    await waitFor(() => expect(screenText(container)).toContain(ar[PREFIX + 'gov.title']!))
    await waitFor(() => expect(screenText(container)).toContain(ar[PREFIX + 'themes.remove']!))
    const text = screenText(container)
    for (const k of keys) {
      const v = en[k]!
      if (plain(v) && v.length > 6) expect(text, k).not.toContain(v)
    }
    // The raw reason code from the status route is not shown.
    expect(text).not.toContain(`(${REASON_CODE})`)
  })

  it('names an unreadable licence in Arabic, from the catalog', () => {
    const t = (k: string) => ar[k] ?? k
    expect(licenceLabel(undefined, t as never)).toBe(ar[PREFIX + 'lic.unstated'])
    expect(licenceLabel('CC0', t as never)).toBe('CC0')
  })
})
