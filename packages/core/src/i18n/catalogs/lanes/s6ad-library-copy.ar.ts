/**
 * The Arabic half of the S6-AD lane: copying a shared plan into the reader's account (LIB-1) and
 * the access grant panel. Same keys as `./s6ad-library-copy.ts`.
 */
export const ar: Record<string, string> = {
  'planShare.copy.title': 'انسخها إلى حسابك',
  'planShare.copy.body':
    'سمح المالك بالنسخ. تحصل على نسختك الخاصة مما تراه هنا، ولا تتغير نسختك إذا غيّر هو خطته.',
  'planShare.copy.action': 'انسخ إلى حسابي',
  'planShare.copy.busy': 'جارٍ النسخ…',
  'planShare.copy.done': 'تم النسخ. الخطة الآن في حسابك.',
  'planShare.copy.off': 'لم يسمح المالك بنسخ هذه الخطة.',
  'planShare.copy.error': 'لم تكتمل عملية النسخ. سجّل الدخول وحاول مرة أخرى.',
  'planShare.copy.listTitle': 'الخطط التي نسختها',
  'planShare.copy.listEmpty': 'لم تنسخ أي خطة بعد.',
  'planShare.copy.untitled': 'خطة بلا عنوان',
  'planShare.copy.blockCount':
    '{count, plural, zero {لا كتل} one {كتلة واحدة} two {كتلتان} few {# كتل} many {# كتلة} other {# كتلة}}',
  'reportWrongAnswer.open': 'ترى أن هذه الإجابة المصححة خطأ؟ أبلغ عنها',
  'grantPanel.title': 'صلاحيات الوصول',
  'grantPanel.subtitle':
    'كل من يملك صلاحية على صفحة في مساحة العمل هذه. إذا سحبت صلاحية فقد صاحبها الوصول الذي منحته.',
  'grantPanel.workspace': '{name}',
  'grantPanel.summary':
    '{live, plural, zero {لا صلاحيات سارية} one {صلاحية سارية واحدة} two {صلاحيتان ساريتان} few {# صلاحيات سارية} many {# صلاحية سارية} other {# صلاحية سارية}}، وانتهت {expired}',
  'grantPanel.empty': 'لا صلاحيات',
  'grantPanel.emptyBody': 'لا أحد يملك صلاحية مباشرة على صفحة هنا بعد.',
  'grantPanel.untitled': 'صفحة بلا عنوان',
  'grantPanel.level.full': 'وصول كامل',
  'grantPanel.level.edit': 'يمكنه التحرير',
  'grantPanel.level.comment': 'يمكنه التعليق',
  'grantPanel.level.view': 'يمكنه العرض',
  'grantPanel.group': 'مجموعة',
  'grantPanel.deny': 'محظور',
  'grantPanel.tree': 'يشمل الصفحات الفرعية',
  'grantPanel.noEnd': 'بلا تاريخ انتهاء',
  'grantPanel.ended': 'انتهت',
  'grantPanel.endsOn': 'تنتهي في {date}',
  'grantPanel.revoke': 'سحب',
  'grantPanel.revokeConfirm': 'اسحب الوصول',
  'grantPanel.cancel': 'إلغاء',
  'grantPanel.revokeFailed': 'تعذّر سحب الصلاحية. تبقى للصفحة دائمًا جهة واحدة على الأقل بوصول كامل.',
  'grantPanel.failed': 'تعذّر تحميل الصلاحيات.',
  'grantPanel.retry': 'أعد المحاولة',
  'grantPanel.noWorkspace': 'لم تُحدَّد مساحة عمل',
  'grantPanel.noWorkspaceBody': 'افتح مساحة عمل أولًا، ثم عد لترى صلاحياتها.',
}
