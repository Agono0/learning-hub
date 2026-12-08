/**
 * English for the habit delete confirm and its two results (`apps/web/app/habits/page.tsx`). Keys are
 * prefixed `habits.delete.`; the page reads them through the translator it already holds, so the
 * dialog, its two buttons and the toast all follow the reader's language.
 *
 * They were three sentence constants in `apps/web/src/lib/habit-delete-copy.ts`, a module no lane
 * walked, that matched neither shape the unchecked-copy inventory scans for, and that the parity
 * count could not see: English-only copy in that position is invisible to all three.
 *
 * The body sentence carries the product rule (the server archives a habit that has logs rather than
 * erasing its history), so it is one sentence in both locales and neither says the log is removed
 * for good.
 *
 * A rule for whoever writes the next sentence here: a quantity that has no placeholder in the
 * English (the 90 days in the body) is written in Arabic words, not digits. An Arabic 90 in the
 * sentence is a number the reader's numeral preference can never reach, and the quality ratchet
 * reports it as a hardcoded quantity. تسعين يوم is the same fact, in a form the reader's setting can
 * never contradict.
 */
export const en: Record<string, string> = {
  'habits.delete.title': 'Delete this habit?',
  'habits.delete.body':
    'The habit leaves your list. If it has check-ins, the habit is archived and its 90-day log is kept; a habit with no history is deleted for good.',
  'habits.delete.keep': 'Keep habit',
  'habits.delete.confirm': 'Delete habit',
  'habits.delete.archived': 'Habit archived. Its check-in history is kept.',
  'habits.delete.deleted': 'Habit deleted. It had no history to keep.',
}
