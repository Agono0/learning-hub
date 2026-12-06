'use client'

import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './tasks-lane-catalogs'

/** The translator and the locale facts every tasks row and panel needs, in one call. */
export function useTasksText() {
  const locale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  const { t } = useAppTranslator(locale)
  return { t, locale: locale ?? 'en', numerals }
}
