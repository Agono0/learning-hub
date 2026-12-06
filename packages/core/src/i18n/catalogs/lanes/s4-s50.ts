/**
 * Message keys owned by slice S4-S50 (section 4 leftovers: page titles, load failures, retry and
 * offline wording). Add keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  's4.page.peer.title': 'Peer Instruction',
  's4.page.peer.subtitle':
    'Vote on a ConcepTest alone, talk it through with a peer, then vote again and see what you gained (Mazur, 1997).',
  's4.page.pf.title': 'Productive Failure',
  's4.page.pf.subtitle':
    'Try the problem before you are taught the method, then consolidate with the canonical solution (Kapur, 2008).',
  's4.failure.retry': 'Try again',
  's4.failure.what.levelStreak': 'your level and streak',
  's4.failure.what.quests': 'your daily quests',
  's4.failure.what.goals': 'your goals',
  's4.failure.what.projects': 'your projects',
  's4.failure.what.tags': 'your tags',
  's4.failure.what.achievements': 'your achievements',
  's4.failure.what.commitments': 'your commitment contracts',
  's4.failure.what.season': 'your season progress',
  's4.failure.what.physio': 'your physiology log',
  'physiology.log.today': "Today's log",
  'physiology.log.savingTo':
    'Saving to {date}. These numbers are entered by you, not measured. A blank field keeps what was saved before.',
  'physiology.log.caffeineCutoff': 'caffeine cutoff (0-23h) · stored only',
  'physiology.log.save': 'Save log',
  'physiology.log.noCutoff': 'No cutoff logged yet.',
  'physiology.log.ownRecord': 'Kept as your own record. The app does not advise on caffeine.',
  'physiology.log.arousalZone': 'Yerkes-Dodson zone',
  'physiology.log.deleteDay': 'Delete day',
  'physiology.log.showOlder': 'Show older',
  's4.failure.what.telemetry': 'your review-log telemetry',
  's4.failure.what.commentInbox': 'your comment inbox',
  's4.failure.what.orphans': 'the orphaned comments',
  's4.difficulty.offlineTitle': 'Waiting for a connection',
  's4.difficulty.offlineBody':
    'You are offline. Your review-log audit loads as soon as you are back online.',
}
