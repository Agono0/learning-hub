/**
 * A form's version history whose read failed is the shared load failure, not a bare Callout.
 *
 * #3953: the house pattern is `<LoadFailure>`, which names what did not load, says whether a retry
 * helps and offers the read that failed. `FormVersions` used to build its own `Callout` out of a
 * finished sentence and offer nothing to press. What this holds: the failure renders the shared
 * component, and its button re-runs the read rather than the component.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { en as s4 } from '@learning-hub/core/i18n/catalogs/lanes/s4-english-leftovers'

const h = vi.hoisted(() => ({ fails: true, reads: 0 }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: async (path: string) => {
      h.reads += 1
      if (h.fails) throw new Error('read failed')
      if (path.endsWith('/versions')) return { versions: [] }
      return { fields: [] }
    },
    apiSend: async () => ({}),
  }
})

import { FormVersions } from '@/components/forms/FormVersions'

beforeEach(() => {
  h.fails = true
  h.reads = 0
})

afterEach(cleanup)

describe('FormVersions on a read that failed', () => {
  it('offers the read again through the shared component', async () => {
    render(<FormVersions formId="f1" ownerId="o1" changed={() => {}} />)
    const retry = await screen.findByRole('button', { name: s4['s4.el.shared.loadFailure.tryAgain'] })
    const before = h.reads
    h.fails = false
    retry.click()
    // The read landed the second time, so the failure line is gone and the read ran again.
    await waitFor(() => expect(screen.queryByRole('button', { name: s4['s4.el.shared.loadFailure.tryAgain'] })).toBeNull())
    expect(h.reads).toBeGreaterThan(before)
  })
})
