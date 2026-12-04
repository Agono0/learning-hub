'use client'

import { cacheAgeParts, type CachedReadState } from '@/lib/offline-reads'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useStoredSetting } from '@/lib/settings-store'

/**
 * The one line every screen that can show old data has to render.
 *
 * It exists so the sentence is written once and says the same true thing everywhere:
 * how old the answer is, and that the server was not reached. A screen that renders a
 * stale state without this is showing old data as if it were current. The age is a
 * plural catalog key (`stale.age.*`), so the Arabic forms follow the count.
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
  const { unit, n } = cacheAgeParts(state.ageMs)
  const age = unit === 'moments' ? t('stale.age.moments') : t(`stale.age.${unit}`, { n })
  return (
    <p className="mt-2 text-sm text-tertiary" role="status">
      {t('stale.notice', { age })}
    </p>
  )
}
