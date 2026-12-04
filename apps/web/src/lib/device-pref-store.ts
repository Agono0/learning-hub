'use client'

/**
 * Device-local reads and writes for settings declared in a slice file instead of the shared
 * registry (section 6 slice G: simple mode and the onboarding-tip options).
 *
 * It is the same contract as `settings-store.ts`: the value lives in localStorage under the setting
 * id, it is validated through `loadSetting` on every read (an invalid or stale value falls back to
 * the declared default), and a write broadcasts `lh-settings-changed` so a live setting takes effect
 * without a reload. The difference is the definition map: this one is built from the defs the caller
 * passes, so a setting works the moment its file exists, and once the same defs are spread onto
 * `SETTINGS_REGISTRY` both stores read and write the same key and agree.
 */
import { useEffect, useState } from 'react'
import {
  loadSetting,
  type SettingDef,
  type SettingValue,
} from '@learning-hub/core/settings/registry'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { SETTINGS_CHANGED_EVENT } from '@/lib/settings-store'

/** Reads one declared setting; the default when unset, unreadable or out of the allowed set. */
export function readDeviceSetting<T extends SettingValue>(def: SettingDef): T {
  const raw = typeof window === 'undefined' ? null : readDeviceStorage(def.id)
  if (raw === null) return def.default as T
  try {
    return loadSetting(def, JSON.parse(raw)).value as T
  } catch {
    return def.default as T
  }
}

/** Writes one declared setting after validation. False when the value is invalid or the device refused it. */
export function writeDeviceSetting(def: SettingDef, value: SettingValue): boolean {
  if (loadSetting(def, value).fellBack) return false
  if (!writeDeviceStorage(def.id, JSON.stringify(value))) return false
  window.dispatchEvent(new CustomEvent(SETTINGS_CHANGED_EVENT, { detail: { id: def.id } }))
  return true
}

/** Removes a stored value so the declared default applies again. */
export function clearDeviceSetting(def: SettingDef): boolean {
  try {
    window.localStorage.removeItem(def.id)
  } catch {
    return false
  }
  window.dispatchEvent(new CustomEvent(SETTINGS_CHANGED_EVENT, { detail: { id: def.id } }))
  return true
}

/** Hydration-safe reactive read: the default on the server and first paint, the stored value after mount. */
export function useDeviceSetting<T extends SettingValue>(def: SettingDef): T {
  const [value, setValue] = useState<T>(def.default as T)
  useEffect(() => {
    const sync = () => setValue(readDeviceSetting<T>(def))
    sync()
    window.addEventListener(SETTINGS_CHANGED_EVENT, sync)
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, sync)
  }, [def])
  return value
}
