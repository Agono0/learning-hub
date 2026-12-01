/**
 * Message keys owned by lane A11 (metacognition and self-regulation studios, specs 33, 36, 38, 41, 46).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'srlStudio.save.label': 'Save cycle',
  'srlStudio.save.hint': 'Keep this cycle in your history and add it to your maturity trend.',
  'srlStudio.save.locked': 'Pick a cause in the self-reflection phase before saving the cycle.',
  'srlStudio.save.saving': 'Saving',
  'srlStudio.save.saved': 'Saved',
  'srlStudio.save.success': 'Cycle saved to your history.',
  'srlStudio.save.error': 'Could not save this cycle. Nothing was recorded; try again.',
}

export const ar: Record<string, string> = {
  'srlStudio.save.label': 'احفظ الدورة',
  'srlStudio.save.hint': 'احفظ هذه الدورة في سجلك وأضفها إلى اتجاه نضجك.',
  'srlStudio.save.locked': 'اختر سببًا في مرحلة التأمل الذاتي قبل حفظ الدورة.',
  'srlStudio.save.saving': 'جارٍ الحفظ',
  'srlStudio.save.saved': 'تم الحفظ',
  'srlStudio.save.success': 'تم حفظ الدورة في سجلك.',
  'srlStudio.save.error': 'تعذر حفظ هذه الدورة. لم يُسجل شيء؛ حاول مرة أخرى.',
}
