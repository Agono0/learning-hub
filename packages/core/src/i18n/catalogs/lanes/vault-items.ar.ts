import type { VaultItemsKey } from './vault-items'

export const ar: Record<VaultItemsKey, string> = {
  'vaultitems.totp.heading': 'رمز المصادقة',
  'vaultitems.totp.hint':
    'أضف إلى هذه الملاحظة سطرًا يبدأ بـ totp: ثم مفتاح الإعداد، أو الصق رابط otpauth. يُحسب الرمز على هذا الجهاز ولا يُنسخ من تلقاء نفسه.',
  'vaultitems.totp.code': 'الرمز {code}، باقي {seconds, plural, zero {لا ثانية} one {ثانية واحدة} two {ثانيتان} few {# ثوانٍ} many {# ثانية} other {# ثانية}}',
  'vaultitems.totp.invalid': 'مفتاح الإعداد هذا غير صالح، لذلك لا يظهر رمز.',
  'vaultitems.expiry.label': 'احذف هذا العنصر',
  'vaultitems.expiry.never': 'أبدًا',
  'vaultitems.expiry.d1': 'بعد يوم واحد',
  'vaultitems.expiry.d7':
    'بعد {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',
  'vaultitems.expiry.d30':
    'بعد {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',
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
  'vaultitems.csv.review': 'سيُستورد {import, plural, zero {لا عنصر} one {عنصر واحد} two {عنصران} few {# عناصر} many {# عنصرًا} other {# عنصر}} وسيُتخطى {skip, plural, zero {لا صف} one {صف واحد} two {صفان} few {# صفوف} many {# صفًا} other {# صف}}.',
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
  'vaultitems.history.count':
    '{n, plural, zero {لا نسخ} one {نسخة واحدة} two {نسختان} few {# نسخ} many {# نسخة} other {# نسخة}}',
  'vaultitems.history.limit':
    'الاحتفاظ بآخر {n, plural, zero {صفر نسخة} one {نسخة واحدة} two {نسختين} few {# نسخ} many {# نسخةً} other {# نسخة}}',
  'vaultitems.history.limitRange':
    'اختر بين {min, plural, zero {صفر نسخة} one {نسخة واحدة} two {نسختين} few {# نسخ} many {# نسخةً} other {# نسخة}} و{max, plural, zero {صفر نسخة} one {نسخة واحدة} two {نسختين} few {# نسخ} many {# نسخةً} other {# نسخة}}',
  'vaultitems.history.limitAccept':
    'الاحتفاظ بـ {n, plural, zero {صفر نسخ} one {نسخة واحدة} two {نسختين} few {# نسخ} many {# نسخةً} other {# نسخة}}',
  'vaultitems.history.dropped': 'حُذفت نسخة قديمة لتتسع الأحدث',
  'vaultitems.history.pinned': 'مثبّتة، فلا يحذفها العدّ',
  'vaultitems.history.pinAction': 'تثبيت هذه النسخة',
  'vaultitems.history.pinLimit':
    'يمكنك تثبيت {max, plural, zero {صفر نسخة} one {نسخة واحدة} two {نسختين} few {# نسخ} many {# نسخةً} other {# نسخة}} كحد أقصى',
  'vaultitems.history.quota':
    'يستخدم السجل {percent}% من مساحته. قلّل عدد النسخ المحفوظة أو ثبّت نسخًا أقل.',
  'vaultitems.history.restored': 'استُعيدت النسخة {n} كأحدث نسخة',
  'vaultitems.history.noWrite': 'يمكنك قراءة هذا العنصر دون تغييره، فلا يمكن استعادة نسخة',
  'vaultitems.history.unopenable': 'لا يمكن فتح هذه النسخة',
  'vaultitems.history.unknownAuthor': 'غير معروف',
  'vaultitems.history.noAccess': 'لا يمكنك رؤية هذا العنصر',
  'vaultitems.history.unavailable': 'ليست على هذا الجهاز بعد',
  'vaultitems.history.queued': 'ستُنزَّل عند عودتك إلى الاتصال',
  'vaultitems.history.localOnly': 'لم يجب الخادم، فهذه النسخة المحفوظة على هذا الجهاز',
  'vaultitems.history.badSignature': 'توقيع هذه النسخة لا يطابق، فمؤلفها غير موثّق',
  'vaultitems.history.formerMember': 'عضو سابق',
  'vaultitems.history.limit.dropped': 'النسخة التي حذفها العدّ ذهبت ولا سبيل إلى إرجاعها.',
  'vaultitems.history.limit.unopenable':
    'النسخة التي لم يعد مفتاحها يفتحها تظهر في القائمة ولا تُقرأ، ولا يستطيع الدعم فتحها أيضًا.',
  'vaultitems.history.limit.delete':
    'حذف العنصر يحذف سجله. نافذة المهملات هي السبيل الوحيد للعودة.',
  'vaultitems.history.limit.resync': 'الجهاز الذي غاب طويلًا قد تفوته نسخ حُذفت أثناء غيابه.',
  'vaultitems.history.limit.backup':
    'السجل ليس نسخة احتياطية. إن ضاعت كل الأجهزة وكل طرق الاستعادة ضاع السجل مع الخزنة.',
  'vaultitems.history.limit.keyHolder': 'السجل ليس محصّنًا ضد من يملك المفتاح.',
  'vaultitems.history.limit.conflict':
    'حين يحفظ جهازان العنصر نفسه، أنت من يختار النسخة الفائزة. الخزنة لا تختار أبدًا.',
  'vaultitems.compare.title': 'مقارنة النسخ',
  'vaultitems.compare.confirmLarge': 'مجموع هاتين النسختين {size}. أعرض الفرق كاملًا؟',
  'vaultitems.compare.unavailable': 'أحد طرفي هذه المقارنة لا يمكن فتحه',
  'vaultitems.compare.copyConfirm': 'أنسخ هذه المقارنة؟ تحمل قيم {fields}.',
  'vaultitems.compare.warning': 'الفرق محتوى مفكوك التشفير، وتنطبق عليه حماية الشاشة نفسها.',
  'vaultitems.compare.locked': 'افتح الخزنة لمقارنة النسخ',
  'vaultitems.compare.notSynced': 'ليست على هذا الجهاز بعد',
  'vaultitems.compare.unreadable': 'غير مقروءة: مفتاح هذه النسخة ضاع',
  'vaultitems.compare.limit.watcher': 'من يرى شاشتك يرى النسختين.',
  'vaultitems.compare.limit.seen': 'القيمة التي تكشفها تبقى في ذاكرتك لا في التطبيق.',
  'vaultitems.compare.limit.proof':
    'المقارنة تُظهر أن مفتاحًا وقّع تغييرًا، لا من كان أمام لوحة المفاتيح.',
  'vaultitems.compare.limit.dropped': 'النسخة التي حذفها العدّ لا يمكن مقارنتها.',
  'vaultitems.compare.limit.sync': 'إن تأخرت المزامنة فقد تنقص المقارنة أحدث نسخة.',
  'vaultitems.compare.limit.copied': 'النص الذي تنسخه يمكن لتطبيقات أخرى قراءته.',
  'vaultitems.history.band.tiny': 'أقل من {size} ك.ب',
  'vaultitems.history.band.small': 'من {from} إلى {to} ك.ب',
  'vaultitems.history.band.medium': 'من {from} إلى {to} ك.ب',
  'vaultitems.history.band.large': 'أكثر من {size} ك.ب',
  'vaultitems.history.restoreAction': 'استعادة هذه النسخة',
  'vaultitems.history.cancel': 'إلغاء',
  'vaultitems.compare.reveal': 'اكشف',
  'vaultitems.compare.showDiff': 'اعرض الفرق',
  'vaultitems.compare.copy': 'انسخ',
  'vaultitems.compare.changed': 'تغيّرت',
  'vaultitems.history.title': 'سجل النسخ',
}
