/** Arabic half of the `backup-legacy-scan` lane. Reached only by the on-demand Arabic catalog. */
export const ar: Record<string, string> = {
  'backupLegacyScan.title': 'فحص النسخ الاحتياطية القديمة',
  'backupLegacyScan.subtitle':
    'قد تحتوي النسخ الاحتياطية والنسخ السحابية التي أُنشئت قبل إصلاح حديث على بيانات كان ينبغي أن تبقى على هذا الجهاز. افحص ملف نسخة احتياطية هنا. لا يتغير شيء ولا يُحذف شيء.',
  'backupLegacyScan.fileTitle': 'فحص ملف نسخة احتياطية',
  'backupLegacyScan.pick': 'اختر ملف نسخة احتياطية',
  'backupLegacyScan.checking': 'جارٍ الفحص',
  'backupLegacyScan.fileFailed': 'تعذّر فحص الملف. حاول مرة أخرى.',
  'backupLegacyScan.clean': 'لم يُعثر على جداول حساسة في هذا الملف.',
  'backupLegacyScan.flagged':
    'يحتوي هذا الملف على {tables} من الجداول الحساسة وفيها {rows} من الصفوف. تعامل معه كما تتعامل مع ملف كلمات المرور: أبقِه خاصًا واحذف النسخ التي لا تحتاجها.',
  'backupLegacyScan.encrypted': 'هذا الملف مشفّر، فلا يمكن فحصه دون عبارته السرية. وهو محمي بتلك العبارة.',
  'backupLegacyScan.unreadable': 'هذا ليس ملف نسخة احتياطية يستطيع التطبيق قراءته.',
  'backupLegacyScan.cloudTitle': 'النسخة السحابية',
  'backupLegacyScan.cloudLoading': 'جارٍ فحص النسخة السحابية',
  'backupLegacyScan.cloudFailed': 'تعذّر قراءة حالة النسخة السحابية. حاول مرة أخرى.',
  'backupLegacyScan.not_configured': 'لم تُعدّ نسخة سحابية على هذا الجهاز.',
  'backupLegacyScan.never_synced': 'لم يرفع هذا الجهاز أي بيانات إلى نسخة سحابية.',
  'backupLegacyScan.protected':
    'النسخة السحابية مشفّرة من طرف إلى طرف. إذا فُعّل التشفير بعد عمليات رفع سابقة، فاعتبر تلك العمليات مكشوفة.',
  'backupLegacyScan.treat_as_exposed':
    'رفع هذا الجهاز بيانات إلى نسخة سحابية دون تشفير من طرف إلى طرف. اعتبر ما رُفع قبل الإصلاح مكشوفًا. قرار تغيير أي أسرار يعود إليك.',
  'backupLegacyScan.lastSynced': 'آخر رفع:',
}
