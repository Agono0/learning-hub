/**
 * @file app-translator.ts
 * @description The one way apps/web builds a translator. Digits come from the stored
 * `language.numerals` preference, so a number written into a message uses the same numbering
 * system as every number the app formats on its own, and digits and separators always agree.
 * When the preference is unset (the 'auto' default) the output is byte-identical to a translator
 * built without the option.
 *
 * `createTranslator` is pure and store-free (core cannot read the settings store), so it takes the
 * preference as an input. Nothing in apps/web calls it directly: `scripts/check-translator-
 * construction.mjs` fails on a direct construction, and its target is zero.
 *
 * Two shapes, because the two contexts differ:
 *  - Components: `useAppTranslator(locale?)` in use-app-translator.ts. It reads the stored preference reactively and
 *    memoizes on [locale, numerals], so changing the preference re-renders every consumer. The
 *    locale argument is for components that take a `locale` prop; left out, it is the stored one.
 *  - Code with no component (a server handler, a helper): `createAppTranslator(locale, numerals)`.
 *    The preference is a required argument, not a default, so a caller has to say where its
 *    digits come from. A module-level default would be wrong on a server, where one process
 *    serves every browser.
 */
import { createTranslator, type Translator } from '@learning-hub/core/i18n'

const cache = new Map<string, Translator>()

/**
 * The reader's numeral preference, as far as a translator can act on it: `'latn'`, `'arab'`, or
 * `undefined` for anything else - the `'auto'` default, a value from an older client, junk in a
 * request body.
 *
 * A call site that is *told* the preference instead of reading the store passes it through here.
 * A server handler is the case that needs it: it has no settings store, but the runtime route is
 * handed the reader's numerals in the request body, and answering that reader in digits they did
 * not choose is the same mistake as answering in the wrong language. One funnel, so the value a
 * translator can act on is decided in this file and not at the call site.
 */
export function numeralsPreference(value: unknown): 'latn' | 'arab' | undefined {
  return value === 'latn' || value === 'arab' ? value : undefined
}

/** A translator for a locale and numeral preference. Translators are pure, so one is shared per pair. */
export function createAppTranslator(
  locale: string,
  /**
   * The reader's numerals, or nothing when the caller has none: `numeralsPreference` sanitizes both,
   * and a call site that passes `undefined` gets the same "auto" as one that passes a value nobody
   * chose. Typed to say so - the two server call sites that read a preference from a request hold
   * `string | undefined`, and narrowing here is what made them untypeable (#5186 follow-up).
   */
  numerals: string | undefined,
  options: {
    /**
     * A surface's own keys over the shared catalogs, usually a `layerCatalogs` view. Not cached:
     * the caller memoizes, because the view is live and two surfaces' views are not interchangeable.
     * The reading surface is the first caller (`components/reading/reading-locale.ts`), so a lane
     * its route loads after first paint resolves in a translator that was built before it landed.
     */
    catalogs?: Record<string, Record<string, string>>
    /** Group quantities in messages. Default false: an argument is often not a quantity (a year). */
    grouping?: boolean
  } = {},
): Translator {
  const grouping = options.grouping ?? false
  // 'auto' is the registry default, the value a reader who never set the preference has. It leaves
  // the option out, so createTranslator behaves exactly as it did before this factory existed
  // (numbers written as String() does: Latin, ungrouped). Only an explicit 'latn' or 'arab' changes
  // how a message writes a number. A new call site cannot forget the preference, and no screen
  // changes its digits for a reader who has not chosen one.
  const chosen = numeralsPreference(numerals)
  if (options.catalogs) {
    return createTranslator(locale, options.catalogs, { numerals: chosen, grouping })
  }
  const key = `${locale}\u0000${chosen ?? 'auto'}\u0000${grouping}`
  let hit = cache.get(key)
  if (!hit) {
    hit = createTranslator(locale, undefined, { numerals: chosen, grouping })
    cache.set(key, hit)
  }
  return hit
}
