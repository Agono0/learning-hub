/**
 * TXM-003: look a word up in the platform dictionary. No paid service is
 * called (rule 1); when the platform has no dictionary for the language the
 * answer is a fallback message, never a blank panel.
 */
export interface LookupPlan {
  status: 'lookup' | 'fallback'
  term: string
  language: string
}

export function planDictionaryLookup(
  term: string,
  options: { language: string; available?: boolean },
): LookupPlan {
  const cleaned = term.trim()
  const language = options.language || 'en'
  if (options.available === false || cleaned === '') {
    return { status: 'fallback', term: cleaned, language }
  }
  return { status: 'lookup', term: cleaned, language }
}
