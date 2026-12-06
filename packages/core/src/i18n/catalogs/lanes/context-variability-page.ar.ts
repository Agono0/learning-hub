/**
 * Message keys for the Context Variability page (apps/web/app/context-variability/page.tsx). Add
 * this file's keys here, in both locales, and nowhere else.
 *
 * Left English on purpose: everything the server sends (the report headline, advice and caveats,
 * the reinstatement steps, the reason given for a card, the goal status word and the audit figures
 * it returns).
 */
export const ar: Record<string, string> = {
  'contextVariability.title': 'تباين السياق',
  'contextVariability.subtitle':
    'الذاكرة مرتبطة جزئيًا بالمكان والوقت اللذين تعلّمت فيهما. تحقّق مما إذا كانت ذاكرتك تنتقل معك.',
  'contextVariability.actionFailed': 'تعذّر تنفيذ الإجراء',
  'contextVariability.na': 'غير متاح',
  'contextVariability.studying.heading': 'أين تدرس الآن؟',
  'contextVariability.studying.at': 'تدرس في',
  'contextVariability.studying.since': 'منذ الساعة {time} بتوقيت UTC.',
  'contextVariability.endSession': 'إنهاء الجلسة',
  'contextVariability.place': 'المكان',
  'contextVariability.place.placeholder': 'مكتبة، المنزل، مقهى',
  'contextVariability.startSession': 'بدء الجلسة',
  'contextVariability.audit.summary':
    '{reviews, plural, zero {صفر مراجعة} one {مراجعة واحدة} two {مراجعتان} few {# مراجعات} many {# مراجعةً} other {# مراجعة}} خلال {days, plural, zero {صفر يوم} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}، منها {inside}% داخل جلسة مسجّلة، وانتشار السياق {spread}%.',
  'contextVariability.transfer.heading': 'في المنزل مقابل خارجه',
  'contextVariability.transfer.insufficient':
    'لم تُراجَع بعد بطاقات كافية في المنزل وخارجه معًا (يلزم 6 بطاقات و10 مراجعات في كل اتجاه).',
  'contextVariability.transfer.result':
    'في المنزل {home}، وخارجه {away}. الفرق {gap} (المدى 95% من {low} إلى {high})، على {cards, plural, zero {صفر بطاقة} one {بطاقة واحدة} two {بطاقتين} few {# بطاقات} many {# بطاقةً} other {# بطاقة}}.',
  'contextVariability.transfer.inconclusive':
    'يشمل المدى احتمال عدم وجود فرق واحتمال وجود فرق حقيقي، لذلك النتيجة غير حاسمة.',
  'contextVariability.transfer.note':
    'المنزل يعني المكان ووقت اليوم لأول مراجعتين للبطاقة. تُستبعد المراجعات التي لا تقع في جلسة مسجّلة. يعيد المدى أخذ عينات من البطاقات، لكن النتيجة تبقى رصدية: فقد تُراجَع البطاقات السهلة في أماكن أسهل ببساطة.',
  'contextVariability.rate.tooFew': 'عدد قليل جدًا للعرض',
  'contextVariability.rate.reviews':
    '{n, plural, zero {لا مراجعات} one {مراجعة واحدة} two {مراجعتان} few {# مراجعات} many {# مراجعةً} other {# مراجعة}}',
  'contextVariability.rate.range': '{rate} ({low} إلى {high})',
  'contextVariability.byPlace': 'حسب المكان',
  'contextVariability.byTime': 'حسب وقت اليوم',
  'contextVariability.byDayType': 'أيام الأسبوع أو عطلة نهايته',
  'contextVariability.byNoise': 'حسب الضوضاء',
  'contextVariability.bound.heading': 'بطاقات مرتبطة بسياق واحد',
  'contextVariability.bound.emptyTitle': 'لا توجد بطاقات مرتبطة بسياق',
  'contextVariability.bound.emptyBody':
    'لا توجد بطاقة لها أربع مراجعات أو أكثر تتركّز معظمها في مكان ووقت يوم واحد.',
  'contextVariability.bound.line':
    'البطاقة #{id}: {share}% من {reviews, plural, zero {صفر مراجعة} one {مراجعة واحدة} two {مراجعتين} few {# مراجعات} many {# مراجعةً} other {# مراجعة}} في {home}. {why}',
  'contextVariability.goals.heading': 'المكان الذي يجب أن تؤدي فيه',
  'contextVariability.goals.empty': 'أضف مكان وساعات امتحان أو محاضرة لترى مدى ألفتها.',
  'contextVariability.goals.line':
    '{label}: {place}، {window} ({status}، {match}% من المراجعات مطابقة)',
  'contextVariability.goals.archive': 'أرشفة',
  'contextVariability.goals.more':
    'نحو {n, plural, zero {صفر مراجعة إضافية} one {مراجعة واحدة إضافية} two {مراجعتين إضافيتين} few {# مراجعات إضافية} many {# مراجعةً إضافية} other {# مراجعة إضافية}} ستجعله مألوفًا.',
  'contextVariability.goals.label': 'الاسم',
  'contextVariability.goals.fromHour': 'من الساعة',
  'contextVariability.goals.toHour': 'إلى الساعة',
  'contextVariability.goals.add': 'إضافة هدف',
  'contextVariability.sessions.heading': 'الجلسات الأخيرة',
  'contextVariability.sessions.line': '{time} UTC، {place}',
  'contextVariability.sessions.open': ' (مفتوحة)',
  'contextVariability.loading': 'جارٍ التحميل…',
}
