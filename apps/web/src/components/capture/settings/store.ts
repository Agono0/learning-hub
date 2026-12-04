'use client'

/**
 * The capture settings this device keeps (spec 17.07, CST-004, CST-008, VOX-003).
 *
 * Three choices live here and nowhere else: the default mode and preview for each of the four
 * surfaces, the audio retention choice, and whether a capture may notify. They are device settings
 * (the settings registry declares the scan ones with `scope: 'device'` for the same reason): a
 * phone's share-sheet default has nothing to say about a laptop's, and the notification switch
 * belongs to the device that would show the notice.
 *
 * Nothing here throws. A blocked or broken store gives the declared defaults, and a write that the
 * device refuses returns false so the screen can say the choice lasts for this visit only.
 */

import { useCallback, useEffect, useState } from 'react'
import {
  CAPTURE_SURFACES,
  emptyDefaults,
  readDefaults,
  setSurfaceMode,
  setPreview,
  type CaptureModeName,
  type SurfaceDefaults,
} from '@learning-hub/core/capture/surface-defaults'
import { parseRetention, type RetentionChoice } from '@learning-hub/core/capture/audio-retention'

/** The one key every reader and writer of these settings shares. */
export const CAPTURE_SETTINGS_KEY = 'lh.capture.settings.v1'

/** Broadcast on every write, so two sections on one page cannot disagree. */
export const CAPTURE_SETTINGS_EVENT = 'lh-capture-settings-changed'

export interface CaptureSettingsRecord {
  defaults: SurfaceDefaults
  retention: RetentionChoice
  notifications: boolean
}

/** What the section shows before anyone has chosen anything. */
export function defaultCaptureSettings(): CaptureSettingsRecord {
  return { defaults: emptyDefaults(), retention: null, notifications: true }
}

function parse(raw: string | null): CaptureSettingsRecord {
  const base = defaultCaptureSettings()
  if (raw === null) return base
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return base
  }
  if (parsed === null || typeof parsed !== 'object') return base
  const value = parsed as Record<string, unknown>
  return {
    defaults: readDefaults(value.defaults),
    retention: parseRetention(value.retention),
    notifications: value.notifications !== false,
  }
}

/** Reads the record, falling back to the defaults when this device cannot answer. */
export function readCaptureSettings(): CaptureSettingsRecord {
  if (typeof window === 'undefined') return defaultCaptureSettings()
  try {
    return parse(window.localStorage.getItem(CAPTURE_SETTINGS_KEY))
  } catch {
    return defaultCaptureSettings()
  }
}

/** Merges one patch and tells every listener. False when the device refused to store it. */
export function writeCaptureSettings(patch: Partial<CaptureSettingsRecord>): boolean {
  if (typeof window === 'undefined') return false
  const next = { ...readCaptureSettings(), ...patch }
  try {
    window.localStorage.setItem(CAPTURE_SETTINGS_KEY, JSON.stringify(next))
  } catch {
    return false
  }
  window.dispatchEvent(new CustomEvent(CAPTURE_SETTINGS_EVENT, { detail: next }))
  return true
}

/**
 * Whether a capture may notify (CAP-24). The sender reads this; the settings row writes it. Off
 * keeps the queue console and the held mail list as the record (`notificationsOff()`).
 */
export function captureNotificationsEnabled(): boolean {
  return readCaptureSettings().notifications
}

/** The record as live component state: a write anywhere re-renders every reader. */
export function useCaptureSettings(): {
  settings: CaptureSettingsRecord
  save: (patch: Partial<CaptureSettingsRecord>) => boolean
} {
  const [settings, setSettings] = useState<CaptureSettingsRecord>(defaultCaptureSettings)
  useEffect(() => {
    setSettings(readCaptureSettings())
    const reload = () => setSettings(readCaptureSettings())
    window.addEventListener(CAPTURE_SETTINGS_EVENT, reload)
    window.addEventListener('storage', reload)
    return () => {
      window.removeEventListener(CAPTURE_SETTINGS_EVENT, reload)
      window.removeEventListener('storage', reload)
    }
  }, [])
  const save = useCallback((patch: Partial<CaptureSettingsRecord>) => {
    const stored = writeCaptureSettings(patch)
    setSettings(readCaptureSettings())
    return stored
  }, [])
  return { settings, save }
}

/**
 * The device's capture choices as the flat string map the settings file carries. Flattening keeps
 * the transfer file readable by a version that only knows some of the keys, which is what makes the
 * "unknown keys are ignored and listed" rule work.
 */
export function flattenCaptureSettings(settings: CaptureSettingsRecord): Record<string, string> {
  const out: Record<string, string> = {
    notifications: String(settings.notifications),
    retention: settings.retention === null ? 'off' : String(settings.retention),
  }
  for (const surface of CAPTURE_SURFACES) {
    const entry = settings.defaults[surface]
    out[`defaults.${surface}.mode`] = entry.mode
    out[`defaults.${surface}.preview`] = String(entry.preview)
  }
  return out
}

/**
 * The reverse, for an import that was accepted: only the keys this build understands are read, and a
 * value it cannot use leaves the current choice alone rather than resetting it.
 */
export function patchFromFlatPreferences(
  settings: CaptureSettingsRecord,
  preferences: Record<string, string>,
): Partial<CaptureSettingsRecord> {
  const patch: Partial<CaptureSettingsRecord> = {}
  if (preferences.notifications !== undefined)
    patch.notifications = preferences.notifications !== 'false'
  if (preferences.retention !== undefined) patch.retention = parseRetention(preferences.retention)
  let defaults = settings.defaults
  for (const surface of CAPTURE_SURFACES) {
    const mode = preferences[`defaults.${surface}.mode`]
    const preview = preferences[`defaults.${surface}.preview`]
    if (mode === undefined && preview === undefined) continue
    if (mode !== undefined) defaults = setSurfaceMode(defaults, surface, mode as CaptureModeName)
    if (preview !== undefined)
      defaults = setPreview(defaults, surface, preview !== 'false').defaults
  }
  if (defaults !== settings.defaults) patch.defaults = defaults
  return patch
}
