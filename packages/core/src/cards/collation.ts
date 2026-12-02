/**
 * Card-text ordering for the browser list (spec 10.40 LCL-001 and LCL-003).
 *
 * The rule, stated once here and repeated in the sort control's hint:
 *
 *   1. Script groups. Rows whose text opens in the reader's own script come first, then the
 *      other script, then anything that opens with neither (digits, punctuation). A mostly
 *      Arabic deck therefore reads as Arabic rows, then Latin rows, instead of the two
 *      interleaving into noise.
 *   2. Inside a group, text compares with the locale's own collation. Case, tatweel and
 *      diacritics do not affect the order, and a run of digits compares by value, so chapter 2
 *      sits before chapter 10 and Arabic-Indic digits count as their Latin value.
 *   3. Equal text breaks the tie on the card id, ascending, in both directions. That is what
 *      makes paging stable: two equal rows never swap places between pages.
 *
 * This is the same shape as the LAN-007 helper in `i18n/collation.ts` (Intl.Collator with
 * `numeric`), with two card-specific additions the browser needs: the script grouping and the
 * id tie-break. The collator is `sensitivity: 'base'` there and here, so marks never split a
 * list, which is what LCL-001 rule 2 asks for.
 */

const collators = new Map<string, Intl.Collator>()

function collatorFor(locale: string): Intl.Collator {
  const key = locale || 'en'
  let collator = collators.get(key)
  if (!collator) {
    collator = new Intl.Collator(key, { numeric: true, sensitivity: 'base' })
    collators.set(key, collator)
  }
  return collator
}

const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/
const LATIN_SCRIPT = /[A-Za-z\u00C0-\u024F]/
/** Digits in either script open no script of their own, so a numeral joins the number run. */
const DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/

/** Which script a string opens in. Digits and punctuation open nothing, so they are 'other'. */
export function scriptOf(text: string): 'arabic' | 'latin' | 'other' {
  for (const char of text) {
    if (DIGIT.test(char)) continue
    if (ARABIC_SCRIPT.test(char)) return 'arabic'
    if (LATIN_SCRIPT.test(char)) return 'latin'
  }
  return 'other'
}

export type TextOrder = {
  /** The reader's language, as a BCP-47 tag. Its collation orders the text. */
  locale: string
  /** 'asc' or 'desc'. Direction flips the text comparison inside a group, never the tie-break. */
  direction?: 'asc' | 'desc'
  /** The reader's own script, which sorts first. Defaults from the locale. */
  primary?: 'arabic' | 'latin'
}

export type OrderableCard = { id: number; text: string }

/** 0 for the reader's script, 1 for the other one, 2 for neither. */
export function groupRank(text: string, primary: 'arabic' | 'latin'): number {
  const script = scriptOf(text)
  if (script === primary) return 0
  if (script === 'other') return 2
  return 1
}

/** Compare two strings inside one script group: locale collation, digits by value. */
export function compareInGroup(a: string, b: string, locale: string): number {
  return collatorFor(locale).compare(a, b)
}

/**
 * The comparator the browser list uses. Deterministic: the same rows, locale and direction give
 * the same order on every device, because every comparison ends on the card id.
 */
export function cardTextComparator(
  order: TextOrder,
): (a: OrderableCard, b: OrderableCard) => number {
  const primary =
    order.primary ?? (order.locale.toLowerCase().startsWith('ar') ? 'arabic' : 'latin')
  const direction = order.direction === 'desc' ? -1 : 1
  const collator = collatorFor(order.locale)
  return (a, b) => {
    const groupA = groupRank(a.text, primary)
    const groupB = groupRank(b.text, primary)
    if (groupA !== groupB) return groupA < groupB ? -1 : 1
    const byText = collator.compare(a.text, b.text)
    if (byText !== 0) return direction * byText
    // Tie-break: id ascending in both directions, so paging never repeats or drops a row.
    return a.id - b.id
  }
}

/** Sort cards by their text, returning a new array and leaving the input untouched. */
export function sortCardsByText<T extends OrderableCard>(
  cards: readonly T[],
  order: TextOrder,
): T[] {
  return [...cards].sort(cardTextComparator(order))
}
