'use client'

/**
 * The words of the private vault's item tools: the authenticator code, self-expiring items and the
 * password-manager CSV import (ENC-070, ENC-074, ENC-075). Both locales live here, next to the
 * three components that read them, and nowhere else. The keys are prefixed `vaultitems.` so they
 * cannot collide with a shared catalog key. `layerCatalogs` reads this map first and the live
 * catalog second, so a key defined here wins and nothing shared is edited.
 */
import { layerCatalogs } from '@learning-hub/core/i18n'
import { useAppTranslator } from '@/lib/use-app-translator'

const EN: Record<string, string> = {
  'vaultitems.totp.heading': 'Authenticator code',
  'vaultitems.totp.hint':
    'Add a line to this note that starts with totp: and your setup key, or paste the otpauth link. The code is worked out on this device and is never copied by itself.',
  'vaultitems.totp.code': 'Code {code}, {seconds} seconds left',
  'vaultitems.totp.invalid': 'That setup key is not valid, so no code is shown.',

  'vaultitems.expiry.label': 'Delete this item',
  'vaultitems.expiry.never': 'Never',
  'vaultitems.expiry.d1': 'In 1 day',
  'vaultitems.expiry.d7': 'In 7 days',
  'vaultitems.expiry.d30': 'In 30 days',
  'vaultitems.expiry.afterOpen': 'After I open it once and close it',
  'vaultitems.expiry.past': 'That time has already passed, so the item was not saved.',
  'vaultitems.expiry.badDate': 'That date is not valid, so the item was not saved.',
  'vaultitems.expiry.copy-or-screenshot-not-affected':
    'A copy you made or a screenshot you took is not deleted.',
  'vaultitems.expiry.earlier-export-keeps-item': 'An export made earlier still has this item.',
  'vaultitems.expiry.deleted-without-trash': 'The item is deleted without going to a trash.',

  'vaultitems.csv.heading': 'Import from a password manager',
  'vaultitems.csv.hint':
    'Choose the CSV file your password manager exported. Nothing is saved until you confirm, and the file never leaves this device.',
  'vaultitems.csv.choose': 'Choose a CSV file',
  'vaultitems.csv.column': 'Column {n}: {name}',
  'vaultitems.csv.ignore': 'Do not import',
  'vaultitems.csv.field.title': 'Title',
  'vaultitems.csv.field.username': 'Username',
  'vaultitems.csv.field.password': 'Password',
  'vaultitems.csv.field.url': 'Website',
  'vaultitems.csv.field.notes': 'Notes',
  'vaultitems.csv.review': '{import} items will be imported and {skip} rows will be skipped.',
  'vaultitems.csv.skipMissingTitle': 'Line {line}: no title.',
  'vaultitems.csv.skipInvalid': 'Line {line}: {fields} did not pass the checks.',
  'vaultitems.csv.confirm': 'Import {n} items',
  'vaultitems.csv.done': '{n} items were imported.',
  'vaultitems.csv.stopped': '{n} items were imported, then the vault was full or locked.',
  'vaultitems.csv.sourceFile':
    'The CSV file is still on your device. Delete it once you have checked the items.',
  'vaultitems.csv.empty': 'That file has no rows to import.',
  'vaultitems.csv.unreadable': 'That file could not be read.',
  'vaultitems.csv.noteField.username': 'Username',
  'vaultitems.csv.noteField.password': 'Password',
  'vaultitems.csv.noteField.url': 'Website',
}

const AR: Record<string, string> = {
  'vaultitems.totp.heading': 'رمز المصادقة',
  'vaultitems.totp.hint':
    'أضف إلى هذه الملاحظة سطرًا يبدأ بـ totp: ثم مفتاح الإعداد، أو الصق رابط otpauth. يُحسب الرمز على هذا الجهاز ولا يُنسخ من تلقاء نفسه.',
  'vaultitems.totp.code': 'الرمز {code}، باقي {seconds} ثانية',
  'vaultitems.totp.invalid': 'مفتاح الإعداد هذا غير صالح، لذلك لا يظهر رمز.',

  'vaultitems.expiry.label': 'احذف هذا العنصر',
  'vaultitems.expiry.never': 'أبدًا',
  'vaultitems.expiry.d1': 'بعد يوم واحد',
  'vaultitems.expiry.d7': 'بعد 7 أيام',
  'vaultitems.expiry.d30': 'بعد 30 يومًا',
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
  'vaultitems.csv.confirm': 'استيراد {n} عنصرًا',
  'vaultitems.csv.done': 'تم استيراد {n} عنصرًا.',
  'vaultitems.csv.stopped': 'تم استيراد {n} عنصرًا، ثم امتلأت الخزنة أو قُفلت.',
  'vaultitems.csv.sourceFile': 'ملف CSV ما زال على جهازك. احذفه بعد أن تراجع العناصر.',
  'vaultitems.csv.empty': 'لا توجد صفوف للاستيراد في هذا الملف.',
  'vaultitems.csv.unreadable': 'تعذّرت قراءة هذا الملف.',
  'vaultitems.csv.noteField.username': 'اسم المستخدم',
  'vaultitems.csv.noteField.password': 'كلمة المرور',
  'vaultitems.csv.noteField.url': 'الموقع',
}

/** One view per module, so the translator memo sees the same object on every render. */
const VAULT_ITEMS_CATALOGS = layerCatalogs({ en: EN, ar: AR })

/** The translator for the vault item tools, in the language the interface is drawn in. */
export function useVaultItemsT() {
  return useAppTranslator(undefined, VAULT_ITEMS_CATALOGS)
}
