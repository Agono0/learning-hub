'use client'

/**
 * The locale a surface paints in: the prop when a caller passes one, the stored `language.locale`
 * when it does not, and English only when this device has stored nothing at all.
 *
 * `locale ?? 'en'` written where the value is used skips the stored setting, so a component that
 * omitted the prop pinned itself to English for a reader whose app is in Arabic (#5127). A prop
 * comes through here and there is one place the fallback can happen.
 */
import { useStoredSetting } from '@/lib/settings-store'

export function useResolvedLocale(locale?: string | null): string {
  const stored = useStoredSetting<string>('language.locale')
  return locale ?? stored ?? 'en'
}
