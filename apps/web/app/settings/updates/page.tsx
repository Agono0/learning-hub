'use client'

import dynamic from 'next/dynamic'
import { useEffect } from 'react'
import { ensureLanes, layerCatalogs, type Translator } from '@learning-hub/core/i18n'
import { useStoredSetting } from '@/lib/settings-store'
import { announceLanesLoaded, useAppTranslator } from '@/lib/use-app-translator'
import { UPDATES_LANES } from './updates-lanes'

// Both panels read settings through the settings store, which carries the settings registry and
// its schema library with it. Each panel is its own chunk, so the first load of this route does
// not fetch the settings chain before it paints (#2294).
const PlatformUpdatePanel = dynamic(
  () => import('@/components/PlatformUpdatePanel').then((m) => m.PlatformUpdatePanel),
  { ssr: false },
)
const ReleaseReadinessPanel = dynamic(
  () => import('@/components/ReleaseReadinessPanel').then((m) => m.ReleaseReadinessPanel),
  { ssr: false },
)

/**
 * This surface's catalog view. The own layer is empty because every word the route paints lives in
 * one of `UPDATES_LANES`, not in a map of its own: an empty map here means "no local overrides",
 * not "nothing to show". It is passed all the same, because a translator bound to a view is the
 * thing that tells `useAppTranslator` which lanes to read.
 */
const UPDATES_CATALOGS = layerCatalogs({ en: {} })

/**
 * A shell only. The panels carry the questions and their answers; this route exists so the
 * decisions about an update, and the checks a release has to pass, are reachable by name rather
 * than only from a release note.
 */
export default function UpdatesSettingsPage() {
  const locale = useStoredSetting<string>('language.locale')
  // The route's two lanes, loaded once for the page. This call site is the guard against the
  // expensive fallback: `useAppTranslator` with no catalog view pulls every English lane after
  // mount (331 files, 2,043,151 bytes of lane source, measured 2026-12-08) to paint 62 keys from
  // two lanes, and nothing on screen looks wrong when it does. No gate would catch a fallback to
  // the bare hook here, so this comment and the shared translator below are what hold it.
  useEffect(() => {
    void ensureLanes(UPDATES_LANES)
      .then(announceLanesLoaded)
      .catch(() => {
        // A lane that will not load leaves its keys showing as keys, which is the catalog's
        // documented fallback, so there is nothing to recover and nothing to retry here.
      })
  }, [])
  const translator: Translator = useAppTranslator(locale, UPDATES_CATALOGS)
  return (
    <div className="flex w-full flex-col gap-6">
      <PlatformUpdatePanel translator={translator} />
      <ReleaseReadinessPanel translator={translator} />
    </div>
  )
}
