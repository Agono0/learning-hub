/**
 * Message keys for navigation history, the recent and pinned list and deep link notices (spec
 * 16.29 PAL-003, PAL-005, PAL-007). Keys are unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'ui.temporal.date': 'Choose a date',
  'ui.temporal.time': 'Choose a time',
  'ui.temporal.datetime': 'Choose a date and time',
  'ui.temporal.month': 'Choose a month',
  'ui.temporal.week': 'Choose a week',
  'nav.history.back': 'Back',
  'nav.history.forward': 'Forward',
  'nav.recent.title': 'Recent and pinned',
  'nav.recent.pinned': 'Pinned',
  'nav.recent.recent': 'Recently opened',
  'nav.recent.empty': 'Places you open will show up here.',
  'nav.recent.pin': 'Pin {title}',
  'nav.recent.unpin': 'Unpin {title}',
  'nav.recent.remove': 'Remove {title} from this list',
  'nav.recent.removeNote': 'Removing only clears it from this list. Nothing is deleted.',
  'nav.recent.copyLink': 'Copy link to {title}',
  'nav.recent.copied': 'Link copied',
  'nav.recent.full': 'You can pin up to {max} items. Unpin one first.',
  'nav.recent.item': '{kind} {id}',
  'nav.link.notFound': 'That item is not here any more, or the link is wrong. Try a search.',
  'nav.link.noAccess': 'You may not have access to that item.',
  'nav.link.kind.page': 'Page',
  'nav.link.kind.course': 'Course',
  'nav.link.kind.lesson': 'Lesson',
  'nav.link.kind.bank': 'Question bank',
}
