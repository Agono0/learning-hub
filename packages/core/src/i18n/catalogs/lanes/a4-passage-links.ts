/**
 * Message keys owned by lane A4 (spec 05 KNW-650) for passage links. Add keys here, in both locales,
 * and nowhere else.
 */
export const en: Record<string, string> = {
  'passage.copyLink': 'Copy link to passage',
  'passage.refused.empty': 'Select some text first.',
  'passage.refused.cross-block': 'A passage cannot cross a block boundary.',
  'passage.refused.too-long': 'A passage can be up to {max} characters.',
  'passage.refused.no-note': 'Open a note before linking to a passage.',
}

export const ar: Record<string, string> = {
  'passage.copyLink': 'نسخ رابط المقطع',
  'passage.refused.empty': 'حدّد نصًا أولًا.',
  'passage.refused.cross-block': 'لا يمكن أن يمتد المقطع عبر كتلتين.',
  'passage.refused.too-long': 'يمكن أن يصل المقطع إلى {max} حرف.',
  'passage.refused.no-note': 'افتح ملاحظة قبل ربط مقطع.',
}
