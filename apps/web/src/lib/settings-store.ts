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

/** Reads one setting, falling back to the registry default when unset or invalid. */
export function readStoredSetting<T extends SettingValue = SettingValue>(id: string): T {
  const def = SETTINGS_REGISTRY.get(id)
  if (!def) throw new Error(`unknown setting id: ${id}`)
  if (typeof window === 'undefined') return def.default as T
  const raw = window.localStorage.getItem(id)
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
 * same registry definition.
 */
export function writeStoredSetting(id: string, value: SettingValue): boolean {
  const def = SETTINGS_REGISTRY.get(id)
  if (!def) throw new Error(`unknown setting id: ${id}`)
  if (loadSetting(def, value).fellBack) return false
  window.localStorage.setItem(id, JSON.stringify(value))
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
