'use client'

/**
 * Applies the stored interface language to the document after mount
 * (I18N-002, LAN-001/003): sets <html lang> and <html dir> from
 * `language.locale`, honoring the `language.direction-override` device
 * setting. Both settings apply live - this component re-applies on every
 * settings-changed event. The pre-paint script (locale-init.ts) already set
 * both before first paint, so there is no flash on repeat visits.
 *
 * Locale applies live. The direction override honors its registry entry
 * (apply: 'reload'): while an override is set or was set at load, direction
 * stays at the value applied at load and the settings page asks for a reload
 * (ReloadPendingBadge). With override 'auto' at load, direction follows a
 * live language change.
 */

import { useEffect } from 'react'
import { SETTINGS_CHANGED_EVENT, readStoredSetting } from '@/lib/settings-store'
import { bootDirection, resolveDocumentLocale } from '@/lib/locale-init'

function applyDocumentLocale(): void {
  const locale = readStoredSetting<string>('language.locale')
  const override = readStoredSetting<string>('language.direction-override')
  const { lang, dir } = resolveDocumentLocale(locale, override)
  document.documentElement.lang = lang
  const booted = bootDirection()
  // Override changes wait for a reload; language-driven flips under auto stay live.
  const overrideChanged = booted !== null && override !== 'auto' && booted !== dir
  if (!overrideChanged) document.documentElement.dir = dir
}

export function LocaleBootstrap() {
  useEffect(() => {
    applyDocumentLocale()
    window.addEventListener(SETTINGS_CHANGED_EVENT, applyDocumentLocale)
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, applyDocumentLocale)
  }, [])
  return null
}
