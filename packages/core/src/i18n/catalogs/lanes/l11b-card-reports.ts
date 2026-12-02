/**
 * Message keys owned by lane 11b for card reports on a share channel (spec 10.108 RCE-001, RCE-002).
 *
 * The sheet says what the channel is for in one line, because errata is not a classroom: no thread,
 * no questions to the publisher, no promise of a reply. The publisher's queue speaks in counts,
 * since forty reports on one card are one problem.
 */
export const en: Record<string, string> = {
  'l11b.report.title': 'Report a problem with this card',
  'l11b.report.purpose':
    'This goes to the deck’s publisher, for errors in this card only. It is not a message thread and there is no reply.',
  'l11b.report.kind.typo': 'Typo',
  'l11b.report.kind.wrongAnswer': 'Wrong answer',
  'l11b.report.kind.unclear': 'Unclear',
  'l11b.report.kind.other': 'Something else',
  'l11b.report.note.other': 'One line about what is wrong',
  'l11b.report.note.optional': 'Add a line if it helps (optional)',
  'l11b.report.submit': 'Send report',
  'l11b.report.cancel': 'Cancel',
  'l11b.report.sent': 'Report sent to the publisher.',
  'l11b.report.notMonitored':
    'This publisher has said they do not read reports, so nothing here is likely to be seen.',
  'l11b.report.rateLimited':
    'You have sent a lot of reports on this deck today. Try again tomorrow.',
  'l11b.report.mine.title': 'Your reports on this deck',
  'l11b.report.mine.empty': 'You have not reported anything on this deck.',
  'l11b.report.state.open': 'Open',
  'l11b.report.state.closedByUpdate': 'Fixed in an update',
  'l11b.report.state.dismissed': 'Closed',
  'l11b.report.queue.title': 'Reported cards',
  'l11b.report.queue.empty': 'No open reports on this deck.',
  'l11b.report.queue.count': '{count, plural, =0 {No reports} one {# report} other {# reports}}',
  'l11b.report.queue.firstReported': 'First reported {when}',
  'l11b.report.queue.dismiss': 'Dismiss',
  'l11b.report.queue.dismissed': 'Dismissed. The reporter is not told, by design.',
  'l11b.report.queue.anonymous':
    'Reports are anonymous to you: you see how many, never who. Abuse of this channel is your blocklist decision.',
}

export const ar: Record<string, string> = {
  'l11b.report.title': 'أبلِغ عن مشكلة في هذه البطاقة',
  'l11b.report.purpose':
    'يصل هذا إلى ناشر المجموعة، ولأخطاء هذه البطاقة فقط. ليس محادثة ولا يوجد رد.',
  'l11b.report.kind.typo': 'خطأ إملائي',
  'l11b.report.kind.wrongAnswer': 'إجابة خاطئة',
  'l11b.report.kind.unclear': 'غير واضحة',
  'l11b.report.kind.other': 'شيء آخر',
  'l11b.report.note.other': 'سطر واحد عمّا هو خطأ',
  'l11b.report.note.optional': 'أضف سطرًا إن كان مفيدًا (اختياري)',
  'l11b.report.submit': 'أرسل الإبلاغ',
  'l11b.report.cancel': 'إلغاء',
  'l11b.report.sent': 'أُرسل الإبلاغ إلى الناشر.',
  'l11b.report.notMonitored': 'قال الناشر إنه لا يقرأ الإبلاغات، فليس مرجَّحًا أن يُرى شيء هنا.',
  'l11b.report.rateLimited': 'أرسلت إبلاغات كثيرة على هذه المجموعة اليوم. حاول غدًا.',
  'l11b.report.mine.title': 'إبلاغاتك على هذه المجموعة',
  'l11b.report.mine.empty': 'لم تُبلِغ عن شيء في هذه المجموعة.',
  'l11b.report.state.open': 'مفتوح',
  'l11b.report.state.closedByUpdate': 'أُصلح في تحديث',
  'l11b.report.state.dismissed': 'مغلق',
  'l11b.report.queue.title': 'البطاقات المُبلَّغ عنها',
  'l11b.report.queue.empty': 'لا إبلاغات مفتوحة على هذه المجموعة.',
  'l11b.report.queue.count':
    '{count, plural, zero {لا إبلاغات} one {إبلاغ واحد} two {إبلاغان} few {# إبلاغات} many {# إبلاغًا} other {# إبلاغ}}',
  'l11b.report.queue.firstReported': 'أول إبلاغ {when}',
  'l11b.report.queue.dismiss': 'تجاهل',
  'l11b.report.queue.dismissed': 'تم التجاهل. لا يُبلَّغ المُبلِّغ بذلك، وهذا مقصود.',
  'l11b.report.queue.anonymous':
    'الإبلاغات مجهولة بالنسبة إليك: ترى العدد لا الأشخاص. وإساءة استخدام هذه القناة قرارك في قائمة الحجب.',
}
