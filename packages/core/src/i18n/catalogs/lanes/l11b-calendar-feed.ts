/**
 * Message keys owned by lane 11b for the subscribable calendar feed (spec 10.54). Add this lane's
 * keys here, in both locales, and nowhere else: no other lane edits this file, so parallel PRs never
 * conflict on the catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l11b.settingsSearch.label': 'Find a setting',
  'l11b.settingsSearch.placeholder': 'Find a setting by name',
  'l11b.settingsSearch.results': '{count, plural, one {# setting found} other {# settings found}}',
  'l11b.settingsSearch.empty': 'No setting matches that name.',
  'l11b.sectionReset.action': 'Reset section',
  'l11b.sectionReset.title': 'Reset this section to its defaults?',
  'l11b.sectionReset.body':
    '{count, plural, one {# setting will change.} other {# settings will change.}}',
  'l11b.sectionReset.confirm': 'Reset section',
  'l11b.sectionReset.cancel': 'Keep my settings',
  'l11b.feed.title': 'Subscribe to your calendar',
  'l11b.feed.hint':
    'Paste this address into Google Calendar, Apple Calendar or Outlook and your exams, study blocks and due cards appear there. Anyone who has the address can read those dates, so treat it like a password: make a new one whenever you need to.',
  'l11b.feed.reminderNote':
    'Reminders for these dates follow your calendar app settings, not this app.',
  'l11b.feed.addressFor': 'Address for {label}',
  'l11b.feed.shownOnce':
    'Copy it now. The address is stored only as a hash, so this is the one time it can be shown. If you lose it, make a new one.',
  'l11b.feed.copy': 'Copy address',
  'l11b.feed.copied': 'Copied',
  'l11b.feed.loading': 'Loading addresses…',
  'l11b.feed.empty': 'No feed addresses yet',
  'l11b.feed.emptyBody':
    'Make one below and add it to your phone or desktop calendar app. It updates on its own.',
  'l11b.feed.stopped': 'Stopped — a calendar app using it no longer updates',
  'l11b.feed.lastRead': 'Last read {when}',
  'l11b.feed.never': 'never',
  'l11b.feed.made': 'Made {when}',
  'l11b.feed.stopAsk': 'Stop this address?',
  'l11b.feed.stopYes': 'Stop it',
  'l11b.feed.stopNo': 'Keep it',
  'l11b.feed.rotate': 'New address',
  'l11b.feed.stop': 'Stop this address',
  'l11b.feed.labelField': 'Name this address',
  'l11b.feed.labelPlaceholder': 'My phone',
  'l11b.feed.create': 'Make an address',
  'l11b.feed.scopes': 'What it shows',
  'l11b.feed.scope.exams': 'Exam dates',
  'l11b.feed.scope.plan': 'Study plan',
  'l11b.feed.scope.due': 'Cards due',
  'l11b.feed.scopesCount':
    '{count, plural, =0 {nothing} one {# part of your calendar} other {# parts of your calendar}}',
  'l11b.feed.err.label': 'Give the address a name so you can tell them apart.',
  'l11b.feed.err.load': 'The feed addresses could not be loaded.',
  'l11b.feed.err.create': 'That address was not made. Try again.',
  'l11b.feed.err.rotate': 'The address was not changed. Try again.',
  'l11b.feed.err.stop': 'That address was not stopped. Try again.',
  'l11b.feed.err.copy': 'The address could not be copied. Select it and copy it by hand.',
  'settings.privacy.networkBlocked.audienceNote':
    'Blocking a category stops this device talking to those services. What you would have sent them stops, and so does what they would have sent you.',
  'settings.shared.heading': 'Shared space',
  'settings.shared.intro': 'What other people see when your screen is shared.',
  'settings.focus.shared.enabled.audienceNote':
    'Anyone who can see your screen sees the session. This changes what is on it, not who is in the room.',
  'settings.focus.shared.hide-title.audienceNote':
    'The title is replaced with a neutral label, so the people around you see that a session is running without seeing what it is about.',
  'settings.sounds.heading': 'Sounds',
  'settings.sounds.intro':
    "The app's own cues. They play only while a session is open, and every cue also shows a line on screen.",
  'settings.sounds.volumeValue': '{percent}%',
  // In-app notices (SET-006 follow-up): deliberately different words from the
  // reminder controls above them, because they are a different channel.
  'settings.inAppNotices.heading': 'While the app is open',
  'settings.inAppNotices.intro':
    'What the app says while you study. These are not the reminders sent to you, and nothing here reaches your phone.',
  'settings.inAppNotices.quiet.label': 'Quiet hours while the app is open',
  'settings.inAppNotices.quiet.hint':
    'During these hours the app stays quiet: no chimes, no break reminder. Anything held back appears once when the hours end. Security notices still show.',
  'settings.inAppNotices.quiet.start': 'Quiet from',
  'settings.inAppNotices.quiet.end': 'Quiet until',
  'settings.inAppNotices.breakReminder.label': 'Break reminder',
  'settings.inAppNotices.breakReminder.hint':
    'One line when a break is up. The break itself is not affected.',
  'l11b.calendar.feedType.aria': 'Feed type',
}
