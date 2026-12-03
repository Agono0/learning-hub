/**
 * SIT-002 on the sites screen, rendered in English and Arabic: the edit-to-view confirmation
 * callout and the editors field. This renders the real SitesWorkspace in happy-dom with the
 * sites API mocked; it is a DOM render, not a browser screenshot (no layout or styling).
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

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
  },
}))

// These two panels have their own tests; they are out of this screen's mode controls.
vi.mock('../../src/components/sites/SiteLanguagesPanel', () => ({ SiteLanguagesPanel: () => null }))
vi.mock('../../src/components/sites/SiteNavPanel', () => ({ SiteNavPanel: () => null }))

import { SitesWorkspace } from '../../src/components/sites/SitesWorkspace'

afterEach(() => {
  cleanup()
  update.mockReset()
})

describe.each(['en', 'ar'] as const)('SitesWorkspace mode controls (%s)', (locale) => {
  const { t } = createTranslator(locale)

  async function openSite() {
    render(<SitesWorkspace t={t} workspaceId="w1" />)
    fireEvent.click(await screen.findByText('Handbook'))
    await screen.findByDisplayValue('u1, u2')
  }

  it('shows the editors field populated, with its label, format hint and save button', async () => {
    await openSite()
    expect(screen.getByLabelText(t('l7.sites.editors.label'))).toHaveProperty('value', 'u1, u2')
    expect(screen.getByText(t('l7.sites.editors.save'))).toBeTruthy()
    expect(document.body.textContent).toContain(t('l7.sites.editors.format'))
  })

  it('saves a trimmed editor list', async () => {
    update.mockResolvedValue({ ...site, editors: ['u3'] })
    await openSite()
    fireEvent.change(screen.getByLabelText(t('l7.sites.editors.label')), {
      target: { value: ' u3 , ,' },
    })
    fireEvent.click(screen.getByText(t('l7.sites.editors.save')))
    await waitFor(() => expect(update).toHaveBeenCalledWith('s1', { editors: ['u3'] }))
  })

  it('asks for confirmation before edit to view, and sends nothing until confirmed', async () => {
    update.mockResolvedValue({ ...site, mode: 'view' })
    await openSite()
    fireEvent.change(screen.getByLabelText(t('l7.sites.mode.label')), { target: { value: 'view' } })
    expect(await screen.findByText(t('l7.sites.mode.switch.warn'))).toBeTruthy()
    expect(update).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText(t('l7.sites.mode.switch.confirm')))
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith('s1', { mode: 'view', confirmSwitchToView: true }),
    )
  })

  it('cancel closes the callout without a request', async () => {
    await openSite()
    fireEvent.change(screen.getByLabelText(t('l7.sites.mode.label')), { target: { value: 'view' } })
    fireEvent.click(await screen.findByText(t('l7.sites.mode.switch.cancel')))
    expect(screen.queryByText(t('l7.sites.mode.switch.warn'))).toBeNull()
    expect(update).not.toHaveBeenCalled()
  })

  it('the Arabic strings are real Arabic, not the English fallback', () => {
    if (locale === 'ar') {
      for (const k of ['l7.sites.mode.switch.warn', 'l7.sites.editors.save']) {
        expect(t(k)).toMatch(/[\u0600-\u06FF]/)
      }
    }
  })
})
