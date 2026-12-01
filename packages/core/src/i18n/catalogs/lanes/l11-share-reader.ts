/**
 * Message keys owned by lane 11 for the share reader (spec 11 PRM-100, rules 1, 3 and 5).
 * The reader is what a visitor holding a share link sees: the page as text, where it came
 * from, and the one thing they cannot do without an account. Add this lane's keys here, in
 * both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'share.reader.from': 'Shared from {workspace}',
  'share.reader.comment': 'Sign in to comment',
  'share.reader.commentHint':
    'This page was shared with comments. Sign in to add one; readers without an account can only read.',
  'share.reader.empty': 'This page has no content yet.',
  'share.reader.missing': 'This link does not open a page',
  'share.reader.missingBody':
    'It may have been turned off, or the page may have been deleted. Ask the person who shared it for a new link.',
  'share.reader.onlyRead': 'You can read this page. Nothing you do here is saved.',
  'share.reader.error': 'This page did not load. Check your connection and try again.',
  'share.reader.retry': 'Try again',
  'share.comment.signIn': 'Sign in to comment on this page',
}

export const ar: Record<string, string> = {
  'share.reader.from': 'مشتركة من {workspace}',
  'share.reader.comment': 'سجّل الدخول للتعليق',
  'share.reader.commentHint':
    'شُوركت هذه الصفحة مع إمكانية التعليق. سجّل الدخول لإضافة تعليق؛ القارئ بلا حساب يقرأ فقط.',
  'share.reader.empty': 'لا يوجد محتوى في هذه الصفحة بعد.',
  'share.reader.missing': 'هذا الرابط لا يفتح صفحة',
  'share.reader.missingBody': 'قد يكون أُوقف، أو حُذفت الصفحة. اطلب رابطًا جديدًا ممن شاركها معك.',
  'share.reader.onlyRead': 'يمكنك قراءة هذه الصفحة. لا شيء مما تفعله هنا يُحفظ.',
  'share.reader.error': 'لم تُحمَّل هذه الصفحة. تحقّق من اتصالك ثم حاول مرة أخرى.',
  'share.reader.retry': 'حاول مرة أخرى',
  'share.comment.signIn': 'سجّل الدخول للتعليق على هذه الصفحة',
}
