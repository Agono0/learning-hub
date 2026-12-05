/**
 * A failed workspace read is not "no workspace" (#2897).
 *
 * `activeWorkspaceId` rejects when `GET /api/workspaces` fails, and the section used to fold that
 * rejection into the same `null` an account with no workspace produces. A person whose read failed
 * was told "Open a page first" - which cannot fix a failed request, and is false when they already
 * have pages open - with no way to ask again. The failed read now has its own sentence and a retry,
 * and `null` is reserved for an account that really has no workspace.
 *
 * On main the first test fails for the right reason: the rejection renders `link-index-no-workspace`.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

const request = vi.hoisted(() => vi.fn())

vi.mock('@/lib/pages-api', () => ({ pagesRequest: request }))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))
vi.mock('@/components/pages/pages-lane-catalogs', () => ({}))
vi.mock('@/components/pages/LinkIndexPanel', () => ({
  LinkIndexPanel: ({ workspaceId }: { workspaceId: string }) => (
    <div data-testid="link-index-panel">{workspaceId}</div>
  ),
}))

import { LinkIndexDiagnosticsSection } from '../../src/components/pages/LinkIndexDiagnosticsSection'

beforeEach(() => {
  window.localStorage.clear()
  request.mockReset()
})
afterEach(cleanup)

describe('LinkIndexDiagnosticsSection workspace read', () => {
  it('shows the failure and a retry, not the no-workspace instruction, when the read rejects', async () => {
    request.mockRejectedValue(new Error('503'))

    render(<LinkIndexDiagnosticsSection />)

    expect(await screen.findByText('diagnostics.load-failed')).toBeTruthy()
    expect(screen.queryByTestId('link-index-no-workspace')).toBeNull()
    expect(screen.getByTestId('link-index-retry')).toBeTruthy()
  })

  it('reads the workspace again on retry and paints the panel', async () => {
    request.mockRejectedValueOnce(new Error('503'))
    request.mockResolvedValueOnce({ workspaces: [{ id: 'ws-first' }] })

    render(<LinkIndexDiagnosticsSection />)

    fireEvent.click(await screen.findByTestId('link-index-retry'))

    const panel = await screen.findByTestId('link-index-panel')
    expect(panel.textContent).toBe('ws-first')
    expect(screen.queryByText('diagnostics.load-failed')).toBeNull()
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('keeps the no-workspace instruction for an account that has no workspace', async () => {
    request.mockResolvedValue({ workspaces: [] })

    render(<LinkIndexDiagnosticsSection />)

    expect(await screen.findByTestId('link-index-no-workspace')).toBeTruthy()
    expect(screen.queryByText('diagnostics.load-failed')).toBeNull()
    expect(screen.queryByTestId('link-index-retry')).toBeNull()
  })

  it('uses the remembered workspace without reading the list', async () => {
    window.localStorage.setItem('pages-active-workspace', 'ws-remembered')

    render(<LinkIndexDiagnosticsSection />)

    const panel = await screen.findByTestId('link-index-panel')
    expect(panel.textContent).toBe('ws-remembered')
    expect(request).not.toHaveBeenCalled()
  })
})
