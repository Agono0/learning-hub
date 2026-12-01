/**
 * Message keys owned by the L5d invites slice (spec 11 PRM-020 to 029): the
 * four invite-link states, the pending list and the audience wording. Add
 * this lane's keys here, in both locales, and nowhere else: no other lane
 * edits this file, so parallel PRs never conflict on the catalog. Keys must
 * be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  // The four invite-link states (PRM-021): one card, one primary action each.
  'invite.acceptable.title': '{inviter} invited you to {workspace}',
  'invite.acceptable.body':
    'You join as {role}. Nothing in the workspace is shown before you accept.',
  'invite.acceptable.action': 'Accept invite',
  'invite.acceptable.switchAccount': 'Switch account',
  'invite.acceptable.wrongAccount':
    'This invite is for {email}. Sign in with that address to accept it.',
  'invite.expired.title': 'This invite has expired',
  'invite.expired.body': '{inviter} sent it a while ago. Ask for a new one to join {workspace}.',
  'invite.expired.action': 'Ask for a new invite',
  'invite.revoked.title': 'This invite was revoked',
  'invite.revoked.body': '{inviter} or another admin took it back. Ask {workspace} for a new one.',
  'invite.revoked.action': 'Ask for a new invite',
  'invite.accepted.title': 'You already accepted this invite',
  'invite.accepted.action': 'Open {workspace}',
  'invite.invalid.title': 'This invite link is not valid',
  // The pending list (PRM-022).
  'invite.list.pending': 'Pending invites',
  'invite.list.expired': 'Expired',
  'invite.list.joined': 'Joined',
  'invite.list.expires': 'Expires {date}',
  'invite.list.expiresSoon': 'Expires soon',
  'invite.list.extend': 'Extend',
  'invite.list.resend': 'Resend',
  'invite.list.revoke': 'Revoke',
  'invite.form.placeholder': 'Email address',
  'invite.form.action': 'Send invite',
  // The audience wording (PRM-020 rules 1, 3 and 4).
  'audience.only_you': 'only you',
  'audience.invited': 'people you invite',
  'audience.link': 'anyone with the link',
  'audience.workspace': 'everyone in {workspace}',
  'audience.internet': 'anyone on the internet',
  'audience.guest': 'shared with you',
  'audience.join': 'and',
}

export const ar: Record<string, string> = {
  'invite.acceptable.title': 'دعاك {inviter} إلى {workspace}',
  'invite.acceptable.body': 'ستنضم بدور {role}. لا يظهر أي محتوى من مساحة العمل قبل قبولك.',
  'invite.acceptable.action': 'قبول الدعوة',
  'invite.acceptable.switchAccount': 'تبديل الحساب',
  'invite.acceptable.wrongAccount':
    'هذه الدعوة موجهة إلى {email}. سجّل الدخول بهذا العنوان لقبولها.',
  'invite.expired.title': 'انتهت صلاحية هذه الدعوة',
  'invite.expired.body': 'أرسلها {inviter} منذ مدة. اطلب دعوة جديدة للانضمام إلى {workspace}.',
  'invite.expired.action': 'اطلب دعوة جديدة',
  'invite.revoked.title': 'سُحبت هذه الدعوة',
  'invite.revoked.body': 'سحبها {inviter} أو أحد المشرفين. اطلب من {workspace} دعوة جديدة.',
  'invite.revoked.action': 'اطلب دعوة جديدة',
  'invite.accepted.title': 'قبلت هذه الدعوة من قبل',
  'invite.accepted.action': 'افتح {workspace}',
  'invite.invalid.title': 'رابط الدعوة هذا غير صالح',
  'invite.list.pending': 'دعوات معلقة',
  'invite.list.expired': 'منتهية',
  'invite.list.joined': 'انضم',
  'invite.list.expires': 'تنتهي في {date}',
  'invite.list.expiresSoon': 'تنتهي قريبًا',
  'invite.list.extend': 'مدّد',
  'invite.list.resend': 'أعد الإرسال',
  'invite.list.revoke': 'اسحب',
  'invite.form.placeholder': 'عنوان البريد الإلكتروني',
  'invite.form.action': 'أرسل الدعوة',
  'audience.only_you': 'أنت فقط',
  'audience.invited': 'الأشخاص الذين تدعوهم',
  'audience.link': 'أي شخص لديه الرابط',
  'audience.workspace': 'الجميع في {workspace}',
  'audience.internet': 'أي شخص على الإنترنت',
  'audience.guest': 'مُشارك معك',
  'audience.join': 'و',
}
