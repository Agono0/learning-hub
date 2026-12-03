/**
 * Message keys owned by lane 6z for lookup, translation and vocabulary (spec 18.39 LKP-001 to LKP-008).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l6z.lookup.missing': 'No entry for this word in your glossary or the offline dictionary.',
  'l6z.lookup.save': 'Save to glossary',
  'l6z.translate.machine': 'Machine translation',
  'l6z.translate.unsupported': 'Translation is not available for {from} to {to} on this device.',
  'l6z.speak.noVoice': 'No voice for {lang} on this device.',
  'l6z.privacy.offline': 'Lookups stay offline until you turn online lookup on.',
  'l6z.privacy.onlineNotice':
    'This one lookup will use the internet. Your lookup history is never sent.',
  'l6z.privacy.page':
    'Online lookup is a single call with the word you asked for. Your history stays on this device.',
  'l6z.vocab.empty': 'No words saved yet.',
}

export const ar: Record<string, string> = {
  'l6z.lookup.missing': 'لا يوجد مدخل لهذه الكلمة في مسردك ولا في القاموس دون اتصال.',
  'l6z.lookup.save': 'احفظ في المسرد',
  'l6z.translate.machine': 'ترجمة آلية',
  'l6z.translate.unsupported': 'الترجمة من {from} إلى {to} غير متاحة على هذا الجهاز.',
  'l6z.speak.noVoice': 'لا يوجد صوت لـ {lang} على هذا الجهاز.',
  'l6z.privacy.offline': 'البحث عن الكلمات يبقى دون اتصال حتى تشغّل البحث عبر الإنترنت.',
  'l6z.privacy.onlineNotice': 'هذا البحث سيستخدم الإنترنت. سجل بحثك لا يُرسل أبدًا.',
  'l6z.privacy.page': 'البحث عبر الإنترنت طلب واحد بالكلمة التي طلبتها. سجلك يبقى على هذا الجهاز.',
  'l6z.vocab.empty': 'لا كلمات محفوظة بعد.',
}
