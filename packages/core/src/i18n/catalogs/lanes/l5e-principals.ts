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
  'principal.save.failed': "Couldn't save that. Try again.",
  'principal.workspace.failed':
    "We couldn't find your workspace, so changes can't be saved yet. Reload the page to try again.",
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
  'principals.failed': 'The member list could not be loaded. Try again in a moment.',
  'principals.usage': '{used} of {cap}',
  'principals.usage.label': 'Seats used',
  'principals.limit.members': 'The member limit is reached. Remove someone or change plan.',
  'principals.limit.guests': 'The guest limit is reached.',
  'principals.showRemoved': 'Show removed',
  'principals.hideRemoved': 'Hide removed',
  'principals.ceiling': 'You can grant up to {role}',
  // A write the server refused for its shape, or one that failed for a reason this screen cannot
  // classify. Neither is an authority refusal, so neither may borrow the ceiling sentence.
  'principals.write.rejected': 'The server did not accept that change. Reload and try again.',
  'principals.write.failed': 'That change did not go through.',
  'principals.action.suspend': 'Suspend',
  'principals.action.restore': 'Restore',
  'principals.action.merge': 'Merge duplicate account',
  'principals.merge.title': 'Merge {from} into {into}',
  'principals.merge.body':
    'Grants move to {into}, and the merged account keeps its history as a deleted account.',
  'principals.merge.conflict': 'Both accounts have a grant on the same page. Decide those first.',
  'principals.merge.confirm': 'Merge accounts',
  'principals.remove.title': 'Remove {name}',
  'principals.remove.body':
    'Their pages move to the member you choose. Nothing is deleted and links keep working.',
  'principals.remove.target': 'Move their content to',
  'principals.remove.branch': 'What happens to their private pages',
  'principals.remove.branch.transfer': 'Transfer to a member',
  'principals.remove.branch.archive': 'Move to the workspace archive',
  'principals.remove.branch.delete': 'Delete their private pages',
  'principals.remove.confirm': 'Remove member',
  'principals.remove.needTarget': 'Choose where their content goes first',
  'principals.remove.done': 'Member removed',
  'principals.action.remove': 'Remove',
  'principals.remove.cancel': 'Cancel',
  'principals.role.self': 'Change my role',
  'principals.role.readOnly': 'Above your role, read only',
  'principals.usage.count': '{used}',
  'principals.workspace': 'Workspace',
  'principals.workspace.named': 'Managing {name}',
  'principals.refused.ownerOnly': 'Only the workspace owner can manage members.',
  'principals.refused.capability': 'Your role does not include managing members.',
  'principals.role.failed': 'The role was not changed. Try again.',
  'principals.role.saved': 'Role changed to {role}',
  'principals.role.confirm.title': 'Change {name} to {role}?',
  'principals.role.confirm.body':
    'Their access changes at once, in every open tab. You can change it back from this page.',
  'principals.role.confirm.ok': 'Change role',
  'principals.state.failed': 'That change did not go through. Try again.',
  'principals.remove.failed': 'The member was not removed. Try again.',
  'principals.refused.lastOwner': 'This is the last owner. Transfer ownership first.',
  'principals.refused.lastAdmin': 'This is the last admin. Another admin has to stay.',
  'principals.refused.ownerRemoval': 'The owner cannot be removed. Transfer ownership first.',
  'principals.empty': 'No members yet',
  // Access changes (PRM-102).
  'access.downgrade.toast': 'Your role changed to {role}',
  'access.readOnly.notice': 'This page is read only for your new role. Your draft is kept.',
}
