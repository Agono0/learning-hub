'use client'

/**
 * The translator every reading panel shares.
 *
 * The app renders in the interface's language, so the panels read the stored `language.locale`
 * setting (as the reading page does) and hand the catalog the same locale the page is drawn in. Reading it on the
 * client (instead of at import time) is what keeps the server render and the hydrated one identical.
 *
 * The surface also carries its own lane list (`./reading-lanes`), and hands the translator a live
 * view of the catalogs rather than the default one: `ensureLanes` fills the surface's English lanes
 * into the shared catalog after mount, and the view reads that catalog live, so a lane that lands
 * after this translator was built still resolves instead of staying a key for good. Nothing waits
 * for the lanes before paint, and the server render is untouched: the first paint is English, the
 * same shape the Arabic chunk already has (`LocaleBootstrap` -> `ensureCatalog`).
 *
 * The own layer in the view is empty because every word this surface paints lives in a lane, not in
 * a map of its own. It is passed all the same: a translator bound to the surface's view is what lets
 * a later slice hand it maps without touching a call site, and the identity of the view is stable so
 * `useAppTranslator`'s memo on it holds.
 */
import { useEffect } from 'react'
import { type Translator } from '@learning-hub/core/i18n'
import { ensureLanes, layerCatalogs } from '@learning-hub/core/i18n'
import { useStoredSetting } from '@/lib/settings-store'
import { announceLanesLoaded, useAppTranslator } from '@/lib/use-app-translator'
import { READING_LANES } from './reading-lanes'

/** One view per module, so the translator memo sees the same object on every render. */
const READING_CATALOGS = layerCatalogs({ en: {} })

export function useReadingTranslator(): Translator {
  // The stored locale setting, so a live language switch reaches panels that are already mounted.
  const locale = useStoredSetting<string>('language.locale')
  // The surface's English lanes, loaded once for the page rather than per panel. `ensureLanes`
  // dedupes an in-flight lane and treats an eager one as already here, so a second caller is free.
  useEffect(() => {
    void ensureLanes(READING_LANES)
      .then(announceLanesLoaded)
      .catch(() => {
        // A lane that will not load leaves its keys showing as keys, which is the catalog's documented
        // fallback, so there is nothing to recover and nothing to retry here. The manifest itself is
        // gate-checked (`check:surface-lanes`, reading-surface-lanes.test.ts), so this is a chunk that
        // failed, not a name that is wrong.
      })
  }, [])
  return useAppTranslator(locale, READING_CATALOGS)
}
