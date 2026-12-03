/**
 * Message keys for the guest session a shared link opens in (spec 16.46 PRO-002), as the reader at
 * `/p/<token>` states it. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'privacy.guest.duration':
    'The session lasts {hours} hours, then the page asks you to start it again.',
  'privacy.guest.noCapture':
    'Nothing you read here can be captured: no highlight, no note and no card is saved.',
  'privacy.guest.clearsOnExit': 'Closing this tab clears everything the session kept.',
  'privacy.guest.expired': 'Your guest session has ended.',
  'privacy.guest.restart': 'Start a guest session again',
}

export const ar: Record<string, string> = {
  'privacy.guest.duration': 'تدوم الجلسة {hours} ساعات، ثم تطلب الصفحة بدءها من جديد.',
  'privacy.guest.noCapture': 'لا يمكن التقاط ما تقرأه هنا: لا يُحفظ تظليل ولا ملاحظة ولا بطاقة.',
  'privacy.guest.clearsOnExit': 'إغلاق هذا التبويب يمسح كل ما حفظته الجلسة.',
  'privacy.guest.expired': 'انتهت جلسة الزائر.',
  'privacy.guest.restart': 'ابدأ جلسة زائر من جديد',
}
