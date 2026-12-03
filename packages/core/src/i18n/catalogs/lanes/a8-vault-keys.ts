/**
 * Message keys owned by lane A8, vault keys and at-rest storage (spec 27, ENC-032, 055, 060). Keys must be unique
 * across the whole catalog (tests/i18n-lanes.test.ts) and exist in both locales.
 */
export const en: Record<string, string> = {
  'vaultkeys.recovery.title': 'Your recovery key',
  'vaultkeys.recovery.description':
    'If you forget your passphrase, this key opens the vault. It is shown once and never again.',
  'vaultkeys.recovery.keyLabel': 'Recovery key',
  'vaultkeys.recovery.copy': 'Copy',
  'vaultkeys.recovery.copied': 'Copied',
  'vaultkeys.recovery.copyFailed': 'Could not copy. Select the key and copy it by hand.',
  'vaultkeys.recovery.print': 'Print card',
  'vaultkeys.recovery.saved': 'I saved this key',
  'vaultkeys.recovery.done': 'Done',
  'vaultkeys.recovery.closeAnyway': 'Close without confirming',
  'vaultkeys.recovery.cardTitle': 'Private vault recovery key',
  'vaultkeys.recovery.warning.title': 'Recovery key not confirmed',
  'vaultkeys.recovery.warning.body':
    'You closed the key dialog without saying you saved the key. It is shown once and never stored, so if it is lost this vault opens only with the passphrase.',
  'vaultkeys.atrest.title': 'Encrypt the database on this device',
  'vaultkeys.atrest.switch': 'Encrypt the local database with a passphrase',
  'vaultkeys.atrest.limit1':
    'This protects a copy of the database file taken without your passphrase.',
  'vaultkeys.atrest.limit2':
    'It does not protect the app while it is running on an unlocked device.',
  'vaultkeys.atrest.passphrase': 'Passphrase',
  'vaultkeys.atrest.confirm': 'Type it again',
  'vaultkeys.atrest.enable': 'Turn on',
  'vaultkeys.atrest.disable': 'Turn off',
  'vaultkeys.atrest.disableWarning':
    'Turning this off rewrites the database without encryption. Anyone who copies the file can read it.',
  'vaultkeys.atrest.typed': 'Type the word "{word}" to confirm',
  'vaultkeys.atrest.disableWord': 'unencrypted',
  'vaultkeys.atrest.status.off': 'Off',
  'vaultkeys.atrest.status.on': 'On',
  'vaultkeys.atrest.status.converting': 'Converting',
  'vaultkeys.atrest.progress': 'Re-encrypting: {done} of {total}',
  'vaultkeys.atrest.failed': 'The conversion stopped. It will resume where it left off.',
  'vaultkeys.atrest.error.short': 'Use at least {n} characters.',
  'vaultkeys.atrest.error.mismatch': 'The two passphrases do not match.',
  'vaultkeys.atrest.error.typed': 'Type the confirmation word exactly.',
}

export const ar: Record<string, string> = {
  'vaultkeys.recovery.title': 'مفتاح الاسترداد',
  'vaultkeys.recovery.description':
    'إذا نسيت عبارة المرور، يفتح هذا المفتاح الخزنة. يظهر مرة واحدة فقط ولا يظهر بعدها.',
  'vaultkeys.recovery.keyLabel': 'مفتاح الاسترداد',
  'vaultkeys.recovery.copy': 'نسخ',
  'vaultkeys.recovery.copied': 'تم النسخ',
  'vaultkeys.recovery.copyFailed': 'تعذّر النسخ. حدّد المفتاح وانسخه يدويًا.',
  'vaultkeys.recovery.print': 'طباعة البطاقة',
  'vaultkeys.recovery.saved': 'حفظت هذا المفتاح',
  'vaultkeys.recovery.done': 'تم',
  'vaultkeys.recovery.closeAnyway': 'إغلاق دون تأكيد',
  'vaultkeys.recovery.cardTitle': 'مفتاح استرداد الخزنة الخاصة',
  'vaultkeys.recovery.warning.title': 'لم يتم تأكيد مفتاح الاسترداد',
  'vaultkeys.recovery.warning.body':
    'أغلقت نافذة المفتاح دون أن تؤكد أنك حفظته. يظهر مرة واحدة ولا يُخزَّن، فإن فُقد فلن تُفتح هذه الخزنة إلا بعبارة المرور.',
  'vaultkeys.atrest.title': 'تشفير قاعدة البيانات على هذا الجهاز',
  'vaultkeys.atrest.switch': 'تشفير قاعدة البيانات المحلية بعبارة مرور',
  'vaultkeys.atrest.limit1': 'هذا يحمي نسخة من ملف قاعدة البيانات أُخذت دون عبارة المرور.',
  'vaultkeys.atrest.limit2': 'ولا يحمي التطبيق أثناء تشغيله على جهاز غير مقفل.',
  'vaultkeys.atrest.passphrase': 'عبارة المرور',
  'vaultkeys.atrest.confirm': 'اكتبها مرة أخرى',
  'vaultkeys.atrest.enable': 'تشغيل',
  'vaultkeys.atrest.disable': 'إيقاف',
  'vaultkeys.atrest.disableWarning':
    'إيقاف التشفير يعيد كتابة قاعدة البيانات دون تشفير. يستطيع أي شخص ينسخ الملف قراءته.',
  'vaultkeys.atrest.typed': 'اكتب الكلمة "{word}" للتأكيد',
  'vaultkeys.atrest.disableWord': 'غير_مشفّر',
  'vaultkeys.atrest.status.off': 'متوقف',
  'vaultkeys.atrest.status.on': 'مفعّل',
  'vaultkeys.atrest.status.converting': 'جارٍ التحويل',
  'vaultkeys.atrest.progress': 'جارٍ إعادة التشفير: {done} من {total}',
  'vaultkeys.atrest.failed': 'توقف التحويل. سيُستأنف من حيث توقف.',
  'vaultkeys.atrest.error.short': 'استخدم {n} أحرف على الأقل.',
  'vaultkeys.atrest.error.mismatch': 'عبارتا المرور غير متطابقتين.',
  'vaultkeys.atrest.error.typed': 'اكتب كلمة التأكيد كما هي تمامًا.',
}
