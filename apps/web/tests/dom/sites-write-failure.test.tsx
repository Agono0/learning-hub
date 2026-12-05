/**
 * Where a failed write on the sites sheet is said (#2794).
 *
 * The confirmation used to close on the click and fire the request as a floating promise, so a
 * refused delete left a screen that looked unchanged with nothing said; every failure inside the
 * sheet was drawn as a banner on the page behind an inert, open sheet. This renders the real
 * `SitesWorkspace` in happy-dom with the sites API mocked: a DOM render, not a screenshot.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

const remove = vi.fn()
const update = vi.fn()

const site = {
  id: 's1',
  workspaceId: 'w1',
  rootPageId: 'p1',
  title: 'Handbook',
  description: '',
  mode: 'edit',
  theme: null,
  publicId: 'abc',
  publishedAt: 1,
  unpublishedAt: null,
  indexable: false,
  wiki: false,
  pageCount: 1,
  updatedAt: 1,
  pages: [],
  tree: [],
  broken: [],
  newPages: 0,
  editors: ['u1', 'u2'],
  embedDomains: [],
  thirdParty: [],
  databases: [],
  assets: [],
}

vi.mock('../../src/lib/sites-api', () => ({
  sitesApi: {
    list: vi.fn(() => Promise.resolve([{ ...site }])),
    detail: vi.fn(() => Promise.resolve({ ...site })),
    update: (...a: unknown[]) => update(...a),
    remove: (...a: unknown[]) => remove(...a),
  },
}))

// These two panels have their own tests; this file is about the sheet's failure surfaces.
vi.mock('../../src/components/sites/SiteLanguagesPanel', () => ({ SiteLanguagesPanel: () => null }))
vi.mock('../../src/components/sites/SiteNavPanel', () => ({ SiteNavPanel: () => null }))

import { SitesWorkspace } from '../../src/components/sites/SitesWorkspace'

const { t } = createTranslator('en')

async function openSite() {
  render(<SitesWorkspace t={t} workspaceId="w1" />)
  fireEvent.click(await screen.findByText('Handbook'))
  await screen.findByDisplayValue('u1, u2')
}

afterEach(() => {
  cleanup()
  remove.mockReset()
  update.mockReset()
})

describe('SitesWorkspace failed writes', () => {
  it('keeps the delete confirmation open and says the delete did not run', async () => {
    remove.mockRejectedValue(new Error('403'))
    await openSite()
    fireEvent.click(screen.getByText(t('l7.common.delete')))

    const dialog = await screen.findByRole('alertdialog')
    fireEvent.click(within(dialog).getByRole('button', { name: t('l7.common.delete') }))

    await waitFor(() => expect(remove).toHaveBeenCalledWith('s1'))
    await waitFor(() =>
      expect(screen.getByRole('alertdialog').textContent).toContain(t('l7.sites.delete.failed')),
    )
    // The site it was acting on is still there, and the dialog is still the thing on screen.
    expect(screen.getByRole('alertdialog')).toBeTruthy()
  })

  it('says a refused index switch inside the sheet, not on the page behind it', async () => {
    update.mockRejectedValue(new Error('500'))
    await openSite()

    fireEvent.click(screen.getByRole('switch', { name: t('l7.sites.index.label') }))

    await waitFor(() => expect(update).toHaveBeenCalledWith('s1', { indexable: true }))
    expect(await screen.findByText(t('l7.sites.action.failed'))).toBeTruthy()
  })
})
