/**
 * Message keys owned by the planning lane for the day workload card (spec 19.2 PLN-113).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'pln.workload.title': 'Today: planned, done and available',
  'pln.workload.available': 'Study minutes available today',
  'pln.workload.planned': 'Planned',
  'pln.workload.actual': 'Done so far',
  'pln.workload.availableLabel': 'Available',
  'pln.workload.minutes': '{min, plural, one {# minute} other {# minutes}}',
  'pln.workload.over':
    'You planned {min, plural, one {# minute} other {# minutes}} more than you have today. Nothing is blocked; you can move a block or leave it.',
  'pln.workload.fits': 'Today’s plan fits the time you have.',
  'pln.workload.floor':
    '{n, plural, one {# task has no estimate, so the planned figure is a floor} other {# tasks have no estimate, so the planned figure is a floor}}.',
  'pln.workload.empty': 'No study blocks are planned for today.',
  'pln.workload.loading': 'Loading today’s workload',
  'pln.workload.error': 'Could not load today’s workload.',
  'pln.workload.retry': 'Try again',
}

export const ar: Record<string, string> = {
  'pln.workload.title': 'اليوم: المخطط والمنجز والمتاح',
  'pln.workload.available': 'دقائق المذاكرة المتاحة اليوم',
  'pln.workload.planned': 'المخطط',
  'pln.workload.actual': 'المنجز حتى الآن',
  'pln.workload.availableLabel': 'المتاح',
  'pln.workload.minutes': '{min, plural, zero {# دقيقة} one {دقيقة} two {دقيقتان} few {# دقائق} many {# دقيقة} other {# دقيقة}}',
  'pln.workload.over':
    'خططت لأكثر من وقتك اليوم بمقدار {min, plural, zero {# دقيقة} one {دقيقة} two {دقيقتين} few {# دقائق} many {# دقيقة} other {# دقيقة}}. لا شيء ممنوع؛ يمكنك نقل حصة أو تركها.',
  'pln.workload.fits': 'خطة اليوم تناسب الوقت المتاح لك.',
  'pln.workload.floor':
    '{n, plural, zero {لا مهام بلا تقدير} one {مهمة واحدة بلا تقدير، فالرقم المخطط حدّ أدنى} two {مهمتان بلا تقدير، فالرقم المخطط حدّ أدنى} few {# مهام بلا تقدير، فالرقم المخطط حدّ أدنى} many {# مهمة بلا تقدير، فالرقم المخطط حدّ أدنى} other {# مهمة بلا تقدير، فالرقم المخطط حدّ أدنى}}.',
  'pln.workload.empty': 'لا توجد حصص مذاكرة مخططة لليوم.',
  'pln.workload.loading': 'جارٍ تحميل حمل اليوم',
  'pln.workload.error': 'تعذّر تحميل حمل اليوم.',
  'pln.workload.retry': 'حاول مرة أخرى',
}
