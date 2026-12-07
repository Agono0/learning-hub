/**
 * #6027: a second tap while a request is in flight must not send a second request. On /sites that
 * is not cosmetic - a second rotate replaces the public id the first one had just made valid - so
 * the control that started the request is disabled until it settles, and the action runner refuses
 * a second call in the same window.
 *
 * This renders the real SitesWorkspace in happy-dom with the sites API mocked; it is a DOM render,
 * not a browser screenshot.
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

// These panels have their own tests; they are out of this screen's controls.
vi.mock('../../src/components/sites/SiteLanguagesPanel', () => ({ SiteLanguagesPanel: () => null }))
vi.mock('../../src/components/sites/SiteNavPanel', () => ({ SiteNavPanel: () => null }))

import { SitesWorkspace } from '../../src/components/sites/SitesWorkspace'

afterEach(() => {
  cleanup()
  update.mockReset()
})

describe('SitesWorkspace pending state (#6027)', () => {
  const { t } = createTranslator('en')

  async function openSite() {
    render(<SitesWorkspace t={t} workspaceId="w1" />)
    fireEvent.click(await screen.findByText('Handbook'))
    await screen.findByDisplayValue('u1, u2')
  }

  it('names the action that failed instead of one generic banner (#6028)', async () => {
    update.mockRejectedValue(new Error('nope'))
    await openSite()
    fireEvent.click(screen.getByText(t('l7.sites.editors.save')))
    // The banner carries the write-failure text for this action, not the list banner's message.
    await waitFor(() => expect(document.body.textContent).toContain(t('failure.what.change')))
    // The generic list banner would say the list failed, which is not what happened.
    expect(screen.queryByText(t('l7.sites.list.failed'))).toBeNull()
  })

  it('disables the control that started a request and sends one request for two taps', async () => {
    let settle: (value: unknown) => void = () => {}
    update.mockImplementation(
      () =>
        new Promise((resolve) => {
          settle = resolve
        }),
    )
    await openSite()
    const save = screen.getByText(t('l7.sites.editors.save'))
    fireEvent.click(save)
    expect(save).toHaveProperty('disabled', true)
    fireEvent.click(save)
    expect(update).toHaveBeenCalledTimes(1)
    settle({ ...site, editors: ['u1', 'u2'] })
    await waitFor(() => expect(save).toHaveProperty('disabled', false))
    expect(update).toHaveBeenCalledTimes(1)
  })
})
