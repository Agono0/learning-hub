/**
 * A copy that did not happen is not drawn as one (18/37 VRT-002, 18/24 CIT-004).
 *
 * The selection bar and the six copy buttons in the words panel wrote to the clipboard with
 * `void navigator.clipboard.writeText(...)` and then set the success notice unconditionally, so a
 * browser that refused the write (no clipboard, no permission, no focus) still told the reader the
 * text was on it. The citation panel in the same studio already awaits the write and carries a
 * failure string (`l6d.cite.copied` / `l6d.cite.copyFailed`); these two now say which of the two
 * happened, and this test clicks the buttons to see which notice lands.
 *
 * The translator is stubbed with the real English lanes so the assertions read the shipped strings,
 * and the clipboard is a stub because jsdom has none: `navigator.clipboard` is what the component
 * reaches for, so a rejected write is the browser refusing, not a mock of the component.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { en as enL6b } from '@learning-hub/core/i18n/catalogs/lanes/l6b-reading-panels'
import { en as enL6d } from '@learning-hub/core/i18n/catalogs/lanes/l6d-reading-studio'

const lang = { current: 'en' as 'en' | 'ar' }
vi.mock('@/components/reading/reading-locale', () => ({
  useReadingTranslator: () => {
    const map: Record<string, string> = { ...enL6b, ...enL6d }
    return {
      locale: lang.current,
      dir: lang.current === 'ar' ? 'rtl' : 'ltr',
      t: (key: string, params?: Record<string, string | number>) =>
        (map[key] ?? key).replace(/\{(\w+)\}/g, (_match, name: string) =>
          String(params?.[name] ?? ''),
        ),
    }
  },
}))

import { WordsPanel } from '../../src/components/reading/studio/WordsPanel'
import { ReaderSelectionBar } from '../../src/components/reading/ReaderSelectionBar'

const GLOSSARY = [
  {
    id: 'g1',
    documentId: 'doc-1',
    term: 'delta',
    definition: 'the land between the branches of a river',
    highlightId: '',
    addedAt: '2026-12-05T00:00:00.000Z',
  },
]

/** jsdom has no clipboard, so the stub is the browser: a rejected write is a refused copy. */
function stubClipboard(writeText: (value: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
}

const noticeText = (attribute: string, kind: 'copied' | 'failed') =>
  document.querySelector(`[${attribute}="${kind}"]`)?.textContent ?? null

beforeEach(() => {
  window.localStorage.clear()
  lang.current = 'en'
})

afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

/**
 * The panel cases click "Copy review pairs", not the vocabulary button: the export branch turns the
 * four export buttons into real downloads, so the button that still copies is the one that proves
 * the copy path. The bar cases are unchanged.
 */
describe('the words panel says whether the copy happened', () => {
  it('reports a refused write instead of a copy that did not happen', async () => {
    window.localStorage.setItem('reading.studio.glossary', JSON.stringify(GLOSSARY))
    const writeText = vi.fn(() => Promise.reject(new Error('NotAllowedError')))
    stubClipboard(writeText)
    render(<WordsPanel docId="doc-1" />)
    fireEvent.click(await screen.findByRole('button', { name: enL6d['l6d.words.review']! }))
    await waitFor(() =>
      expect(noticeText('data-copy-notice', 'failed')).toBe(enL6d['l6d.words.copyFailed']),
    )
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('delta'))
  })

  it('reports the copy when the write lands', async () => {
    window.localStorage.setItem('reading.studio.glossary', JSON.stringify(GLOSSARY))
    const writeText = vi.fn(() => Promise.resolve())
    stubClipboard(writeText)
    render(<WordsPanel docId="doc-1" />)
    fireEvent.click(await screen.findByRole('button', { name: enL6d['l6d.words.review']! }))
    await waitFor(() =>
      expect(noticeText('data-copy-notice', 'copied')).toBe(enL6d['l6d.words.copied']),
    )
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('delta'))
  })

  it('keeps copy wording on the button that copies and export wording on the four that export', async () => {
    window.localStorage.setItem('reading.studio.glossary', JSON.stringify(GLOSSARY))
    stubClipboard(() => Promise.resolve())
    render(<WordsPanel docId="doc-1" />)
    expect(screen.getByRole('button', { name: enL6d['l6d.words.review']! })).toBeTruthy()
    expect(enL6d['l6d.words.review']).toMatch(/^Copy/)
    for (const key of ['l6d.words.glossaryCsv', 'l6d.words.glossaryMd']) {
      expect(screen.getByRole('button', { name: enL6d[key]! })).toBeTruthy()
      expect(enL6d[key]).toMatch(/^Export/)
    }
  })
})

describe('the selection bar says whether the copy happened', () => {
  const TEXT = 'alpha beta gamma'

  const pick = () => {
    vi.spyOn(window, 'getSelection').mockReturnValue({
      isCollapsed: false,
      rangeCount: 1,
      toString: () => 'beta',
    } as unknown as Selection)
    fireEvent(document, new Event('selectionchange'))
  }

  it('reports a refused write instead of a copy that did not happen', async () => {
    const writeText = vi.fn(() => Promise.reject(new Error('NotAllowedError')))
    stubClipboard(writeText)
    render(<ReaderSelectionBar text={TEXT} onHighlight={() => {}} />)
    pick()
    fireEvent.click(await screen.findByRole('button', { name: enL6b['l6b.selection.copy']! }))
    await waitFor(() =>
      expect(noticeText('data-selection-notice', 'failed')).toBe(
        enL6b['l6b.selection.notice.copyFailed'],
      ),
    )
    expect(writeText).toHaveBeenCalledWith('beta')
  })

  it('reports the copy when the write lands', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    stubClipboard(writeText)
    render(<ReaderSelectionBar text={TEXT} onHighlight={() => {}} />)
    pick()
    fireEvent.click(await screen.findByRole('button', { name: enL6b['l6b.selection.copy']! }))
    await waitFor(() =>
      expect(noticeText('data-selection-notice', 'copied')).toBe(
        enL6b['l6b.selection.notice.copied'],
      ),
    )
    expect(writeText).toHaveBeenCalledWith('beta')
  })
})
