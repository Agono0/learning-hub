'use client'

/**
 * The onboarding-tip choices as one hook value, plus the actions the Settings section runs
 * (SET-4). Storage is the device store, so the tip card, the Settings rows and the reset action all
 * read and write the same keys.
 */
import { useMemo } from 'react'
import {
  DEFAULT_TIP_PREFS,
  SKIP_WORDING_SETTING_ID,
  TIP_AUDIO_SETTING_ID,
  TIP_MOTION_SETTING_ID,
  TIP_PREF_DEFS,
  TIP_REPLAY_SETTING_ID,
  TIP_RESET_WORDING_SETTING_ID,
  TIP_WORDING_SETTING_ID,
  type SkipWording,
  type TipMotion,
  type TipPrefs,
  type TipWording,
} from '@learning-hub/core/tips/prefs'
import type { SettingDef } from '@learning-hub/core/settings/registry'
import { clearDeviceSetting, readDeviceSetting, useDeviceSetting } from '@/lib/device-pref-store'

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
  const wording = useDeviceSetting<TipWording>(tipDef(TIP_WORDING_SETTING_ID))
  const replay = useDeviceSetting<boolean>(tipDef(TIP_REPLAY_SETTING_ID))
  const motion = useDeviceSetting<TipMotion>(tipDef(TIP_MOTION_SETTING_ID))
  const audio = useDeviceSetting<boolean>(tipDef(TIP_AUDIO_SETTING_ID))
  const resetWording = useDeviceSetting<TipWording>(tipDef(TIP_RESET_WORDING_SETTING_ID))
  const skipWording = useDeviceSetting<SkipWording>(tipDef(SKIP_WORDING_SETTING_ID))
  return useMemo(
    () => ({ ...DEFAULT_TIP_PREFS, wording, replay, motion, audio, resetWording, skipWording }),
    [wording, replay, motion, audio, resetWording, skipWording],
  )
}

/** Current choices, read once (for code outside React). */
export function readTipPrefs(): TipPrefs {
  return {
    wording: readDeviceSetting<TipWording>(tipDef(TIP_WORDING_SETTING_ID)),
    replay: readDeviceSetting<boolean>(tipDef(TIP_REPLAY_SETTING_ID)),
    motion: readDeviceSetting<TipMotion>(tipDef(TIP_MOTION_SETTING_ID)),
    audio: readDeviceSetting<boolean>(tipDef(TIP_AUDIO_SETTING_ID)),
    resetWording: readDeviceSetting<TipWording>(tipDef(TIP_RESET_WORDING_SETTING_ID)),
    skipWording: readDeviceSetting<SkipWording>(tipDef(SKIP_WORDING_SETTING_ID)),
  }
}

/** Restores the six options to their defaults and nothing else (13.1327 UXS-005). No confirmation. */
export function restoreTipOptions(): boolean {
  return TIP_PREF_DEFS.map((def) => clearDeviceSetting(def)).every(Boolean)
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
