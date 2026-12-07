/**
 * Message keys owned by section 6 slice S6-AD: copying a shared plan into the reader's account
 * (LIB-1, PLN-232), and the access grant panel. Registration in `./en-lanes`, `./ar-lanes` and
 * `./files` is a shared, generated edit the section orchestra applies (see SHARED-EDITS-S6-AD.md).
 */
export const en: Record<string, string> = {
  'planShare.copy.title': 'Copy into your account',
  'planShare.copy.body':
    'The owner allowed copying. You get your own copy of what you can see here, and it does not change when theirs does.',
  'planShare.copy.action': 'Copy into my account',
  'planShare.copy.busy': 'Copying…',
  'planShare.copy.done': 'Copied. The plan is now in your account.',
  'planShare.copy.off': 'The owner did not allow copying this plan.',
  'planShare.copy.error': 'The copy did not go through. Sign in and try again.',
  'planShare.copy.listTitle': 'Plans you copied',
  'planShare.copy.listEmpty': 'You have not copied any plan yet.',
  'planShare.copy.untitled': 'Untitled plan',
  'planShare.copy.blockCount': '{count, plural, one {# block} other {# blocks}}',
  'reportWrongAnswer.open': 'Think this marked answer is wrong? Report it',
  'grantPanel.title': 'Access grants',
  'grantPanel.subtitle':
    'Everyone who holds a grant on a page in this workspace. Revoke one and that person loses the access it gave.',
  'grantPanel.workspace': '{name}',
  'grantPanel.summary': '{live, plural, one {# live grant} other {# live grants}}, {expired} ended',
  'grantPanel.empty': 'No grants',
  'grantPanel.emptyBody': 'Nobody holds a direct grant on a page here yet.',
  'grantPanel.untitled': 'Untitled page',
  'grantPanel.level.full': 'Full access',
  'grantPanel.level.edit': 'Can edit',
  'grantPanel.level.comment': 'Can comment',
  'grantPanel.level.view': 'Can view',
  'grantPanel.group': 'Group',
  'grantPanel.deny': 'Blocked',
  'grantPanel.tree': 'Includes sub-pages',
  'grantPanel.noEnd': 'No end date',
  'grantPanel.ended': 'Ended',
  'grantPanel.endsOn': 'Ends {date}',
  'grantPanel.revoke': 'Revoke',
  'grantPanel.revokeConfirm': 'Revoke access',
  'grantPanel.cancel': 'Cancel',
  'grantPanel.revokeFailed':
    'The grant could not be revoked. A page keeps at least one person with full access.',
  'grantPanel.failed': 'The grants could not be loaded.',
  'grantPanel.retry': 'Try again',
  'grantPanel.noWorkspace': 'No workspace selected',
  'grantPanel.noWorkspaceBody': 'Open a workspace first, then come back to see its grants.',
}
