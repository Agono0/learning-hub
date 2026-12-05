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
import { ensureCatalog, isCatalogLoaded } from '@learning-hub/core/i18n/index'
import { SETTINGS_CHANGED_EVENT, readStoredSetting } from '@/lib/settings-store'
import { bootDirection, resolveDocumentLocale } from '@/lib/locale-init'
import { announceCatalogsChanged } from '@/lib/use-app-translator'
import { markStartup } from '@/lib/startup-timing'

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

/**
 * Loads the stored locale's catalog chunk and then re-resolves the screens that already rendered.
 *
 * The first client paint is always the registry default: `useStoredSetting` renders the default and
 * swaps to the stored value after mount, so Arabic is never needed before that swap. This starts the
 * chunk as early as it can and announces the load, so the strings that were resolved while only
 * English was in memory are resolved again with Arabic present.
 */
async function loadStoredCatalog(): Promise<void> {
  const locale = readStoredSetting<string>('language.locale')
  if (isCatalogLoaded(locale)) return
  if (await ensureCatalog(locale)) {
    markStartup('catalog.ready')
    // The version bump, not only the event: a screen whose every state re-reads the same stored
    // value bails out of the event's render, and its English strings would stay for good
    // (use-app-translator.ts).
    announceCatalogsChanged()
  }
}

// Module scope, not an effect: this runs when the initial client chunk is evaluated, before
// hydration, so the Arabic chunk is already in flight by the time a screen renders. It never runs
// on the server, where the locale is not known (it lives in localStorage, not a cookie).
if (typeof window !== 'undefined') {
  markStartup('catalog.start')
  void loadStoredCatalog()
}

export function LocaleBootstrap() {
  useEffect(() => {
    applyDocumentLocale()
    void loadStoredCatalog()
    window.addEventListener(SETTINGS_CHANGED_EVENT, applyDocumentLocale)
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, applyDocumentLocale)
  }, [])
  return null
}
