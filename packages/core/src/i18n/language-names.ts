/**
 * Learning HUB: a language code shown to a person.
 *
 * `language` on a course is a stored code (`ar`, `en`), and a screen that prints it raw shows a
 * data value: an Arabic reader gets "AR". The name of a language is what `Intl.DisplayNames` is
 * for, so it comes from there in the reader's own language - العربية in Arabic, English in English,
 * الإنجليزية for `en` on an Arabic screen - instead of a table of names in the catalogs that would
 * have to list every code a course can carry.
 *
 * An unknown, malformed or empty code is not an error: it falls back to the code upper-cased, which
 * is what the screens showed before this existed. A name is a content string, so a surface that
 * prints it sets its own direction from the text (see `autoDirection` in `./direction-rules`).
 */
export function languageName(code: string | null | undefined, locale: string): string | null {
  if (typeof code !== 'string' || code.trim() === '') return null
  const tag = code.trim()
  try {
    const names = new Intl.DisplayNames([locale], { type: 'language', fallback: 'code' })
    const name = names.of(tag)
    return typeof name === 'string' && name !== '' && name !== tag ? name : tag.toUpperCase()
  } catch {
    return tag.toUpperCase()
  }
}
