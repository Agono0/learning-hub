/**
 * Message keys owned by lane 7a for gentle reading prompts (spec 18.60 NDG-001 to NDG-007).
 * Add this lane's keys here, in both locales, and nowhere else. Wording here must pass lintPrompt.
 */
export const en: Record<string, string> = {
  'l7a.prompts.resume': 'Pick up {title} where you left off, {percent}% read.',
  'l7a.prompts.review':
    '{count, plural, zero {no items are ready to review.} one {# item is ready to review.} two {# items are ready to review.} few {# items are ready to review.} many {# items are ready to review.} other {# items are ready to review.}}',
  'l7a.prompts.tidy':
    '{count, plural, zero {no short highlights} one {# short highlight} two {# short highlights} few {# short highlights} many {# short highlights} other {# short highlights}} sit next to each other. Merge them?',
  'l7a.prompts.a11y': 'Text is small for your system setting. Use a larger size in the reader?',
  'l7a.prompts.later': 'Later',
  'l7a.prompts.never': 'Never show this',
}
