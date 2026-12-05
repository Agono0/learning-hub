/**
 * A failed read is not a form with no fields (FFM-002).
 *
 * The editor draws its empty state from `fields.length === 0`, and a read that
 * threw leaves the same empty array. So the owner saw "No fields yet. Add one
 * below." over a form that may have twenty fields, with the failure sentence
 * above it saying nothing about what was safe to do. The empty state now needs a
 * read that landed, and a failure offers the read again.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'

const h = vi.hoisted(() => ({ fails: true }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: async () => {
      if (h.fails) throw new Error('read failed')
      return { fields: [] }
    },
    apiSend: async () => ({}),
  }
})

import { FormFieldsEditor } from '@/components/forms/FormFieldsEditor'

beforeEach(() => {
  h.fails = true
})

afterEach(cleanup)

describe('FormFieldsEditor on a read that failed', () => {
  it('does not claim the form has no fields', async () => {
    render(<FormFieldsEditor formId="f1" properties={[]} changed={() => {}} />)
    await waitFor(() => expect(screen.queryByText(/No fields yet/)).toBeNull())
  })

  it('offers the read again', async () => {
    render(<FormFieldsEditor formId="f1" properties={[]} changed={() => {}} />)
    const retry = await screen.findByRole('button', { name: /Try again/ })
    h.fails = false
    retry.click()
    // The read landed the second time, so the empty state is now the truth.
    await waitFor(() => expect(screen.getByText(/No fields yet/)).toBeTruthy())
  })
})
