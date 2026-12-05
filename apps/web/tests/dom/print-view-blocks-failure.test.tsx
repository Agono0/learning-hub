/**
 * A print view must not print a page whose body it could not read.
 *
 * `/pages/print` reads each page's blocks with `fetchPageBlocks`, and a rejection used to be
 * swallowed into an empty block list (`.catch(() => [])`). The page then printed its title over
 * nothing: a document that looks complete and is missing its contents, which is the one failure a
 * print surface must never hide. A page that genuinely has no blocks still prints its planned
 * Markdown sheet, so the two cases have to be told apart rather than merged.
 *
 * The first test fails on main: the rejection becomes an empty list, the sheet renders and the
 * print button is enabled. The second test is the guard that the fix did not turn "no blocks" into
 * "cannot print".
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

const stub = vi.hoisted(() => ({ pagesRequest: vi.fn(), fetchPageBlocks: vi.fn() }))

vi.mock('@/lib/pages-api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/pages-api')>()
  return { ...original, pagesRequest: stub.pagesRequest }
})
vi.mock('@/lib/blocks-api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/blocks-api')>()
  return { ...original, fetchPageBlocks: stub.fetchPageBlocks }
})
vi.mock('@/lib/use-active-pages-workspace', () => ({
  PAGES_WORKSPACE_KEY: 'pages-active-workspace',
  useActivePagesWorkspace: () => ({ workspaceId: 'ws-1', setWorkspaceId: () => {} }),
}))
vi.mock('@/lib/settings-store', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/settings-store')>()
  return {
    ...original,
    useStoredSetting: (key: string) =>
      key === 'language.locale'
        ? 'en'
        : key === 'language.numerals'
          ? 'latn'
          : key === 'language.calendar'
            ? 'gregory'
            : undefined,
  }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))

import { PrintView } from '../../src/components/pages/PrintView'

const chapter = { id: 'p1', parentId: null, title: 'Chapter three', deletedAt: null }

const printButton = () => screen.getByRole('button', { name: 'vault.print.button' })

beforeEach(() => {
  stub.pagesRequest.mockReset()
  stub.fetchPageBlocks.mockReset()
  window.history.replaceState({}, '', '/pages/print?pageId=p1&workspaceId=ws-1')
  stub.pagesRequest.mockImplementation((path: string) =>
    path === 'pages'
      ? Promise.resolve({ pages: [chapter] })
      : Promise.resolve({
          page: { title: 'Chapter three', footer: null, headerDate: null },
          markdown: 'Body of the chapter.',
        }),
  )
})
afterEach(cleanup)

describe('/pages/print when a page body cannot be read', () => {
  it('prints nothing and says which page failed', async () => {
    stub.fetchPageBlocks.mockRejectedValue(new Error('blocks unavailable'))
    render(<PrintView />)

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('the blocks of Chapter three')
    // No sheet: the body never reaches the paper, and the only route to the paper stays closed.
    expect(screen.queryByText('Body of the chapter.')).toBeNull()
    expect(printButton().hasAttribute('disabled')).toBe(true)
  })

  it('still prints a page that has no blocks at all', async () => {
    stub.fetchPageBlocks.mockResolvedValue([])
    render(<PrintView />)

    await waitFor(() => expect(printButton().hasAttribute('disabled')).toBe(false))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByText('Body of the chapter.')).toBeTruthy()
  })
})
