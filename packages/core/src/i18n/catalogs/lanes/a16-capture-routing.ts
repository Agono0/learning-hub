/**
 * Message keys owned by lane A16: routing, privacy and abuse (spec 17.06, CAP-001..CAP-012). Both
 * locales live here and nowhere else; keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.provenance.unknownApp': 'unknown app',
  'capture.privacy.notSaved': 'Not saved. That capture could not be sent and was removed.',
  'capture.privacy.queueFull': 'The queue is full. That capture was not stored.',
  'capture.device.guestWarning': 'Items captured as a guest are removed when you sign out.',
  'capture.device.notice': 'This is a shared device.',
  'capture.device.noticeGuest': 'A guest can capture, and the items leave when the session ends.',
  'capture.device.noticeKiosk':
    'A kiosk session cannot install the clipper or use a capture address.',
  'capture.consent.microphone': 'The microphone records a voice note you start yourself.',
  'capture.consent.camera': 'The camera takes the page you frame for a scan.',
  'capture.consent.clipboard': 'The clipboard is read only when you paste.',
  'capture.consent.reEnable.microphone': 'Turn the microphone back on in your device settings.',
  'capture.consent.reEnable.camera': 'Turn the camera back on in your device settings.',
  'capture.consent.reEnable.clipboard': 'Turn clipboard access back on in your device settings.',
  'capture.abuse.reported': 'Repeated failed capture attempts were reported on this account.',
  'capture.policy.tooLarge': 'That file is larger than the {cap} limit for this kind.',
}

export const ar: Record<string, string> = {
  'capture.provenance.unknownApp': 'تطبيق غير معروف',
  'capture.privacy.notSaved': 'لم يُحفظ. تعذّر إرسال هذا الالتقاط وأُزيل.',
  'capture.privacy.queueFull': 'قائمة الانتظار ممتلئة. لم يُحفظ هذا الالتقاط.',
  'capture.device.guestWarning': 'العناصر الملتقطة كزائر تُزال عند تسجيل الخروج.',
  'capture.device.notice': 'هذا جهاز مشترك.',
  'capture.device.noticeGuest': 'يمكن للزائر الالتقاط، وتغادر العناصر عند انتهاء الجلسة.',
  'capture.device.noticeKiosk': 'جلسة الكشك لا تسمح بتثبيت الأداة أو باستخدام عنوان التقاط.',
  'capture.consent.microphone': 'يسجّل الميكروفون مذكرة صوتية تبدأها بنفسك.',
  'capture.consent.camera': 'تلتقط الكاميرا الصفحة التي تؤطّرها للمسح.',
  'capture.consent.clipboard': 'تُقرأ الحافظة فقط عند اللصق.',
  'capture.consent.reEnable.microphone': 'أعد تشغيل الميكروفون من إعدادات جهازك.',
  'capture.consent.reEnable.camera': 'أعد تشغيل الكاميرا من إعدادات جهازك.',
  'capture.consent.reEnable.clipboard': 'أعد تشغيل الوصول إلى الحافظة من إعدادات جهازك.',
  'capture.abuse.reported': 'أُبلغ عن محاولات التقاط فاشلة متكررة على هذا الحساب.',
  'capture.policy.tooLarge': 'هذا الملف أكبر من حد {cap} لهذا النوع.',
}
