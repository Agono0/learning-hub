/**
 * Message keys owned by L5 owner pairing (the /pair screen). Add this lane's keys here, in both
 * locales, and nowhere else. Needs one line in lanes/index.ts at integration (the lead edits it).
 */
export const en: Record<string, string> = {
  'l5auth.title': 'Pair this browser',
  'l5auth.subtitle': 'Paste the one-time code from your terminal or from a device you already use.',
  'l5auth.field.label': 'Pairing code',
  'l5auth.field.device': 'Name for this browser',
  'l5auth.field.devicePlaceholder': 'For example, Laptop',
  'l5auth.submit': 'Pair',
  'l5auth.submitting': 'Pairing',
  'l5auth.help.first':
    'No code yet? Run "learning-hub auth init" on the machine that runs the app.',
  'l5auth.help.more':
    'Already paired elsewhere? Run "learning-hub auth pair-device" or ask for a code in Settings.',
  'l5auth.error.bad': 'That pairing code did not work.',
  'l5auth.error.locked': 'Too many attempts. Try again later.',
  'l5auth.error.owner': 'This install already has an owner. Use a device pairing code.',
  'l5auth.error.network': 'Could not reach the app. Try again.',
  'l5auth.done': 'Paired. Opening the app.',
  'l5auth.device.title': 'Add a device',
  'l5auth.device.body':
    'Get a one-time code that signs in one more browser as you. It works once and expires in ten minutes.',
  'l5auth.device.button': 'Get a code',
  'l5auth.device.expires': 'Valid until',
  'l5auth.device.error': 'Could not create a code. Try again.',
}

export const ar: Record<string, string> = {
  'l5auth.title': 'اقتران هذا المتصفح',
  'l5auth.subtitle': 'الصق الرمز المؤقت من الطرفية أو من جهاز تستخدمه بالفعل.',
  'l5auth.field.label': 'رمز الاقتران',
  'l5auth.field.device': 'اسم هذا المتصفح',
  'l5auth.field.devicePlaceholder': 'مثلا: الحاسوب المحمول',
  'l5auth.submit': 'اقتران',
  'l5auth.submitting': 'جارٍ الاقتران',
  'l5auth.help.first': 'لا يوجد رمز؟ شغّل "learning-hub auth init" على الجهاز الذي يشغّل التطبيق.',
  'l5auth.help.more':
    'مقترن في مكان آخر؟ شغّل "learning-hub auth pair-device" أو اطلب رمزا من الإعدادات.',
  'l5auth.error.bad': 'لم ينجح رمز الاقتران هذا.',
  'l5auth.error.locked': 'محاولات كثيرة. حاول لاحقا.',
  'l5auth.error.owner': 'لهذا التثبيت مالك بالفعل. استخدم رمز اقتران جهاز.',
  'l5auth.error.network': 'تعذر الوصول إلى التطبيق. حاول مرة أخرى.',
  'l5auth.done': 'تم الاقتران. جارٍ فتح التطبيق.',
  'l5auth.device.title': 'إضافة جهاز',
  'l5auth.device.body':
    'احصل على رمز لمرة واحدة يسجّل دخول متصفح آخر باسمك. يعمل مرة واحدة وينتهي خلال عشر دقائق.',
  'l5auth.device.button': 'الحصول على رمز',
  'l5auth.device.expires': 'صالح حتى',
  'l5auth.device.error': 'تعذر إنشاء الرمز. حاول مرة أخرى.',
}
