/**
 * Message keys for the reminder catch-up surface (spec 13 RMD-005, spec 36 NTF-005).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the
 * whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l13b.catchup.title': 'While you were away',
  'l13b.catchup.count':
    '{count, plural, =0 {No reminders came due} one {{countText} reminder came due} other {{countText} reminders came due}}',
  'l13b.catchup.hint':
    'These came due while the app was closed. Nothing was re-sent to your device: this list is the only place they show.',
  'l13b.catchup.gotIt': 'Got it',
  'l13b.catchup.dismiss': 'Dismiss',
  'l13b.catchup.due': 'Was due {when}',
  'l13b.catchup.timeCritical': 'Time-critical',
  'l13b.catchup.failed': 'That dismiss did not save. Try again.',
  'l13b.catchup.taskPrefix': 'Task reminder:',
}

export const ar: Record<string, string> = {
  'l13b.catchup.title': 'بينما كنت بعيدًا',
  'l13b.catchup.count':
    '{count, plural, zero {لم يفت أي تذكير} one {تذكير واحد فائت} two {تذكيران فائتان} few {{countText} تذكيرات فائتة} many {{countText} تذكيرًا فائتًا} other {{countText} تذكير فائت}}',
  'l13b.catchup.hint':
    'حان موعد هذه التذكيرات أثناء إغلاق التطبيق. لم يُعَد إرسال أي شيء إلى جهازك: هذه القائمة هي المكان الوحيد الذي تظهر فيه.',
  'l13b.catchup.gotIt': 'حسنًا',
  'l13b.catchup.dismiss': 'إخفاء',
  'l13b.catchup.due': 'كان موعدها {when}',
  'l13b.catchup.timeCritical': 'حساس للتوقيت',
  'l13b.catchup.failed': 'تعذّر حفظ الإخفاء. حاول مرة أخرى.',
  'l13b.catchup.taskPrefix': 'تذكير بمهمة:',
}
