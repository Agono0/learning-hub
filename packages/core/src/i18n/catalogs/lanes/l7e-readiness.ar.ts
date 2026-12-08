/**
 * Arabic side of l7e-readiness, in the voice docs/arabic-glossary.md sets. Same keys as the English
 * file, one line each.
 */
export const ar: Record<string, string> = {
  'readiness.title': 'امتحانك',
  'readiness.savedExam': 'امتحان محفوظ',
  'readiness.chooseDate': 'اختار تاريخ امتحان…',
  'readiness.anyDate': 'أو أي تاريخ',
  'readiness.scenario': 'سيناريو المراجعة',
  'readiness.cardsPerDay': 'بطاقات في اليوم',
  'readiness.targetRecall': 'التذكّر المستهدف (%)',
  'readiness.budget': 'مراجعات تقدر تعملها النهارده',
  'readiness.plan.onSchedule': 'راجع كل بطاقة يوم ما تستحق',
  'readiness.plan.capacity': 'راجع N بطاقة في اليوم بالكتير',
  'readiness.plan.none': 'بطّل المراجعة النهارده',
  'readiness.dateNote': 'التاريخ بيتحسب لآخر اليوم ده. السيناريوهات افتراضية: بتوريك الخطة بتعمل إيه، مش اللي هيحصل.',
  'readiness.empty.title': 'اختار تاريخ امتحان',
  'readiness.empty.body': 'اختار امتحان محفوظ أو أي تاريخ عشان تشوف هتفتكر قد إيه في اليوم ده.',
  'readiness.loading': 'بنحسبها…',
  'readiness.error': 'ما قدرناش نبني التوقع. راجع التاريخ وجرّب تاني.',
  'readiness.expired': 'التاريخ عدّى',
  'readiness.daysLeft': '{count, plural, zero {مفيش أيام فاضلة} one {فاضل يوم واحد} two {فاضل يومين} few {فاضل # أيام} many {فاضل # يوم} other {فاضل # يوم}}',
  'readiness.noneStudied': 'لسه ما ذاكرتش ولا بطاقة من دول، فمفيش حاجة نتوقعها.',
  'readiness.decks.title': 'بالمجموعة، الأضعف الأول',
  'readiness.skills.title': 'بالمهارة، الأضعف الأول',
  'readiness.gains.title': 'فين المراجعة بتساعد أكتر',
  'readiness.gains.summary':
    'الموديل بيتوقع إنك لو راجعت {budget, plural, zero {ولا بطاقة} one {أحسن بطاقة واحدة} two {أحسن بطاقتين} few {أحسن # بطاقات} many {أحسن # بطاقة} other {أحسن # بطاقة}} النهارده وافتكرت كل واحدة، متوسط التذكّر في {date} هيتحرك من {before} لـ{after}.',
  'readiness.gains.unreachable': 'بنفس الافتراض، {target} في {date} مش ممكن الوصول ليه بمراجعة واحدة لكل بطاقة النهارده.',
  'readiness.gains.already': 'الموديل بيتوقع أصلاً {target} أو أكتر في {date} لو بطّلت.',
  'readiness.gains.needed':
    'بنفس الافتراض، الموديل بيتوقع إنك محتاج حوالي {needed, plural, zero {ولا مراجعة} one {مراجعة واحدة} two {مراجعتين} few {# مراجعات} many {# مراجعة} other {# مراجعة}} النهارده عشان توصل لـ{target} في {date}.',
  'readiness.gains.caveat': 'توقع، مش وعد. بيفترض إن كل بطاقة تتراجع مرة واحدة النهارده وتتجاوب صح.',
  'readiness.gains.card': 'بطاقة #{id}',
  'readiness.gains.advice': 'الليستة دي نصيحة بس. الزرار بيفتح طابور المراجعة العادي، اللي مش ماشي على الليستة دي ولا ترتيبها.',
  'readiness.gains.openQueue': 'افتح طابور المراجعة',
  'readiness.gauge.baseline': 'لو بطّلت المراجعة النهارده',
  'readiness.gauge.planned': 'بسيناريو المراجعة',
  'readiness.assumptions.summary': 'إزاي تقرا الأرقام دي',
  'interleaving.copied': '{count, plural, zero {ما اتنسخش أي بطاقة} one {اتنسخت بطاقة واحدة} two {اتنسخت بطاقتين} few {اتنسخ # بطاقات} many {اتنسخ # بطاقة} other {اتنسخ # بطاقة}}',
  'interleaving.copyUnavailable': 'الحافظة مش متاحة',
}
