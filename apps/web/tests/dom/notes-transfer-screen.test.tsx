/**
 * The notes transfer screen, driven as a screen (spec 15: XAR-002, IPT-001, IPT-004).
 *
 * Why this test drives the panel and not the handler: the six endpoints behind this
 * screen already had handler tests, and every one of them passed while no screen called
 * them. A test that posts to `/api/notes/import` proves the endpoint works; it does not
 * prove a learner can reach it. So this one renders the screen, picks a file through its
 * input, clicks the buttons a person would click, and checks the four states a person
 * needs to see: the report before anything is written, the in-flight import, the result,
 * and the undo - including what the undo kept.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { DryRunReport } from '@learning-hub/core/import'
import {
  NotesTransferPanel,
  type ImportOutcome,
  type NotesTransferApi,
  type TransferJobRow,
  type UndoOutcome,
} from '@/components/notes/NotesTransferPanel'

afterEach(() => {
  cleanup()
})

const REPORT: DryRunReport = {
  source: 'csv',
  fingerprint: 'fp-1',
  createdAt: '2026-12-03T00:00:00.000Z',
  counts: {
    pages: 0,
    properties: 2,
    links: 0,
    unresolvedLinks: 0,
    attachments: 0,
    brokenEmbeds: 0,
    csvRows: 3,
    csvSkippedRows: 0,
    skippedFiles: 0,
  },
  totals: { files: 1, inputBytes: 42, attachmentBytes: 0 },
  unrepresentable: [],
  issues: [],
  warnings: [],
}

const OUTCOME: ImportOutcome = { created: 3, updated: 0, skipped: 0, copied: 0 }
const UNDO: UndoOutcome = { removed: 2, kept: ['Alpha'] }

function fakeApi(over: Partial<NotesTransferApi> = {}): NotesTransferApi {
  return {
    preview: vi.fn(async () => ({ jobId: 41, report: REPORT })),
    confirm: vi.fn(async () => OUTCOME),
    undo: vi.fn(async () => UNDO),
    jobs: vi.fn(async () => [] as TransferJobRow[]),
    exportNotes: vi.fn(async () => 'notes.csv'),
    ...over,
  }
}

function pickCsv() {
  const input = screen.getByLabelText('Choose a CSV')
  fireEvent.change(input, {
    target: { files: [new File(['title,content\nAlpha,one'], 'notes.csv', { type: 'text/csv' })] },
  })
}

describe('notes transfer screen', () => {
  it('offers all three export formats and reaches the notes endpoints, not a dead route', async () => {
    const api = fakeApi()
    render(<NotesTransferPanel api={api} />)

    expect(screen.getByText('Archive (restorable)')).toBeTruthy()
    expect(screen.getByText('Markdown folder')).toBeTruthy()
    fireEvent.click(screen.getByText('CSV table'))

    await waitFor(() => expect(api.exportNotes).toHaveBeenCalledWith('csv'))
  })

  it('shows what the file would do before writing anything, and sends the report fingerprint back', async () => {
    const api = fakeApi()
    render(<NotesTransferPanel api={api} />)

    pickCsv()

    expect(await screen.findByText('What this import would do')).toBeTruthy()
    expect(screen.getByText(/3 notes, 2 properties, 0 links/)).toBeTruthy()
    expect(api.confirm).not.toHaveBeenCalled()

    fireEvent.click(screen.getByText('Import these notes'))

    await waitFor(() => expect(api.confirm).toHaveBeenCalledWith(41, 'fp-1', 'skip'))
  })

  it('says it is importing, then reports what it imported, then undoes it and says what it kept', async () => {
    let finishImport: (value: ImportOutcome) => void = () => {}
    const api = fakeApi({
      confirm: vi.fn(
        () =>
          new Promise<ImportOutcome>((resolve) => {
            finishImport = resolve
          }),
      ),
      jobs: vi.fn(async () => [
        {
          id: 41,
          source: 'csv',
          status: 'completed',
          fileName: 'notes.csv',
          createdAt: '2026-12-03T00:00:00.000Z',
        },
      ]),
    })
    render(<NotesTransferPanel api={api} />)

    pickCsv()
    await screen.findByText('What this import would do')
    fireEvent.click(screen.getByText('Import these notes'))

    expect(await screen.findByText('Importing…')).toBeTruthy()

    finishImport(OUTCOME)

    expect(await screen.findByText(/Imported 3 new, 0 replaced, 0 skipped/)).toBeTruthy()

    fireEvent.click(screen.getByText('Undo this import'))

    await waitFor(() => expect(api.undo).toHaveBeenCalledWith(41))
    expect(await screen.findByText(/Removed 2 notes this import created/)).toBeTruthy()
    expect(screen.getByText(/kept because you edited them after the import: Alpha/)).toBeTruthy()
  })

  it('reports a failed import with the reason and says nothing was half-written', async () => {
    const api = fakeApi({
      confirm: vi.fn(async () => {
        throw new Error('the file changed after the report was shown')
      }),
    })
    render(<NotesTransferPanel api={api} />)

    pickCsv()
    await screen.findByText('What this import would do')
    fireEvent.click(screen.getByText('Import these notes'))

    expect(
      await screen.findByText(
        /The import did not finish: the file changed after the report was shown/,
      ),
    ).toBeTruthy()
    expect(screen.getByText(/Nothing was half-written/)).toBeTruthy()
  })

  it('reports a file that cannot be read at all, rather than leaving the screen blank', async () => {
    const api = fakeApi({
      preview: vi.fn(async () => {
        throw new Error('the archive is not valid base64')
      }),
    })
    render(<NotesTransferPanel api={api} />)

    pickCsv()

    expect(
      await screen.findByText(/The import did not finish: the archive is not valid base64/),
    ).toBeTruthy()
  })
})
