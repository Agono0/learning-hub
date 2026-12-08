/**
 * Message keys owned by the workspace security settings surface (spec 15.4 ADX-005 with 15.20
 * two-factor, 15.31 password policy, 15.40 SSO, 15.44 sessions and 15.46 IP allow-list). Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'security.intro':
    'Who can reach this workspace and what they must prove to get in. Changes apply to members at their next sign-in.',
  'security.adminOnly':
    'Only the workspace owner can change these policies. You can read them here, but the save buttons are disabled.',
  'security.policy.unreadable': 'The security policies could not be read.',
  'security.policy.retry': 'Try again',
  'security.readFailed': 'This could not be read.',
  'security.readFailed.retry': 'Try again',
  'security.saved': 'Saved.',
  'security.twoFactor.title': 'Two-factor sign-in',
  'security.twoFactor.body':
    'Require a second factor from every member. Existing members keep the grace window you choose before sign-in refuses them.',
  'security.twoFactor.required': 'Require a second factor',
  'security.twoFactor.grace': 'Grace window',
  'security.twoFactor.days': '{days, plural, one {# day} other {# days}}',
  'security.sso.title': 'Single sign-on',
  'security.sso.body':
    'Members sign in through your identity provider. An inactive connection never redirects anyone.',
  'security.sso.protocol': 'Protocol',
  'security.sso.active': 'Connection is live',
  'security.ip.title': 'Allowed addresses',
  'security.ip.body':
    'Only these addresses reach the workspace. An empty list allows everyone, and an entry that is not a valid CIDR address is refused.',
  'security.ip.entry': 'Address range',
  'security.ip.add': 'Add range',
  'security.ip.remove': 'Remove {range}',
  'security.ip.empty': 'No ranges yet, so every address is allowed.',
  'security.session.title': 'Session length',
  'security.session.body':
    'How long a sign-in lasts before it must be renewed. Closing the browser ends a session when the length is zero.',
  'security.session.window': 'Sign-in lasts',
  'security.session.hours': '{hours, plural, one {# hour} other {# hours}}',
  'security.session.browser': 'Until the browser closes',
  'security.password.title': 'Password rules',
  'security.password.body':
    'What a member password must pass. Length is the one rule that reliably makes guessing expensive.',
  'security.password.minLength': 'Minimum length',
  'security.password.breachCheck': 'Refuse known breached passwords',
  'security.password.reuse': 'Passwords remembered',
  'security.policy.refusal.ownerOnly': 'Only the workspace owner can change these settings.',
  'security.twoFactor.refusal.ownFactorFirst':
    'Set up your own second factor first; you cannot require of the workspace what you do not have.',
  'security.twoFactor.refusal.graceDays': 'Choose a grace period from {days} days.',
  'security.ipAllowlist.refusal.invalidCidr':
    'A network is stated in CIDR form, such as 203.0.113.0/24.',
  'security.ipAllowlist.refusal.labelRequired':
    'Give the network a label so it still says whose it is later.',
  'security.ipAllowlist.refusal.alreadyListed': 'That network is already on the list.',
}
