/**
 * Message keys owned by the /schedule route (S3-26, the 30-day timeline).
 *
 * The page painted English literals: the header, the tray, the day badges, the
 * block labels and the session states. Every one of them is a key here now, so
 * an Arabic reader gets Arabic on the whole route instead of an English page
 * with one translated callout.
 *
 * Counts go through a plural block, never through a number glued to a noun:
 * "3 tasks due" and "3 مهام مستحقة" put the number and the noun in a different
 * order, and a glued sentence cannot follow the reader's grammar. A duration is
 * not a count (it is a fixed unit), so `t1s.minutes` and `t1s.badge.tracked`
 * take `{minutes}` and stay out of the plural rule.
 *
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be
 * unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  't1s.page.title': 'Schedule',
  't1s.page.subtitle': 'Yesterday and the next {days} days, sized by estimate',
  't1s.meta.dayStart': 'a study day starts {clock}',
  't1s.meta.dueToday': '{count, plural, one {# task due today} other {# tasks due today}}',
  't1s.meta.missed': '{count, plural, one {# missed session} other {# missed sessions}}',
  't1s.meta.overlapping':
    '{count, plural, one {# overlapping session} other {# overlapping sessions}}',
  't1s.tray.toggle': 'Unscheduled ({count}) — drag onto a day to schedule',
  't1s.tray.empty': 'Every open task has a day.',
  't1s.backlog.moving': 'Moving…',
  't1s.backlog.move':
    '{count, plural, one {Move # to the day with room} other {Move # to the days with room}}',
  't1s.overdue.title': 'From previous days ({count})',
  't1s.overdue.late': '{count, plural, one {# day late} other {# days late}}',
  't1s.overdue.moveToday': 'Move to today',
  't1s.empty.title': 'Nothing scheduled yet',
  't1s.empty.body':
    'Schedule a task from the list above, or give one a due date from the Tasks page — it lands here sized by its estimate.',
  't1s.day.today': 'today',
  't1s.day.open': 'Open day',
  't1s.badge.due': '{count, plural, one {# task due} other {# tasks due}}',
  't1s.badge.missed': '{count, plural, one {# missed} other {# missed sessions}}',
  't1s.badge.overlap': '{count, plural, one {# overlap} other {# overlaps}}',
  't1s.badge.tracked': '{minutes}m tracked',
  't1s.block.estimate': '{minutes}m estimate',
  't1s.block.deadlinePassed': 'deadline passed',
  't1s.minutes': '{minutes}m',
  't1s.overlap.line': '{minutes}m overlap · {title} sits on another session',
  't1s.overlap.moveTomorrow': 'Move to tomorrow',
  't1s.state.done': 'Done',
  't1s.state.running': 'Now',
  't1s.state.missed': 'Missed',
  't1s.state.upcoming': 'Later',
}
