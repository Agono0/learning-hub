/**
 * A learner's reports that failed to read are not "nothing has been decided yet" (#2854).
 *
 * `loadOutcomes` caught the rejection and set the list to empty, and the panel drew its empty
 * state: a learner whose reports did not load was told the owner had decided nothing about any of
 * them. The read keeps its outcome now, so a failure is the load-failure notice with a retry and
 * the empty sentence is reserved for a read that answered with nothing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'

import { ReportWrongAnswer } from '@/components/course-authoring/ReportWrongAnswer'

/** The panel's own copy, not a catalog string: it keeps its words in a local bundle. */
const NONE = 'No report of yours has been decided yet.'

let fail = false
let reads = 0

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

beforeEach(() => {
  fail = false
  reads = 0
  window.localStorage.setItem('pages-active-workspace', 'ws-1')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') return json({ ok: true })
      reads += 1
      if (fail) return json({ error: 'boom' }, 500)
      return json({ outcomes: [] })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  window.localStorage.clear()
})

describe('ReportWrongAnswer outcomes', () => {
  it('says the reports could not be read instead of saying none were decided', async () => {
    fail = true
    render(<ReportWrongAnswer />)
    await screen.findByTestId('localized-load-failure')
    expect(screen.queryByText(NONE)).toBeNull()
    expect(screen.getByRole('button', { name: s4En['s4.failure.retry']! })).toBeTruthy()
  })

  it('keeps the empty sentence for a read that answered with nothing', async () => {
    render(<ReportWrongAnswer />)
    expect(await screen.findByText(NONE)).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })

  it('reads the outcomes again when the retry is pressed', async () => {
    fail = true
    render(<ReportWrongAnswer />)
    await screen.findByTestId('localized-load-failure')
    fail = false
    fireEvent.click(screen.getByRole('button', { name: s4En['s4.failure.retry']! }))
    expect(await screen.findByText(NONE)).toBeTruthy()
    expect(reads).toBeGreaterThan(1)
  })
})
