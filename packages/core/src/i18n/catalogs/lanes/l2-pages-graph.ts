/**
 * Message keys owned by L2 pages, workspace search, canvas, graph (spec 04, 05). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'comments.body.empty': 'This comment is empty.',
  'comments.body.limit': 'A comment is at most {limit} characters.',
  'comments.thread.limit': 'A thread holds at most {limit} comments.',
  'comments.anchor.empty': 'Select text to comment on.',
  'comments.deleted-stub': 'This comment was deleted.',
  'comments.reply.missing': 'The comment you are replying to is gone.',
  'comments.resolve.forbidden': 'You cannot resolve threads on this page.',
  'comments.resolve.already': 'This thread is already resolved.',
  'comments.reopen.forbidden': 'You cannot reopen threads on this page.',
  'comments.reopen.not-resolved': 'This thread is not resolved.',
  'comments.bulk.confirm': 'Resolve {count} threads?',
  'comments.mentions.limit': 'A comment mentions at most {limit} people.',
  'comments.mentions.no-access': 'Some people you mentioned cannot see this page.',
  'suggestions.stale': 'This suggestion is out of date and needs a rebase.',
  'suggestions.decided': 'This suggestion was already decided.',
  'suggestions.self-accept': 'You cannot accept your own suggestion.',
}

export const ar: Record<string, string> = {
  'comments.body.empty': 'هذا التعليق فارغ.',
  'comments.body.limit': 'التعليق لا يزيد على {limit} حرفا.',
  'comments.thread.limit': 'السلسلة لا تزيد على {limit} تعليقا.',
  'comments.anchor.empty': 'اختر نصا للتعليق عليه.',
  'comments.deleted-stub': 'تم حذف هذا التعليق.',
  'comments.reply.missing': 'التعليق الذي ترد عليه لم يعد موجودا.',
  'comments.resolve.forbidden': 'لا تملك صلاحية حل السلاسل في هذه الصفحة.',
  'comments.resolve.already': 'هذه السلسلة محلولة بالفعل.',
  'comments.reopen.forbidden': 'لا تملك صلاحية إعادة فتح السلاسل في هذه الصفحة.',
  'comments.reopen.not-resolved': 'هذه السلسلة ليست محلولة.',
  'comments.bulk.confirm': 'هل تريد حل {count} سلسلة؟',
  'comments.mentions.limit': 'التعليق يذكر {limit} شخصا على الأكثر.',
  'comments.mentions.no-access': 'بعض من ذكرتهم لا يستطيعون رؤية هذه الصفحة.',
  'suggestions.stale': 'هذا الاقتراح قديم ويحتاج إلى إعادة تطبيق.',
  'suggestions.decided': 'تم البت في هذا الاقتراح بالفعل.',
  'suggestions.self-accept': 'لا يمكنك قبول اقتراحك.',
}
