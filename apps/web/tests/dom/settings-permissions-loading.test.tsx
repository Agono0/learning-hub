/**
 * The permissions summary must not claim the device is unavailable before it has asked.
 *
 * `detectPermissions` resolves in milliseconds on a normal device, but the first paint happens
 * first, and on a slow one the panel used to say "Permission status unavailable on this device"
 * while the probe was still running - a false statement about the device. The in-flight state now
 * says it is checking; the unavailable line is reserved for a snapshot that actually rejected.
 */
import React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const h = vi.hoisted(() => ({ snapshot: {} as Record<string, unknown> }))

vi.mock('@/lib/use-permissions', () => ({ usePermissionSnapshot: () => h.snapshot }))
vi.mock('@/lib/use-app-translator', async () => {
  const cat = await import('@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings')
  return {
    useAppTranslator: () => ({
      t: (key: string) => (cat.en as Record<string, string>)[key] ?? key,
    }),
  }
})

import { PermissionSummaryLine } from '@/components/settings/PermissionSummaryLine'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'

// The catalog owns this sentence; the test reads it rather than typing it again.
const CHECKING = en['settings.permissions.checking']
const UNAVAILABLE = 'Permission status unavailable on this device'

describe('PermissionSummaryLine', () => {
  it('says it is checking while the snapshot is in flight, and never claims unavailability', () => {
    h.snapshot = { data: undefined, isError: false, isPending: true }
    render(<PermissionSummaryLine />)
    expect(screen.getByText(CHECKING)).toBeTruthy()
    expect(screen.queryByText(new RegExp(UNAVAILABLE))).toBeNull()
  })

  it('says the status is unavailable only when the snapshot rejected', () => {
    h.snapshot = { data: undefined, isError: true, error: new Error('probe failed') }
    render(<PermissionSummaryLine />)
    expect(screen.getByText(new RegExp(UNAVAILABLE))).toBeTruthy()
    expect(screen.queryByText(CHECKING)).toBeNull()
  })

  it('renders the readiness line once the snapshot answers', () => {
    h.snapshot = {
      data: {
        notifications: 'granted',
        push: 'granted',
        exact_alarms: 'unsupported',
        battery_optimization: 'unsupported',
      },
      isError: false,
    }
    render(<PermissionSummaryLine />)
    expect(screen.getByText(/granted/)).toBeTruthy()
    expect(screen.queryByText(CHECKING)).toBeNull()
    expect(screen.queryByText(new RegExp(UNAVAILABLE))).toBeNull()
  })
})
