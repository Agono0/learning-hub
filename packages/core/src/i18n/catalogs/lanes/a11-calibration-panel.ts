/**
 * Message keys owned by lane A11: the learner's own calibration panel on /metacognition
 * (spec 46.02 MTC-206). Both locales live here and nowhere else.
 */
export const en: Record<string, string> = {
  'mtc.real.title': 'Your calibration',
  'mtc.real.loading': 'Reading your review history',
  'mtc.real.error': 'Could not load your calibration. Try again.',
  'mtc.real.retry': 'Try again',
  'mtc.real.empty.title': 'Not enough data yet',
  'mtc.real.empty.body':
    'Review cards and mark how sure you were. With {min} or more rated reviews this panel shows your calibration. You have {count}.',
  'mtc.real.drill.title': 'Confident misses to retest',
  'mtc.real.drill.body':
    'You missed these while feeling sure. Errors made with high confidence are the ones most worth correcting.',
  'mtc.real.drill.none': 'No confident misses in your recent reviews.',
  'mtc.real.drill.card': 'Card {id}',
  'mtc.real.sample': '{count} reviews used',
}

export const ar: Record<string, string> = {
  'mtc.real.title': 'معايرة ثقتك',
  'mtc.real.loading': 'جارٍ قراءة سجل مراجعاتك',
  'mtc.real.error': 'تعذّر تحميل المعايرة. حاول مرة أخرى.',
  'mtc.real.retry': 'حاول مرة أخرى',
  'mtc.real.empty.title': 'لا توجد بيانات كافية بعد',
  'mtc.real.empty.body':
    'راجع البطاقات وحدّد مدى تأكدك. عند {min} مراجعات مقيَّمة أو أكثر تعرض هذه اللوحة معايرتك. لديك {count}.',
  'mtc.real.drill.title': 'أخطاء بثقة عالية لإعادة الاختبار',
  'mtc.real.drill.body':
    'أخطأت في هذه البطاقات وأنت واثق. الأخطاء ذات الثقة العالية هي الأجدر بالتصحيح.',
  'mtc.real.drill.none': 'لا توجد أخطاء بثقة عالية في مراجعاتك الأخيرة.',
  'mtc.real.drill.card': 'البطاقة {id}',
  'mtc.real.sample': 'عدد المراجعات المستخدمة: {count}',
}
