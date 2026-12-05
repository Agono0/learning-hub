/**
 * The Arabic half of the weekly review lane. Each line is a sentence of its own in Arabic, not a
 * word for word copy of the English.
 */
export const ar: Record<string, string> = {
  'focWeek.title': 'مراجعة الأسبوع',
  'focWeek.subtitle': 'ثلاثة أرقام من الأسبوع الذي انتهى للتو، وسؤال واحد اختياري.',
  'focWeek.weekOf': 'الأسبوع من {from} إلى {to}',
  'focWeek.due': 'هذه المراجعة مفتوحة الآن.',
  'focWeek.nextReview': 'المراجعة القادمة: {date}.',
  'focWeek.weeklyLink': 'إجماليات الأسبوع واتجاهه في صفحة المراجعة الأسبوعية.',
  'focWeek.loading': 'جارٍ تحميل أسبوعك',
  'focWeek.loadFailed': 'مراجعتك الأسبوعية',

  'focWeek.numbers.sessions': 'الجلسات',
  'focWeek.numbers.minutes': 'دقائق التركيز',
  'focWeek.numbers.days': 'أيام فيها جلسة',
  'focWeek.bestDay': 'أكثر تركيز كان يوم {day}.',
  'focWeek.quietDay': 'أقل تركيز كان يوم {day}.',

  'focWeek.short': 'أسبوع قصير، فلا اقتراحات هذه المرة. الأرقام أعلاه.',
  'focWeek.suggestions.title': 'اقتراح أو اثنان للتجربة',
  'focWeek.suggest.morning': 'انقل أثقل جلساتك إلى الصباح، حيث تكون تقييماتك الأعلى.',
  'focWeek.suggest.evening': 'انقل أثقل جلساتك إلى المساء، حيث تكون تقييماتك الأعلى.',
  'focWeek.suggest.shorter':
    'قسّم الجلسات التي تبلغ {minutes, plural, zero {# دقيقة}, one {دقيقة واحدة}, two {دقيقتين}, few {# دقائق}, many {# دقيقةً}, other {# دقيقة}} إلى جلستين أقصر بينهما استراحة.',
  'focWeek.suggest.longer': 'أطِل أقصر جلساتك قليلاً ليصير الوقت المجموع ذا قيمة.',
  'focWeek.suggest.steady':
    'أبقِ الأيام نفسها الأسبوع القادم. كان الأسبوع متوازناً ولا شيء يحتاج إلى نقل.',

  'focWeek.question.label': 'هل من شيء تريد تذكّره عن هذا الأسبوع؟ يمكنك ترك الخانة فارغة.',
  'focWeek.question.hint': 'حتى {max} حرف.',
  'focWeek.question.tooLong': 'النص أطول من {max} حرف. اختصره لتتمكن من الحفظ.',
  'focWeek.save': 'احفظ هذه المراجعة',
  'focWeek.skip': 'تخطَّ هذا الأسبوع',
  'focWeek.saved': 'تم الحفظ. تبقى المراجعة مع الأسبوع الذي تغطيه.',
  'focWeek.skipped': 'تم التخطي. يبقى هذا الأسبوع هادئاً.',

  'focWeek.pvd.title': 'المخطَّط والمنجَز هذا الأسبوع',
  'focWeek.pvd.subtitle':
    'للقراءة فقط. يعرض كل يوم ما خُطّط له، وما ركّزت عليه، والفترات التي أنهيتها.',
  'focWeek.pvd.planned': 'المخطَّط',
  'focWeek.pvd.focused': 'التركيز',
  'focWeek.pvd.blocks': 'فترات منجزة',
  'focWeek.pvd.minutes': '{minutes, plural, zero {# دقيقة}, one {دقيقة واحدة}, two {دقيقتان}, few {# دقائق}, many {# دقيقةً}, other {# دقيقة}}',
  'focWeek.pvd.unplanned': 'تشمل {minutes, plural, zero {# دقيقة}, one {دقيقة واحدة}, two {دقيقتين}, few {# دقائق}, many {# دقيقةً}, other {# دقيقة}} لم تكن ضمن أي فترة في الخطة.',
  'focWeek.pvd.loadFailed': 'أسبوع المخطَّط والمنجَز',
}
