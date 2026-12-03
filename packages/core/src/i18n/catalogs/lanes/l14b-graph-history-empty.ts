/**
 * Graph history, empty state and its counts (first-run lane).
 *
 * The page drew the slider, the play control and a "0 pages · 0 links" line and then nothing at
 * all: a space with no pages yet looked broken rather than new. These keys say what the page is
 * for, why it is empty, and where to start.
 *
 * The counts and the speed label are plural templates, not numbers dropped into a sentence.
 * Arabic picks the noun form from the number, so "1 أيام" and "0 رابط" were both wrong; the
 * templates below write out every category (zero, one, two, few, many, other) so the next counter
 * that reuses them cannot repeat it. English uses `=0` for the "no pages" reading, since English
 * plural rules send 0 to `other`.
 */
export const en: Record<string, string> = {
  'graph.history.empty.title': 'Nothing to draw yet',
  'graph.history.empty.body':
    'This graph draws the links between your pages over time. There are no pages in this space on {date}, so there is nothing to draw.',
  'graph.history.empty.action': 'Open your notes',
  'graph.history.counts.plural':
    '{pages, plural, =0 {no pages} one {# page} other {# pages}} · {links, plural, =0 {no links} one {# link} other {# links}}',
  'graph.history.speed-days.plural':
    '{count, plural, one {# day per second} other {# days per second}}',
}

export const ar: Record<string, string> = {
  'graph.history.empty.title': 'لا شيء لرسمه بعد',
  'graph.history.empty.body':
    'يرسم هذا المخطط الروابط بين صفحاتك عبر الزمن. لا توجد صفحات في هذه المساحة في {date}، لذا لا يوجد ما يُرسم.',
  'graph.history.empty.action': 'افتح ملاحظاتك',
  'graph.history.counts.plural':
    '{pages, plural, zero {لا صفحات} one {صفحة واحدة} two {صفحتان} few {# صفحات} many {# صفحة} other {# صفحة}} · {links, plural, zero {لا روابط} one {رابط واحد} two {رابطان} few {# روابط} many {# رابط} other {# رابط}}',
  'graph.history.speed-days.plural':
    '{count, plural, zero {صفر أيام في الثانية} one {يوم واحد في الثانية} two {يومان في الثانية} few {# أيام في الثانية} many {# يومًا في الثانية} other {# يوم في الثانية}}',
}
