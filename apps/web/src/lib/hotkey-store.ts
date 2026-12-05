/**
 * Device-local hotkey overrides (v2). Stored under `lh:hotkeys:v2`.
 *
 * On first read with no v2 data the old task-shortcut overrides
 * (`lh:shortcut-overrides`) are imported once so nobody loses a remap. The
 * old key is left untouched (no migration of server data, nothing deleted).
 * A tiny external store lets React components subscribe via
 * `useSyncExternalStore` and lets the hotkey hook see changes instantly.
 */
import {
  migrateV1Overrides,
  parseKeymapFile,
  serializeKeymapFile,
  type KeymapOverrides,
} from '@learning-hub/core/commands/keymap'

export const HOTKEY_KEY = 'lh:hotkeys:v2'
export const LEGACY_KEY = 'lh:shortcut-overrides'

interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/** Pure read: v2 first, else the legacy overrides, else empty. */
export function readOverrides(storage: StorageLike | null): KeymapOverrides {
  if (!storage) return {}
  try {
    const v2 = storage.getItem(HOTKEY_KEY)
    if (v2) return parseKeymapFile(v2) ?? {}
    const v1 = storage.getItem(LEGACY_KEY)
    if (v1) return migrateV1Overrides(JSON.parse(v1) as unknown)
  } catch {
    // corrupt storage degrades to defaults
  }
  return {}
}

/** Pure write; returns false when storage refuses (private mode, quota). */
export function writeOverrides(storage: StorageLike | null, overrides: KeymapOverrides): boolean {
  if (!storage) return false
  try {
    storage.setItem(HOTKEY_KEY, serializeKeymapFile(overrides))
    return true
  } catch {
    return false
  }
}

let cache: KeymapOverrides | null = null
const listeners = new Set<() => void>()
const EMPTY: KeymapOverrides = Object.freeze({}) as KeymapOverrides

function storage(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/** Snapshot for useSyncExternalStore: stable identity until something changes. */
export function getOverridesSnapshot(): KeymapOverrides {
  if (cache === null) cache = readOverrides(storage())
  return cache
}

/** Server snapshot: always defaults so SSR and first paint agree. */
export function getServerOverridesSnapshot(): KeymapOverrides {
  return EMPTY
}

export function subscribeOverrides(listener: () => void): () => void {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => {
    if (e.key === HOTKEY_KEY) {
      cache = null
      listener()
    }
  }
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
  }
}

/** Replace the overrides, persist them and notify subscribers. */
export function setOverrides(next: KeymapOverrides): void {
  cache = { ...next }
  writeOverrides(storage(), cache)
  for (const l of [...listeners]) l()
}

/** Test helper: forget the cached snapshot. */
export function resetOverridesCache(): void {
  cache = null
}
