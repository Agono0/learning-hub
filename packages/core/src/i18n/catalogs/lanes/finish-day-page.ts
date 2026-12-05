/**
 * Chrome for `/tasks/finish-day`: the close-out page's own words, in one place.
 *
 * The page renders a header, two outcome sentences that count what the pass moved, and the section
 * labels around them. The sentences carry plural blocks in both locales, because "1 task done" and
 * "3 tasks done" are different Arabic forms, not a suffix.
 */
export const en: Record<string, string> = {
  'dayclose.title': 'Finish the day',
  'dayclose.subtitle': 'Close out today, archive what is done, and set up tomorrow',
  'dayclose.closed':
    '{count, plural, zero {Day closed — nothing to mark done, {tracked} tracked.} one {Day closed — # task done, {tracked} tracked.} other {Day closed — # tasks done, {tracked} tracked.}}',
  'dayclose.archive':
    '{count, plural, zero {Auto-archive moved nothing into the archive and promoted {promoted} — the lists stay honest without you lifting a finger.} one {Auto-archive moved # task into the archive and promoted {promoted} — the lists stay honest without you lifting a finger.} other {Auto-archive moved # tasks into the archive and promoted {promoted} — the lists stay honest without you lifting a finger.}}',
  'dayclose.closeTheDay': 'Close the day',
  'dayclose.closeDate': 'Close {date}',
  'dayclose.back': 'Back to tasks',
  'dayclose.loadWhat': "today's tasks",
  'dayclose.stillOpenTitle': 'The day is still open',
  'dayclose.stillOpenBody':
    'The summary counts what you completed and tracked, the auto-archive pass files finished tasks away, and tomorrow gets planned below.',
  'dayclose.completedToday': 'Completed today',
  'dayclose.completedNone':
    'Nothing completed today — that is honest information too, not a failure.',
  'dayclose.stillOpenSection': 'Still open for today',
  'dayclose.clear': 'Today is fully clear.',
  'dayclose.tomorrow': '→ tomorrow',
  'dayclose.planTomorrow': 'Plan tomorrow',
}
