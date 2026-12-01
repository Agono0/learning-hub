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
}
