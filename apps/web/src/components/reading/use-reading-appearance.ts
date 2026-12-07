'use client'

/**
 * The reading surface applies what the first reading stored (spec 18/49 WLC-003, WLC-005).
 *
 * The welcome screens save one blob on this device (`reading.firstread`). Until this module existed
 * that blob was shown back to the reader and nothing else: the sample's preview scaled, the reader
 * did not, and the accessibility choice sat in storage. Here the blob is read on the reading surface,
 * resolved against the system's values (`firstread/apply`), written onto the document root, and
 * written through to the app's own appearance settings where the two overlap.
 *
 * It runs on the client only, after mount: the server render is the system-independent shape, and
 * the stored choice arrives with the first effect, the same way every other stored setting does.
 */
import { useEffect, useState } from 'react'
import { readDeviceStorage } from '@/lib/device-storage'
import { readStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { THEME_STORAGE_KEY } from '@/lib/theme-keys'
import { systemDefaults, type SystemValues } from '@learning-hub/core/firstread/defaults'
import { FIRST_READ_KEY, parseFirstRead } from '@learning-hub/core/firstread/state'
import {
  readingRootState,
  resolveReaderAppearance,
  wlcSettingWrites,
  type ReaderAppearance,
} from '@learning-hub/core/firstread/apply'

/** Broadcast after the welcome screens save a choice, so a surface already on screen re-reads it. */
export const READING_APPEARANCE_EVENT = 'lh-reading-appearance'

/**
 * The system's values, read from the browser (WLC-003 rule 1).
 *
 * The root font size is divided by the app's own text-scale factor before it is used: the app scales
 * the root element (`html[data-lh-font-scale]`), so reading the computed size straight would report
 * the reader's zoom as if it were the device's setting, and the "system" default would climb every
 * time someone chose a larger size.
 */
export function readSystemValues(): SystemValues {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { prefersDark: false, rootFontPx: 16, language: 'en' }
  }
  const root = document.documentElement
  const computed = parseFloat(getComputedStyle(root).fontSize) || 16
  const appScale = parseFloat(getComputedStyle(root).getPropertyValue('--lh-font-scale')) || 1
  return {
    prefersDark: !!window.matchMedia?.('(prefers-color-scheme: dark)').matches,
    rootFontPx: computed / (appScale > 0 ? appScale : 1),
    language: root.lang || 'en',
  }
}

/** Tells any mounted reading surface that the stored choice changed. */
export function announceReadingAppearance(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(READING_APPEARANCE_EVENT))
}

/**
 * Resolve the stored choice and write it where the surface reads it. Returns null on the server, so
 * a caller can render the same thing it rendered before.
 */
export function applyReadingAppearance(): ReaderAppearance | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null
  const state = parseFirstRead(readDeviceStorage(FIRST_READ_KEY))
  const appearance = resolveReaderAppearance(state.a11y, systemDefaults(readSystemValues()))

  // WLC-003 rule 1: with no theme chosen on this device, the reading follows the system's theme. A
  // stored or account theme is the person's own answer and is left alone (ThemeSync reads the account
  // value first, so a write here never overrides it).
  //
  // Applied without persisting. With nothing chosen anywhere the mode now belongs to the palette
  // (`src/lib/theme-mode.ts`), so storing `system` here would turn one reading view into a stored
  // choice: Atelier would stop opening light on this device for good, and switching palette would
  // leave the person on the ramp this view happened to resolve.
  if (readDeviceStorage(THEME_STORAGE_KEY) === null) {
    // Loaded on demand: ThemeSync carries the query client and the core barrel, and a reading
    // surface should not pay for them before it has anything to read.
    void import('@/components/ThemeSync').then((theme) =>
      theme.applyThemePreference('system', false),
    )
  }

  // The overlap with the app's own appearance settings, so the rest of the app agrees with the
  // reading surface. Only what the person actually chose is written.
  for (const write of wlcSettingWrites(appearance)) {
    if (readStoredSetting(write.id) !== write.value) writeStoredSetting(write.id, write.value)
  }

  const root = document.documentElement
  const resolved = readingRootState(appearance)
  for (const [name, value] of Object.entries(resolved.attributes)) root.setAttribute(name, value)
  for (const [name, value] of Object.entries(resolved.properties))
    root.style.setProperty(name, value)
  return appearance
}

/** The appearance the reading surface paints with, re-read whenever the choice changes. */
export function useReadingAppearance(): ReaderAppearance | null {
  const [appearance, setAppearance] = useState<ReaderAppearance | null>(null)
  useEffect(() => {
    const apply = () => setAppearance(applyReadingAppearance())
    apply()
    window.addEventListener(READING_APPEARANCE_EVENT, apply)
    window.addEventListener('storage', apply)
    return () => {
      window.removeEventListener(READING_APPEARANCE_EVENT, apply)
      window.removeEventListener('storage', apply)
    }
  }, [])
  return appearance
}
