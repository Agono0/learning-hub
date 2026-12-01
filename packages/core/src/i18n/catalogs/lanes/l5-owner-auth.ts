/**
 * Message keys owned by L5 owner pairing (the /pair screen). Add this lane's keys here, in both
 * locales, and nowhere else. Needs one line in lanes/index.ts at integration (the lead edits it).
 */
export const en: Record<string, string> = {
  'l5auth.firstRun.title': 'Set up this device',
  'l5auth.firstRun.body':
    'Your data stays on this device. This step makes you its owner so nobody else can open it.',
  'l5auth.firstRun.keep': 'Keep my existing data',
  'l5auth.firstRun.keepHelp':
    'Everything you already have here stays yours and stays readable. Untick it to start with an empty owner.',
  'l5auth.firstRun.start': 'Continue',
  'l5auth.firstRun.starting': 'Setting up',
  'l5auth.firstRun.error': 'Could not finish set-up. Try again.',
  'l5auth.firstRun.error.owner': 'This device already has an owner. Reopen the app.',
  'l5auth.title': 'Pair this browser',
  'l5auth.subtitle': 'Paste the one-time code from your terminal or from a device you already use.',
  'l5auth.reassure':
    'Your data is safe. Nothing was deleted or changed. You only need to prove this browser is yours, once.',
  'l5auth.field.label': 'Pairing code',
  'l5auth.field.device': 'Name for this browser',
  'l5auth.field.devicePlaceholder': 'For example, Laptop',
  'l5auth.submit': 'Pair',
  'l5auth.submitting': 'Pairing',
  'l5auth.help.first':
    'No code yet? On the machine that runs the app, run "learning-hub auth init --adopt-actor local" to keep your existing data, or "learning-hub auth init" to start empty. Then paste the code here.',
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
  'l5auth.firstRun.title': 'إعداد هذا الجهاز',
  'l5auth.firstRun.body':
    'تبقى بياناتك على هذا الجهاز. تجعلك هذه الخطوة المالك الوحيد لها فلا يفتحها أحد غيرك.',
  'l5auth.firstRun.keep': 'الاحتفاظ ببياناتي الحالية',
  'l5auth.firstRun.keepHelp':
    'كل ما لديك هنا يبقى لك ويبقى قابلا للقراءة. ألغِ التحديد لتبدأ بمالك فارغ.',
  'l5auth.firstRun.start': 'متابعة',
  'l5auth.firstRun.starting': 'جارٍ الإعداد',
  'l5auth.firstRun.error': 'تعذر إكمال الإعداد. حاول مرة أخرى.',
  'l5auth.firstRun.error.owner': 'لهذا الجهاز مالك بالفعل. أعد فتح التطبيق.',
  'l5auth.title': 'اقتران هذا المتصفح',
  'l5auth.subtitle': 'الصق الرمز المؤقت من الطرفية أو من جهاز تستخدمه بالفعل.',
  'l5auth.reassure':
    'بياناتك بأمان. لم يُحذف أو يتغير شيء. عليك فقط إثبات أن هذا المتصفح لك، مرة واحدة.',
  'l5auth.field.label': 'رمز الاقتران',
  'l5auth.field.device': 'اسم هذا المتصفح',
  'l5auth.field.devicePlaceholder': 'مثلا: الحاسوب المحمول',
  'l5auth.submit': 'اقتران',
  'l5auth.submitting': 'جارٍ الاقتران',
  'l5auth.help.first':
    'لا يوجد رمز؟ على الجهاز الذي يشغّل التطبيق شغّل "learning-hub auth init --adopt-actor local" للاحتفاظ ببياناتك الحالية، أو "learning-hub auth init" للبدء من فراغ. ثم الصق الرمز هنا.',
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
