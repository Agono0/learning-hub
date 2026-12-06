/**
 * Applying a verdict to a held file asks first (#2401).
 *
 * The three verdicts were equal-weight ghost buttons with no confirmation, and applying one is the
 * single act on the screen that changes what a file is allowed to be: "clean" releases it and
 * nothing on the page can put it back. Each verdict now asks first, naming the file and the
 * verdict.
 *
 * On main this fails for the right reason: the first press already sent the verdict, so there is no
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
    t: (key: string, params?: Record<string, unknown>) =>
      params && Object.keys(params).length > 0 ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))

import { FileQuarantineStudio } from '../../src/components/FileQuarantineStudio'

const scan = {
  fileId: 'file-1',
  state: 'pending' as const,
  queuedAt: '2026-12-05T00:00:00.000Z',
  transitions: [],
}

beforeEach(() => {
  window.localStorage.clear()
  stub.get.mockReset()
  stub.send.mockReset()
  stub.send.mockResolvedValue({})
  stub.get.mockImplementation((url: string) => {
    if (url.includes('/api/admin/workspaces')) {
      return Promise.resolve({ workspaces: [{ id: 'ws-1', name: 'Workspace', slug: 'workspace' }] })
    }
    return Promise.resolve({ scans: [scan] })
  })
})
afterEach(cleanup)

describe('FileQuarantineStudio verdicts', () => {
  it('sends nothing until the confirm is accepted', async () => {
    render(<FileQuarantineStudio />)

    fireEvent.click(await screen.findByRole('button', { name: 'quarantine.action.clean' }))

    const confirm = await screen.findByRole('button', {
      name: 'quarantine.verdict.confirmAction',
    })
    expect(stub.send).not.toHaveBeenCalled()

    fireEvent.click(confirm)

    await waitFor(() => expect(stub.send).toHaveBeenCalledTimes(1))
    expect(String(stub.send.mock.calls[0][0])).toContain('/api/security/quarantine')
  })
})
