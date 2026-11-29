'use client'

/**
 * Applies the stored interface language to the document after mount
 * (I18N-002, LAN-001/003): sets <html lang> and <html dir> from
 * `language.locale`, honoring the `language.direction-override` device
 * setting. Both settings apply live - this component re-applies on every
 * settings-changed event, and again on hydration so the SSR HTML (always
 * lang="en" dir="ltr") corrects itself without a flash-of-wrong-direction
 * on repeat visits.
 *
 * The override's registry entry says apply: 'reload'; we still apply live
 * here because the only cost of a live direction flip is mid-session layout
 * movement, which the user asked for explicitly by changing the override.
 */

import { useEffect } from 'react'
import { directionFor } from '@learning-hub/core'
import { SETTINGS_CHANGED_EVENT, readStoredSetting } from '@/lib/settings-store'

function applyDocumentLocale(): void {
  const locale = readStoredSetting<string>('language.locale')
  const override = readStoredSetting<string>('language.direction-override')
  const dir = override === 'auto' ? directionFor(locale) : (override as 'ltr' | 'rtl')
  document.documentElement.lang = locale
  document.documentElement.dir = dir
}

export function LocaleBootstrap() {
  useEffect(() => {
    applyDocumentLocale()
    window.addEventListener(SETTINGS_CHANGED_EVENT, applyDocumentLocale)
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, applyDocumentLocale)
  }, [])
  return null
}
