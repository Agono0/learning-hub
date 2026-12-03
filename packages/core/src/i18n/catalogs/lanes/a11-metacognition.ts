/**
 * Message keys owned by lane A11 (metacognition and self-regulation studios, specs 33, 36, 38, 41, 46).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'journalPrivacy.heading': 'Journal privacy',
  'journalPrivacy.intro':
    'Journal entries are left out of search, the on-device index and MCP search unless you turn this on.',
  'journalPrivacy.toggle.label': 'Let journal entries appear in search',
  'journalPrivacy.toggle.description':
    'Covers global search, related-content suggestions and the MCP journal search. Off by default.',
  'journalPrivacy.loading': 'Loading journal privacy',
  'journalPrivacy.error':
    'Could not load or save the journal privacy setting. Nothing was changed.',
  'journalPrivacy.notice.text':
    'Journal entries no longer appear in search unless you turn that on in Settings, Privacy.',
  'journalPrivacy.notice.link': 'Open the setting',
  'journalPrivacy.notice.dismiss': 'Got it',
  'mtc.realData.tab': 'Your data',
  'mtc.realData.heading': 'Your calibration, from your own reviews',
  'mtc.realData.loading': 'Loading your calibration',
  'mtc.realData.error': 'Could not load your calibration. The demo session still works.',
  'mtc.realData.empty.title': 'No reviews yet',
  'mtc.realData.empty.body':
    'Finish a few reviews and your real calibration appears here. Until then this page shows the demo session only.',
  'mtc.realData.mci': 'Metacognitive calibration index',
  'mtc.realData.overconfidence': 'Overconfidence bias',
  'mtc.realData.resolution': 'Resolution (gamma)',
  'mtc.realData.sample': 'Based on {count} reviews.',
  'mtc.realData.drills.title': 'Drill your confident misses',
  'mtc.realData.drills.empty': 'No confident misses right now. That is a good sign.',
  'mtc.realData.drills.body': 'A card you missed while confident is the one worth retesting first.',
  'mtc.realData.status.expertly_calibrated': 'Well calibrated',
  'mtc.realData.status.mild_overconfidence': 'Mildly overconfident',
  'mtc.realData.status.underconfident_impostor': 'Underconfident',
  'mtc.realData.status.severe_fluency_illusion': 'Fluency illusion',
  'mtc.realData.status.uncalibrated_guessing': 'Uncalibrated guessing',
  'mtc.realData.status.no_evidence': 'No evidence yet',
}

export const ar: Record<string, string> = {
  'journalPrivacy.heading': 'خصوصية اليوميات',
  'journalPrivacy.intro':
    'تُستثنى اليوميات من البحث ومن الفهرس على الجهاز ومن بحث MCP ما لم تُفعّل هذا الخيار.',
  'journalPrivacy.toggle.label': 'السماح بظهور اليوميات في البحث',
  'journalPrivacy.toggle.description':
    'يشمل البحث العام واقتراحات المحتوى المرتبط وبحث اليوميات في MCP. الخيار متوقف افتراضيًا.',
  'journalPrivacy.loading': 'جارٍ تحميل خصوصية اليوميات',
  'journalPrivacy.error': 'تعذر تحميل إعداد خصوصية اليوميات أو حفظه. لم يتغير شيء.',
  'journalPrivacy.notice.text':
    'لم تعد اليوميات تظهر في البحث ما لم تُفعّل ذلك من الإعدادات ثم الخصوصية.',
  'journalPrivacy.notice.link': 'افتح الإعداد',
  'journalPrivacy.notice.dismiss': 'تم',
  'mtc.realData.tab': 'بياناتك',
  'mtc.realData.heading': 'معايرتك من مراجعاتك أنت',
  'mtc.realData.loading': 'جارٍ تحميل معايرتك',
  'mtc.realData.error': 'تعذر تحميل معايرتك. جلسة العرض التجريبية ما زالت تعمل.',
  'mtc.realData.empty.title': 'لا توجد مراجعات بعد',
  'mtc.realData.empty.body':
    'أكمل بضع مراجعات وستظهر معايرتك الحقيقية هنا. حتى ذلك الحين تعرض هذه الصفحة الجلسة التجريبية فقط.',
  'mtc.realData.mci': 'مؤشر المعايرة المعرفية',
  'mtc.realData.overconfidence': 'تحيز الثقة الزائدة',
  'mtc.realData.resolution': 'قدرة التمييز (غاما)',
  'mtc.realData.sample': 'بناءً على {count} مراجعة.',
  'mtc.realData.drills.title': 'تدرّب على أخطائك الواثقة',
  'mtc.realData.drills.empty': 'لا توجد أخطاء واثقة الآن. هذه علامة جيدة.',
  'mtc.realData.drills.body': 'البطاقة التي أخطأت فيها وأنت واثق هي الأولى بإعادة الاختبار.',
  'mtc.realData.status.expertly_calibrated': 'معايرة جيدة',
  'mtc.realData.status.mild_overconfidence': 'ثقة زائدة طفيفة',
  'mtc.realData.status.underconfident_impostor': 'ثقة أقل من اللازم',
  'mtc.realData.status.severe_fluency_illusion': 'وهم الطلاقة',
  'mtc.realData.status.uncalibrated_guessing': 'تخمين غير معاير',
  'mtc.realData.status.no_evidence': 'لا دليل بعد',
}
