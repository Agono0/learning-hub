/**
 * Message keys owned by FPF, prefilling a form from a link (spec 14.15). Only
 * this lane edits this file. Keys are unique across the whole catalog
 * (tests/i18n-lanes.test.ts), and both locales carry the same keys.
 */
export const en: Record<string, string> = {
  'fpf.toggle.label': 'Let a link fill this field',
  'fpf.toggle.hint':
    'Off by default. A link fills this field only when it names the field by its key.',
  'fpf.toggle.readOnly': 'A read-only field takes no input, so a link cannot fill it.',
  'fpf.badge.link': 'Link can fill',
  'fpf.builder.title': 'Link that fills answers',
  'fpf.builder.subtitle':
    'Build a link that opens the form with these answers already filled in. The person can still change every one of them.',
  'fpf.builder.loading': 'Loading the fields a link can fill.',
  'fpf.builder.empty':
    'No field lets a link fill it yet. Turn on "Let a link fill this field" for a field above.',
  'fpf.builder.unpublished':
    'Publish the form to get its link. Until then there is no link to build.',
  'fpf.builder.error': 'The link could not be built. Reload the page and try again.',
  'fpf.builder.value': 'Value for {label}',
  'fpf.builder.yes': 'Yes',
  'fpf.builder.no': 'No',
  'fpf.builder.choose': 'Leave empty',
  'fpf.builder.output': 'Link to share',
  'fpf.builder.copy': 'Copy link',
  'fpf.builder.copied': 'Link copied',
  'fpf.builder.copyFailed': 'The link could not be copied. Select it and copy it by hand.',
  'fpf.builder.visible':
    'Anyone who has this link can see every value in it. Do not put anything secret in a link.',
  'fpf.builder.personal.email':
    'This value looks like an email address. It is personal data, and anyone with the link can see it.',
  'fpf.builder.personal.phone':
    'This value looks like a phone number. It is personal data, and anyone with the link can see it.',
  'fpf.builder.hidden':
    'A field that a rule hides in the form is never filled from a link, even when its key is in the link.',
  'fpf.response.prefilled': 'Filled from the link',
  'fpf.response.changed': 'Changed after the link filled it',
}

export const ar: Record<string, string> = {
  'fpf.toggle.label': 'السماح للرابط بتعبئة هذا الحقل',
  'fpf.toggle.hint': 'مغلق افتراضيًا. لا يملأ الرابط هذا الحقل إلا إذا ذكره بمفتاحه.',
  'fpf.toggle.readOnly': 'الحقل للقراءة فقط ولا يقبل إدخالًا، لذلك لا يستطيع الرابط ملأه.',
  'fpf.badge.link': 'يملؤه الرابط',
  'fpf.builder.title': 'رابط يملأ الإجابات',
  'fpf.builder.subtitle':
    'أنشئ رابطًا يفتح النموذج والإجابات معبأة فيه. يستطيع الشخص تغيير أي منها.',
  'fpf.builder.loading': 'جارٍ تحميل الحقول التي يستطيع الرابط ملأها.',
  'fpf.builder.empty':
    'لا يسمح أي حقل للرابط بملئه بعد. فعّل "السماح للرابط بتعبئة هذا الحقل" لحقل من الحقول أعلاه.',
  'fpf.builder.unpublished': 'انشر النموذج للحصول على رابطه. حتى ذلك الحين لا يوجد رابط لإنشائه.',
  'fpf.builder.error': 'تعذّر إنشاء الرابط. أعد تحميل الصفحة وحاول مرة أخرى.',
  'fpf.builder.value': 'القيمة لـ {label}',
  'fpf.builder.yes': 'نعم',
  'fpf.builder.no': 'لا',
  'fpf.builder.choose': 'اتركه فارغًا',
  'fpf.builder.output': 'الرابط للمشاركة',
  'fpf.builder.copy': 'انسخ الرابط',
  'fpf.builder.copied': 'تم نسخ الرابط',
  'fpf.builder.copyFailed': 'تعذّر نسخ الرابط. حدده وانسخه يدويًا.',
  'fpf.builder.visible': 'يستطيع كل من يملك هذا الرابط أن يرى كل قيمة فيه. لا تضع فيه أي شيء سري.',
  'fpf.builder.personal.email':
    'تبدو هذه القيمة عنوان بريد إلكتروني. هي بيانات شخصية، ويستطيع أي شخص يملك الرابط رؤيتها.',
  'fpf.builder.personal.phone':
    'تبدو هذه القيمة رقم هاتف. هي بيانات شخصية، ويستطيع أي شخص يملك الرابط رؤيتها.',
  'fpf.builder.hidden':
    'الحقل الذي تخفيه قاعدة في النموذج لا يُملأ من الرابط أبدًا، حتى لو ورد مفتاحه في الرابط.',
  'fpf.response.prefilled': 'تمت تعبئته من الرابط',
  'fpf.response.changed': 'تم تغييره بعد أن ملأه الرابط',
}
