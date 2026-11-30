'use client'
import { createTranslator } from '@learning-hub/core'
import { useStoredSetting } from '@/lib/settings-store'

/**
 * Translator for the note system panels. The locale comes from the stored language setting, so the
 * panels follow the same language and layout direction as the rest of the app. `createTranslator`
 * returns an object, so callers destructure `t` from the result.
 */
export function useNotesText() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = createTranslator(locale)
  return { t, dir, locale }
}
