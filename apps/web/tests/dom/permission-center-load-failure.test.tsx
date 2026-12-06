/**
 * A failed permission snapshot is not a dead end (#2415).
 *
 * The error branch already ran on main: `snapshot.isError` is set by the query and the callout
 * replaced the page. What it did not have was a way out. The callout told the reader to reload, and
 * nothing in the screen could issue the read again.
 *
 * On main this fails for the right reason: there is no retry control, so the click target does not
 * exist and `refetch` is never called.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

const refetch = vi.hoisted(() => vi.fn())

vi.mock('@/lib/use-permissions', () => ({
  usePermissionSnapshot: () => ({ isError: true, data: undefined, isLoading: false, refetch }),
  usePermissionPrefs: () => ({
    prefs: { decisions: {}, lastAskedAt: {} },
    decide: vi.fn(),
    claim: vi.fn(),
    reset: vi.fn(),
  }),
  useRequestPermission: () => vi.fn(),
}))
vi.mock('@/lib/permission-copy', () => ({
  usePermissionCopy: () => ({
    t: (key: string) => key,
    title: (id: string) => id,
    status: (_status: string, fallback: string) => fallback,
  }),
}))
vi.mock('@/platform/permissions', () => ({
  currentPlatform: () => 'web',
  sendTestNotification: vi.fn(),
}))

import { PermissionCenter } from '../../src/components/PermissionCenter'

beforeEach(() => refetch.mockReset())
afterEach(cleanup)

describe('PermissionCenter snapshot failure', () => {
  it('says the read failed and offers a retry that issues it again', () => {
    render(<PermissionCenter />)

    expect(screen.getByText('permission.center.loadError.title')).toBeTruthy()
    expect(screen.getByText('permission.center.loadError.body')).toBeTruthy()

    fireEvent.click(screen.getByText('permission.center.loadError.retry'))
    expect(refetch).toHaveBeenCalledTimes(1)
  })
})
