/**
 * Message keys owned by lane AHMED-L28 for the notes transfer screen (spec 15 XAR-002, IPT-001..004).
 * Add this lane's keys here, in both locales, and nowhere else.
 *
 * The screen is the missing half of data portability: the six endpoints that export and
 * import a learner's notes existed and did real work, but no screen called them.
 */
export const en: Record<string, string> = {
  'notes.transfer.title': 'Notes transfer',
  'notes.transfer.subtitle':
    'Take your notes out as a file you can keep, and put them back later without losing what they are.',
  'notes.transfer.export.heading': 'Export your notes',
  'notes.transfer.export.hint':
    'The archive is the one to keep: a restore reads it back exactly. Markdown and CSV are for reading and for other tools.',
  'notes.transfer.export.archive': 'Archive (restorable)',
  'notes.transfer.export.markdown': 'Markdown folder',
  'notes.transfer.export.csv': 'CSV table',
  'notes.transfer.import.heading': 'Import notes',
  'notes.transfer.import.hint':
    'Nothing is written until you have seen what the file would do. You choose the file, the screen shows the report, and only then does anything change.',
  'notes.transfer.import.pick.archive': 'Choose an archive',
  'notes.transfer.import.pick.markdown': 'Choose a folder or files',
  'notes.transfer.import.pick.csv': 'Choose a CSV',
  'notes.transfer.reading': 'Reading the file…',
  'notes.transfer.preview.heading': 'What this import would do',
  'notes.transfer.preview.counts': '{notes} notes, {properties} properties, {links} links',
  'notes.transfer.preview.issues': '{count} things need your attention',
  'notes.transfer.preview.unrepresentable': '{count} things in the file cannot be kept',
  'notes.transfer.preview.nothing': 'This file holds no notes this app can read.',
  'notes.transfer.choice.label': 'If a note is already here',
  'notes.transfer.choice.skip': 'Keep the one I have',
  'notes.transfer.choice.update': 'Replace it with the imported one',
  'notes.transfer.choice.copy': 'Keep both',
  'notes.transfer.confirm': 'Import these notes',
  'notes.transfer.cancel': 'Not now',
  'notes.transfer.importing': 'Importing…',
  'notes.transfer.done': 'Imported {created} new, {updated} replaced, {skipped} skipped.',
  'notes.transfer.done.copy': '{copied} kept as copies.',
  'notes.transfer.failed': 'The import did not finish: {message}',
  'notes.transfer.failed.hint':
    'Nothing was half-written. Fix the file and import it again, or pick a different one.',
  'notes.transfer.undo': 'Undo this import',
  'notes.transfer.undoing': 'Undoing…',
  'notes.transfer.undone': 'Removed {removed} notes this import created.',
  'notes.transfer.undone.kept':
    '{count} notes were kept because you edited them after the import: {names}',
  'notes.transfer.jobs.heading': 'Recent imports',
  'notes.transfer.jobs.empty': 'You have not imported any notes yet.',
  'notes.transfer.jobs.rolledback': 'Undone',
  'notes.transfer.jobs.completed': 'Imported',
  'notes.transfer.jobs.pending': 'Not imported yet',
  'notes.transfer.jobs.undo': 'Undo',
}

export const ar: Record<string, string> = {
  'notes.transfer.title': 'نقل الملاحظات',
  'notes.transfer.subtitle':
    'أخرج ملاحظاتك في ملف تحتفظ به، ثم أعدها لاحقًا دون أن تفقد ما هي عليه.',
  'notes.transfer.export.heading': 'صدّر ملاحظاتك',
  'notes.transfer.export.hint':
    'النسخة الأرشيفية هي التي يُحتفظ بها: الاستعادة تقرأها كما هي. ماركداون وCSV للقراءة وللأدوات الأخرى.',
  'notes.transfer.export.archive': 'أرشيف (قابل للاستعادة)',
  'notes.transfer.export.markdown': 'مجلد ماركداون',
  'notes.transfer.export.csv': 'جدول CSV',
  'notes.transfer.import.heading': 'استيراد ملاحظات',
  'notes.transfer.import.hint':
    'لا يُكتب شيء قبل أن ترى ما سيفعله الملف. تختار الملف، وتعرض الشاشة التقرير، وبعد ذلك فقط يتغير شيء.',
  'notes.transfer.import.pick.archive': 'اختر أرشيفًا',
  'notes.transfer.import.pick.markdown': 'اختر مجلدًا أو ملفات',
  'notes.transfer.import.pick.csv': 'اختر ملف CSV',
  'notes.transfer.reading': 'جارٍ قراءة الملف…',
  'notes.transfer.preview.heading': 'ما سيفعله هذا الاستيراد',
  'notes.transfer.preview.counts': '{notes} ملاحظة، {properties} خاصية، {links} رابطًا',
  'notes.transfer.preview.issues': '{count} أمور تحتاج انتباهك',
  'notes.transfer.preview.unrepresentable': '{count} أمور في الملف لا يمكن الاحتفاظ بها',
  'notes.transfer.preview.nothing': 'هذا الملف لا يحتوي ملاحظات يستطيع التطبيق قراءتها.',
  'notes.transfer.choice.label': 'إذا كانت الملاحظة موجودة بالفعل',
  'notes.transfer.choice.skip': 'أبقِ التي عندي',
  'notes.transfer.choice.update': 'استبدلها بالمستوردة',
  'notes.transfer.choice.copy': 'أبقِ الاثنتين',
  'notes.transfer.confirm': 'استورد هذه الملاحظات',
  'notes.transfer.cancel': 'ليس الآن',
  'notes.transfer.importing': 'جارٍ الاستيراد…',
  'notes.transfer.done': 'تم استيراد {created} جديدة، واستبدال {updated}، وتخطي {skipped}.',
  'notes.transfer.done.copy': 'تم الاحتفاظ بـ {copied} كنسخ.',
  'notes.transfer.failed': 'لم يكتمل الاستيراد: {message}',
  'notes.transfer.failed.hint':
    'لم يُكتب شيء ناقصًا. أصلح الملف واستورده مرة أخرى، أو اختر ملفًا آخر.',
  'notes.transfer.undo': 'تراجع عن هذا الاستيراد',
  'notes.transfer.undoing': 'جارٍ التراجع…',
  'notes.transfer.undone': 'تمت إزالة {removed} ملاحظة أنشأها هذا الاستيراد.',
  'notes.transfer.undone.kept':
    'تم الاحتفاظ بعدد {count} من الملاحظات لأنك حررتها بعد الاستيراد: {names}',
  'notes.transfer.jobs.heading': 'أحدث عمليات الاستيراد',
  'notes.transfer.jobs.empty': 'لم تستورد أي ملاحظات بعد.',
  'notes.transfer.jobs.rolledback': 'تم التراجع',
  'notes.transfer.jobs.completed': 'مستوردة',
  'notes.transfer.jobs.pending': 'لم تُستورد بعد',
  'notes.transfer.jobs.undo': 'تراجع',
}
