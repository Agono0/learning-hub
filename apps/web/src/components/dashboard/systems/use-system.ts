'use client'

/**
 * The chosen way of seeing Today.
 *
 * It lives in the settings registry as `dashboard.system` (scope account), so web and the native
 * shells read the same value through the same hook, and a settings export carries it. Account-scope
 * values are device-local until the settings sync API lands (see settings-store.ts), so this is one
 * code path everywhere with the same known sync gap as every other account setting, not a new one.
 */
import { useCallback } from 'react'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { DEFAULT_SYSTEM_ID, isSystemId, systemById } from './registry'
import type { DashboardSystem } from './types'

export function useDashboardSystem(): {
  system: DashboardSystem
  choose: (id: string) => void
} {
  const stored = useStoredSetting<string>('dashboard.system')
  const id = isSystemId(stored) ? stored : DEFAULT_SYSTEM_ID
  const choose = useCallback((next: string) => {
    if (isSystemId(next)) writeStoredSetting('dashboard.system', next)
  }, [])
  return { system: systemById(id), choose }
}
