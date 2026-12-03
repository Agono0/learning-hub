/**
 * Message keys owned by spec 16.67 (obstacles and assistive errors). Add this lane's keys here, in both
 * locales, and nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'cognitive.steps.text': 'Step {step} of {total}',
  'cognitive.steps.exitConfirm': 'Leave this setup? Your answers are kept.',
}

export const ar: Record<string, string> = {
  'cognitive.steps.text': 'الخطوة {step} من {total}',
  'cognitive.steps.exitConfirm': 'هل تريد مغادرة هذا الإعداد؟ ستُحفظ إجاباتك.',
}
