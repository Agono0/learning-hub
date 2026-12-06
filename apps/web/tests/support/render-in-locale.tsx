/**
 * Render a component the way a reader of another language has it, not the way English does.
 *
 * Why this exists: an English render cannot reach an ICU plural block. English lanes register as
 * plain strings with `{count}` interpolation, so `count` is only ever interpolated; Arabic ships
 * the same key as a plural selector, and `packages/core/src/i18n/plural.ts` throws on a selector
 * that is not a finite number. A component that hands the selector over as a string therefore
 * renders in English and crashes in Arabic, and every test in this repo rendered in English.
 *
 * The Arabic catalog is already in the suite (`tests/setup/i18n-catalogs.ts` calls
 * `registerCatalog('ar', ar)`). What is missing is the locale: a component reads
 * `useStoredSetting('language.locale')`, which answers the registry default ('en') on the server
 * and in a node test, and only reads storage in an effect that `renderToString` never runs.
 * `readStoredSetting` remembers what it read in a module-level map that `useStoredSetting` starts
 * from, so priming that map with a fake `window` puts the component's *first* render in Arabic -
 * no effect, no DOM, no hydration pass.
 *
 * Usage:
 *
 *   const out = html(renderInLocale('ar', React.createElement(CloseDaySheet, { items })))
 *
 * Assert against the same catalog the component reads (`createTranslator('ar').t(key, args)`),
 * never against a typed-out Arabic string.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { isCatalogLoaded } from '@learning-hub/core/i18n'
import { readStoredSetting } from '@/lib/settings-store'

type Locale = 'en' | 'ar'

/** A `window` whose only setting is the interface language. Enough for `readStoredSetting`. */
function fakeWindowFor(locale: Locale): {
  localStorage: { getItem: (id: string) => string | null }
} {
  return {
    localStorage: {
      getItem: (id: string) => (id === 'language.locale' ? JSON.stringify(locale) : null),
    },
  }
}

/**
 * Points the stored-language map at `locale`, then puts the global back.
 *
 * The map is process-wide, so every call resets it afterwards: a test that rendered in Arabic must
 * not hand the next test an Arabic first paint.
 */
export function primeLocale(locale: Locale): void {
  if (!isCatalogLoaded(locale)) {
    throw new Error(
      `renderInLocale: the ${locale} catalog is not registered in this suite. ` +
        'tests/setup/i18n-catalogs.ts registers it for every test file; check setupFiles in vitest.config.ts.',
    )
  }
  const global = globalThis as unknown as { window?: unknown }
  const previous = global.window
  global.window = fakeWindowFor(locale)
  try {
    readStoredSetting('language.locale')
  } finally {
    if (previous === undefined) delete global.window
    else global.window = previous
  }
}

/** Server-render `element` with `locale` already in effect for its first render. */
export function renderInLocale(locale: Locale, element: React.ReactElement): string {
  primeLocale(locale)
  try {
    return renderToString(element)
  } finally {
    primeLocale('en')
  }
}
