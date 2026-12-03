/**
 * Message keys for vault erasure (spec 27 ENC-067, ENC-1204 to ENC-1210). Add this lane's keys
 * here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'vault.erase.title': 'Erase this vault',
  'vault.erase.subtitle': 'Destroy the key that opens every note in this vault.',
  'vault.erase.body':
    'Erasing destroys the key. Nothing in this vault opens again, on this device or from a copy of it.',
  'vault.erase.limit':
    'The key is destroyed. The storage medium is not erased, so a flash device may still hold old bytes that can no longer be opened.',
  'vault.erase.limit.title': 'What this cannot do',
  'vault.erase.field': 'Type {word} to confirm',
  'vault.erase.action': 'Erase the vault',
  'vault.erase.failed': 'The vault was not erased. Nothing changed; try again.',
  'vault.erase.done': 'The vault key was destroyed. {n} key rows were removed.',
  'vault.erase.log.title': 'Erase history',
  'vault.erase.log.empty': 'No erase has run on this device.',
  'vault.erase.log.unnamed': 'Unnamed vault',
  'vault.erase.log.done': 'Erased',
  'vault.erase.log.failed': 'Failed',
  'vault.erase.log.step': 'stopped at {step}',
  'vault.erase.error.title': 'Could not read the erase history',
  'vault.erase.error.body': 'Try again in a moment. Nothing changed in the meantime.',
}

export const ar: Record<string, string> = {
  'vault.erase.title': 'محو الخزنة',
  'vault.erase.subtitle': 'تدمير المفتاح الذي يفتح كل ملاحظة في هذه الخزنة.',
  'vault.erase.body':
    'المحو يدمّر المفتاح. لا يُفتح شيء في هذه الخزنة بعد الآن، لا على هذا الجهاز ولا من نسخة منه.',
  'vault.erase.limit':
    'المفتاح يُدمَّر. وسط التخزين لا يُمحى، فقد يبقى على جهاز بايتات قديمة لا يمكن فتحها.',
  'vault.erase.limit.title': 'ما لا يمكنه فعله',
  'vault.erase.field': 'اكتب {word} للتأكيد',
  'vault.erase.action': 'امحُ الخزنة',
  'vault.erase.failed': 'لم تُمحَ الخزنة. لم يتغير شيء؛ أعد المحاولة.',
  'vault.erase.done': 'دُمِّر مفتاح الخزنة. أُزيل {n} صفاً من صفوف المفاتيح.',
  'vault.erase.log.title': 'سجل المحو',
  'vault.erase.log.empty': 'لم يُنفَّذ محو على هذا الجهاز.',
  'vault.erase.log.unnamed': 'خزنة بلا اسم',
  'vault.erase.log.done': 'محي',
  'vault.erase.log.failed': 'فشل',
  'vault.erase.log.step': 'توقف عند {step}',
  'vault.erase.error.title': 'تعذّرت قراءة سجل المحو',
  'vault.erase.error.body': 'أعد المحاولة بعد قليل. لم يتغير شيء في الأثناء.',
}
