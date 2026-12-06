'use client'

/**
 * The chosen way of seeing Today.
 *
 * It lives in the settings registry as `dashboard.system` (scope account). The write goes through
 * `writeStoredSetting`, which stores it on this device and queues it for `/api/settings/sync`, so
 * the choice follows the member's account to their other devices. `choose` reports whether the
 * write was kept, so the chooser can say so when it was not (an unknown id, or storage is blocked).
 */
import { useCallback } from 'react'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { DEFAULT_SYSTEM_ID, isSystemId, systemById } from './registry'
import type { DashboardSystem } from './types'

export function useDashboardSystem(): {
  system: DashboardSystem
  choose: (id: string) => boolean
} {
  const stored = useStoredSetting<string>('dashboard.system')
  const id = isSystemId(stored) ? stored : DEFAULT_SYSTEM_ID
  const choose = useCallback((next: string): boolean => {
    if (!isSystemId(next)) return false
    return writeStoredSetting('dashboard.system', next)
  }, [])
  return { system: systemById(id), choose }
}
