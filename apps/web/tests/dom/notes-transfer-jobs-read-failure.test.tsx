/**
 * A jobs list that failed to read is not "you have not imported any notes yet" (#2854).
 *
 * `loadJobs` caught the rejection and set the list to empty, and the section drew its empty state:
 * a reader whose import history did not load was told they had never imported anything. The list
 * keeps its outcome now, so the failure is the load-failure notice with a retry and the empty state
 * is reserved for a read that answered with nothing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { CATALOGS, registerCatalog } from '@learning-hub/core/i18n'
import { LANE_FILES } from '@learning-hub/core/i18n/catalogs/lanes/files'
import { en as notesEn } from '@learning-hub/core/i18n/catalogs/lanes/a28-notes-transfer'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'

import {
  NotesTransferPanel,
  type NotesTransferApi,
  type TransferJobRow,
} from '@/components/notes/NotesTransferPanel'

const LANES = Object.values(LANE_FILES)
const EN: Record<string, string> = Object.assign({}, ...LANES.map((l) => l.en))

let fail = false
let reads = 0

const row = {
  id: 41,
  fileName: 'quarterly-review.md',
  source: 'markdown',
  status: 'completed',
  rolledBackAt: null,
} as unknown as TransferJobRow

const api: NotesTransferApi = {
  preview: async () => ({ jobId: 1, report: {} as never }),
  confirm: async () => ({ created: 0, updated: 0, skipped: 0, copied: 0 }),
  undo: async () => ({ removed: 0, kept: [] }),
  jobs: async () => {
    reads += 1
    if (fail) throw new Error('offline')
    return [row]
  },
  exportNotes: async () => null,
}

beforeEach(() => {
  fail = false
  reads = 0
  registerCatalog('en', { ...CATALOGS.en, ...EN })
  document.documentElement.lang = 'en'
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
})

afterEach(() => {
  cleanup()
  document.documentElement.lang = ''
  window.localStorage.clear()
})

describe('NotesTransferPanel jobs list', () => {
  it('says the import history could not be read instead of saying there is none', async () => {
    fail = true
    render(<NotesTransferPanel api={api} />)
    await screen.findByTestId('localized-load-failure')
    expect(screen.queryByText(notesEn['notes.transfer.jobs.empty']!)).toBeNull()
    expect(screen.getByRole('button', { name: s4En['s4.failure.retry']! })).toBeTruthy()
  })

  it('keeps the empty state for a read that answered with nothing', async () => {
    const emptyApi: NotesTransferApi = { ...api, jobs: async () => [] }
    render(<NotesTransferPanel api={emptyApi} />)
    expect(await screen.findByText(notesEn['notes.transfer.jobs.empty']!)).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('reads the list again when the retry is pressed', async () => {
    fail = true
    render(<NotesTransferPanel api={api} />)
    await screen.findByTestId('localized-load-failure')
    fail = false
    fireEvent.click(screen.getByRole('button', { name: s4En['s4.failure.retry']! }))
    expect(await screen.findByText(/quarterly-review\.md/)).toBeTruthy()
    expect(reads).toBeGreaterThan(1)
  })
})
