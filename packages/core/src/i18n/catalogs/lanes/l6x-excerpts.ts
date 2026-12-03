/**
 * Message keys owned by lane 6x for quote and excerpt tools (spec 18.44 QTA-001 to QTA-008).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'l6x.excerpts.fairUse':
    'This quote is {words} words, over the {limit} word mark. Quoting briefly is usually kinder to the source.',
  'l6x.excerpts.tooLong': 'That selection is {chars} characters. A quote can be up to {max}.',
  'l6x.excerpts.stale': 'The source text has changed since you quoted it.',
  'l6x.excerpts.moved': 'The quote moved in the source.',
  'l6x.excerpts.orphan': 'The quoted text is no longer in the source.',
  'l6x.excerpts.reanchor': 'Point it at the text as it is now',
  'l6x.excerpts.missingMeta': 'Missing {fields}',
  'l6x.excerpts.counts': '{count} quotes',
}

export const ar: Record<string, string> = {
  'l6x.excerpts.fairUse':
    'هذا الاقتباس {words} كلمة، فوق حد {limit} كلمة. الاقتباس القصير أرفق بالمصدر عادة.',
  'l6x.excerpts.tooLong': 'التحديد {chars} حرفًا. أقصى طول للاقتباس {max}.',
  'l6x.excerpts.stale': 'تغيّر نص المصدر بعد اقتباسك.',
  'l6x.excerpts.moved': 'انتقل الاقتباس داخل المصدر.',
  'l6x.excerpts.orphan': 'النص المقتبس لم يعد موجودًا في المصدر.',
  'l6x.excerpts.reanchor': 'اربطه بالنص كما هو الآن',
  'l6x.excerpts.missingMeta': 'ناقص: {fields}',
  'l6x.excerpts.counts': '{count} اقتباسًا',
}
