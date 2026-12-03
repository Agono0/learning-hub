'use client'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

/**
 * Translator for the note system panels. The locale comes from the stored language setting, so the
 * panels follow the same language and layout direction as the rest of the app. `createTranslator`
 * returns an object, so callers destructure `t` from the result.
 */
export function useNotesText() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  return { t, dir, locale }
}
