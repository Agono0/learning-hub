/**
 * Message keys owned by lane A16: capture templates and the capture address (spec 17.04,
 * TPL-001..008 and EML-001..005). Both locales live here and nowhere else; keys must be unique
 * across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.template.missing': 'This item is missing {fields}.',
  'capture.template.orphanDefault': 'That default points at an option that no longer exists.',
  'capture.template.blockFailed': 'This block could not be built.',
  'capture.template.blockStale': 'Showing the last result. It may be out of date.',
  'capture.template.blockSnapshot': 'Saved as it read on this date.',
  'capture.template.paidDependency': 'This template needs a paid plan.',
  'capture.template.unknownVariable': 'This template uses a variable Learning Hub does not know.',
  'capture.template.previewCut': 'Showing the first {count} characters.',
  'capture.template.schemaBroken': 'This template refers to a property that no longer exists.',
  'capture.mail.rotated': 'The old address keeps working for {hours} hours.',
  'capture.mail.attachmentsDropped': 'Some attachments were too large to keep.',
  'capture.mail.notPreviewable': 'This file is kept but cannot be previewed.',
  'capture.mail.emptyBody': 'The message had no body.',
  'capture.mail.forwardFlattened': 'The forward chain was shortened to five levels.',
  'capture.mail.usage': '{used} of {limit} today.',
  'capture.mail.allowListLimit': 'A sender you allowed hit the daily limit.',
  'capture.mail.held': '{count} messages are held.',
  'capture.mail.ruleNeedsPerson': 'Only you can make a rule that reads mail.',
  'capture.mail.ruleWarning': 'This rule runs on mail you receive. Check it before saving.',
}

export const ar: Record<string, string> = {
  'capture.template.missing': 'ينقص هذا العنصر {fields}.',
  'capture.template.orphanDefault': 'هذا الافتراضي يشير إلى خيار لم يعد موجودًا.',
  'capture.template.blockFailed': 'تعذّر بناء هذا المقطع.',
  'capture.template.blockStale': 'يُعرض آخر نتيجة. قد تكون قديمة.',
  'capture.template.blockSnapshot': 'حُفظ كما ظهر في هذا التاريخ.',
  'capture.template.paidDependency': 'هذا القالب يحتاج خطة مدفوعة.',
  'capture.template.unknownVariable': 'يستخدم هذا القالب متغيرًا لا يعرفه Learning Hub.',
  'capture.template.previewCut': 'تُعرض أول {count} حرف.',
  'capture.template.schemaBroken': 'يشير هذا القالب إلى خاصية لم تعد موجودة.',
  'capture.mail.rotated': 'يبقى العنوان القديم يعمل {hours} ساعة.',
  'capture.mail.attachmentsDropped': 'بعض المرفقات كانت أكبر من أن تُحفظ.',
  'capture.mail.notPreviewable': 'يُحفظ هذا الملف لكن لا يمكن معاينته.',
  'capture.mail.emptyBody': 'لم يكن للرسالة نص.',
  'capture.mail.forwardFlattened': 'اختُصرت سلسلة التحويل إلى خمسة مستويات.',
  'capture.mail.usage': '{used} من {limit} اليوم.',
  'capture.mail.allowListLimit': 'بلغ مرسل مسموح به الحد اليومي.',
  'capture.mail.held': '{count} رسائل محتجزة.',
  'capture.mail.ruleNeedsPerson': 'أنت وحدك من ينشئ قاعدة تقرأ البريد.',
  'capture.mail.ruleWarning': 'تعمل هذه القاعدة على بريد تستقبله. راجعها قبل الحفظ.',
}
