'use client'

import { ACCENT_PROPERTY, accentPropertyValue } from '@learning-hub/core/settings/accent-choice'
import { useEffect, useSyncExternalStore } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  THEME_STORAGE_KEY,
  normalizeThemePreference,
  resolveIsDark as coreResolveIsDark,
  type ThemePreference,
} from '@learning-hub/core/platform-calm-sensory/index'
import { apiGet } from '@/lib/transport'
import { setHapticsEnabled } from '@/platform/haptics'
import { queryKeys } from '@/lib/query-keys'
import { DEFAULT_PALETTE, normalizePalette, type PaletteId } from '@/lib/palettes'
import { paletteMode } from '@/lib/theme-mode'
import {
  THEME_SCHEDULE_CHANGE_EVENT,
  msUntilNextSwitch,
  resolveNow,
} from '@/lib/theme-schedule-store'
import { SETTINGS_CHANGED_EVENT, readStoredSetting } from '@/lib/settings-store'

// The preference union, its storage key and the two pure rules are held once, in core
// (spec 25, PLAT-964); re-exported here because every caller already imports them from this module.
// A surface that needs only the key imports the lighter `@/lib/theme-keys` instead.
export { THEME_STORAGE_KEY, normalizeThemePreference, type ThemePreference }
import { THEME_STORAGE_KEY as THEME_KEY } from '@/lib/theme-keys'

export const PALETTE_STORAGE_KEY = 'lh-palette'
export const PALETTE_CHANGE_EVENT = 'lh-palette-change'

// The palette list and its ids live in lib/palettes so the picker and the
// contrast lock read one list (SET-014). Re-exported here because every caller
// already imports them from this module.
export {
  DEFAULT_PALETTE,
  PALETTES,
  PALETTE_IDS,
  normalizePalette,
  type PaletteId,
} from '@/lib/palettes'

export function resolveIsDark(pref: ThemePreference): boolean {
  const systemPrefersDark =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true
  return coreResolveIsDark(pref, systemPrefersDark)
}

/**
 * Apply a theme to the document.
 *
 * `persist` is false only when the mode came from the palette rather than from the person: a mode
 * the app chose for them is not a choice, and writing it would freeze the palette's character in
 * place - switching to a dark palette afterwards would leave them on the light ramp.
 */
export function applyThemePreference(pref: ThemePreference, persist = true): void {
  if (typeof document === 'undefined') return
  if (persist) {
    try {
      window.localStorage.setItem(THEME_KEY, pref)
    } catch {
      // ignore storage restrictions
    }
  }
  const isEInk = pref === 'e-ink'
  // A schedule is a wall-clock window, so it is resolved now rather than being a
  // fixed answer (THM-002). The timer in ThemeSync re-applies it at the boundary.
  const isDark = pref === 'schedule' ? resolveNow().dark : resolveIsDark(pref)
  document.documentElement.classList.toggle('dark', isDark)
  document.documentElement.classList.toggle('theme-e-ink', isEInk)
  document.documentElement.style.colorScheme = isEInk ? 'light' : isDark ? 'dark' : 'light'
}

function readStoredPalette(): PaletteId {
  if (typeof window === 'undefined') return DEFAULT_PALETTE
  try {
    return normalizePalette(window.localStorage.getItem(PALETTE_STORAGE_KEY))
  } catch {
    return DEFAULT_PALETTE
  }
}

const paletteStore = {
  subscribe(listener: () => void) {
    window.addEventListener(PALETTE_CHANGE_EVENT, listener)
    return () => window.removeEventListener(PALETTE_CHANGE_EVENT, listener)
  },
  getSnapshot(): PaletteId {
    return readStoredPalette()
  },
  set(palette: PaletteId) {
    try {
      window.localStorage.setItem(PALETTE_STORAGE_KEY, palette)
    } catch {
      // ignore storage restrictions
    }
    document.documentElement.dataset.theme = palette
    window.dispatchEvent(new Event(PALETTE_CHANGE_EVENT))
  },
}

