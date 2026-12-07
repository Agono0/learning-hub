/** Spec 04 PGS-004: the page Trash view (Modern Standard Arabic). */
export const ar: Record<string, string> = {
  'ptrash.title': 'سلة المحذوفات',
  'ptrash.subtitle':
    'تبقى الصفحات المحذوفة هنا {days, plural, zero {صفر أيام} one {يومًا واحدًا} two {يومين} few {# أيام} many {# يومًا} other {# يوم}} ثم تُزال نهائيًا.',
  'ptrash.search.label': 'ابحث في سلة المحذوفات',
  'ptrash.search.placeholder': 'عنوان الصفحة',
  'ptrash.empty.title': 'سلة المحذوفات فارغة',
  'ptrash.empty.body': 'تظهر هنا الصفحات التي تحذفها لتتمكن من استرجاعها.',
  'ptrash.empty.search': 'لا توجد صفحة محذوفة بهذا العنوان.',
  'ptrash.noWorkspace': 'افتح مساحة عمل أولًا لترى سلة محذوفاتها.',
  'ptrash.pageCount':
    '{count, plural, zero {لا صفحات} one {صفحة واحدة} two {صفحتان} few {# صفحات} many {# صفحة} other {# صفحة}}',
  'ptrash.daysLeft':
    '{count, plural, zero {انتهت المهلة} one {بقي يوم واحد} two {بقي يومان} few {بقيت # أيام} many {بقي # يومًا} other {بقي # يوم}}',
  'ptrash.expiring': 'ستُزال في التنظيف التالي',
  'ptrash.restore': 'استرجاع',
  'ptrash.restore.done': 'تم الاسترجاع.',
  'ptrash.restore.topLevel': 'تم الاسترجاع في المستوى الأعلى لأن الصفحة الأم لم تعد موجودة.',
  'ptrash.restore.failed': 'تعذّر استرجاع هذه الصفحة.',
  // الاسترجاع وفق السياسة (#3811): للوحة النتيجة عنوانها الخاص حتى لا تظهر كلمة «استرجاع» مرتين،
  // وكل جملة فيها مفتاح في الكتالوج بلغة القارئ لا نصًّا إنجليزيًا يُجمَّع داخل المكوّن.
  'ptrash.restore.result': 'ما عاد من المحذوف',
  'ptrash.restore.summary':
    '{restored, plural, zero {لم تُستعد صفحة} one {استُعيدت صفحة واحدة} two {استُعيدت صفحتان} few {استُعيدت # صفحات} many {استُعيدت # صفحة} other {استُعيدت # صفحة}}، {left, plural, zero {ولم تبقَ صفحة في المهملات} one {وبقيت صفحة واحدة في المهملات} two {وبقيت صفحتان في المهملات} few {وبقيت # صفحات في المهملات} many {وبقيت # صفحة في المهملات} other {وبقيت # صفحة في المهملات}}',
  'ptrash.restore.notCovered':
    'يستعيد هذا الصفحات المحذوفة خلال آخر {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}. لا تُستعاد المجموعات والبطاقات والملاحظات: فهذه الجداول لا تحتفظ بسجل لوقت حذف الصف، فلا يوجد ما تُقاس عليه المدة ولا ما يمكن إرجاعه.',
  'ptrash.restore.reason.older-than-window':
    'حُذفت قبل أكثر من {days, plural, zero {صفر أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',
  'ptrash.restore.reason.not-found': 'لم تعد موجودة',
  'ptrash.restore.reason.anonymised': 'أُخفيت هويتها فلا يمكن نسبتها إليك',
  'ptrash.restore.reason.restore-failed': 'كانت مؤهلة لكن الاسترجاع نفسه فشل',
  'ptrash.delete': 'حذف نهائي',
  'ptrash.cancel': 'إلغاء',
  'ptrash.delete.confirm': 'هل تريد حذف "{title}" وكل ما تحتها نهائيًا؟ لا يمكن التراجع عن ذلك.',
  'ptrash.delete.failed': 'تعذّر حذف هذه الصفحة.',
  'ptrash.emptyAll': 'إفراغ السلة',
  'ptrash.emptyAll.prompt':
    '{count, plural, zero {لا شيء للحذف.} one {سيُحذف حذف واحد نهائيًا.} two {سيُحذف حذفان نهائيًا.} few {ستُحذف # عمليات حذف نهائيًا.} many {ستُحذف # عملية حذف نهائيًا.} other {ستُحذف # عملية حذف نهائيًا.}} اكتب الرقم {count} للتأكيد. لا يمكن التراجع عن ذلك.',
  'ptrash.emptyAll.input': 'عدد عمليات الحذف',
  'ptrash.emptyAll.confirm': 'إفراغ السلة',
  'ptrash.emptyAll.cancel': 'إلغاء',
  'ptrash.emptyAll.mismatch': 'هذا ليس الرقم المعروض. لم يُحذف شيء.',
  'ptrash.emptyAll.failed': 'تعذّر إفراغ السلة.',
  'ptrash.error.title': 'تعذّرت قراءة سلة المحذوفات',
  'ptrash.error.body': 'لم يُحذف شيء. حاول مرة أخرى بعد قليل.',
}
