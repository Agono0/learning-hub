import type { VaultItemsKey } from './vault-items'

export const ar: Record<VaultItemsKey, string> = {
  'vaultitems.totp.heading': 'رمز المصادقة',
  'vaultitems.totp.hint':
    'أضف إلى هذه الملاحظة سطرًا يبدأ بـ totp: ثم مفتاح الإعداد، أو الصق رابط otpauth. يُحسب الرمز على هذا الجهاز ولا يُنسخ من تلقاء نفسه.',
  'vaultitems.totp.code': 'الرمز {code}، باقي {seconds, plural, zero {# ثانية}, one {ثانية واحدة}, two {ثانيتان}, few {# ثوانٍ}, many {# ثانيةً}, other {# ثانية}}',
  'vaultitems.totp.invalid': 'مفتاح الإعداد هذا غير صالح، لذلك لا يظهر رمز.',
  'vaultitems.expiry.label': 'احذف هذا العنصر',
  'vaultitems.expiry.never': 'أبدًا',
  'vaultitems.expiry.d1': 'بعد يوم واحد',
  'vaultitems.expiry.d7': 'بعد {days, plural, zero {# يوم}, one {يوم واحد}, two {يومين}, few {# أيام}, many {# يومًا}, other {# يوم}}',
  'vaultitems.expiry.d30': 'بعد {days, plural, zero {# يوم}, one {يوم واحد}, two {يومين}, few {# أيام}, many {# يومًا}, other {# يوم}}',
  'vaultitems.expiry.afterOpen': 'بعد أن أفتحه مرة وأغلقه',
  'vaultitems.expiry.past': 'هذا الوقت مضى بالفعل، لذلك لم يُحفظ العنصر.',
  'vaultitems.expiry.badDate': 'هذا التاريخ غير صالح، لذلك لم يُحفظ العنصر.',
  'vaultitems.expiry.copy-or-screenshot-not-affected': 'لا تُحذف نسخة أخذتها أو لقطة شاشة التقطتها.',
  'vaultitems.expiry.earlier-export-keeps-item': 'أي تصدير أُجري قبل ذلك ما زال يحتوي هذا العنصر.',
  'vaultitems.expiry.deleted-without-trash': 'يُحذف العنصر دون أن يذهب إلى سلة المحذوفات.',
  'vaultitems.csv.heading': 'الاستيراد من مدير كلمات المرور',
  'vaultitems.csv.hint':
    'اختر ملف CSV الذي صدّره مدير كلمات المرور. لا يُحفظ شيء حتى تؤكد، ولا يغادر الملف هذا الجهاز.',
  'vaultitems.csv.choose': 'اختر ملف CSV',
  'vaultitems.csv.column': 'العمود {n}: {name}',
  'vaultitems.csv.ignore': 'لا تستورد',
  'vaultitems.csv.field.title': 'العنوان',
  'vaultitems.csv.field.username': 'اسم المستخدم',
  'vaultitems.csv.field.password': 'كلمة المرور',
  'vaultitems.csv.field.url': 'الموقع',
  'vaultitems.csv.field.notes': 'ملاحظات',
  'vaultitems.csv.review': 'سيُستورد {import} عنصرًا وسيُتخطى {skip} صفًا.',
  'vaultitems.csv.skipMissingTitle': 'السطر {line}: بلا عنوان.',
  'vaultitems.csv.skipInvalid': 'السطر {line}: لم تنجح الفحوص في {fields}.',
  'vaultitems.csv.confirm':
    'استيراد {n, plural, zero {# عناصر} one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}}',
  'vaultitems.csv.done':
    'تم استيراد {n, plural, zero {# عناصر} one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}}.',
  'vaultitems.csv.stopped':
    'تم استيراد {n, plural, zero {# عناصر} one {عنصر واحد} two {عنصرين} few {# عناصر} many {# عنصرًا} other {# عنصر}}، ثم امتلأت الخزنة أو قُفلت.',
  'vaultitems.csv.sourceFile': 'ملف CSV ما زال على جهازك. احذفه بعد أن تراجع العناصر.',
  'vaultitems.csv.empty': 'لا توجد صفوف للاستيراد في هذا الملف.',
  'vaultitems.csv.unreadable': 'تعذّرت قراءة هذا الملف.',
  'vaultitems.csv.noteField.username': 'اسم المستخدم',
  'vaultitems.csv.noteField.password': 'كلمة المرور',
  'vaultitems.csv.noteField.url': 'الموقع',
}
