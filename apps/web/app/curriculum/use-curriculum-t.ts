'use client'

/** The translator for the curriculum page: the stored locale, against this surface's lanes. */
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './curriculum-lane-catalogs'

export function useCurriculumT() {
  const locale = useStoredSetting<string>('language.locale')
  return useAppTranslator(locale)
}
