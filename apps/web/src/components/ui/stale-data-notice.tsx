'use client'

import { useSyncExternalStore } from 'react'
import { cacheAgeParts, type CachedReadState } from '@/lib/offline-reads'
import {
  isServedFromCacheExpired,
  servedFromCacheAtFirstPaint,
  servedFromCacheSnapshot,
  subscribeServedFromCache,
} from '@/lib/served-from-cache'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import type { Translator } from '@learning-hub/core/i18n'

/**
 * The one line every screen that can show old data has to render.
 *
 * It exists so the sentence is written once and says the same true thing everywhere:
 * how old the answer is, and that the server was not reached. A screen that renders a
 * stale state without this is showing old data as if it were current. The age is a
 * plural catalog key (`stale.age.*`), so the Arabic forms follow the count, and the
 * digits in it come from the translator, which reads the stored `language.numerals`
 * preference (`useAppTranslator` -> `createAppTranslator`) - the same source every other
 * number on the screen uses.
 *
 * Two ways in, one sentence:
 *  - {@link StaleDataNotice} takes the state a cached read already carries
 *    (`loadCachedRead` / `useCachedRead` in `lib/offline-reads.ts`), for a surface that
 *    fell back to the local read cache;
 *  - {@link ServedFromCacheNotice} takes the fact the transport publishes when the
 *    service worker answered from its stored copy (`lib/served-from-cache.ts`), for every
 *    other screen. The app shell mounts it once, so a route does not have to remember.
 */
export function StaleDataNotice<T>({
  state,
  locale,
}: {
  state: CachedReadState<T>
  locale?: string
}) {
  const stored = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale ?? stored)
  if (state.status !== 'stale') return null
  return <StaleNoticeLine ageMs={state.ageMs} t={t} className="mt-2 text-sm text-tertiary" />
}

/**
 * The same sentence for a screen the worker answered from its saved copy.
 *
 * Mounted by the app shell (`components/AppShell.tsx`) for every route, because the surface that
 * shows a saved copy is whichever one the reader happened to open offline, and a per-screen call
 * site is exactly the thing that gets forgotten.
 */
export function ServedFromCacheNotice({ locale }: { locale?: string }) {
  const fact = useSyncExternalStore(
    subscribeServedFromCache,
    servedFromCacheSnapshot,
    servedFromCacheAtFirstPaint,
  )
  const stored = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale ?? stored)
  if (fact === null) return null
  // Measured at render time, not at publish time: a copy saved ten minutes ago is a different age
  // now, and the fact itself carries only when the worker wrote it.
  return (
    <StaleNoticeLine
      ageMs={Math.max(0, Date.now() - fact.cachedAtMs)}
      expired={isServedFromCacheExpired(fact)}
      t={t}
      className="mb-3 rounded-lg border border-(--border-subtle) bg-(--bg-subtle) px-3 py-2 text-sm text-secondary"
    />
  )
}

/**
 * The sentence itself: the age as a plural catalog key, inside the one notice string.
 */
function StaleNoticeLine({
  ageMs,
  expired = false,
  t,
  className,
}: {
  ageMs: number
  expired?: boolean
  t: Translator['t']
  className: string
}) {
  if (expired) return null
  const { unit, n } = cacheAgeParts(ageMs)
  const age = unit === 'moments' ? t('stale.age.moments') : t(`stale.age.${unit}`, { n })
  return (
    <p className={className} role="status">
      {t('stale.notice', { age })}
    </p>
  )
}