/** Reactive handle on the active color palette (re-renders when it changes). */
export function usePalette(): PaletteId {
  return useSyncExternalStore(
    paletteStore.subscribe,
    paletteStore.getSnapshot,
    () => DEFAULT_PALETTE,
  )
}

export function setPalette(palette: PaletteId): void {
  paletteStore.set(palette)
}

/**
 * Synchronizes `user_settings.theme` (`'dark' | 'light' | 'system'`) onto
 * `<html class="dark">` across every page and OS color-scheme change. The
 * color palette itself is local-first (`lh-palette` → `data-theme`), applied
 * pre-paint by the init script in app/layout.tsx.
 */
export function ThemeSync() {
  const { data } = useQuery<{ settings?: { theme?: string; hapticsEnabled?: boolean } }>({
    queryKey: queryKeys.settings,
    queryFn: () => apiGet('/api/settings'),
    staleTime: 30_000,
  })

  // Hydration-safe: window reads live inside the effects below (this component
  // renders null, but keeping window access out of render prevents the whole
  // class of hydration mismatches).

  // Apply the chosen accent (THM-003): one custom property, interactive
  // highlights only. A value that no longer passes writes nothing, so the
  // palette's own accent stays in place rather than a faint one.
  useEffect(() => {
    const apply = () => {
      const value = accentPropertyValue(readStoredSetting('appearance.accent'))
      const root = document.documentElement
      if (value) root.style.setProperty(ACCENT_PROPERTY, value)
      else root.style.removeProperty(ACCENT_PROPERTY)
    }
    apply()
    window.addEventListener(SETTINGS_CHANGED_EVENT, apply)
    window.addEventListener('storage', apply)
    return () => {
      window.removeEventListener(SETTINGS_CHANGED_EVENT, apply)
      window.removeEventListener('storage', apply)
    }
  }, [])

  // Re-apply the palette on mount (covers SPA navigations after storage edits).
  useEffect(() => {
    document.documentElement.dataset.theme = readStoredPalette()
  }, [])

  useEffect(() => {
    const account = data?.settings?.theme
    const stored = account == null ? window.localStorage.getItem(THEME_KEY) : null
    // Nothing on the account and nothing on this device: the palette decides its own mode, and the
    // choice is applied without being persisted, so switching palette still changes the character.
    const fromPalette = account == null && stored == null
    const effective = fromPalette
      ? paletteMode(readStoredPalette())
      : normalizeThemePreference(account ?? stored)
    applyThemePreference(effective, !fromPalette)
    if (effective === 'schedule') {
      // Re-apply at the next boundary, and again whenever the schedule or an
      // override is edited in another tab or in the settings rows.
      let timer: ReturnType<typeof setTimeout> | undefined
      const arm = () => {
        applyThemePreference('schedule')
        if (timer) clearTimeout(timer)
        // One second past the boundary, so the switch lands on the new side.
        timer = setTimeout(arm, msUntilNextSwitch() + 1000)
      }
      arm()
      window.addEventListener(THEME_SCHEDULE_CHANGE_EVENT, arm)
      window.addEventListener('storage', arm)
      return () => {
        if (timer) clearTimeout(timer)
        window.removeEventListener(THEME_SCHEDULE_CHANGE_EVENT, arm)
        window.removeEventListener('storage', arm)
      }
    }
    if (fromPalette) {
      const onPalette = () => applyThemePreference(paletteMode(readStoredPalette()), false)
      window.addEventListener(PALETTE_CHANGE_EVENT, onPalette)
      return () => window.removeEventListener(PALETTE_CHANGE_EVENT, onPalette)
    }
    if (effective !== 'system' || typeof window.matchMedia !== 'function') return
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyThemePreference('system')
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [data?.settings?.theme])

  // Apply the persisted haptics opt-out once settings arrive (undefined until
  // loaded → keep the default-on so early session haptics behave as shipped).
  useEffect(() => {
    if (data?.settings?.hapticsEnabled !== undefined) {
      setHapticsEnabled(data.settings.hapticsEnabled)
    }
  }, [data?.settings?.hapticsEnabled])

  return null
}
