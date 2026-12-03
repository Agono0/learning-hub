/**
 * Message keys owned by lane 11b for find and replace across cards (spec 10.99, FNR-001 and FNR-002).
 * Add this lane's keys here, in both locales, and nowhere else: no other lane edits this file, so
 * parallel PRs never conflict on the catalog. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l11b.replace.menu': 'Find and replace',
  'l11b.replace.title': 'Find and replace',
  'l11b.replace.scope': 'Your cards in this deck. Nothing outside the browser changes.',
  'l11b.replace.field': 'Field',
  'l11b.replace.find': 'Find',
  'l11b.replace.replace': 'Replace with',
  'l11b.replace.case': 'Match case',
  'l11b.replace.arabic': 'Ignore Arabic diacritics and alef forms',
  'l11b.replace.literal': 'The find text is literal: no patterns, no wildcards.',
  'l11b.replace.preview': 'Preview',
  'l11b.replace.matches':
    '{count, plural, =0 {No cards match} one {# card matches} other {# cards match}}',
  'l11b.replace.sample': 'First changes',
  'l11b.replace.refused':
    '{count, plural, =0 {Nothing refused} one {# card refused} other {# cards refused}}',
  'l11b.replace.refusedCloze': 'A match inside a cloze marker would break the card structure.',
  'l11b.replace.run': 'Replace on {count} cards',
  'l11b.replace.ran': 'Replaced on {count} cards',
  'l11b.replace.undo': 'Undo',
  'l11b.replace.undone': 'Undone',
  'l11b.replace.untouched': 'Scheduling, tags and notes are never touched.',
  'l11b.replace.err': 'The replacement did not run. Nothing was changed.',
  'l11b.replace.err.undo': 'The undo did not run. The cards are as the replacement left them.',
  'l11b.replace.close': 'Close',
  // Spoken, not drawn: the live-region lines for a bulk replace, so the count and the undo do not
  // only exist as text on the panel.
  'l11b.replace.announce.ran': 'Replaced text on {count} cards. Undo is available in the dialog.',
  'l11b.replace.announce.undone': 'Replacement undone. The cards are back to how they were.',
  'l11b.replace.announce.failed': 'The replacement did not run. Nothing was changed.',
  'l11b.replace.announce.undoFailed':
    'The undo did not run. The cards are as the replacement left them.',
}

export const ar: Record<string, string> = {
  'l11b.replace.menu': 'بحث واستبدال',
  'l11b.replace.title': 'بحث واستبدال',
  'l11b.replace.scope': 'بطاقاتك في هذه المجموعة. لا شيء خارج ما يعرضه المتصفح يتغيّر.',
  'l11b.replace.field': 'الحقل',
  'l11b.replace.find': 'ابحث عن',
  'l11b.replace.replace': 'استبدل بـ',
  'l11b.replace.case': 'مطابقة حالة الأحرف',
  'l11b.replace.arabic': 'تجاهل التشكيل وصيغ الألف',
  'l11b.replace.literal': 'النص المكتوب حرفي: لا أنماط ولا رموز بديلة.',
  'l11b.replace.preview': 'معاينة',
  'l11b.replace.matches':
    '{count, plural, zero {لا بطاقات مطابقة} one {بطاقة واحدة مطابقة} two {بطاقتان مطابقتان} few {# بطاقات مطابقة} many {# بطاقة مطابقة} other {# بطاقة مطابقة}}',
  'l11b.replace.sample': 'أول التغييرات',
  'l11b.replace.refused':
    '{count, plural, zero {لا شيء مرفوض} one {بطاقة واحدة مرفوضة} two {بطاقتان مرفوضتان} few {# بطاقات مرفوضة} many {# بطاقة مرفوضة} other {# بطاقة مرفوضة}}',
  'l11b.replace.refusedCloze': 'المطابقة داخل علامة ملء فراغ تُفسد بنية البطاقة.',
  'l11b.replace.run': 'استبدل في {count} بطاقة',
  'l11b.replace.ran': 'تم الاستبدال في {count} بطاقة',
  'l11b.replace.undo': 'تراجع',
  'l11b.replace.undone': 'تم التراجع',
  'l11b.replace.untouched': 'الجدولة والوسوم والملاحظات لا تُمسّ أبدًا.',
  'l11b.replace.err': 'لم يُنفَّذ الاستبدال. لم يتغيّر شيء.',
  'l11b.replace.err.undo': 'لم يُنفَّذ التراجع. البطاقات كما تركها الاستبدال.',
  'l11b.replace.close': 'إغلاق',
  'l11b.replace.announce.ran': 'تم استبدال النص في {count} بطاقة. يمكن التراجع من النافذة.',
  'l11b.replace.announce.undone': 'تم التراجع عن الاستبدال. عادت البطاقات كما كانت.',
  'l11b.replace.announce.failed': 'لم يُنفَّذ الاستبدال. لم يتغيّر شيء.',
  'l11b.replace.announce.undoFailed': 'لم يُنفَّذ التراجع. البطاقات كما تركها الاستبدال.',
}
