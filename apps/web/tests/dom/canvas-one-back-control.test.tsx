/**
 * `/pages/canvas` carried two ways back to the pages list.
 *
 * The route composes two canvases — `PageCanvas` (a page's blocks) and, below the rule,
 * `CanvasWorkspace` (the freeform JSON canvas editor). Each had its own "Back to pages" control:
 * the button in the page canvas's action row, and a link under the **Canvases** heading. On one
 * screen that reads as two different destinations, and the second one, sitting directly under a
 * section heading, looks like it belongs to that section.
 *
 * The page canvas's action row keeps the button. `CanvasWorkspace` now takes `showBack`, and the
 * composite route passes `false` — because on `/canvas`, where `CanvasWorkspace` renders alone,
 * that link is the route's only way back and must stay.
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
vi.mock('@/lib/canvases-api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/canvases-api')>()
  return { ...original, listCanvases: () => Promise.resolve({ canvases: [] }) }
})
vi.mock('@/lib/files-api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/files-api')>()
  return { ...original, listFiles: () => Promise.resolve({ files: [] }) }
})
vi.mock('@/lib/settings-store', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/settings-store')>()
  return {
    ...original,
    useStoredSetting: (key: string) => (key === 'language.locale' ? 'en' : undefined),
  }
})

import Canvases from '../../app/pages/canvas/page'

const t = createAppTranslator('en', 'latn')
const at = (url: string) => window.history.replaceState({}, '', url)

beforeEach(() => {
  pagesRequest.mockReset()
  pagesRequest.mockResolvedValue({ pages: [] })
})
afterEach(() => {
  cleanup()
  at('/')
})

describe('the composed canvas route', () => {
  it('offers exactly one way back to the pages list', async () => {
    at('/pages/canvas?workspaceId=w-1')
    render(<Canvases />)
    await screen.findByTestId('canvas-workspace')
    const backs = screen
      .getAllByRole('link', { name: t.t('vault.canvas.back') })
      .filter((el) => el.getAttribute('href') === '/p')
    expect(backs).toHaveLength(1)
  })
})
