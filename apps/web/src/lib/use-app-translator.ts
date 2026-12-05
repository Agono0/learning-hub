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
import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { createAppTranslator } from '@/lib/app-translator'
import { SETTINGS_CHANGED_EVENT, useStoredSetting } from '@/lib/settings-store'
import { ensureAllLanes, type Translator } from '@learning-hub/core/i18n'

/**
 * Counts every catalog announcement. `useAppTranslator` subscribes to it with
 * `useSyncExternalStore`, so a lane (or the Arabic chunk) that lands after first paint re-renders
 * every translator consumer and the memoized translator is rebuilt against the live catalogs.
 *
 * The settings event alone is not that re-render: a component whose only state is
 * `useStoredSetting('language.locale')` handles the event by re-reading the same value, React
 * bails out of the render, and the raw keys would otherwise stay on screen for good. The counter
 * changes on every announcement, so the subscription always sees a new snapshot.
 */
let catalogsVersion = 0
const catalogsListeners = new Set<() => void>()

function subscribeCatalogsVersion(listener: () => void): () => void {
  catalogsListeners.add(listener)
  return () => {
    catalogsListeners.delete(listener)
  }
}

function catalogsVersionNow(): number {
  return catalogsVersion
}

/** The server render and the first client paint agree: no catalog has landed yet. */
function catalogsVersionAtFirstPaint(): number {
  return 0
}

/**
 * Re-resolves every screen that already rendered when a catalog lands. The version bump is the
 * re-render path (see above); the stored-setting event stays for the listeners that re-read a
 * setting on it.
 */
export function announceCatalogsChanged(): void {
  catalogsVersion += 1
  for (const listener of [...catalogsListeners]) listener()
  // `source: 'catalog'` says what this event is: no setting was written. The settings sync
  // listens on the same event and would otherwise queue the interface language it happens to
  // see for sending to the server, which pushed the default "en" from every English page and
  // then pulled it over a device that had stored "ar" (settings-sync.ts, onChanged).
  window.dispatchEvent(
    new CustomEvent(SETTINGS_CHANGED_EVENT, {
      detail: { id: 'language.locale', source: 'catalog' as const },
    }),
  )
}

/**
 * Re-resolves every screen that already rendered after English lanes land.
 * `announceCatalogsChanged` under its lane name: both the per-surface `ensureLanes`
 * (`useReadingTranslator`) and the load-everything path below end here.
 */
export function announceLanesLoaded(): void {
  announceCatalogsChanged()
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
  // Bump-and-rebuild when a catalog lands after first paint. This subscription is the only
  // re-render path that does not depend on a stored value actually changing.
  const version = useSyncExternalStore(
    subscribeCatalogsVersion,
    catalogsVersionNow,
    catalogsVersionAtFirstPaint,
  )
  const active = locale ?? storedLocale
  const ownLanes = catalogs !== undefined
  useEffect(() => {
    if (!ownLanes) loadEveryLane()
  }, [ownLanes])
  return useMemo(() => {
    // The translator reads the live catalogs, so rebuilding is what a new version is for; the
    // value itself is the signal, not an input.
    void version
    return createAppTranslator(active, numerals, catalogs ? { catalogs } : {})
  }, [active, numerals, catalogs, version])
}
