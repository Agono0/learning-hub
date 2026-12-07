/**
 * Slice S6-E, workspace rules (WS-1): the suspension and deletion answers, the coarse member
 * activity marker, and the terms record on `/settings/admin`, plus the terms step on an invite link.
 *
 * Kept in its own lane file so the generated aggregators stay untouched until the section applies
 * them once: `node scripts/gen-lane-catalogs.mjs` picks this file up by name.
 */
export const en: Record<string, string> = {
  's6e.rules.state.title': 'Workspace state',
  's6e.rules.state.active': 'This workspace is active and accepts new work.',
  's6e.rules.state.suspended':
    'This workspace is suspended. It accepts no new work. Still working:',
  's6e.rules.state.legal-hold':
    'This workspace is under a legal hold. Deleting and retention are frozen. Still working:',
  's6e.rules.works.read': 'Reading and searching',
  's6e.rules.works.export': 'Exporting your own data',
  's6e.rules.works.invoices': 'Downloading invoices',
  's6e.rules.works.delete': 'Deleting your own content',
  's6e.rules.retentionPaused': 'Retention is paused while the hold is in force.',
  's6e.rules.suspend': 'Pause this workspace',
  's6e.rules.lift': 'Lift the pause',
  's6e.rules.suspend.hint':
    'Pausing stops new work only. Everyone can still read and export. Only a pause you asked for can be lifted here.',
  's6e.rules.refused': 'That was refused.',
  's6e.rules.wrongWorkspace':
    'That request belongs to a different workspace. Reload the page and try again.',

  's6e.rules.deletion.title': 'Deletion',
  's6e.rules.deletion.none': 'No deletion is scheduled.',
  's6e.rules.deletion.scheduled':
    'A deletion is scheduled. Public pages answer "not found" to visitors until it is cancelled.',
  's6e.rules.surface.site': 'Site',
  's6e.rules.surface.form': 'Form',
  's6e.rules.surface.join-link': 'Join link',
  's6e.rules.surface.export-link': 'Export link',
  's6e.rules.surface.notFound': 'not found',

  's6e.rules.members.title': 'Last active',
  's6e.rules.members.definition':
    'The last day this member did anything in this workspace. It is rounded on purpose and never shows a study record.',
  's6e.rules.members.boundary':
    'Group figures are shown only for groups of {count, plural, one {# member} other {# members}} or more.',
  's6e.rules.activity.today': 'Today',
  's6e.rules.activity.yesterday': 'Yesterday',
  's6e.rules.activity.days': '{count, plural, one {# day ago} other {# days ago}}',
  's6e.rules.activity.weeks': '{count, plural, one {# week ago} other {# weeks ago}}',
  's6e.rules.activity.months': '{count, plural, one {# month ago} other {# months ago}}',
  's6e.rules.activity.hidden': 'Not shown to you',

  's6e.rules.terms.title': 'Workspace terms',
  's6e.rules.terms.none': 'No terms are set, so joining has no gate.',
  's6e.rules.terms.accepted':
    'Version {version}: {accepted} of {total, plural, one {# member} other {# members}} accepted it.',
  's6e.rules.terms.label': 'New terms text',
  's6e.rules.terms.hint':
    'Your own words, up to 20,000 characters. A new version asks new members only; earlier acceptances stay.',
  's6e.rules.terms.save': 'Save as a new version',
  's6e.rules.terms.limits':
    'The record shows who accepted which version, when and through which invitation. It does not show whether the text was fair, and it is not a signature.',

  's6e.invite.terms.title': 'Terms of this workspace',
  's6e.invite.terms.agree': 'I have read and accept these terms.',
  's6e.invite.terms.decline':
    'Not accepting means not joining. Nothing is kept from a join that did not happen.',

  's6e.limits.title': 'Plan limits',
  's6e.limits.body': 'The same numbers the refusal uses, so a warning never disagrees with it.',
  's6e.limits.none': 'No limit is near.',
  's6e.limits.at': 'This limit is reached. New work of this kind is refused until it comes down.',
  's6e.limits.approaching': 'This limit is nearly reached. Nothing is blocked yet.',
  's6e.limits.uncapped': 'no limit',
  's6e.limits.ai': 'Hosted AI requests this month',
  's6e.limits.storage': 'Hosted storage',
  's6e.limits.pages': 'Published pages',
  's6e.limits.automation': 'Automation runs this month',
  's6e.limits.seats': 'Seats',
  's6e.limits.way.upgrade': 'Move to a larger plan',
  's6e.limits.way.reduce': 'Remove what you no longer need',
  's6e.limits.way.wait': 'Wait for the next period',
  's6e.limits.dismiss': 'Dismiss this notice',
  's6e.limits.threshold':
    'A limit warns once it reaches 90% and once more at the limit. Nothing is slowed before the limit.',

  's6e.mail.title': 'Invitation mail',
  's6e.mail.body':
    'What the mail system reported for each invitation, and only the actions that state allows.',
  's6e.mail.none': 'No invitation is waiting on mail.',
  's6e.mail.sends': '{count, plural, one {sent # time} other {sent # times}}',
  's6e.mail.state.sending': 'Sending',
  's6e.mail.state.sent': 'Sent; their server has not confirmed it yet',
  's6e.mail.state.delivered': 'Delivered to their mail server',
  's6e.mail.state.bounced': 'Bounced',
  's6e.mail.state.complained': 'Marked as junk by the recipient',
  's6e.mail.deliveredNote':
    'Delivered means their mail server accepted it. It is not proof anyone read it.',
  's6e.mail.bounce.address_rejected':
    'Their mail server rejected the address: there is no such mailbox.',
  's6e.mail.bounce.mailbox_full': 'The mailbox is full, so the mail was not accepted.',
  's6e.mail.bounce.server_refused':
    'Their mail server refused the message. That is usually temporary.',
  's6e.mail.complaintNote': 'The recipient marked this mail as junk.',
  's6e.mail.action.fix_address': 'Correct the address and invite again',
  's6e.mail.action.resend': 'Send it again to the same address',
  's6e.mail.action.revoke': 'Revoke the invitation',
  's6e.mail.resend': 'Send it again',
  's6e.mail.resendLater': 'A resend is possible from {at}.',
  's6e.mail.resendFailed': 'The resend did not go out.',
  's6e.mail.newLink': 'Send a new link',
  's6e.mail.extend': 'Add seven days',
  's6e.mail.actionFailed': 'That did not go through.',
  's6e.mail.expiry': 'The mail state never extends or shortens the invitation expiry.',
}
