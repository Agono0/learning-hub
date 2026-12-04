/**
 * Arabic twin of ./cap-consent.ts. Same keys, same placeholders; the Arabic plural carries all six
 * categories, as `check:i18n` requires.
 */
export const ar: Record<string, string> = {
  'capture.consent.title': 'سؤال واحد قبل البدء',
  'capture.consent.allow': 'اسمح',
  'capture.consent.notNow': 'ليس الآن',
  'capture.consent.askAgain': 'أعد تشغيله',
  'capture.consent.declined.microphone': 'يبقى الميكروفون متوقفًا حتى تعيد تشغيله.',
  'capture.consent.declined.camera': 'تبقى الكاميرا متوقفة حتى تعيد تشغيلها.',
  'capture.consent.declined.clipboard': 'تبقى الحافظة غير مقروءة حتى تعيد تشغيلها.',
  'capture.device.kioskNoCapture': 'جلسة الكشك لا تلتقط. سجّل الدخول لتلتقط على هذا الجهاز.',
  'capture.device.kioskNoAddress':
    'لا يوجد عنوان التقاط في جلسة الكشك. سجّل الدخول لتراه ولتثبيت الأداة.',
  'capture.device.signOutCaptures':
    '{count, plural, zero {لم يخرج أي التقاط} one {خرج التقاط واحد} two {خرج التقاطان} few {خرجت # عمليات التقاط} many {خرج # التقاطًا} other {خرج # التقاط}}',
}
