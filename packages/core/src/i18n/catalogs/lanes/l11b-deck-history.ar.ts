export const ar: Record<string, string> = {
  'l11b.history.title': 'ما الذي تغيّر في هذه المجموعة',
  'l11b.history.empty': 'لم يتغيّر شيء في هذه المجموعة بعد.',
  'l11b.history.retention':
    'يحتفظ السجل بـ {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}. تُحذف السطور الأقدم.',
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
  'l11b.history.recorded.import': 'سُجّل استيراد للمجموعة',
  'l11b.history.recorded.source-update': 'سُجّل تحديث للمصدر',
  'l11b.history.recorded.move-in': 'نُقلت بطاقات إلى هذه المجموعة',
  'l11b.history.recorded.move-out': 'نُقلت بطاقات من هذه المجموعة',
  'l11b.history.recorded.copy': 'نُسخت بطاقات من مجموعة أخرى',
  'l11b.history.recorded.reset': 'أُعيدت بطاقات إلى حالة جديدة',
  'l11b.history.recorded.bulk-edit': 'سُجّل تعديل جماعي',
  'l11b.history.recorded.rename': 'أُعيدت تسمية المجموعة',
  'l11b.history.recorded.settings': 'تغيّر إعداد في الجدولة',

  // سطور مستعادة من صف قديم: العدد يبقى، والمصدر والهدف لا. وإعادة التسمية والجدولة لا تعُدّان بطاقات.
  'l11b.history.recordedCount.import': '{n, plural, zero {لم تُستورد بطاقات} one {استُوردت بطاقة واحدة} two {استُوردت بطاقتان} few {استُوردت # بطاقات} many {استُوردت # بطاقة} other {استُوردت # بطاقة}}',
  'l11b.history.recordedCount.source-update': '{n, plural, zero {لم تُحدَّث بطاقات} one {حُدِّثت بطاقة واحدة} two {حُدِّثت بطاقتان} few {حُدِّثت # بطاقات} many {حُدِّثت # بطاقة} other {حُدِّثت # بطاقة}}',
  'l11b.history.recordedCount.move-in': '{n, plural, zero {لم تُنقل بطاقات إلى هذه المجموعة} one {نُقلت بطاقة واحدة إلى هذه المجموعة} two {نُقلت بطاقتان إلى هذه المجموعة} few {نُقلت # بطاقات إلى هذه المجموعة} many {نُقلت # بطاقة إلى هذه المجموعة} other {نُقلت # بطاقة إلى هذه المجموعة}}',
  'l11b.history.recordedCount.move-out': '{n, plural, zero {لم تُنقل بطاقات من هذه المجموعة} one {نُقلت بطاقة واحدة من هذه المجموعة} two {نُقلت بطاقتان من هذه المجموعة} few {نُقلت # بطاقات من هذه المجموعة} many {نُقلت # بطاقة من هذه المجموعة} other {نُقلت # بطاقة من هذه المجموعة}}',
  'l11b.history.recordedCount.copy': '{n, plural, zero {لم تُنسخ بطاقات من مجموعة أخرى} one {نُسخت بطاقة واحدة من مجموعة أخرى} two {نُسخت بطاقتان من مجموعة أخرى} few {نُسخت # بطاقات من مجموعة أخرى} many {نُسخت # بطاقة من مجموعة أخرى} other {نُسخت # بطاقة من مجموعة أخرى}}',
  'l11b.history.recordedCount.reset': '{n, plural, zero {لم تُعَد أي بطاقة إلى الجديدة} one {أُعيدت بطاقة واحدة إلى الجديدة} two {أُعيدت بطاقتان إلى الجديدة} few {أُعيدت # بطاقات إلى الجديدة} many {أُعيدت # بطاقة إلى الجديدة} other {أُعيدت # بطاقة إلى الجديدة}}',
  'l11b.history.recordedCount.bulk-edit': '{n, plural, zero {لم تُحرَّر بطاقات في المتصفح} one {حُرِّرت بطاقة واحدة في المتصفح} two {حُرِّرت بطاقتان في المتصفح} few {حُرِّرت # بطاقات في المتصفح} many {حُرِّرت # بطاقة في المتصفح} other {حُرِّرت # بطاقة في المتصفح}}',
  'l11b.history.originImport': 'أُنشئت باستيراد {source}',
  'l11b.history.originCopy': 'نُسخت من {source}',
  'l11b.history.originFresh': 'أُنشئت فارغة',
  'l11b.history.originShared': 'أُنشئت من مجموعة مشتركة، {source}',
  'l11b.history.actorLabel': 'بواسطة {actor}',
  'l11b.history.open': 'السجل',
  'l11b.history.loadMore': 'حمّل التغييرات الأقدم',
  'l11b.history.err': 'لم يُحمَّل السجل. لم يتغيّر شيء.',
  'l11b.history.field.retention': 'نسبة الاحتفاظ المستهدفة',
  'l11b.history.field.fsrsWeights': 'أوزان الجدولة',
  'l11b.history.field.delayedFeedback': 'التغذية الراجعة المؤجلة',
  'l11b.history.field.options': 'خيارات المجموعة',
  'l11b.history.field.reviewsPerDay': 'مراجعات في اليوم',
}
