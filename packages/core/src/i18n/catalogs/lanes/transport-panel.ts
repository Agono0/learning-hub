/**
 * Message keys for the prompt-transport panel (TransportPanel and its feedback helpers, spec 16.87
 * TRP-002 and TRP-003), the copy-an-envelope, paste-a-reply flow behind every AI surface. Add this
 * file's keys here, in both locales, and nowhere else.
 *
 * Left English on purpose: the "── user ──" divider inside the copyable prompt preview (it is part of
 * the text a learner copies out), and everything the server sends (the feature title, the manual,
 * the envelope itself, the schema problems).
 */
export const en: Record<string, string> = {
  'transport.loading': 'Loading prompt…',
  'transport.loadFailed': 'Failed to load the prompt envelope.',
  'transport.title': 'Prompt transport — {title}',
  'transport.copy': 'Copy envelope',
  'transport.copyHint': 'Copy the envelope JSON — paste it into any chatbot',
  'transport.manual.show': 'Show manual mode',
  'transport.manual.hide': 'Hide manual mode',
  'transport.prompt.show': 'Show prompt',
  'transport.prompt.hide': 'Hide prompt',
  'transport.promptLabel': 'Prompt to copy',
  'transport.schema': 'Expected reply shape:',
  'transport.replyLabel': 'Reply from your chatbot',
  'transport.pastePlaceholder': "Paste the chatbot's (or your own) reply here…",
  'transport.validating': 'Validating…',
  'transport.validate': 'Validate & use',
  'transport.validated': 'Validated.',
  'transport.validatedJson': 'Validated JSON.',
  'transport.copied': 'Copied',
  'transport.copyFailed': 'Copy failed. Select the text and copy it by hand',
  'transport.networkError': 'network error',
  'transport.moreProblems': '{count, plural, one {and # more problem} other {and # more problems}}',
}

export const ar: Record<string, string> = {
  'transport.loading': 'جارٍ تحميل الموجّه…',
  'transport.loadFailed': 'تعذّر تحميل حزمة الموجّه.',
  'transport.title': 'نقل الموجّه — {title}',
  'transport.copy': 'نسخ الحزمة',
  'transport.copyHint': 'انسخ حزمة JSON والصقها في أي روبوت محادثة',
  'transport.manual.show': 'عرض الوضع اليدوي',
  'transport.manual.hide': 'إخفاء الوضع اليدوي',
  'transport.prompt.show': 'عرض الموجّه',
  'transport.prompt.hide': 'إخفاء الموجّه',
  'transport.promptLabel': 'الموجّه المراد نسخه',
  'transport.schema': 'شكل الرد المتوقع:',
  'transport.replyLabel': 'رد روبوت المحادثة',
  'transport.pastePlaceholder': 'الصق هنا رد روبوت المحادثة (أو ردّك أنت)…',
  'transport.validating': 'جارٍ التحقق…',
  'transport.validate': 'تحقّق واستخدم',
  'transport.validated': 'تم التحقق.',
  'transport.validatedJson': 'تم التحقق من JSON.',
  'transport.copied': 'تم النسخ',
  'transport.copyFailed': 'تعذّر النسخ. حدّد النص وانسخه يدويًا',
  'transport.networkError': 'خطأ في الشبكة',
  'transport.moreProblems':
    'و{count, plural, zero {لا مشكلات أخرى} one {مشكلة واحدة أخرى} two {مشكلتان أخريان} few {# مشكلات أخرى} many {# مشكلة أخرى} other {# مشكلة أخرى}}',
}
