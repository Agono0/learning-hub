/**
 * The pages screen when the workspace it remembers is gone (PGS-007, `workspaces/scope.ts`).
 *
 * The unit tests cover the decision; this one covers the thing they cannot: that the screen asks
 * for the decision at all. A remembered workspace that is deleted must show the deleted sentence
 * and must not resolve to another workspace, so nothing from `workspaces[0]` is loaded.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const DELETED = '00000000000000000000000002'
const OTHER = '00000000000000000000000001'

const calls: string[] = []
const pagesRequest = vi.fn((path: string) => {
  calls.push(path)
  if (path.startsWith('workspaces'))
    return Promise.resolve({
      workspaces: [
        { id: OTHER, name: 'Other', deletedAt: null },
        { id: DELETED, name: 'Gone', deletedAt: 1_000 },
      ],
    })
  // Nothing else should be asked for: no workspace resolved, so no pages, no tree, no detail.
  return Promise.resolve({})
})

vi.mock('../../src/lib/pages-api', () => ({
  pagesRequest: (...args: unknown[]) => pagesRequest(...(args as [string])),
  searchPages: vi.fn(() => Promise.resolve({ pages: [] })),
  fetchPageAnchors: vi.fn(() => Promise.resolve({})),
}))

import { PageWorkspace } from '../../src/components/pages/PageWorkspace'

beforeEach(() => {
  calls.length = 0
  localStorage.setItem('pages-active-workspace', DELETED)
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  pagesRequest.mockClear()
})

describe('the pages screen with a deleted remembered workspace', () => {
  it('says the workspace was deleted and loads nothing from another one', async () => {
    render(<PageWorkspace />)

    const gone = await screen.findByTestId('workspace-gone')
    expect(gone.textContent).toContain('was deleted')
    // No fallback: the only request is the list it needed to find out, not pages of another space.
    expect(calls.filter((path) => !path.startsWith('workspaces'))).toEqual([])
    expect(calls).not.toContain(`pages?workspaceId=${OTHER}`)
  })
})
