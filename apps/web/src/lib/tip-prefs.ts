'use client'

/**
 * The onboarding-tip choices as one hook value, plus the actions the Settings section runs
 * (SET-4). Storage is the device store, so the tip card, the Settings rows and the reset action all
 * read and write the same keys.
 */
import { useMemo } from 'react'
import {
  DEFAULT_TIP_PREFS,
  TIP_PREF_DEFS,
  type SkipWording,
  type TipMotion,
  type TipPrefs,
  type TipWording,
} from '@learning-hub/core/tips/prefs'
import type { SettingDef } from '@learning-hub/core/settings/registry'
import { readStoredSetting, useStoredSetting, writeStoredSetting } from '@/lib/settings-store'

/** The device key the arena tip card stores its dismissal under. One place, read by the card and the reset. */
export const ARENA_TIP_DISMISSED_KEY = 'lh-arena-coach-dismissed'

const BY_ID = new Map<string, SettingDef>(TIP_PREF_DEFS.map((def) => [def.id, def]))

export function tipDef(id: string): SettingDef {
  const def = BY_ID.get(id)
  if (!def) throw new Error(`unknown tip setting: ${id}`)
  return def
}

/** Reactive tip choices. Re-renders when any of the six changes. */
export function useTipPrefs(): TipPrefs {
  const wording = useStoredSetting<TipWording>('tips.wording')
  const replay = useStoredSetting<boolean>('tips.replay')
  const motion = useStoredSetting<TipMotion>('tips.motion')
  const audio = useStoredSetting<boolean>('tips.audio')
  const resetWording = useStoredSetting<TipWording>('tips.reset-wording')
  const skipWording = useStoredSetting<SkipWording>('tips.skip-wording')
  return useMemo(
    () => ({ ...DEFAULT_TIP_PREFS, wording, replay, motion, audio, resetWording, skipWording }),
    [wording, replay, motion, audio, resetWording, skipWording],
  )
}

/** Current choices, read once (for code outside React). */
export function readTipPrefs(): TipPrefs {
  return {
    wording: readStoredSetting<TipWording>('tips.wording'),
    replay: readStoredSetting<boolean>('tips.replay'),
    motion: readStoredSetting<TipMotion>('tips.motion'),
    audio: readStoredSetting<boolean>('tips.audio'),
    resetWording: readStoredSetting<TipWording>('tips.reset-wording'),
    skipWording: readStoredSetting<SkipWording>('tips.skip-wording'),
  }
}

/** Restores the six options to their defaults and nothing else (13.1327 UXS-005). No confirmation. */
export function restoreTipOptions(): boolean {
  return TIP_PREF_DEFS.map((def) => writeStoredSetting(def.id, def.default)).every(Boolean)
}

/** Makes every tip show again the next time its screen opens. Other settings stay as they are. */
export function showTipsAgain(): boolean {
  try {
    window.localStorage.removeItem(ARENA_TIP_DISMISSED_KEY)
  } catch {
    return false
  }
  window.dispatchEvent(new CustomEvent('lh-tips-reset'))
  return true
}
