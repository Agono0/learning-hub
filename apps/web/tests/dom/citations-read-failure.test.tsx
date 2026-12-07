/**
 * Highlights that failed to read are not a document with no highlights, and not an export that
 * shipped without them (#2854).
 *
 * The panel caught the rejection and set the list to empty. Everything downstream then answered as
 * if the document had no highlights: the passage control fell back to a blank text box, and the
 * export plan counted zero annotations and offered a notes file that would leave every quote
 * behind. Nothing on screen said the read had failed. The guard draws the failure with a retry and
 * keeps the parts that depend on the read out of the panel until it answers.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

import { en as citeEn } from '@learning-hub/core/i18n/catalogs/lanes/l6d-reading-studio'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'
import { CitationsPanel } from '@/components/reading/studio/CitationsPanel'

let failHighlights = false

const source = {
  id: 7,
  kind: 'pdf',
  title: 'On Reading',
  url: null,
  priority: 0,
  position: 0,
  positionWord: null,
  status: 'ready',
  addedAt: '2026-01-01T00:00:00.000Z',
  lastReadAt: null,
}

beforeEach(() => {
  failHighlights = false
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const path = String(input)
      if (path.includes('/highlights')) {
        if (failHighlights) {
          return new Response(JSON.stringify({ error: 'boom' }), {
            status: 500,
            headers: { 'content-type': 'application/json' },
          })
        }
        return new Response(
          JSON.stringify({ highlights: [{ id: 1, text: 'A quoted line', note: null }] }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        )
      }
      return new Response(JSON.stringify({ sources: [source] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }),
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const pickDocument = async () => {
  await waitFor(() => expect(screen.getAllByRole('combobox').length).toBeGreaterThan(1))
  fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: '7' } })
}

describe('CitationsPanel', () => {
  it('says the highlights could not be read instead of offering an export without them', async () => {
    failHighlights = true
    render(<CitationsPanel />)
    await pickDocument()
    await screen.findByTestId('localized-load-failure')
    expect(screen.getByRole('button', { name: s4En['s4.failure.retry'] })).toBeTruthy()
    expect(screen.queryByTestId('export-plan')).toBeNull()
    expect(
      screen.queryByText(new RegExp(citeEn['l6d.cite.exportForeground'].replace('{n}', '0'))),
    ).toBeNull()
  })

  it('draws the passage and the export plan when the read answered', async () => {
    render(<CitationsPanel />)
    await pickDocument()
    await waitFor(() => expect(screen.getByTestId('export-plan')).toBeTruthy())
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
    expect(
      screen.getByText(new RegExp(citeEn['l6d.cite.exportForeground'].replace('{n}', '1'))),
    ).toBeTruthy()
  })
})
