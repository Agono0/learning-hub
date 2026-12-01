/**
 * Message keys owned by the L5e principal slice (spec 11 PRM-101, PRM-102,
 * PRM-106, PRM-107, PRM-108). Add this lane's keys here, in both locales, and
 * nowhere else: no other lane edits this file, so parallel PRs never conflict
 * on the catalog. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 *
 * Arabic notes: a handle stays LTR inside RTL text (the field carries
 * dir="ltr" and the label isolates it), and the usage line is written as a
 * template so Arabic word order decides, not English word order.
 */
export const en: Record<string, string> = {
  // Account settings: the handle (PRM-101 rule 2).
  'principal.handle.label': 'Handle',
  'principal.handle.help': '3 to 32 letters, digits or underscore. Unique in this workspace.',
  'principal.handle.checking': 'Checking availability…',
  'principal.handle.available': 'Available',
  'principal.handle.taken': 'That handle is taken',
  'principal.handle.save': 'Save handle',
  'principal.handle.saved': 'Handle saved',
  'principal.email.label': 'Email address',
  'principal.email.help': 'Changing it keeps your history. The new address starts unverified.',
  'principal.email.save': 'Save email',
  'principal.email.unverified': 'Unverified',
  // States (PRM-108).
  'principal.state.pending': 'Pending',
  'principal.state.active': 'Active',
  'principal.state.suspended': 'Suspended',
  'principal.state.deleted': 'Deleted account',
  'principal.state.pending.help': 'Invited, no access until they accept.',
  'principal.state.suspended.help': 'No access. Their grants are kept for a restore.',
  'principal.state.deleted.help': 'No access. The history stays under this name.',
  // Members table (PRM-104, PRM-106, PRM-107).
  'principals.title': 'Members',
  'principals.usage': '{used} of {cap}',
  'principals.usage.label': 'Seats used',
  'principals.limit.members': 'The member limit is reached. Remove someone or change plan.',
  'principals.limit.guests': 'The guest limit is reached.',
  'principals.showRemoved': 'Show removed',
  'principals.hideRemoved': 'Hide removed',
  'principals.ceiling': 'You can grant up to {role}',
  'principals.action.suspend': 'Suspend',
  'principals.action.restore': 'Restore',
  'principals.action.merge': 'Merge duplicate account',
  'principals.merge.title': 'Merge {from} into {into}',
  'principals.merge.body':
    'Grants move to {into}, and the merged account keeps its history as a deleted account.',
  'principals.merge.conflict': 'Both accounts have a grant on the same page. Decide those first.',
  'principals.merge.confirm': 'Merge accounts',
  'principals.role.self': 'Change my role',
  'principals.role.readOnly': 'Above your role, read only',
  'principals.empty': 'No members yet',
  // Access changes (PRM-102).
  'access.downgrade.toast': 'Your role changed to {role}',
  'access.readOnly.notice': 'This page is read only for your new role. Your draft is kept.',
}

export const ar: Record<string, string> = {
  'principal.handle.label': 'المعرّف',
  'principal.handle.help': 'من ٣ إلى ٣٢ حرفًا أو رقمًا أو شرطة سفلية. فريد داخل مساحة العمل.',
  'principal.handle.checking': 'جارٍ التحقق من الإتاحة…',
  'principal.handle.available': 'متاح',
  'principal.handle.taken': 'هذا المعرّف مستخدم',
  'principal.handle.save': 'حفظ المعرّف',
  'principal.handle.saved': 'تم حفظ المعرّف',
  'principal.email.label': 'البريد الإلكتروني',
  'principal.email.help': 'تغييره يحفظ سجلك. العنوان الجديد يبدأ غير موثّق.',
  'principal.email.save': 'حفظ البريد',
  'principal.email.unverified': 'غير موثّق',
  'principal.state.pending': 'بانتظار القبول',
  'principal.state.active': 'نشط',
  'principal.state.suspended': 'موقوف',
  'principal.state.deleted': 'حساب محذوف',
  'principal.state.pending.help': 'مدعو، ولا وصول قبل القبول.',
  'principal.state.suspended.help': 'لا وصول. تُحفظ صلاحياته للاستعادة.',
  'principal.state.deleted.help': 'لا وصول. يبقى السجل تحت هذا الاسم.',
  'principals.title': 'الأعضاء',
  'principals.usage': '{used} من {cap}',
  'principals.usage.label': 'المقاعد المستخدمة',
  'principals.limit.members': 'بلغت حدّ الأعضاء. أزل عضوًا أو غيّر الخطة.',
  'principals.limit.guests': 'بلغت حدّ الضيوف.',
  'principals.showRemoved': 'إظهار المحذوفين',
  'principals.hideRemoved': 'إخفاء المحذوفين',
  'principals.ceiling': 'يمكنك المنح حتى {role}',
  'principals.action.suspend': 'إيقاف',
  'principals.action.restore': 'استعادة',
  'principals.action.merge': 'دمج حساب مكرر',
  'principals.merge.title': 'دمج {from} في {into}',
  'principals.merge.body': 'تنتقل الصلاحيات إلى {into}، ويبقى سجل الحساب المدموج كحساب محذوف.',
  'principals.merge.conflict': 'لكلا الحسابين صلاحية على الصفحة نفسها. احسمها أولًا.',
  'principals.merge.confirm': 'دمج الحسابين',
  'principals.role.self': 'تغيير دوري',
  'principals.role.readOnly': 'أعلى من دورك، للقراءة فقط',
  'principals.empty': 'لا أعضاء بعد',
  'access.downgrade.toast': 'تغيّر دورك إلى {role}',
  'access.readOnly.notice': 'هذه الصفحة للقراءة فقط بدورك الجديد. تم الاحتفاظ بمسودتك.',
}
