/**
 * Graph history, empty state (first-run lane). The page drew the slider, the play control and a
 * "0 pages · 0 links" line and then nothing at all: a space with no pages yet looked broken rather
 * than new. These keys say what the page is for, why it is empty, and where to start.
 */
export const en: Record<string, string> = {
  'graph.history.empty.title': 'Nothing to draw yet',
  'graph.history.empty.body':
    'This graph draws the links between your pages over time. There are no pages in this space on {date}, so there is nothing to draw.',
  'graph.history.empty.action': 'Open your notes',
}

export const ar: Record<string, string> = {
  'graph.history.empty.title': 'لا شيء لرسمه بعد',
  'graph.history.empty.body':
    'يرسم هذا المخطط الروابط بين صفحاتك عبر الزمن. لا توجد صفحات في هذه المساحة في {date}، لذا لا يوجد ما يُرسم.',
  'graph.history.empty.action': 'افتح ملاحظاتك',
}
