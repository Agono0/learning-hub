/**
 * The designer's empty state was a dead end (frame at 390, both themes).
 *
 * With no workspace id stored it drew a heading, a description and "Pick a workspace first" —
 * and nothing else. The screen asked the reader to choose a workspace and offered no control to
 * choose one with.
 *
 * `/p` is where workspaces are listed, created and remembered (`PageWorkspace` writes
 * `pages-active-workspace`, the key `useActivePagesWorkspace` reads), so the empty state now sends
 * the reader there. The sentence says where to go rather than only what is missing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createAppTranslator } from '@/lib/app-translator'

const pagesRequest = vi.fn()
vi.mock('@/lib/pages-api', () => ({
  pagesRequest: (...args: unknown[]) => pagesRequest(...args),
}))
vi.mock('@/lib/blocks-api', () => ({ fetchPageBlocks: vi.fn() }))
vi.mock('@/lib/settings-store', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/settings-store')>()
  return {
    ...original,
    useStoredSetting: (key: string) => (key === 'language.locale' ? 'en' : undefined),
  }
})

import { PageDesigner } from '../../src/components/pages/designer/PageDesigner'

const t = createAppTranslator('en', 'latn')
const at = (url: string) => window.history.replaceState({}, '', url)

beforeEach(() => {
  pagesRequest.mockReset()
  window.localStorage.clear()
})
afterEach(() => {
  cleanup()
  at('/')
})

describe('the designer with no workspace', () => {
  it('offers a way to choose one instead of stopping at the sentence', () => {
    at('/pages/designer')
    render(<PageDesigner />)
    const link = screen.getByRole('link', { name: t.t('a3.pages.openPagesToChoose') })
    expect(link.getAttribute('href')).toBe('/p')
  })
})
