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
