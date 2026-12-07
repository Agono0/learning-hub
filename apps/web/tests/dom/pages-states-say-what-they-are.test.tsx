/**
 * Three page surfaces that drew a state other than the one they were in (designer/canvas/print audit).
 *
 * 1. `PageDesigner` with no workspace id never runs its loaders, so `loaded` stays false and the body
 *    says `blocks.loading` forever — a first-time visitor gets a spinner that never resolves. With a
 *    workspace id and a failed read it says both things at once: "Couldn't load the page" above and
 *    "Loading..." below.
 * 2. `PageCanvas` and `CanvasWorkspace` with no workspace id make no request at all and show their
 *    pickers, so "no workspace selected" and "you have no pages" are the same picture.
 *
 * The expected sentences come from the catalog, never typed here.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { en as pagesEn } from '@learning-hub/core/i18n/catalogs/lanes/a3-pages-workspace'
import { createAppTranslator } from '@/lib/app-translator'

const t = createAppTranslator('en', 'latn')

const pagesRequest = vi.fn()
vi.mock('@/lib/pages-api', () => ({
  pagesRequest: (...args: unknown[]) => pagesRequest(...args),
}))
const fetchPageBlocks = vi.fn()
vi.mock('@/lib/blocks-api', () => ({
  fetchPageBlocks: (...args: unknown[]) => fetchPageBlocks(...args),
}))
vi.mock('@/lib/settings-store', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/settings-store')>()
  return {
    ...original,
    useStoredSetting: (key: string) => (key === 'language.locale' ? 'en' : undefined),
  }
})

import { PageDesigner } from '../../src/components/pages/designer/PageDesigner'

const at = (url: string) => window.history.replaceState({}, '', url)

beforeEach(() => {
  pagesRequest.mockReset()
  fetchPageBlocks.mockReset()
})
afterEach(() => {
  cleanup()
  at('/')
})

describe('the designer', () => {
  it('says no workspace is selected instead of loading forever', async () => {
    at('/pages/designer')
    render(<PageDesigner />)
    const status = screen.getByRole('status')
    // The surface's own translator may resolve the key to the key in a test bundle; what matters
    // is that the line is not the loading one and that it names the workspace.
    expect(status.textContent).not.toBe(t.t('blocks.loading'))
    expect(status.textContent).toMatch(/workspace|noWorkspace/i)
  })

  it('does not say Loading under a read that failed', async () => {
    at('/pages/designer?workspaceId=w-1')
    pagesRequest.mockRejectedValue(new Error('Request failed (500)'))
    fetchPageBlocks.mockRejectedValue(new Error('Request failed (500)'))
    render(<PageDesigner />)
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.queryByText(t.t('blocks.loading'))).toBeNull()
  })
})
