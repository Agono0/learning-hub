/**
 * Message keys for the capacity console's "where the space goes" section (spec 22.19, REL-2101 to
 * REL-2104), written by the wiring lane for #2087. Both locales, and nowhere else.
 */
export const ar: Record<string, string> = {
  'diagnostics.space.unmeasured':
    'لم يُقس تفصيل المساحة في هذه الجولة، فلا يوجد ما يُعرض هنا. بقية الصفحة تعمل كما هي.',
  'diagnostics.space.title': 'أين تذهب المساحة',
  'diagnostics.space.file': 'ملف قاعدة البيانات: {size}. صفحات حرة بداخله: {free}.',
  'diagnostics.space.shrinkNote': 'حذف الصفوف يحرر صفحات داخل الملف لكنه لا يصغّر الملف.',
  'diagnostics.space.tablesUnavailable':
    'هذا الإصدار من قاعدة البيانات لا يستطيع الإبلاغ عن أحجام الجداول، لذلك تظهر العائلات أدناه غير متاحة بدل تخمين.',
  'diagnostics.space.unavailable': 'غير متاح',
  'diagnostics.space.family.row': '{family}: {size} في {tables, plural, zero {صفر جدول} one {جدول واحد} two {جدولين} few {# جداول} many {# جدولًا} other {# جدول}}',
  'diagnostics.space.unbounded': 'هذه تنمو إلى الأبد بالتصميم وتُحفظ: {tables}.',
  'diagnostics.space.vacuum': 'ضغط الملف يحتاج {needs} من مساحة القرص الحرة. {verdict}',
  'diagnostics.space.vacuum.allowed': 'المساحة كافية.',
  'diagnostics.space.vacuum.needsMoreFreeSpace': 'المساحة غير كافية بعد.',
  'diagnostics.space.vacuum.writeInProgress': 'هناك عملية كتابة جارية، لذلك لا يمكن التنفيذ الآن.',
  'diagnostics.space.backup.title': 'حجم النسخة الاحتياطية',
  'diagnostics.space.backup.line':
    'ستكون النسخة الاحتياطية نحو {size}. الحد الأقصى {limit}، ويُحتفظ بـ {kept, plural, zero {صفر نسخة} one {نسخة واحدة} two {نسختين} few {# نسخ} many {# نسخة} other {# نسخة}}.',
  'diagnostics.space.backup.write': 'تناسب الحد، وتوجد مساحة على القرص.',
  'diagnostics.space.backup.tooLarge': 'تتجاوز الحد، لذلك سيُرفض النسخ الاحتياطي.',
  'diagnostics.space.backup.noSpace': 'لا توجد مساحة كافية على القرص، لذلك سيُرفض النسخ الاحتياطي.',
  'diagnostics.space.backup.unmeasured': 'تعذّر قياس الحجم، لذلك لا يوجد حكم.',
  'diagnostics.space.backup.noDisk': 'تعذّرت قراءة المساحة الحرة هنا، لذلك لا يوجد حكم.',
  'diagnostics.space.family.review-events': 'سجل المراجعات',
  'diagnostics.space.family.cards-and-notes': 'البطاقات والملاحظات',
  'diagnostics.space.family.sessions-and-focus': 'الجلسات والتركيز',
  'diagnostics.space.family.social-and-groups': 'الاجتماعي والمجموعات',
  'diagnostics.space.family.media-references': 'مراجع الوسائط',
  'diagnostics.space.family.append-only-events': 'سجلات الإضافة فقط',
  'diagnostics.space.family.full-text': 'فهرس البحث (يمكن إعادة بنائه)',
  'diagnostics.space.family.rest': 'كل ما عداه',
}
