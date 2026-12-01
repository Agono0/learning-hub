/**
 * Message keys owned by lane A16 (spec 24.5 Arabic input and display, spec 24.8 exam accessibility).
 * Add this lane's keys here, in both locales, and nowhere else; keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'exam.arabic.mode.transliteration': 'Type Arabic with Latin letters',
  'exam.arabic.mode.onScreen': 'On-screen Arabic keyboard',
  'exam.arabic.mode.off': 'Use my keyboard layout',
  'exam.arabic.hint.latinRun': 'You are typing Latin letters in an Arabic answer.',
  'exam.arabic.candidates.title': 'Choose the word',
  'exam.arabic.tashkeel.show': 'Show diacritics',
  'exam.arabic.tashkeel.hide': 'Hide diacritics',
  'exam.arabic.tashkeel.author': 'Author original',
  'exam.arabic.search.placeholder': 'Search questions in Arabic',
  'exam.arabic.search.empty': 'No question matches that spelling',
  'exam.arabic.numerals.western': 'Western numerals',
  'exam.arabic.numerals.arabicIndic': 'Arabic-Indic numerals',
  'exam.arabic.direction.rtl': 'Right to left',
}

export const ar: Record<string, string> = {
  'exam.arabic.mode.transliteration': 'اكتب العربية بحروف لاتينية',
  'exam.arabic.mode.onScreen': 'لوحة مفاتيح عربية على الشاشة',
  'exam.arabic.mode.off': 'استخدم تخطيط لوحة المفاتيح لدي',
  'exam.arabic.hint.latinRun': 'أنت تكتب حروفًا لاتينية في إجابة عربية.',
  'exam.arabic.candidates.title': 'اختر الكلمة',
  'exam.arabic.tashkeel.show': 'إظهار التشكيل',
  'exam.arabic.tashkeel.hide': 'إخفاء التشكيل',
  'exam.arabic.tashkeel.author': 'كما كتبها المؤلف',
  'exam.arabic.search.placeholder': 'ابحث في الأسئلة بالعربية',
  'exam.arabic.search.empty': 'لا يوجد سؤال بهذا الإملاء',
  'exam.arabic.numerals.western': 'أرقام غربية',
  'exam.arabic.numerals.arabicIndic': 'أرقام عربية هندية',
  'exam.arabic.direction.rtl': 'من اليمين إلى اليسار',
}
