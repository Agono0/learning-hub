/** Words for the legacy backup scan screen. Local to the screen so no shared catalog file changes. */
export type LegacyScanLocale = 'en' | 'ar'

export const LEGACY_SCAN_STRINGS: Record<LegacyScanLocale, Record<string, string>> = {
  en: {
    title: 'Check older backups',
    subtitle:
      'Backups and cloud copies made before a recent fix may hold data that should have stayed on this device. Check a backup file here. Nothing is changed or deleted.',
    fileTitle: 'Check a backup file',
    pick: 'Choose a backup file',
    checking: 'Checking',
    fileFailed: 'The file could not be checked. Try again.',
    clean: 'No sensitive tables were found in this file.',
    flagged:
      'This file holds {tables} sensitive tables with {rows} rows. Treat it like a password file: keep it private and delete copies you no longer need.',
    encrypted:
      'This file is encrypted, so it cannot be checked without its passphrase. It is protected by that passphrase.',
    unreadable: 'This is not a backup file this app can read.',
    cloudTitle: 'Cloud copy',
    cloudLoading: 'Checking the cloud copy',
    cloudFailed: 'Could not read the cloud copy status. Try again.',
    not_configured: 'No cloud copy is set up on this device.',
    never_synced: 'This device has never pushed to a cloud copy.',
    protected:
      'The cloud copy is end-to-end encrypted. If encryption was turned on after earlier pushes, treat those earlier pushes as exposed.',
    treat_as_exposed:
      'This device has pushed to a cloud copy without end-to-end encryption. Treat what was pushed before the fix as exposed. Whether to change any secrets is your decision.',
    lastSynced: 'Last push:',
  },
  ar: {
    title: 'فحص النسخ الاحتياطية القديمة',
    subtitle:
      'قد تحتوي النسخ الاحتياطية والنسخ السحابية التي أُنشئت قبل إصلاح حديث على بيانات كان ينبغي أن تبقى على هذا الجهاز. افحص ملف نسخة احتياطية هنا. لا يتغير شيء ولا يُحذف شيء.',
    fileTitle: 'فحص ملف نسخة احتياطية',
    pick: 'اختر ملف نسخة احتياطية',
    checking: 'جارٍ الفحص',
    fileFailed: 'تعذّر فحص الملف. حاول مرة أخرى.',
    clean: 'لم يُعثر على جداول حساسة في هذا الملف.',
    flagged:
      'يحتوي هذا الملف على {tables} من الجداول الحساسة وفيها {rows} من الصفوف. تعامل معه كما تتعامل مع ملف كلمات المرور: أبقِه خاصًا واحذف النسخ التي لا تحتاجها.',
    encrypted: 'هذا الملف مشفّر، فلا يمكن فحصه دون عبارته السرية. وهو محمي بتلك العبارة.',
    unreadable: 'هذا ليس ملف نسخة احتياطية يستطيع التطبيق قراءته.',
    cloudTitle: 'النسخة السحابية',
    cloudLoading: 'جارٍ فحص النسخة السحابية',
    cloudFailed: 'تعذّر قراءة حالة النسخة السحابية. حاول مرة أخرى.',
    not_configured: 'لم تُعدّ نسخة سحابية على هذا الجهاز.',
    never_synced: 'لم يرفع هذا الجهاز أي بيانات إلى نسخة سحابية.',
    protected:
      'النسخة السحابية مشفّرة من طرف إلى طرف. إذا فُعّل التشفير بعد عمليات رفع سابقة، فاعتبر تلك العمليات مكشوفة.',
    treat_as_exposed:
      'رفع هذا الجهاز بيانات إلى نسخة سحابية دون تشفير من طرف إلى طرف. اعتبر ما رُفع قبل الإصلاح مكشوفًا. قرار تغيير أي أسرار يعود إليك.',
    lastSynced: 'آخر رفع:',
  },
}

export function fillScan(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''))
}
