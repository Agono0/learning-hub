/**
 * A page whose blocks read failed is not exported as a page with no blocks (#3128).
 *
 * `fetchPageBlocks` rejects, and the print view used to turn that into `[]`. The print sheet names the
 * pages it could not read (the fix on `fix/consolidated-night-batch`), but the export builds its file
 * from the same array: the JSON left the app with a title and an empty body, and nothing in the file
 * or the app could tell it from a page that really has no blocks. The export now refuses and says why,
 * because there is no reader for a marker inside the file: `PAGE_EXPORT_VERSION` is read by tests only.
 *
 * The second case keeps the refusal honest from the other side: a page whose blocks read came back
 * empty really has no blocks, and that page still exports.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const request = vi.hoisted(() => vi.fn())
const fetchBlocks = vi.hoisted(() => vi.fn())

vi.mock('@/lib/pages-api', () => ({ pagesRequest: request }))
vi.mock('@/lib/blocks-api', () => ({ fetchPageBlocks: fetchBlocks }))
vi.mock('@/lib/settings-store', () => ({
  useStoredSetting: (id: string) => (id === 'language.locale' ? 'en' : 'latn'),
}))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))
vi.mock('@/lib/use-active-pages-workspace', () => ({
  useActivePagesWorkspace: () => ({ workspaceId: 'ws-1', setWorkspaceId: vi.fn() }),
}))
vi.mock('@/components/pages/pages-lane-catalogs', () => ({}))
vi.mock('@/components/pages/PrintSheets', () => ({
  PrintSheets: () => null,
  loadedFromStored: (id: string) => ({ id, title: 'Root' }),
}))

import { PrintView } from '../../src/components/pages/PrintView'

const createObjectURL = vi.fn(() => 'blob:page')

beforeEach(() => {
  window.history.replaceState({}, '', '/pages/print?pageId=p1')
  window.URL.createObjectURL = createObjectURL
  request.mockReset()
  fetchBlocks.mockReset()
  createObjectURL.mockClear()
  request.mockImplementation(async (url: string) => {
    if (url === 'pages') return { pages: [{ id: 'p1', title: 'Root', deletedAt: null }] }
    return { id: 'p1', title: 'Root' }
  })
})
afterEach(cleanup)

async function clickExport() {
  const label = await screen.findByText('pageCanvas.action.export')
  const button = label.closest('button')!
  await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false))
  fireEvent.click(button)
}

describe('the print view export', () => {
  it('refuses a page whose blocks read failed instead of writing a bodyless file', async () => {
    fetchBlocks.mockRejectedValue(new Error('503'))

    render(<PrintView />)
    await clickExport()

    expect(await screen.findByText('vault.print.exportUnavailable')).toBeTruthy()
    expect(createObjectURL).not.toHaveBeenCalled()
  })

  it('exports a page whose blocks read came back empty, because that page really has none', async () => {
    fetchBlocks.mockResolvedValue([])

    render(<PrintView />)
    await clickExport()

    await waitFor(() => expect(createObjectURL).toHaveBeenCalledTimes(1))
    expect(screen.queryByText('vault.print.exportUnavailable')).toBeNull()
  })
})
