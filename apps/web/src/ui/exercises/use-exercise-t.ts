'use client'

/** The translator for the shared exercise renderer: the stored locale, against the `ui-exercises` lane. */
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../lane-catalogs/ui-exercises'

export function useExerciseT() {
  const locale = useStoredSetting<string>('language.locale')
  return useAppTranslator(locale)
}
