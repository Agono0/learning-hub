/**
 * Words for the teaching screens, looked up by catalog key.
 *
 * The teaching registry carries English as data. A screen asks the translator for the Arabic or
 * English under a key; when the translator has no such key it hands the key back, and the registry's
 * own English is shown instead. That keeps a new system readable before its keys land, and the
 * catalog test names the keys that are still missing.
 */
import type { MessageParams } from '@learning-hub/core/i18n'

export type CopyTranslate = (key: string, params?: MessageParams) => string

export function teachingCopy(
  translate: CopyTranslate,
  key: string,
  fallback: string,
  params?: MessageParams,
): string {
  const value = translate(key, params)
  return value === key || value === '' ? fallback : value
}
