/**
 * مفاتيح شاشة حذف بيانات الحساب (المواصفة 22.17، من REL-1901 إلى REL-1908). تُضاف مفاتيح هذه
 * الحارة هنا فقط، بالعربية والإنجليزية معًا. المفاتيح فريدة على مستوى الكتالوج كله
 * (tests/i18n-lanes.test.ts).
 */
export const ar: Record<string, string> = {
  'deletion.title': 'حذف بيانات حسابك',
  'deletion.intro':
    'هذه القائمة تعرض بالضبط ما سيُحذف وما سيبقى. لا يُحذف شيء قبل التاريخ أدناه، ويمكنك الإلغاء قبله دون أن تشرح السبب.',
  'deletion.loading': 'جارٍ قراءة ما يحتويه هذا الحساب…',
  'deletion.error': 'تعذّرت قراءة القائمة. لم يُجدول شيء ولم يُحذف شيء.',
  'deletion.denied': 'لا يطلب حذف بياناته إلا الحساب المسجَّل الدخول على هذا التنصيب.',
  'deletion.empty': 'لا يوجد في هذا الحساب ما تستطيع هذه العملية حذفه.',
  'deletion.localCopy':
    'هذا يحذف ما يحفظه الخادم لهذا الحساب. مكتبتك على هذا الجهاز (الملاحظات والبطاقات وسجل مراجعتها) ليس فيها عمود للحساب، فلا تصل إليها هذه العملية؛ تُحذف بمحو قاعدة البيانات المحلية، والشاشة تقول ذلك بدل أن تُوهمك أن كل شيء ذهب.',
  'deletion.whatGoes': 'ما يُحذف',
  'deletion.whatStays': 'ما يبقى',
  'deletion.unattributed': 'يبقى بعد استبدال معرّفك',
  'deletion.count':
    '{count, plural, zero {لا سجلات} one {سجل واحد} two {سجلان} few {# سجلات} many {# سجلًا} other {# سجل}}',
  'deletion.totals':
    '{deleted, plural, zero {لا سجلات ستُحذف} one {سجل واحد سيُحذف} two {سجلان سيُحذفان} few {# سجلات ستُحذف} many {# سجلًا سيُحذف} other {# سجل سيُحذف}}، و{kept, plural, zero {لا سجلات ستبقى} one {سجل واحد سيبقى} two {سجلان سيبقيان} few {# سجلات ستبقى} many {# سجلًا سيبقى} other {# سجل سيبقى}}.',
  'deletion.schedule': 'الحذف مجدول في {date}. يمكنك الإلغاء حتى ذلك الحين.',
  'deletion.openRequest': 'هناك طلب مفتوح بالفعل، مجدول في {date}.',
  'deletion.graceNote':
    'مدة الانتظار ثلاثون يومًا لكل حساب. لا يُحذف شيء خلالها، فلا يضطر الإلغاء إلى التراجع عن حذف جزئي.',
  'deletion.confirm': 'جدولة الحذف',
  'deletion.confirming': 'جارٍ الجدولة…',
  'deletion.cancel': 'إلغاء الحذف',
  'deletion.cancelling': 'جارٍ الإلغاء…',
  'deletion.cancelled': 'أُلغي الحذف ولم يُحذف شيء.',
  'deletion.cancelFailed': 'لم يتم الإلغاء. الحذف ما زال مجدولًا.',
  'deletion.retry': 'إعادة المحاولة',
  'deletion.download': 'تنزيل السجل',
  'deletion.pause.title': 'هذا الحذف ينتظر شخصًا',
  'deletion.pause.body':
    'هناك سجل مشترك يحتاج إلى شخص قبل أن يبدأ الحذف، لذا حسابك سليم والحذف موقوف حتى {date}. ما زال بإمكانك إلغاؤه.',
  'deletion.backup.title': 'لا تُعدَّل النسخ الاحتياطية',
  'deletion.scope.label': 'ما يشمله الطلب',
  'deletion.scope.account': 'الحساب كله',
  'deletion.scope.reflection-text': 'نصوص التأمل فقط',
  'deletion.scope.journal': 'المفكرة فقط',
  'deletion.scope.learning-history': 'سجل التعلّم فقط',
  'deletion.scope.refused': 'لا يوجد في هذه المجموعة ما يُحذف في هذا الحساب.',
  'deletion.conflict': 'هناك طلب مفتوح بالفعل.',
  'deletion.afterRun': 'عند انتهاء الحذف يمكن تنزيل التأكيد من هنا ومن مسار الدعم، دون حساب.',
}
