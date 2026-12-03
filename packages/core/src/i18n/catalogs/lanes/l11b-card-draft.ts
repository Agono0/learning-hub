/**
 * Message keys owned by lane 11b for the card editor's unsaved draft (spec 10.105 CEU-001).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l11b.draft.bar': 'You have unsaved work from {time}',
  'l11b.draft.restore': 'Restore it',
  'l11b.draft.discard': 'Discard it',
  'l11b.draft.conflict':
    'This card changed elsewhere since this draft was taken, so choose which words to keep.',
  'l11b.draft.expired':
    'A draft older than a month is dropped quietly, so nothing stale comes back.',
}

export const ar: Record<string, string> = {
  'l11b.draft.bar': 'لديك عمل غير محفوظ من {time}',
  'l11b.draft.restore': 'استعده',
  'l11b.draft.discard': 'تخلَّ عنه',
  'l11b.draft.conflict': 'تغيّرت هذه البطاقة في مكان آخر بعد أخذ المسودة، فاختر الكلمات التي تبقى.',
  'l11b.draft.expired': 'المسودة الأقدم من شهر تُسقَط بهدوء، فلا يعود شيء قديم.',
}
