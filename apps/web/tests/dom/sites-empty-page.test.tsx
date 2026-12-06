/**
 * The /sites page itself, one level up from the workspace component: the workspace lookup has four
 * answers (loading, failed, no workspace, ready) and each reads differently, the failed answer
 * offers a retry, and any answer that is not a list marks the page data-empty-page so the shell's
 * background scatter stays out of an empty area (globals.css: body:has([data-empty-page])
 * .shape-field). Rendered with the transport and the sites API mocked; a DOM render, not a browser
 * screenshot.
 */
import React from 'react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n/index'

let workspacesAnswer: { workspaces: { id: string }[] } | Error = { workspaces: [{ id: 'w1' }] }
const apiGet = vi.fn((url: string) => {
  if (url.startsWith('/api/workspaces')) {
    return workspacesAnswer instanceof Error
      ? Promise.reject(workspacesAnswer)
      : Promise.resolve(workspacesAnswer)
  }
  return Promise.resolve({ pages: [] })
})
vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return { ...actual, apiGet: (url: string) => apiGet(url) }
})
vi.mock('../../src/motion', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/motion')>()
  return {
    ...actual,
    MotionSurface: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  }
})
const list = vi.fn(() => Promise.resolve([] as unknown[]))
vi.mock('../../src/lib/sites-api', () => ({
  sitesApi: { list: () => list(), detail: vi.fn(), update: vi.fn() },
}))
vi.mock('../../src/components/sites/SiteLanguagesPanel', () => ({ SiteLanguagesPanel: () => null }))
vi.mock('../../src/components/sites/SiteNavPanel', () => ({ SiteNavPanel: () => null }))

import SitesPage from '../../app/sites/page'

const { t } = createTranslator('en')

beforeEach(() => {
  localStorage.setItem('language.locale', JSON.stringify('en'))
})
afterEach(() => {
  cleanup()
  apiGet.mockClear()
  list.mockReset()
  list.mockImplementation(() => Promise.resolve([]))
  workspacesAnswer = { workspaces: [{ id: 'w1' }] }
  localStorage.clear()
})

describe('SitesPage workspace lookup', () => {
  it('a failed lookup says so, offers a retry, and the retry asks again', async () => {
    workspacesAnswer = new Error('network down')
    render(<SitesPage />)
    expect(await screen.findByText(t('l7.sites.load.failed'))).toBeTruthy()
    const marker = document.querySelector('[data-empty-page]')
    expect(marker).toBeTruthy()
    const before = apiGet.mock.calls.filter(([url]) => url.startsWith('/api/workspaces')).length
    fireEvent.click(screen.getByRole('button', { name: t('l7.sites.retry') }))
    await waitFor(() =>
      expect(apiGet.mock.calls.filter(([url]) => url.startsWith('/api/workspaces')).length).toBe(
        before + 1,
      ),
    )
  })

  it('an account with no workspace hears that, not "no sites yet", and gets no false retry', async () => {
    workspacesAnswer = { workspaces: [] }
    render(<SitesPage />)
    expect(await screen.findByText(t('l7.sites.no.workspace'))).toBeTruthy()
    expect(screen.queryByText(t('l7.sites.empty.title'))).toBeNull()
    expect(screen.queryByRole('button', { name: t('l7.sites.retry') })).toBeNull()
    expect(document.querySelector('[data-empty-page]')).toBeTruthy()
  })

  it('an empty site list marks the page empty and still carries the one create action', async () => {
    render(<SitesPage />)
    expect(await screen.findByText(t('l7.sites.empty.title'))).toBeTruthy()
    expect(screen.getByRole('button', { name: t('l7.sites.empty.add') })).toBeTruthy()
    expect(document.querySelector('[data-empty-page]')).toBeTruthy()
  })

  it('a list with sites does not mark the page empty', async () => {
    list.mockImplementation(() =>
      Promise.resolve([
        { id: 's1', title: 'Handbook', publicId: null, pageCount: 1, mode: 'view' },
      ]),
    )
    render(<SitesPage />)
    await screen.findByText('Handbook')
    expect(document.querySelector('[data-empty-page]')).toBeNull()
  })
})

describe('the scatter rule', () => {
  it('globals.css hides the shape field on a page marked empty', () => {
    const css = readFileSync(resolve(__dirname, '../../app/globals.css'), 'utf8')
    expect(css).toMatch(/body:has\(\[data-empty-page\]\)\s+\.shape-field\s*\{\s*display:\s*none/)
  })
})
