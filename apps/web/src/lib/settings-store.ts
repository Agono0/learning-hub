'use client'

/**
 * Device-local store for the core settings registry (spec 13.05, SET-001).
 *
 * The registry (@learning-hub/core settings/registry) declares every
 * user-facing setting with a default, a type, a scope and an apply mode.
 * This module is the browser persistence half of that contract: values live
 * in localStorage under the setting id, are validated through the registry
 * on every read (invalid or stale values fall back to the declared default,
 * exactly like loadSetting does for server rows), and every write broadcasts
 * a `lh-settings-changed` event so live-apply settings (SET-006) take effect
 * without a reload.
 *
 * Scope handling: `account` settings will sync through the user_settings
 * table once the settings sync API lands (slice 5d follow-up); for now both
 * scopes persist device-locally and the interface is already the registry
 * id, so the sync layer can adopt these reads without call-site changes.
 */

import { useEffect, useState } from 'react'
import { SETTINGS_REGISTRY, loadSetting } from '@learning-hub/core/settings/registry'
import type { SettingValue } from '@learning-hub/core'

/** Custom event name broadcast on every write (same-tab storage events). */
export const SETTINGS_CHANGED_EVENT = 'lh-settings-changed'

/** Custom event name broadcast when this device could not read or write a setting. */
export const SETTINGS_STORAGE_FAILURE_EVENT = 'lh-settings-storage-failure'

/** Which way device storage failed for one setting id. */
export interface SettingStorageFailure {
  id: string
  kind: 'read' | 'write'
}

/**
 * The settings this device could not read or write since the page loaded. Storage can be full
 * (`QuotaExceededError`) or blocked outright (private mode, a locked-down profile, a full disk):
 * `localStorage` then throws on `getItem` and `setItem` alike. A throw here used to leave a screen
 * blank or a switch showing a choice that was never stored, so the failure is recorded and the
 * caller states it instead.
 */
const storageFailures = new Map<string, 'read' | 'write'>()

function recordStorageFailure(id: string, kind: 'read' | 'write'): void {
  // A write failure is the one worth keeping: the person's choice was lost.
  if (!(storageFailures.get(id) === 'write' && kind === 'read')) storageFailures.set(id, kind)
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<SettingStorageFailure>(SETTINGS_STORAGE_FAILURE_EVENT, {
        detail: { id, kind },
      }),
    )
  }
}

/** Every setting this device could not read or write, newest failure per id. */
export function settingStorageFailures(): SettingStorageFailure[] {
  return [...storageFailures.entries()].map(([id, kind]) => ({ id, kind }))
}

/** Forget every recorded failure. Used when a page wants a fresh start, and by tests. */
export function clearSettingStorageFailures(): void {
  storageFailures.clear()
}

/** The failure recorded for one setting id, or for the first failing setting when no id is given. */
export function settingStorageFailure(id?: string): SettingStorageFailure | null {
  if (id) {
    const kind = storageFailures.get(id)
    return kind ? { id, kind } : null
  }
  const first = storageFailures.entries().next()
  return first.done ? null : { id: first.value[0], kind: first.value[1] }
}

/** Reads one setting, falling back to the registry default when unset or invalid. */
export function readStoredSetting<T extends SettingValue = SettingValue>(id: string): T {
  const def = SETTINGS_REGISTRY.get(id)
  if (!def) throw new Error(`unknown setting id: ${id}`)
  if (typeof window === 'undefined') return def.default as T
  let raw: string | null
  try {
    raw = window.localStorage.getItem(id)
  } catch {
    // Blocked storage: the registry default is the only honest answer, and the caller is told.
    recordStorageFailure(id, 'read')
    return def.default as T
  }
  if (raw === null) return def.default as T
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return def.default as T
  }
  return loadSetting(def, parsed).value as T
}

/**
 * Writes one setting after registry validation and notifies listeners.
 * Returns false (and stores nothing) when the value fails validation - the
 * caller should treat that as a bug, since the UI is generated from the
 * same registry definition - and false when this device cannot store it, in
 * which case the failure is recorded so the screen can say the choice lasts
 * for this visit only.
 */
export function writeStoredSetting(id: string, value: SettingValue): boolean {
  const def = SETTINGS_REGISTRY.get(id)
  if (!def) throw new Error(`unknown setting id: ${id}`)
  if (loadSetting(def, value).fellBack) return false
  try {
    window.localStorage.setItem(id, JSON.stringify(value))
  } catch {
    recordStorageFailure(id, 'write')
    return false
  }
  window.dispatchEvent(new CustomEvent(SETTINGS_CHANGED_EVENT, { detail: { id } }))
  return true
}

/**
 * Hydration-safe reactive read of one stored setting: renders the registry
 * default on the server and first client paint, then swaps to the stored
 * value after mount (same pattern as readStoredChoice elsewhere in the app),
 * and re-reads whenever any component writes the setting.
 */
export function useStoredSetting<T extends SettingValue = SettingValue>(id: string): T {
  const def = SETTINGS_REGISTRY.get(id)
  if (!def) throw new Error(`unknown setting id: ${id}`)
  const [value, setValue] = useState<T>(def.default as T)
  useEffect(() => {
    const sync = () => setValue(readStoredSetting<T>(id))
    sync()
    window.addEventListener(SETTINGS_CHANGED_EVENT, sync)
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, sync)
  }, [id])
  return value
}

/**
 * The storage failure for one setting id (or the first failing setting when none is given),
 * hydrated after mount and updated whenever another surface records one.
 */
export function useSettingStorageFailure(id?: string): SettingStorageFailure | null {
  const [failure, setFailure] = useState<SettingStorageFailure | null>(null)
  useEffect(() => {
    const sync = () => setFailure(settingStorageFailure(id))
    sync()
    window.addEventListener(SETTINGS_STORAGE_FAILURE_EVENT, sync)
    return () => window.removeEventListener(SETTINGS_STORAGE_FAILURE_EVENT, sync)
  }, [id])
  return failure
}
