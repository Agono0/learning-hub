'use client'

/**
 * @file use-app-translator.ts
 * @description The component shape of the one translator factory (see app-translator.ts). It reads
 * the stored `language.locale` and `language.numerals` reactively and memoizes on both, so changing
 * the numerals preference re-renders every consumer. A component that takes a `locale` prop passes
 * it; left out, the stored locale is used.
 *
 * A surface that carries its own lane list passes its catalog view as the second argument
 * (`layerCatalogs`, catalogs/registry.ts), and the memo holds on that object's identity: pass a
 * module-level constant, not a view built during render, or every render gets a new translator.
 */
import { useEffect, useMemo } from 'react'
import { createAppTranslator } from '@/lib/app-translator'
import { SETTINGS_CHANGED_EVENT, useStoredSetting } from '@/lib/settings-store'
import { ensureAllLanes, type Translator } from '@learning-hub/core/i18n'

/**
 * Re-resolves every screen that already rendered after English lanes land. The stored-setting
 * subscription is the re-render path the Arabic chunk already uses (`LocaleBootstrap`), so a lane
 * that arrives after first paint swaps its keys for words the same way.
 */
export function announceLanesLoaded(): void {
  window.dispatchEvent(
    new CustomEvent(SETTINGS_CHANGED_EVENT, { detail: { id: 'language.locale' } }),
  )
}

let everyLane: Promise<void> | undefined

/**
 * A caller without a lane list reads the default catalogs, which start as the eager core only. It
 * gets every English lane after mount, once for the page, so no key stays a key. A surface that
 * knows its lanes passes a `layerCatalogs` view and loads just those (`useReadingTranslator`).
 */
function loadEveryLane(): void {
  everyLane ??= ensureAllLanes()
    .then(announceLanesLoaded)
    .catch(() => {
      everyLane = undefined
    })
}

export function useAppTranslator(
  locale?: string,
  catalogs?: Record<string, Record<string, string>>,
): Translator {
  const storedLocale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  const active = locale ?? storedLocale
  const ownLanes = catalogs !== undefined
  useEffect(() => {
    if (!ownLanes) loadEveryLane()
  }, [ownLanes])
  return useMemo(
    () => createAppTranslator(active, numerals, catalogs ? { catalogs } : {}),
    [active, numerals, catalogs],
  )
}
