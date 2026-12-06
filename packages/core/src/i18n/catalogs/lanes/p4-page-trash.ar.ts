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
