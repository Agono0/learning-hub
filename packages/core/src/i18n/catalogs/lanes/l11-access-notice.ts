/**
 * Message keys owned by lane 11 for the access notice (spec 11 PRM-102, rules 3 and 5).
 * Add this lane's keys here, in both locales, and nowhere else.
 *
 * The sentence names the new role, so the role words are keys too: a toast that says "viewer" in
 * the middle of an Arabic sentence is worse than no toast at all.
 */
export const en: Record<string, string> = {
  'l11.access.downgrade': 'Your role changed to {role}',
  'l11.access.save-blocked': 'Your role changed to {role}, so this change was not saved',
  'l11.access.removed': 'You no longer have access to this workspace',
  'l11.access.read-only': 'This page is read-only now',
  'l11.access.role.owner': 'owner',
  'l11.access.role.admin': 'admin',
  'l11.access.role.editor': 'editor',
  'l11.access.role.commenter': 'commenter',
  'l11.access.role.viewer': 'viewer',
}

export const ar: Record<string, string> = {
  'l11.access.downgrade': 'تغيّر دورك إلى {role}',
  'l11.access.save-blocked': 'تغيّر دورك إلى {role}، فلم يُحفظ هذا التغيير',
  'l11.access.removed': 'لم يعد لديك وصول إلى مساحة العمل هذه',
  'l11.access.read-only': 'هذه الصفحة للقراءة فقط الآن',
  'l11.access.role.owner': 'مالك',
  'l11.access.role.admin': 'مشرف',
  'l11.access.role.editor': 'محرّر',
  'l11.access.role.commenter': 'معلّق',
  'l11.access.role.viewer': 'قارئ',
}
