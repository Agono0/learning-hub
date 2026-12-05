/**
 * The four export buttons write a file (18/24 CIT rule 5, 18/23 rule 5, 18/39 rule 3).
 *
 * `exportVocabCsv`, `exportWordNotes`, `glossaryCsv` and `glossaryMarkdown` all build the text, but
 * the panel put it on the clipboard and told the reader it had exported: no file, no filename, no
 * download. Each button now hands that text to a Blob and a download anchor, and a browser that
 * cannot start the download says so instead of producing nothing quietly.
 *
 * jsdom has no `URL.createObjectURL`, so the stub is the browser here: it records the blob the
 * component built, and `HTMLAnchorElement.prototype.click` is captured so the filename and the type
 * can be read off the anchor the component would have clicked.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { en as enL6d } from '@learning-hub/core/i18n/catalogs/lanes/l6d-reading-studio'

const lang = { current: 'en' as 'en' | 'ar' }
vi.mock('@/components/reading/reading-locale', () => ({
  useReadingTranslator: () => {
    const map: Record<string, string> = { ...enL6d }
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

const VOCAB = [
  {
    id: 'v1',
    word: 'delta',
    folded: 'delta',
    language: 'en',
    context: 'The delta was wide.',
    docId: 'doc-1',
    addedAt: 1,
  },
]

const GLOSSARY = [
  {
    id: 'g1',
    documentId: 'doc-1',
    term: 'delta',
    definition: 'the land between the branches of a river',
    highlightId: 'h1',
    addedAt: '2026-12-05T00:00:00.000Z',
  },
]

const NOTES = [{ id: 'n1', word: 'delta', start: 4, end: 9, note: 'the mouth of a river' }]

/** The anchor the component asked for, so the filename and the href can be read back. */
const clicked: HTMLAnchorElement[] = []

function stubBrowser(createObjectURL: (blob: Blob) => string) {
  Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() })
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    clicked.push(this)
  })
}

const notice = (kind: 'exported' | 'failed') =>
  document.querySelector(`[data-export-notice="${kind}"]`)?.textContent ?? null

beforeEach(() => {
  window.localStorage.clear()
  lang.current = 'en'
  clicked.length = 0
})

afterEach(() => {
  cleanup()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('the words panel exports a file', () => {
  it('downloads the vocabulary as CSV with a name and a UTF-8 type', async () => {
    window.localStorage.setItem('reading.studio.vocab', JSON.stringify(VOCAB))
    const blobs: Blob[] = []
    stubBrowser((blob) => {
      blobs.push(blob)
      return 'blob:vocab'
    })
    render(<WordsPanel docId="doc-1" />)
    fireEvent.click(await screen.findByRole('button', { name: enL6d['l6d.words.exportCsv']! }))
    await waitFor(() => expect(clicked.length).toBe(1))
    expect(clicked[0]!.download).toBe('reading-vocab.csv')
    expect(clicked[0]!.href).toBe('blob:vocab')
    expect(blobs[0]!.type).toBe('text/csv;charset=utf-8')
    expect(await blobs[0]!.text()).toContain('delta')
    await waitFor(() =>
      expect(notice('exported')).toBe(
        enL6d['l6d.words.exported']!.replace('{name}', 'reading-vocab.csv'),
      ),
    )
  })

  it('downloads the glossary as Markdown', async () => {
    window.localStorage.setItem('reading.studio.glossary', JSON.stringify(GLOSSARY))
    const blobs: Blob[] = []
    stubBrowser((blob) => {
      blobs.push(blob)
      return 'blob:glossary'
    })
    render(<WordsPanel docId="doc-1" />)
    fireEvent.click(await screen.findByRole('button', { name: enL6d['l6d.words.glossaryMd']! }))
    await waitFor(() => expect(clicked.length).toBe(1))
    expect(clicked[0]!.download).toBe('reading-glossary.md')
    expect(blobs[0]!.type).toBe('text/markdown;charset=utf-8')
    expect(await blobs[0]!.text()).toContain('delta')
  })

  it('downloads the word notes as Markdown', async () => {
    window.localStorage.setItem('reading.studio.word-notes', JSON.stringify(NOTES))
    stubBrowser(() => 'blob:notes')
    render(<WordsPanel docId="doc-1" />)
    fireEvent.click(await screen.findByRole('button', { name: enL6d['l6d.words.exportNotes']! }))
    await waitFor(() => expect(clicked.length).toBe(1))
    expect(clicked[0]!.download).toBe('reading-word-notes.md')
  })

  it('says the export failed when the browser cannot start the download', async () => {
    window.localStorage.setItem('reading.studio.vocab', JSON.stringify(VOCAB))
    stubBrowser(() => {
      throw new Error('createObjectURL is not available')
    })
    render(<WordsPanel docId="doc-1" />)
    fireEvent.click(await screen.findByRole('button', { name: enL6d['l6d.words.exportCsv']! }))
    await waitFor(() => expect(notice('failed')).toBe(enL6d['l6d.words.exportFailed']))
    expect(clicked.length).toBe(0)
  })
})
