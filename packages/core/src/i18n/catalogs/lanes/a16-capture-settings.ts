/**
 * Message keys owned by lane A16 for capture settings (spec 17.07). Add this lane's keys here, in
 * both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.settings.previewOffConsequence':
    'Captures save straight to your inbox, so you see them after they are saved, not before.',
  'capture.settings.previewFailed': 'The preview could not be shown. Your page was not saved.',
  'capture.settings.previewOffFailed': 'That capture failed. Nothing was saved.',
  'capture.settings.needs.screen': 'Allow screen capture to use this as a default.',
  'capture.settings.needs.page': 'Allow page access to use this as a default.',
  'capture.settings.rotationWarning':
    'Your capture address changes and the old one stops working after {hours} hours. Mail sent to the old address in that time is still kept.',
  'capture.settings.handwritingLowerQuality':
    'Handwriting is read less accurately than printed text. The image is always kept.',
  'capture.settings.installPack': 'Download the language pack to scan in this language.',
  'capture.settings.allSitesWarning':
    'Reading every site means the extension can see the address and title of any page you open. Turn it on only if you want to clip from anywhere.',
  'capture.console.noError': 'No error',
  'capture.console.parked': 'Waiting for you',
  'capture.console.discarded': 'Discarded. Nothing was saved.',
  'capture.console.code.offline': 'You are offline',
  'capture.console.code.server': 'The server had a problem',
  'capture.console.code.not_found': 'The item no longer exists',
  'capture.console.code.validation': 'This needs a small edit',
  'capture.console.code.unauthorized': 'You need to sign in again',
  'capture.console.code.timeout': 'It took too long',
  'capture.console.code.storage': 'Your storage is full',
  'capture.console.code.rate_limited': 'Too many captures at once',
  'capture.console.code.conflict': 'A newer version exists',
  'capture.console.code.too_large': 'This is too large to save',
  'capture.console.code.unknown': 'Something went wrong',
  'capture.console.parked.offline': 'Waiting for a connection',
  'capture.console.parked.server': 'Waiting for the server',
  'capture.console.parked.not_found': 'Needs you to choose again',
  'capture.console.parked.validation': 'Needs a small edit',
  'capture.console.parked.unauthorized': 'Waiting for you to sign in',
  'capture.console.parked.timeout': 'Waiting for a better connection',
  'capture.console.parked.storage': 'Waiting for space',
  'capture.console.parked.rate_limited': 'Waiting its turn',
  'capture.console.parked.conflict': 'Waiting for you to pick a version',
  'capture.console.parked.too_large': 'Needs you to make it smaller',
  'capture.console.parked.unknown': 'Waiting for you',
}

export const ar: Record<string, string> = {
  'capture.settings.previewOffConsequence':
    'تُحفظ اللقطات مباشرة في صندوقك، فتراها بعد الحفظ لا قبله.',
  'capture.settings.previewFailed': 'تعذّر عرض المعاينة. لم تُحفظ صفحتك.',
  'capture.settings.previewOffFailed': 'فشلت هذه اللقطة. لم يُحفظ شيء.',
  'capture.settings.needs.screen': 'اسمح بلقطة الشاشة لاستخدام هذا كإعداد افتراضي.',
  'capture.settings.needs.page': 'اسمح بالوصول إلى الصفحة لاستخدام هذا كإعداد افتراضي.',
  'capture.settings.rotationWarning':
    'يتغيّر عنوان الالتقاط الخاص بك ويتوقف العنوان القديم بعد {hours} ساعة. ما يُرسل إلى العنوان القديم في هذه المدة يبقى محفوظًا.',
  'capture.settings.handwritingLowerQuality':
    'تُقرأ الكتابة اليدوية بدقة أقل من النص المطبوع. تُحفظ الصورة دائمًا.',
  'capture.settings.installPack': 'نزّل حزمة اللغة للمسح بهذه اللغة.',
  'capture.settings.allSitesWarning':
    'قراءة كل المواقع تعني أن الإضافة يمكنها رؤية عنوان أي صفحة تفتحها. شغّلها فقط إن أردت الالتقاط من أي مكان.',
  'capture.console.noError': 'لا خطأ',
  'capture.console.parked': 'بانتظارك',
  'capture.console.discarded': 'تم التجاهل. لم يُحفظ شيء.',
  'capture.console.code.offline': 'أنت غير متصل',
  'capture.console.code.server': 'حدثت مشكلة في الخادم',
  'capture.console.code.not_found': 'لم يعد العنصر موجودًا',
  'capture.console.code.validation': 'يحتاج هذا إلى تعديل صغير',
  'capture.console.code.unauthorized': 'تحتاج إلى تسجيل الدخول من جديد',
  'capture.console.code.timeout': 'استغرق وقتًا طويلًا',
  'capture.console.code.storage': 'مساحتك ممتلئة',
  'capture.console.code.rate_limited': 'لقطات كثيرة في وقت واحد',
  'capture.console.code.conflict': 'توجد نسخة أحدث',
  'capture.console.code.too_large': 'هذا أكبر من أن يُحفظ',
  'capture.console.code.unknown': 'حدث خطأ ما',
  'capture.console.parked.offline': 'بانتظار اتصال',
  'capture.console.parked.server': 'بانتظار الخادم',
  'capture.console.parked.not_found': 'يحتاج منك اختيارًا جديدًا',
  'capture.console.parked.validation': 'يحتاج تعديلًا صغيرًا',
  'capture.console.parked.unauthorized': 'بانتظار تسجيل دخولك',
  'capture.console.parked.timeout': 'بانتظار اتصال أفضل',
  'capture.console.parked.storage': 'بانتظار مساحة',
  'capture.console.parked.rate_limited': 'بانتظار دوره',
  'capture.console.parked.conflict': 'بانتظار اختيارك نسخة',
  'capture.console.parked.too_large': 'يحتاج منك تصغير الحجم',
  'capture.console.parked.unknown': 'بانتظارك',
}
