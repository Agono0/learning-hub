/**
 * `pages/print` prints its own failure, and prints blank when there is nothing to print.
 *
 * Two defects, both confirmed by a frame rather than by reading code:
 *
 * 1. the failure alert sits inside the printable area, so "Couldn't load the page" comes out on
 *    paper — the one consequence in this audit that leaves the screen;
 * 2. unseeded, the route renders the controls, then a blank sheet with no message, so a reader
 *    cannot tell an empty print from a print that failed to load.
 *
 * What this holds: the alerts carry `print:hidden`, and an unseeded sheet says no page is selected.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createAppTranslator } from '@/lib/app-translator'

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

import { PrintView } from '@/components/pages/PrintView'

const t = createAppTranslator('en', 'latn')
const at = (url: string) => window.history.replaceState({}, '', url)

beforeEach(() => {
  pagesRequest.mockReset()
  fetchPageBlocks.mockReset()
})
afterEach(() => {
  cleanup()
  at('/')
})

describe('the print sheet', () => {
  it('says there is nothing to print instead of printing a blank sheet', async () => {
    at('/pages/print?workspaceId=w-1')
    pagesRequest.mockResolvedValue({ pages: [] })
    fetchPageBlocks.mockResolvedValue({ blocks: [] })
    render(<PrintView />)
    expect(await screen.findByText(t.t('a3.pages.printNothing'))).toBeTruthy()
  })

  it('keeps its failure off the paper', async () => {
    at('/pages/print?workspaceId=w-1')
    pagesRequest.mockRejectedValue(new Error('Request failed (500)'))
    render(<PrintView />)
    const alert = await screen.findByRole('alert')
    // The notice is the house <LoadFailure>, whose own class list belongs to the component, so the
    // paper check walks up to the wrapper that keeps it off the sheet.
    let node: HTMLElement | null = alert
    let hidden = false
    while (node) {
      if (node.className.includes('print:hidden')) {
        hidden = true
        break
      }
      node = node.parentElement
    }
    expect(hidden).toBe(true)
  })
})
