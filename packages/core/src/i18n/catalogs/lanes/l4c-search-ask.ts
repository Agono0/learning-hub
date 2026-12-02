/**
 * Message keys owned by lane L4c for asking the assistant about a result set (spec 09 COL-433).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'collab.search.ask.action': 'Ask about these results',
  'collab.search.ask.footer': 'Read: {pages}',
  'collab.search.ask.nothing-readable':
    'None of these results is a page you can open, so there is nothing to answer from. Open one you can read, or search again.',
  'collab.search.ask.left-workspace':
    'You are no longer a member of this workspace, so its results cannot be used for an answer.',
}

export const ar: Record<string, string> = {
  'collab.search.ask.action': 'اسأل عن هذه النتائج',
  'collab.search.ask.footer': 'قُرئ: {pages}',
  'collab.search.ask.nothing-readable':
    'لا توجد بين هذه النتائج صفحة يمكنك فتحها، فلا شيء نجيب منه. افتح صفحة تستطيع قراءتها أو ابحث مرة أخرى.',
  'collab.search.ask.left-workspace':
    'لم تعد عضوًا في مساحة العمل هذه، فلا يمكن استخدام نتائجها في إجابة.',
}
