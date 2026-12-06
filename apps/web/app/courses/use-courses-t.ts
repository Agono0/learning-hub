'use client'

/**
 * The translator for the courses pages. One hook, so a page and the small components inside it
 * resolve against the same locale and the same lanes (the import below registers them), instead of
 * each reading the stored locale on its own.
 */
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './courses-lane-catalogs'

export function useCoursesT() {
  const locale = useStoredSetting<string>('language.locale')
  return useAppTranslator(locale)
}
