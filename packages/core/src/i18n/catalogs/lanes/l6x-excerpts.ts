/**
 * Message keys owned by lane 6x for quote and excerpt tools (spec 18.44 QTA-001 to QTA-008).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l6x.excerpts.fairUse':
    'This quote is {words} words, over the {limit} word mark. Quoting briefly is usually kinder to the source.',
  'l6x.excerpts.tooLong': 'That selection is {chars} characters. A quote can be up to {max}.',
  'l6x.excerpts.stale': 'The source text has changed since you quoted it.',
  'l6x.excerpts.moved': 'The quote moved in the source.',
  'l6x.excerpts.orphan': 'The quoted text is no longer in the source.',
  'l6x.excerpts.missingMeta': 'Missing {fields}',
  'l6x.excerpts.pinPickerLabel': 'Quote to pin',
  'l6x.excerpts.unpinQuoteAria': 'Unpin quote by {author}',
  'l6x.excerpts.counts':
    '{count, plural, zero {no quotes} one {# quote} two {# quotes} few {# quotes} many {# quotes} other {# quotes}}',
}
