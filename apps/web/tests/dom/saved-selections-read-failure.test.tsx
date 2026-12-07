/**
 * Saved selections that failed to read are not "no saved selections" (#2854).
 *
 * `load` caught the rejection and set the list to empty, and the panel then drew its empty
 * sentence: a reader whose saved queries did not load was told they had none. The read now keeps
 * its outcome, so the failure is the load-failure notice with a retry and the empty sentence is
 * reserved for a read that answered with nothing.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

import { en as selectionEn } from '@learning-hub/core/i18n/catalogs/lanes/l11b-saved-selections'
import { en as s4En } from '@learning-hub/core/i18n/catalogs/lanes/s4-s50'
import { SavedSelections } from '@/components/study-session/SavedSelections'

let fail = false

beforeEach(() => {
  fail = false
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      if (fail) {
        return new Response(JSON.stringify({ error: 'boom' }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response(JSON.stringify({ selections: [] }), {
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

describe('SavedSelections', () => {
  it('says the saved selections could not be read instead of saying there are none', async () => {
    fail = true
    render(<SavedSelections applied={null} />)
    await screen.findByTestId('localized-load-failure')
    expect(screen.getByRole('button', { name: s4En['s4.failure.retry'] })).toBeTruthy()
  })

  it('keeps the empty sentence for a read that answered with nothing', async () => {
    const { container } = render(<SavedSelections applied={null} />)
    await waitFor(() =>
      expect(container.querySelector('[data-testid="localized-load-failure"]')).toBeNull(),
    )
    expect(screen.getByText(selectionEn['l11b.selection.none'])).toBeTruthy()
  })
})
