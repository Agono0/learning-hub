/**
 * Message keys owned by lane 11b for a deck's change log (spec 10.52 CHS-001..003).
 * Add this lane's keys here, in both locales, and nowhere else.
 *
 * Every line is plain words for a learner: "182 cards imported from biology.apkg",
 * never an event name. The reader is someone asking what happened to their deck.
 */
export const en: Record<string, string> = {
  'l11b.history.title': 'What changed in this deck',
  'l11b.history.empty': 'Nothing has changed in this deck yet.',
  'l11b.history.emptyImported': 'This deck starts here, with the import that made it.',
  'l11b.history.retention': 'History keeps {days} days. Older lines are removed.',
  'l11b.history.import':
    '{n, plural, one {# card imported from {source}} other {# cards imported from {source}}}',
  'l11b.history.sourceUpdate':
    '{n, plural, one {# card updated from {source}} other {# cards updated from {source}}}',
  'l11b.history.moveIn':
    '{n, plural, one {# card moved in from {source}} other {# cards moved in from {source}}}',
  'l11b.history.moveOut':
    '{n, plural, one {# card moved to {target}} other {# cards moved to {target}}}',
  'l11b.history.copy':
    '{n, plural, one {# card copied from {source}} other {# cards copied from {source}}}',
  'l11b.history.reset': '{n, plural, one {# card reset to new} other {# cards reset to new}}',
  'l11b.history.bulkEdit':
    '{n, plural, one {# card edited in the browser} other {# cards edited in the browser}}',
  'l11b.history.rename': 'Renamed from {from} to {to}',
  'l11b.history.settings': 'Scheduling setting changed: {field}',
  'l11b.history.originImport': 'Created by importing {source}',
  'l11b.history.originCopy': 'Duplicated from {source}',
  'l11b.history.originFresh': 'Created empty',
  'l11b.history.originShared': 'Created from a shared deck, {source}',
  'l11b.history.actorLabel': 'by {actor}',
  'l11b.history.open': 'History',
  'l11b.history.loadMore': 'Load older changes',
  'l11b.history.loading': 'Loading the deck’s history',
  'l11b.history.err': 'The history could not be loaded. Nothing changed.',
  'l11b.history.countLine': '{n, plural, one {# card} other {# cards}}',
  'l11b.history.field.retention': 'target retention',
  'l11b.history.field.fsrsWeights': 'scheduling weights',
  'l11b.history.field.delayedFeedback': 'delayed feedback',
  'l11b.history.field.options': 'deck options',
  'l11b.history.field.reviewsPerDay': 'reviews a day',
}

export const ar: Record<string, string> = {
  'l11b.history.title': 'ما الذي تغيّر في هذه المجموعة',
  'l11b.history.empty': 'لم يتغيّر شيء في هذه المجموعة بعد.',
  'l11b.history.emptyImported': 'تبدأ هذه المجموعة هنا، بالاستيراد الذي أنشأها.',
  'l11b.history.retention': 'يحتفظ السجل بـ {days} يومًا. تُحذف السطور الأقدم.',
  'l11b.history.import':
    '{n, plural, zero {لم تُستورد بطاقات من {source}} one {استُوردت بطاقة واحدة من {source}} two {استُوردت بطاقتان من {source}} few {استُوردت # بطاقات من {source}} many {استُوردت # بطاقة من {source}} other {استُوردت # بطاقة من {source}}}',
  'l11b.history.sourceUpdate':
    '{n, plural, zero {لم تُحدَّث بطاقات من {source}} one {حُدِّثت بطاقة واحدة من {source}} two {حُدِّثت بطاقتان من {source}} few {حُدِّثت # بطاقات من {source}} many {حُدِّثت # بطاقة من {source}} other {حُدِّثت # بطاقة من {source}}}',
  'l11b.history.moveIn':
    '{n, plural, zero {لم تُنقل بطاقات من {source}} one {نُقلت بطاقة واحدة من {source}} two {نُقلت بطاقتان من {source}} few {نُقلت # بطاقات من {source}} many {نُقلت # بطاقة من {source}} other {نُقلت # بطاقة من {source}}}',
  'l11b.history.moveOut':
    '{n, plural, zero {لم تُنقل بطاقات إلى {target}} one {نُقلت بطاقة واحدة إلى {target}} two {نُقلت بطاقتان إلى {target}} few {نُقلت # بطاقات إلى {target}} many {نُقلت # بطاقة إلى {target}} other {نُقلت # بطاقة إلى {target}}}',
  'l11b.history.copy':
    '{n, plural, zero {لم تُنسخ بطاقات من {source}} one {نُسخت بطاقة واحدة من {source}} two {نُسخت بطاقتان من {source}} few {نُسخت # بطاقات من {source}} many {نُسخت # بطاقة من {source}} other {نُسخت # بطاقة من {source}}}',
  'l11b.history.reset':
    '{n, plural, zero {لم تُعَد أي بطاقة إلى الجديدة} one {أُعيدت بطاقة واحدة إلى الجديدة} two {أُعيدت بطاقتان إلى الجديدة} few {أُعيدت # بطاقات إلى الجديدة} many {أُعيدت # بطاقة إلى الجديدة} other {أُعيدت # بطاقة إلى الجديدة}}',
  'l11b.history.bulkEdit':
    '{n, plural, zero {لم تُحرَّر بطاقات في المتصفح} one {حُرِّرت بطاقة واحدة في المتصفح} two {حُرِّرت بطاقتان في المتصفح} few {حُرِّرت # بطاقات في المتصفح} many {حُرِّرت # بطاقة في المتصفح} other {حُرِّرت # بطاقة في المتصفح}}',
  'l11b.history.rename': 'أُعيدت التسمية من {from} إلى {to}',
  'l11b.history.settings': 'تغيّر إعداد في الجدولة: {field}',
  'l11b.history.originImport': 'أُنشئت باستيراد {source}',
  'l11b.history.originCopy': 'نُسخت من {source}',
  'l11b.history.originFresh': 'أُنشئت فارغة',
  'l11b.history.originShared': 'أُنشئت من مجموعة مشتركة، {source}',
  'l11b.history.actorLabel': 'بواسطة {actor}',
  'l11b.history.open': 'السجل',
  'l11b.history.loadMore': 'حمّل التغييرات الأقدم',
  'l11b.history.loading': 'يُحمَّل سجل المجموعة',
  'l11b.history.err': 'لم يُحمَّل السجل. لم يتغيّر شيء.',
  'l11b.history.countLine':
    '{n, plural, zero {لا بطاقات} one {بطاقة واحدة} two {بطاقتان} few {# بطاقات} many {# بطاقة} other {# بطاقة}}',
  'l11b.history.field.retention': 'نسبة الاحتفاظ المستهدفة',
  'l11b.history.field.fsrsWeights': 'أوزان الجدولة',
  'l11b.history.field.delayedFeedback': 'التغذية الراجعة المؤجلة',
  'l11b.history.field.options': 'خيارات المجموعة',
  'l11b.history.field.reviewsPerDay': 'مراجعات في اليوم',
}
