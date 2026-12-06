/**
 * Deleting a term asks first (#2430).
 *
 * The delete button called the route straight from the row: one press dropped the term and every
 * link that pointed at it, with no confirm and no undo on the server. It now goes through the app's
 * own confirm, the same one the sound pack screen uses, before anything is sent.
 *
 * On main this fails for the right reason: the first press already sent the delete, so there is no
 * confirm control to press and `apiSend` has been called before it.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string) => key,
  }),
}))

import { TermsGlossary } from '../../src/components/TermsGlossary'

const term = {
  id: 'term-1',
  term: 'Photosynthesis',
  definition: 'How plants turn light into sugar.',
  documentId: null,
  courseId: null,
  tags: [],
  links: [],
  updatedAt: '2026-12-01T00:00:00.000Z',
}

beforeEach(() => {
  window.localStorage.clear()
  stub.get.mockReset()
  stub.send.mockReset()
  stub.send.mockResolvedValue({})
  stub.get.mockImplementation((url: string) => {
    if (url === '/api/workspaces') return Promise.resolve({ workspaces: [{ id: 'ws-1' }] })
    return Promise.resolve({
      terms: [term],
      counts: { byCourse: {}, byTag: {}, byDocument: {} },
      filtered: false,
    })
  })
})
afterEach(cleanup)

describe('TermsGlossary delete', () => {
  it('sends nothing until the confirm is accepted', async () => {
    render(<TermsGlossary />)

    fireEvent.click(await screen.findByRole('button', { name: 'terms.delete' }))

    const confirm = await screen.findByRole('button', { name: 'terms.delete.confirmAction' })
    expect(stub.send).not.toHaveBeenCalled()

    fireEvent.click(confirm)

    await waitFor(() => expect(stub.send).toHaveBeenCalledTimes(1))
    expect(String(stub.send.mock.calls[0][0])).toContain('/api/terms')
  })
})
