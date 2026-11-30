/**
 * Message keys owned by L5 permissions, security, private vault (spec 11, 27). Add this lane's keys here, in both
 * locales, and nowhere else: no other lane edits this file, so parallel PRs never conflict on the
 * catalog. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'privatevault.title': 'Private vault',
  'privatevault.subtitle':
    'Notes only you can open. They are sealed on this device with your passphrase.',
  'privatevault.loading': 'Opening the vault',

  'privatevault.create.heading': 'Make your vault',
  'privatevault.create.intro':
    'Pick a passphrase. It never leaves this device, and nobody can reset it for you.',
  'privatevault.field.passphrase': 'Passphrase',
  'privatevault.field.confirm': 'Type it again',
  'privatevault.field.passphraseHint': 'At least {n} characters. A few words in a row works well.',
  'privatevault.create.action': 'Create vault',
  'privatevault.error.short': 'Use at least {n} characters.',
  'privatevault.error.mismatch': 'The two passphrases do not match.',
  'privatevault.error.exists': 'A vault already exists on this device.',

  'privatevault.unlock.heading': 'Vault is locked',
  'privatevault.unlock.action': 'Unlock',
  'privatevault.unlock.working': 'Unlocking',
  'privatevault.unlock.wrong': 'That passphrase did not open the vault.',
  'privatevault.unlock.wait': 'Too many tries. You can try again in {time}.',
  'privatevault.unlock.waitShort': 'Try again in {time}',
  'privatevault.unlock.wiped':
    'The vault was erased from this device after too many wrong tries, as you chose.',
  'privatevault.unlock.unreadable':
    'The stored vault could not be read. Nothing was changed. Export a backup before you try anything else.',
  'privatevault.unlock.notice': '{count} wrong tries since the last unlock, the latest at {time}.',
  'privatevault.lock.idle': 'Locked after a while with no input.',
  'privatevault.lock.background': 'Locked when you left the app.',
  'privatevault.lock.manual': 'Locked.',

  'privatevault.toolbar.lock': 'Lock now',
  'privatevault.toolbar.settings': 'Settings',
  'privatevault.toolbar.new': 'New note',
  'privatevault.list.heading': 'Notes',
  'privatevault.list.emptyTitle': 'Nothing in the vault yet',
  'privatevault.list.emptyBody':
    'Add a note for anything private: a code, a recovery phrase, a few honest lines.',
  'privatevault.list.damaged': '{count} sealed notes could not be opened and are hidden.',
  'privatevault.list.untitled': 'Untitled',

  'privatevault.editor.heading.new': 'New note',
  'privatevault.editor.heading.edit': 'Edit note',
  'privatevault.editor.title': 'Title',
  'privatevault.editor.body': 'Note',
  'privatevault.editor.save': 'Save',
  'privatevault.editor.saving': 'Saving',
  'privatevault.editor.saved': 'Saved and sealed.',
  'privatevault.editor.cancel': 'Close',
  'privatevault.editor.delete': 'Delete note',
  'privatevault.editor.deleteConfirm': 'Delete this note for good?',
  'privatevault.editor.deleteYes': 'Yes, delete',
  'privatevault.editor.deleteNo': 'Keep it',
  'privatevault.editor.updated': 'Updated {time}',
  'privatevault.error.titleEmpty': 'Give the note a title.',
  'privatevault.error.tooLong': 'That is longer than a note can be.',
  'privatevault.error.tooMany': 'The vault is full. Delete a note to add another.',
  'privatevault.error.notFound': 'That note is gone.',
  'privatevault.error.locked': 'The vault is locked.',

  'privatevault.settings.heading': 'Vault settings',
  'privatevault.settings.idle': 'Lock after no input for',
  'privatevault.settings.background': 'Lock after leaving the app for',
  'privatevault.settings.wipe': 'Erase this device copy after 15 wrong tries',
  'privatevault.settings.wipeHint':
    'Off by default. Anyone who types the wrong passphrase 15 times would erase it, a child included.',
  'privatevault.settings.seconds': '{n} seconds',
  'privatevault.settings.minutes': '{n} minutes',
  'privatevault.settings.immediately': 'Right away',
  'privatevault.settings.change': 'Change passphrase',
  'privatevault.settings.current': 'Current passphrase',
  'privatevault.settings.new': 'New passphrase',
  'privatevault.settings.changeAction': 'Change passphrase',
  'privatevault.settings.changed': 'Passphrase changed. Your notes were not touched.',
  'privatevault.settings.changeWrong': 'The current passphrase is not right.',
  'privatevault.settings.destroy': 'Delete the vault',
  'privatevault.settings.destroyHint':
    'Removes every note from this device. There is no way to get them back.',
  'privatevault.settings.destroyAck': 'I understand the notes cannot be recovered',
  'privatevault.settings.destroyAction': 'Delete vault and notes',

  'privatevault.limits.heading': 'What this cannot promise',
  'privatevault.limits.1':
    'It protects notes at rest on this device, not a device that is already compromised.',
  'privatevault.limits.2':
    'If you forget the passphrase the notes are gone. Nobody can recover them.',
  'privatevault.limits.3':
    'The wait after wrong tries lives on this device. A copy of the stored vault can be guessed at without it, so a short passphrase is weak.',
  'privatevault.limits.4': 'The number of notes and when they changed are not hidden.',
  'privatevault.limits.5':
    'While the vault is open, anything on the device that can see the screen can read it.',

  'privatevault.nav': 'Private vault',
}

export const ar: Record<string, string> = {
  'privatevault.title': 'الخزنة الخاصة',
  'privatevault.subtitle': 'ملاحظات لا يفتحها غيرك. تُحكَم على هذا الجهاز بعبارة المرور الخاصة بك.',
  'privatevault.loading': 'جارٍ فتح الخزنة',

  'privatevault.create.heading': 'أنشئ خزنتك',
  'privatevault.create.intro':
    'اختر عبارة مرور. لا تغادر هذا الجهاز، ولا يستطيع أحد إعادة ضبطها لك.',
  'privatevault.field.passphrase': 'عبارة المرور',
  'privatevault.field.confirm': 'اكتبها مرة أخرى',
  'privatevault.field.passphraseHint': '{n} أحرف على الأقل. عدة كلمات متتالية خيار جيد.',
  'privatevault.create.action': 'إنشاء الخزنة',
  'privatevault.error.short': 'استخدم {n} أحرف على الأقل.',
  'privatevault.error.mismatch': 'عبارتا المرور غير متطابقتين.',
  'privatevault.error.exists': 'توجد خزنة بالفعل على هذا الجهاز.',

  'privatevault.unlock.heading': 'الخزنة مقفلة',
  'privatevault.unlock.action': 'فتح',
  'privatevault.unlock.working': 'جارٍ الفتح',
  'privatevault.unlock.wrong': 'عبارة المرور هذه لم تفتح الخزنة.',
  'privatevault.unlock.wait': 'محاولات كثيرة. يمكنك المحاولة مجددًا بعد {time}.',
  'privatevault.unlock.waitShort': 'حاول مجددًا بعد {time}',
  'privatevault.unlock.wiped': 'مُسحت الخزنة من هذا الجهاز بعد محاولات خاطئة كثيرة، كما اخترت.',
  'privatevault.unlock.unreadable':
    'تعذّرت قراءة الخزنة المخزّنة. لم يتغيّر شيء. صدّر نسخة احتياطية قبل أي خطوة أخرى.',
  'privatevault.unlock.notice': '{count} محاولات خاطئة منذ آخر فتح، وآخرها في {time}.',
  'privatevault.lock.idle': 'أُقفلت بعد فترة بلا نشاط.',
  'privatevault.lock.background': 'أُقفلت عند مغادرتك التطبيق.',
  'privatevault.lock.manual': 'أُقفلت.',

  'privatevault.toolbar.lock': 'قفل الآن',
  'privatevault.toolbar.settings': 'الإعدادات',
  'privatevault.toolbar.new': 'ملاحظة جديدة',
  'privatevault.list.heading': 'الملاحظات',
  'privatevault.list.emptyTitle': 'لا شيء في الخزنة بعد',
  'privatevault.list.emptyBody':
    'أضف ملاحظة لأي شيء خاص: رمز، أو عبارة استرداد، أو بضعة أسطر صادقة.',
  'privatevault.list.damaged': 'تعذّر فتح {count} من الملاحظات المحكمة وهي مخفية.',
  'privatevault.list.untitled': 'بلا عنوان',

  'privatevault.editor.heading.new': 'ملاحظة جديدة',
  'privatevault.editor.heading.edit': 'تعديل الملاحظة',
  'privatevault.editor.title': 'العنوان',
  'privatevault.editor.body': 'الملاحظة',
  'privatevault.editor.save': 'حفظ',
  'privatevault.editor.saving': 'جارٍ الحفظ',
  'privatevault.editor.saved': 'حُفظت وأُحكم إغلاقها.',
  'privatevault.editor.cancel': 'إغلاق',
  'privatevault.editor.delete': 'حذف الملاحظة',
  'privatevault.editor.deleteConfirm': 'حذف هذه الملاحظة نهائيًا؟',
  'privatevault.editor.deleteYes': 'نعم، احذفها',
  'privatevault.editor.deleteNo': 'أبقِها',
  'privatevault.editor.updated': 'حُدّثت {time}',
  'privatevault.error.titleEmpty': 'أعطِ الملاحظة عنوانًا.',
  'privatevault.error.tooLong': 'هذا أطول مما تحتمله الملاحظة.',
  'privatevault.error.tooMany': 'الخزنة ممتلئة. احذف ملاحظة لإضافة أخرى.',
  'privatevault.error.notFound': 'هذه الملاحظة لم تعد موجودة.',
  'privatevault.error.locked': 'الخزنة مقفلة.',

  'privatevault.settings.heading': 'إعدادات الخزنة',
  'privatevault.settings.idle': 'القفل بعد عدم النشاط لمدة',
  'privatevault.settings.background': 'القفل بعد مغادرة التطبيق لمدة',
  'privatevault.settings.wipe': 'مسح نسخة هذا الجهاز بعد 15 محاولة خاطئة',
  'privatevault.settings.wipeHint':
    'متوقف افتراضيًا. من يكتب عبارة خاطئة 15 مرة سيمسحها، ولو كان طفلًا.',
  'privatevault.settings.seconds': '{n} ثانية',
  'privatevault.settings.minutes': '{n} دقيقة',
  'privatevault.settings.immediately': 'فورًا',
  'privatevault.settings.change': 'تغيير عبارة المرور',
  'privatevault.settings.current': 'عبارة المرور الحالية',
  'privatevault.settings.new': 'عبارة المرور الجديدة',
  'privatevault.settings.changeAction': 'تغيير عبارة المرور',
  'privatevault.settings.changed': 'تغيّرت عبارة المرور. لم تُمسّ ملاحظاتك.',
  'privatevault.settings.changeWrong': 'عبارة المرور الحالية غير صحيحة.',
  'privatevault.settings.destroy': 'حذف الخزنة',
  'privatevault.settings.destroyHint': 'يزيل كل الملاحظات من هذا الجهاز. لا توجد طريقة لاستعادتها.',
  'privatevault.settings.destroyAck': 'أفهم أن الملاحظات لا يمكن استرجاعها',
  'privatevault.settings.destroyAction': 'حذف الخزنة والملاحظات',

  'privatevault.limits.heading': 'ما لا نستطيع وعده',
  'privatevault.limits.1': 'تحمي الملاحظات المخزّنة على هذا الجهاز، لا جهازًا مخترقًا أصلًا.',
  'privatevault.limits.2': 'إن نسيت عبارة المرور ضاعت الملاحظات. لا أحد يستطيع استرجاعها.',
  'privatevault.limits.3':
    'الانتظار بعد المحاولات الخاطئة محفوظ على هذا الجهاز. يمكن تخمين نسخة من الخزنة المخزّنة بدونه، فالعبارة القصيرة ضعيفة.',
  'privatevault.limits.4': 'عدد الملاحظات ووقت تغييرها غير مخفيين.',
  'privatevault.limits.5': 'أثناء فتح الخزنة، يستطيع أي شيء على الجهاز يرى الشاشة أن يقرأها.',

  'privatevault.nav': 'الخزنة الخاصة',
}
