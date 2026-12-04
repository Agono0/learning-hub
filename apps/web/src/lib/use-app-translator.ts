'use client'

/**
 * @file use-app-translator.ts
 * @description The component shape of the one translator factory (see app-translator.ts). It reads
 * the stored `language.locale` and `language.numerals` reactively and memoizes on both, so changing
 * the numerals preference re-renders every consumer. A component that takes a `locale` prop passes
 * it; left out, the stored locale is used.
 *
 * A surface that carries its own lane list passes its catalog view as the second argument
 * (`layerCatalogs`, catalogs/registry.ts), and the memo holds on that object's identity: pass a
 * module-level constant, not a view built during render, or every render gets a new translator.
 */
import { useMemo } from 'react'
import { createAppTranslator } from '@/lib/app-translator'
import { useStoredSetting } from '@/lib/settings-store'
import type { Translator } from '@learning-hub/core/i18n'

export function useAppTranslator(
  locale?: string,
  catalogs?: Record<string, Record<string, string>>,
): Translator {
  const storedLocale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  const active = locale ?? storedLocale
  return useMemo(
    () => createAppTranslator(active, numerals, catalogs ? { catalogs } : {}),
    [active, numerals, catalogs],
  )
}
