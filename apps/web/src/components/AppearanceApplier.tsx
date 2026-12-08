'use client'

/**
 * Writes the appearance settings onto `<html>` (SET-021 to SET-026, THM-004).
 *
 * The core resolver turns the stored choices and the OS preferences into a
 * set of `data-lh-*` attributes and `--lh-*` properties. This component only
 * reads inputs, calls it and applies the difference. It renders nothing.
 *
 * It re-runs when a setting is written (`lh-settings-changed`), when another
 * tab writes storage, and when an OS media query flips, so "follow the system"
 * choices track the system live.
 */

import { useEffect } from 'react'
import {
  NO_OS_PREFERENCES,
  type OsPreferences,
  type RootState,
} from '@learning-hub/core/settings/appearance'
import { applyAppearance, clearAppearance } from '@/lib/appearance-dom'
import { SETTINGS_CHANGED_EVENT, readStoredSetting } from '@/lib/settings-store'

const QUERIES = {
  prefersReducedMotion: '(prefers-reduced-motion: reduce)',
  prefersReducedTransparency: '(prefers-reduced-transparency: reduce)',
  prefersMoreContrast: '(prefers-contrast: more)',
} as const

function readOs(): OsPreferences {
  if (typeof window === 'undefined' || !window.matchMedia) return NO_OS_PREFERENCES
  return {
    prefersReducedMotion: window.matchMedia(QUERIES.prefersReducedMotion).matches,
    prefersReducedTransparency: window.matchMedia(QUERIES.prefersReducedTransparency).matches,
    prefersMoreContrast: window.matchMedia(QUERIES.prefersMoreContrast).matches,
  }
}

export function AppearanceApplier() {
  useEffect(() => {
    const root = document.documentElement
    let last: RootState | null = null

    const apply = () => {
      last = applyAppearance(
        root,
        last,
        {
          fontScale: readStoredSetting('appearance.font-scale'),
          arabicFace: readStoredSetting('appearance.arabic-face'),
          editorWidth: readStoredSetting('appearance.editor-width'),
          reducedMotion: readStoredSetting('appearance.reduced-motion'),
          reducedTransparency: readStoredSetting('appearance.reduced-transparency'),
          increasedContrast: readStoredSetting('appearance.increased-contrast'),
          captions: readStoredSetting('appearance.captions'),
          srHints: readStoredSetting('appearance.sr-hints'),
          // Reading typography (settings > study) and the text floor: the same resolver writes
          // them, so one pass keeps every custom property on <html> in step.
          readingLeading: readStoredSetting('study.reading-leading'),
          readingMeasure: readStoredSetting('study.reading-measure'),
          readingAlign: readStoredSetting('study.reading-align'),
          letterSpacing: readStoredSetting('study.letter-spacing-setting'),
          paragraphSpacing: readStoredSetting('study.paragraph-spacing-setting'),
          hyphenation: readStoredSetting('study.hyphenation-preference'),
          minTextFloorPx: readStoredSetting('appearance.minimum-text-size-floor'),
          imageDimming: readStoredSetting('appearance.dark-image-dimming'),
        },
        readOs(),
      )
    }

    apply()
    window.addEventListener(SETTINGS_CHANGED_EVENT, apply)
    window.addEventListener('storage', apply)
    const lists = Object.values(QUERIES).map((q) => window.matchMedia?.(q))
    for (const l of lists) l?.addEventListener?.('change', apply)
    return () => {
      window.removeEventListener(SETTINGS_CHANGED_EVENT, apply)
      window.removeEventListener('storage', apply)
      for (const l of lists) l?.removeEventListener?.('change', apply)
      // Leave no stale state behind if the shell unmounts (tests, route-less pages).
      clearAppearance(root)
    }
  }, [])
  return null
}
