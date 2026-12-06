/**
 * A day field's own words (#3258).
 *
 * The vacation field on the decks page was a native `<input type="date">`, and Chrome renders that
 * control's placeholder and segment order from the browser's UI language, not from the document's
 * `lang` or the app's locale, so an Arabic page asked for `mm/dd/yyyy`. Measured on Chrome
 * 157.0.8103.78: `lang="ar-EG"` is ignored even though the element matches `:lang(ar)`, and a
 * `--lang=ar-EG` browser answers `2026/03/04`, which is year-first and still not this app's date.
 *
 * These helpers let the field own its instruction and its reading. The order comes from Intl for
 * the app locale rather than from a table here, so a locale the app adds later is covered without
 * an edit. Digits stay Latin, as UI chrome does everywhere else (spec 13.11).
 */

const DIGIT_GROUPS = /[\d\u0660-\u0669\u06F0-\u06F9]+/g
const BIDI_MARKS = /[\u061c\u200e\u200f]/g

/** The order this locale writes a numeric date in, read from Intl rather than assumed. */
export function dayFieldOrder(locale: string): Array<'day' | 'month' | 'year'> {
  return new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })
    .formatToParts(new Date(Date.UTC(2001, 10, 22)))
    .filter((part) => part.type === 'day' || part.type === 'month' || part.type === 'year')
    .map((part) => part.type as 'day' | 'month' | 'year')
}

/** A stored day key (`YYYY-MM-DD`) in the reader's own order, Gregorian, Latin digits. */
export function displayDay(isoDay: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    calendar: 'gregory',
    numberingSystem: 'latn',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
    .format(new Date(`${isoDay}T00:00:00`))
    .replace(BIDI_MARKS, '')
}

/** The field's own instruction: `dd/mm/yyyy` in Arabic, `mm/dd/yyyy` in English. */
export function dayPlaceholder(locale: string): string {
  const order = dayFieldOrder(locale)
  let index = 0
  return displayDay('2026-12-31', locale).replace(DIGIT_GROUPS, () => {
    const field = order[index++] ?? 'year'
    return field === 'day' ? 'dd' : field === 'month' ? 'mm' : 'yyyy'
  })
}

/** Latin digits for a value typed in Arabic-Indic numerals, so one parse covers both keyboards. */
function latinDigits(text: string): string {
  return text.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => {
    const code = digit.charCodeAt(0)
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660)
  })
}

/**
 * A typed day read in this locale's order, as a `YYYY-MM-DD` key, or null when the calendar has no
 * such day: February 30 reads as no day rather than as March 2.
 */
export function readTypedDay(text: string, locale: string): string | null {
  const groups = latinDigits(text).match(DIGIT_GROUPS)
  if (!groups || groups.length !== 3) return null
  const order = dayFieldOrder(locale)
  const fields: Record<string, number> = {}
  order.forEach((field, index) => {
    fields[field] = Number(groups[index])
  })
  const { year, month, day } = fields
  if (!year || !month || !day || year < 1000 || year > 9999) return null
  const probe = new Date(Date.UTC(year, month - 1, day))
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}
