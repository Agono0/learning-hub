/**
 * The sites empty state (#2268): with no sites, the panel carries the one action that adds the
 * first site, the top-right button is not repeated above it, and the action opens the create sheet.
 * Rendered in English and Arabic with the sites API mocked. A DOM render, not a browser screenshot.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { en as l7En } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export'
import { ar as l7Ar } from '@learning-hub/core/i18n/catalogs/lanes/l7-forms-export.ar'

const list = vi.fn(() => Promise.resolve([] as unknown[]))
vi.mock('../../src/lib/sites-api', () => ({
  sitesApi: {
    list: () => list(),
    detail: vi.fn(),
    update: vi.fn(),
  },
}))
vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: vi.fn(() => Promise.resolve({ pages: [] })),
  }
})
vi.mock('../../src/components/sites/SiteLanguagesPanel', () => ({ SiteLanguagesPanel: () => null }))
vi.mock('../../src/components/sites/SiteNavPanel', () => ({ SiteNavPanel: () => null }))

import { SitesWorkspace } from '../../src/components/sites/SitesWorkspace'

afterEach(() => {
  cleanup()
  list.mockReset()
  list.mockImplementation(() => Promise.resolve([]))
})

describe.each(['en', 'ar'] as const)('SitesWorkspace empty state (%s)', (locale) => {
  const { t } = createTranslator(locale)
  /** The lane's own copy for this locale, so the assertion names a catalog entry and not a typed string. */
  const copy = locale === 'ar' ? l7Ar : l7En

  it('shows the empty copy with one action that adds the first site', async () => {
    render(<SitesWorkspace t={t} workspaceId="w1" />)
    expect(await screen.findByText(copy['l7.sites.empty.title'])).toBeTruthy()
    expect(document.body.textContent).toContain(copy['l7.sites.empty.body'])
    const adds = screen.getAllByRole('button', { name: copy['l7.sites.empty.add'] })
    expect(adds).toHaveLength(1)
    // The top-right "new site" button is not repeated above the empty state.
    expect(screen.queryByRole('button', { name: copy['l7.sites.new'] })).toBeNull()
  })

  it('the action opens the create sheet', async () => {
    render(<SitesWorkspace t={t} workspaceId="w1" />)
    fireEvent.click(await screen.findByRole('button', { name: copy['l7.sites.empty.add'] }))
    expect(await screen.findByLabelText(copy['l7.sites.title.label'])).toBeTruthy()
  })

  it('keeps the top-right button when the workspace has sites', async () => {
    list.mockImplementation(() =>
      Promise.resolve([
        {
          id: 's1',
          title: 'Handbook',
          publicId: null,
          pageCount: 1,
          mode: 'view',
        },
      ]),
    )
    render(<SitesWorkspace t={t} workspaceId="w1" />)
    await waitFor(() => expect(screen.getByText('Handbook')).toBeTruthy())
    expect(screen.getByRole('button', { name: copy['l7.sites.new'] })).toBeTruthy()
    expect(screen.queryByRole('button', { name: copy['l7.sites.empty.add'] })).toBeNull()
  })

  it('the Arabic action is real Arabic, not the English fallback', () => {
    if (locale === 'ar') {
      expect(l7Ar['l7.sites.empty.add']).toMatch(/[؀-ۿ]/)
    }
  })
})
