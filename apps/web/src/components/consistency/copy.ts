/**
 * The consistency screen's translator (PLN-242).
 *
 * The strings live in the lane catalog `packages/core/src/i18n/catalogs/lanes/l11b-consistency.ts`,
 * registered in `lanes/index.ts`, so `createTranslator` resolves them from the catalog like every
 * other screen. Nothing is duplicated here: a local copy would be a second source of truth for the
 * same sentences, and the Arabic would drift the first time one of them was edited.
 */
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'

export type ConsistencyCopy = ReturnType<typeof translator>

function translator(locale: string) {
  return createTranslator(locale)
}

/** The screen's translator. `locale` overrides the stored setting (render tests). */
export function useConsistencyCopy(locale?: string) {
  const stored = useStoredSetting<string>('language.locale')
  return translator(locale ?? stored)
}
