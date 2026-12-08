/**
 * Arabic map for lane vault-archive-S27 (spec 27, ENC-036). Every count selects on it with all six
 * CLDR categories, so 0, 1, 2, 3 to 10, 11 to 99 and 100 and above each read correctly.
 */
export const ar: Record<string, string> = {
  'vaultArchive.heading': 'تصدير الخزنة واستيرادها',
  'vaultArchive.intro':
    'يخرج الملف من هذا الجهاز مختومًا بعبارة مرور تختارها أنت. بدونها لا يستطيع أحد قراءته، ولا نحن.',
  'vaultArchive.locked': 'افتح الخزنة لتتمكن من تصديرها أو استيرادها.',

  'vaultArchive.export.heading': 'التصدير',
  'vaultArchive.export.count':
    '{count, plural, zero {الخزنة فارغة} one {عنصر واحد في هذه الخزنة} two {عنصران في هذه الخزنة} few {# عناصر في هذه الخزنة} many {# عنصرًا في هذه الخزنة} other {# عنصر في هذه الخزنة}}',
  'vaultArchive.export.passphrase': 'عبارة المرور الخاصة بالملف',
  'vaultArchive.export.confirm': 'اكتبها مرة أخرى',
  'vaultArchive.export.short':
    '{n, plural, zero {استخدم حرفًا واحدًا على الأقل} one {استخدم حرفًا واحدًا على الأقل} two {استخدم حرفين على الأقل} few {استخدم # أحرف على الأقل} many {استخدم # حرفًا على الأقل} other {استخدم # حرف على الأقل}}',
  'vaultArchive.export.mismatch': 'عبارتا المرور غير متطابقتين.',
  'vaultArchive.export.empty': 'لا يوجد شيء لتصديره بعد.',
  'vaultArchive.export.action': 'أنشئ الملف',
  'vaultArchive.export.busy': 'جارٍ ختم الملف…',
  'vaultArchive.export.ready': 'الملف جاهز. احفظه في مكان تتحكم فيه.',
  'vaultArchive.export.download': 'نزّل الملف',
  'vaultArchive.export.fileName': 'secrets-archive-{date}.json',
  'vaultArchive.export.warning':
    'كل من يملك هذا الملف وعبارة مروره يستطيع قراءة كل عنصر فيه. ولا يمكن سحبه بعد ذلك.',

  'vaultArchive.import.heading': 'الاستيراد',
  'vaultArchive.import.intro':
    'افتح ملفًا أنشأته هذه الخزنة، على هذا الجهاز أو غيره. لا يُكتب شيء قبل أن تؤكد.',
  'vaultArchive.import.pick': 'اختر ملفًا',
  'vaultArchive.import.paste': 'أو الصق نص الملف',
  'vaultArchive.import.passphrase': 'عبارة مرور الملف',
  'vaultArchive.import.action': 'افتح الملف',
  'vaultArchive.import.busy': 'جارٍ الفتح…',
  'vaultArchive.refused': 'عبارة المرور هذه لا تفتح الملف، أو أن الملف تغيّر بعد إنشائه.',
  'vaultArchive.import.notArchive': 'هذا الملف ليس أرشيف خزنة.',
  'vaultArchive.import.unsupported': 'أُنشئ هذا الملف بإصدار أحدث من التطبيق.',
  'vaultArchive.import.tooLarge': 'هذا الملف أكبر من أن يُفتح.',
  'vaultArchive.import.short':
    '{n, plural, zero {استخدم حرفًا واحدًا على الأقل} one {استخدم حرفًا واحدًا على الأقل} two {استخدم حرفين على الأقل} few {استخدم # أحرف على الأقل} many {استخدم # حرفًا على الأقل} other {استخدم # حرف على الأقل}}',
  'vaultArchive.import.add':
    '{count, plural, zero {لن يُضاف شيء جديد} one {سيُضاف عنصر واحد} two {سيُضاف عنصران} few {ستُضاف # عناصر} many {سيُضاف # عنصرًا} other {سيُضاف # عنصر}}',
  'vaultArchive.import.replace':
    '{count, plural, zero {لا عنصر يحمل مُعرِّفًا موجودًا هنا} one {عنصر واحد يحمل مُعرِّفًا موجودًا هنا} two {عنصران يحملان مُعرِّفًا موجودًا هنا} few {# عناصر تحمل مُعرِّفات موجودة هنا} many {# عنصرًا يحمل مُعرِّفات موجودة هنا} other {# عنصر يحمل مُعرِّفًا موجودًا هنا}}',
  'vaultArchive.import.conflict.question':
    'بعض العناصر موجودة بالفعل في هذه الخزنة. ماذا نفعل بها؟',
  'vaultArchive.import.conflict.replaceAll': 'استبدل العناصر الموجودة',
  'vaultArchive.import.conflict.keepBoth': 'أبقِ الاثنين',
  'vaultArchive.import.conflict.cancel': 'إلغاء',
  'vaultArchive.import.write': 'استورد',
  'vaultArchive.import.done':
    '{count, plural, zero {لم يُستورد شيء} one {استُورد عنصر واحد} two {استُورد عنصران} few {استُوردت # عناصر} many {استُورد # عنصرًا} other {استُورد # عنصر}}',
  'vaultArchive.import.replaced':
    '{count, plural, zero {لم يُستبدل أي عنصر} one {استُبدل عنصر واحد} two {استُبدل عنصران} few {استُبدلت # عناصر} many {استُبدل # عنصرًا} other {استُبدل # عنصر}}',
  'vaultArchive.import.skipped':
    '{count, plural, zero {لم يُتخطَّ أي عنصر} one {تُخطّي عنصر واحد} two {تُخطّي عنصران} few {تُخطّيت # عناصر} many {تُخطّي # عنصرًا} other {تُخطّي # عنصر}}',
  'vaultArchive.import.problem': 'العنصر {position}، {field}: {reason}',
  'vaultArchive.import.reason.title_required': 'العنوان فارغ',
  'vaultArchive.import.reason.title_too_long': 'العنوان أطول من المسموح',
  'vaultArchive.import.reason.body_missing': 'النص مفقود',
  'vaultArchive.import.reason.body_too_long': 'النص أطول من المسموح',
  'vaultArchive.import.reason.id_missing': 'المُعرِّف مفقود',
  'vaultArchive.import.reason.duplicate_id': 'المُعرِّف مكرر في الملف',
  'vaultArchive.import.reason.updated_at_bad': 'الوقت ليس رقمًا',
  'vaultArchive.import.reason.expiry_bad': 'الانتهاء غير مقروء',
  'vaultArchive.import.cap':
    '{n, plural, zero {هذا سيتجاوز حد الخزنة، ولا يمكن إضافة أي عنصر} one {هذا سيتجاوز حد الخزنة البالغ عنصرًا واحدًا} two {هذا سيتجاوز حد الخزنة البالغ عنصرين} few {هذا سيتجاوز حد الخزنة البالغ # عناصر} many {هذا سيتجاوز حد الخزنة البالغ # عنصرًا} other {هذا سيتجاوز حد الخزنة البالغ # عنصر}}',
  'vaultArchive.import.sourceNote': 'الملف الذي استوردته ما زال على هذا الجهاز. احذفه عندما تنتهي.',
}
