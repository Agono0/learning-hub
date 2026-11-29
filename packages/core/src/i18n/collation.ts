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
