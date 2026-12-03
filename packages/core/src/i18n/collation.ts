/** Learning HUB: locale-aware text ordering (LAN-007). Helper only. */

/** Compares two strings in a locale: numeric runs by value, accents significant. */
export function compareText(a: string, b: string, locale: string): number {
  return new Intl.Collator(locale, { numeric: true, sensitivity: 'accent' }).compare(a, b)
}

/** Returns a new array ordered by the text `key` yields; stable for equal text. */
export function sortByText<T>(items: readonly T[], key: (item: T) => string, locale: string): T[] {
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'accent' })
  return items
    .map((item, index) => ({ item, index }))
    .sort((x, y) => collator.compare(key(x.item), key(y.item)) || x.index - y.index)
    .map((entry) => entry.item)
}

/** The script a string is written in, which is what a mixed list groups by (TZN-007 rule 3). */
export type ScriptGroup = 'arabic' | 'latin' | 'other'

/** True for the code points that carry Arabic script, including the presentation forms. */
function isArabicCodePoint(code: number): boolean {
  return (
    (code >= 0x0600 && code <= 0x06ff) ||
    (code >= 0x0750 && code <= 0x077f) ||
    (code >= 0x08a0 && code <= 0x08ff) ||
    (code >= 0xfb50 && code <= 0xfdff) ||
    (code >= 0xfe70 && code <= 0xfeff)
  )
}

/** True for the code points that carry Latin script, including the accented ranges. */
function isLatinCodePoint(code: number): boolean {
  return (
    (code >= 0x41 && code <= 0x5a) ||
    (code >= 0x61 && code <= 0x7a) ||
    (code >= 0x00c0 && code <= 0x024f) ||
    (code >= 0x1e00 && code <= 0x1eff)
  )
}

/**
 * The script a string is written in, from its first letter. A string with no letter at all, such as a
 * number or a date, is `other`, which groups it after the scripts rather than mixing it into them.
 */
export function scriptGroup(text: string): ScriptGroup {
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0
    if (isArabicCodePoint(code)) return 'arabic'
    if (isLatinCodePoint(code)) return 'latin'
  }
  return 'other'
}

/** The order script groups appear in, with the reader's own script first (TZN-007 rule 3). */
export function scriptOrder(locale: string): ScriptGroup[] {
  const own = locale.split('-')[0]!.toLowerCase() === 'ar' ? 'arabic' : 'latin'
  const other: ScriptGroup = own === 'arabic' ? 'latin' : 'arabic'
  return [own, other, 'other']
}

/**
 * Compares two strings in a locale, grouping mixed lists by script first (TZN-007 rule 3).
 *
 * Within a group the locale's own rules decide, and across groups the reader's script comes first, so a
 * list of Arabic and Latin names reads as two runs rather than as one interleaved alphabet that belongs
 * to neither.
 */
export function compareMixed(a: string, b: string, locale: string): number {
  const order = scriptOrder(locale)
  const groupA = order.indexOf(scriptGroup(a))
  const groupB = order.indexOf(scriptGroup(b))
  if (groupA !== groupB) return groupA - groupB
  return compareText(a, b, locale)
}

/** Orders items by a text key, grouping by script and stable for equal text (TZN-007 rule 3). */
export function sortMixedByText<T>(
  items: readonly T[],
  key: (item: T) => string,
  locale: string,
): T[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((x, y) => compareMixed(key(x.item), key(y.item), locale) || x.index - y.index)
    .map((entry) => entry.item)
}
