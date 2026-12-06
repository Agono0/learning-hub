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
import { type SettingValue } from '@learning-hub/core/settings/registry'
import { deviceLocale } from '@learning-hub/core/i18n/locales'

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

/**
 * What this device has already been read for, per setting id.
 *
 * `useStoredSetting` starts from the registry default because the server cannot see `localStorage`,
 * and it reads the real value in an effect so the first client paint matches the server's. The cost
 * is one frame in the default: on a screen whose every word is a label, that frame is the wrong
 * language, and a screenshot of it is a screenshot of the wrong language. Remembering each read
 * here lets a component that mounts after the read start from the stored value instead of the
 * default, so a shell that waits for its locale before painting hands its children the right
 * language on their own first render. Empty during server render and the first client paint, so
 * the markup still matches.
 */
const readSoFar = new Map<string, SettingValue>()

/**
 * Values that applied for this visit but could not be stored.
 *
 * A refused write used to record the failure, return false and dispatch nothing, so the choice was
 * dropped on the spot while `StorageFailureNotice` told the person it applies "to this visit only
 * and will not survive a reload". This map is that visit: read before storage, dropped when a later
 * write of the same setting succeeds, and empty after a reload because it is module state.
 */
const visitOnly = new Map<string, SettingValue>()

/** Forget every value kept for this visit. Used by a fresh-start path, and by tests. */
export function clearVisitOnlySettings(): void {
  visitOnly.clear()
}

const LANGUAGE_SETTING_ID = 'language.locale'

/** The shipped locale the device's language list asks for, or `fallback` when there is no list. */
function deviceDefaultLanguage(fallback: SettingValue): SettingValue {
  if (typeof navigator === 'undefined') return fallback
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language]
  return deviceLocale(languages.filter(Boolean))
}

/**
 * Reads one setting, falling back to the registry default when unset or invalid. Unset
 * `language.locale` falls back to the device language instead (see below).
 */
export function readStoredSetting<T extends SettingValue = SettingValue>(id: string): T {
  const def = SETTINGS_REGISTRY.get(id)
  if (!def) throw new Error(`unknown setting id: ${id}`)
  if (typeof window === 'undefined') return def.default as T
  if (visitOnly.has(id)) {
    const kept = visitOnly.get(id) as T
    readSoFar.set(id, kept)
    return kept
  }
  let raw: string | null
  try {
    raw = window.localStorage.getItem(id)
  } catch {
    // Blocked storage: the registry default is the only honest answer, and the caller is told.
    recordStorageFailure(id, 'read')
    return def.default as T
  }
  if (raw === null) {
    // Nothing stored. The interface language is the one setting whose default is the device's:
    // a person who never chose gets the language the device asks for when it is shipped, and
    // English otherwise. The value is not written, so a later choice or a changed device wins.
    const fallback = id === LANGUAGE_SETTING_ID ? deviceDefaultLanguage(def.default) : def.default
    readSoFar.set(id, fallback)
    return fallback as T
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return def.default as T
  }
  const value = loadSetting(def, parsed).value
  readSoFar.set(id, value)
  return value as T
}

/**
 * How one write is announced. A caller that marks a write `quiet` is announcing the whole batch
 * itself, once, with a count (a group reset, a profile applied in one press): listeners that speak
 * for a single change stay silent for it, so twenty writes are one sentence rather than twenty.
 */
export interface SettingWriteOptions {
  quiet?: boolean
}

/**
 * Writes one setting after registry validation and notifies listeners.
 * Returns false (and stores nothing) when the value fails validation - the
 * caller should treat that as a bug, since the UI is generated from the
 * same registry definition - and false when this device cannot store it, in
 * which case the failure is recorded, the value is kept for this visit
 * (`visitOnly`) and the change is broadcast like a stored one, so the
 * notice's "applies to this visit only and will not survive a reload" is
 * what actually happens rather than what the screen says.
 *
 * `announce: false` says the caller is about to report this change itself. A control that writes
 * several settings in one action - a group reset, a profile apply - then prints one sentence with
 * the count, and the shell must not also announce each row in its own words: the reader heard the
 * same action twice in two wordings. The change event still fires, so the shell keeps its snapshot,
 * the undo over the burst and the storage-failure path.
 */
export function writeStoredSetting(
  id: string,
  value: SettingValue,
  options: { announce?: boolean } = {},
): boolean {
  const def = SETTINGS_REGISTRY.get(id)
  if (!def) throw new Error(`unknown setting id: ${id}`)
  if (loadSetting(def, value).fellBack) return false
  try {
    window.localStorage.setItem(id, JSON.stringify(value))
  } catch {
    recordStorageFailure(id, 'write')
    // The choice is kept for this visit and broadcast like a stored one, so the control that made
    // it shows it instead of snapping back and the rest of the app reads the same value.
    visitOnly.set(id, value)
    readSoFar.set(id, value)
    window.dispatchEvent(
      new CustomEvent(SETTINGS_CHANGED_EVENT, {
        detail: { id, announce: options.announce !== false },
      }),
    )
    return false
  }
  visitOnly.delete(id)
  window.dispatchEvent(
    new CustomEvent(SETTINGS_CHANGED_EVENT, {
      detail: { id, announce: options.announce !== false },
    }),
  )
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
  // A component that mounts after this device was read starts from the stored value: see readSoFar.
  const [value, setValue] = useState<T>(
    () => (readSoFar.get(id) as T | undefined) ?? (def.default as T),
  )
  useEffect(() => {
    const sync = () => setValue(readStoredSetting<T>(id))
    sync()
    window.addEventListener(SETTINGS_CHANGED_EVENT, sync)
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, sync)
  }, [id])
  return value
}

/**
 * The stored value, or `undefined` until this device has been read.
 *
 * `useStoredSetting` answers with the registry default on the first paint and the stored value after
 * mount. That is right for a switch and wrong for a language: a surface that paints its chrome in
 * the default locale and swaps a frame later shows English to an Arabic reader for that frame, and
 * a screenshot taken then is a screenshot of the wrong language. A surface that cannot say anything
 * true before it knows the locale asks for this instead and draws a skeleton until it does. The
 * server render and the first client paint both get `undefined`, so the markup still matches.
 */
export function useStoredSettingHydrated<T extends SettingValue = SettingValue>(
  id: string,
): {
  value: T
  ready: boolean
} {
  const def = SETTINGS_REGISTRY.get(id)
  if (!def) throw new Error(`unknown setting id: ${id}`)
  const [stored, setStored] = useState<T | undefined>(undefined)
  useEffect(() => {
    const sync = () => setStored(readStoredSetting<T>(id))
    sync()
    window.addEventListener(SETTINGS_CHANGED_EVENT, sync)
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, sync)
  }, [id])
  return { value: stored ?? (def.default as T), ready: stored !== undefined }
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
