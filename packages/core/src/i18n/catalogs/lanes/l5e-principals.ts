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
  'account.title': 'Account',
  // Account settings: the handle (PRM-101 rule 2).
  'account.workspace.label': 'Workspace',
  'account.noWorkspace':
    'You are not in a workspace yet, so there is no handle or address to change.',
  'principal.handle.label': 'Handle',
  'principal.handle.help': '3 to 32 letters, digits or underscore. Unique in this workspace.',
  'principal.handle.checking': 'Checking availability…',
  'principal.handle.available': 'Available',
  'principal.handle.taken': 'That handle is taken',
  'principal.handle.invalid': 'That handle is not valid. 3 to 32 letters, digits or underscore.',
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
  // Members table (PRM-104, PRM-106, PRM-107).
  'principals.title': 'Members',
  'principals.failed': 'The member list could not be loaded. Try again in a moment.',
  'principals.retry': 'Try again',
  'principals.usage': '{used} of {cap}',
  'principals.usage.label': 'Seats used',
  'principals.showRemoved': 'Show removed',
  'principals.hideRemoved': 'Hide removed',
  'principals.ceiling': 'You can grant up to {role}',
  // A write the server refused for its shape, or one that failed for a reason this screen cannot
  // classify. Neither is an authority refusal, so neither may borrow the ceiling sentence.
  'principals.write.rejected': 'The server did not accept that change. Reload and try again.',
  'principals.write.failed': 'That change did not go through.',
  'principals.action.suspend': 'Suspend',
  'principals.action.restore': 'Restore',
  'principals.remove.title': 'Remove {name}',
  'principals.remove.body':
    'Their pages move to the member you choose. Nothing is deleted and links keep working.',
  'principals.remove.target': 'Move their content to',
  'principals.remove.confirm': 'Remove member',
  'principals.remove.needTarget': 'Choose where their content goes first',
  'principals.remove.done': 'Member removed',
  'principals.action.remove': 'Remove',
  'principals.remove.cancel': 'Cancel',
  'principals.role.readOnly': 'Above your role, read only',
  'principals.usage.count': '{used}',
  'principals.workspace': 'Workspace',
  'principals.workspace.named': 'Managing {name}',
  'principals.refused.ownerOnly': 'Only the workspace owner can manage members.',
  'principals.role.saved': 'Role changed to {role}',
  'principals.role.confirm.title': 'Change {name} to {role}?',
  'principals.role.confirm.body':
    'Their access changes at once, in every open tab. You can change it back from this page.',
  'principals.role.confirm.ok': 'Change role',
  'principals.refused.lastOwner': 'This is the last owner. Transfer ownership first.',
  'principals.refused.lastAdmin': 'This is the last admin. Another admin has to stay.',
  'principals.refused.ownerRemoval': 'The owner cannot be removed. Transfer ownership first.',
  'principals.empty': 'No members yet',
  // Access changes (PRM-102).
  'access.downgrade.toast': 'Your role changed to {role}',

  // Invitations on the members page (#3373). The admin mail panel answers whether the mail arrived;
  // these answer who is invited and what can be done about it.
  'principals.invite.title': 'Invitations',
  'principals.invite.body':
    'Who has been invited, and what you can do about it. The mail state on the admin screen is a different question about the same invitation.',
  'principals.invite.email': 'Email address',
  'principals.invite.email.placeholder': 'name@example.com',
  'principals.invite.role': 'Role when they accept',
  'principals.invite.expiry': 'Days until the link expires',
  'principals.invite.expiry.help': 'Between 1 and 30 days.',
  'principals.invite.create': 'Create invitation',
  'principals.invite.creating': 'Creating…',
  'principals.invite.failed': 'That invitation was not created.',
  'principals.invite.actionFailed': 'That did not go through.',
  'principals.invite.readFailed': 'The invitations did not load. That is not a refusal.',
  'principals.invite.none': 'Nobody is invited right now.',
  'principals.invite.noCeiling': 'Your role cannot invite anyone to this workspace.',
  'principals.invite.seatsFull':
    'Every seat is taken, counting the invitations still pending. Revoke one or remove a member first.',
  'principals.invite.link.once':
    'This link is shown once. Copy it now: only a fingerprint of it is stored, so it cannot be shown again.',
  'principals.invite.link.copy': 'Copy link',
  'principals.invite.link.copied': 'Copied',
  'principals.invite.link.dismiss': 'Done',
  'principals.invite.row.line': '{role}, expires {at}',
  'principals.invite.row.resend': 'New link',
  'principals.invite.row.extend': 'Add seven days',
  'principals.invite.row.revoke': 'Revoke',
}
