/**
 * Message keys owned by lane 7a for gentle reading prompts (spec 18.60 NDG-001 to NDG-007).
 * Add this lane's keys here, in both locales, and nowhere else. Wording here must pass lintPrompt.
 */
export const en: Record<string, string> = {
  'l7a.prompts.resume': 'Pick up {title} where you left off, {percent}% read.',
  'l7a.prompts.review': '{count} items are ready to review.',
  'l7a.prompts.tidy': '{count} short highlights sit next to each other. Merge them?',
  'l7a.prompts.a11y': 'Text is small for your system setting. Use a larger size in the reader?',
  'l7a.prompts.later': 'Later',
  'l7a.prompts.never': 'Never show this',
}

export const ar: Record<string, string> = {
  'l7a.prompts.resume': 'أكمل {title} من حيث توقفت، تمت قراءة {percent}%.',
  'l7a.prompts.review': '{count} عناصر جاهزة للمراجعة.',
  'l7a.prompts.tidy': '{count} تظليلات قصيرة متجاورة. أدمجها؟',
  'l7a.prompts.a11y': 'النص صغير بالنسبة لإعداد جهازك. أتستخدم حجمًا أكبر في القارئ؟',
  'l7a.prompts.later': 'لاحقًا',
  'l7a.prompts.never': 'لا تُظهر هذا',
}
