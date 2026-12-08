/**
 * State-message keys (m1): sentences a component keeps in state and renders into a callout, a
 * status line or a hint, found by the state-setter literal scan (#2884 follow-up). Add this lane's
 * keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'm1.operator.workspaceListUnreadable': 'The workspace list could not be read.',
  'm1.operator.workspaceUnreadable': 'The console could not read this workspace.',
  'm1.operator.actionFailed': 'The action could not be run.',
  'm1.comments.threadNotRestored': 'That thread could not be put back. Nothing changed.',
  'm1.comments.threadNotDeleted': 'That thread could not be deleted. Nothing changed.',
  'm1.links.pageNotCreated':
    'That page could not be created. A page with that title may already exist.',
  'm1.share.channelUnhosted':
    'This hub no longer hosts that channel. Existing subscribers keep their copies.',
  'm1.share.hostedChannelUnreadable': 'Could not read the hosted channel.',
  'm1.share.noWebAddress': 'This window has no web address to fetch the channel from.',
  'common.copy.failed': 'Could not copy. Select the text and copy it by hand.',
  'm1.share.channelNotFound': 'That channel was not found on its host.',
  'm1.study.listNotChecked': 'Could not check the list. Preview again and try once more.',

  // ---- the calendar feed panel's validation refusal and the share dialog's two failures ----
  'm1.calendar.nameAndUrlRequired': 'Give the calendar a name and its https feed URL.',
  'm1.share.settingsNotLoaded': 'The share settings could not be loaded.',
  'm1.share.changeNotSaved': 'That change did not save. Nothing was changed.',
  'm1.share.dialog.close':
    'Close the share dialog',
  'm1.share.dialog.broken':
    'This page has its own permissions and no longer follows its parent.',
  'm1.share.dialog.inherited':
    'This page follows the permissions of the page above it.',
  'm1.share.dialog.refusal.above':
    'A page cannot give more than the page above it gives.',
  'm1.share.dialog.refusal.gives':
    'The page above gives',
  'm1.share.dialog.refusal.givesNothing':
    'The page above gives nothing.',
  'm1.share.dialog.refusal.denied':
    'The page above denies this person, so this page cannot allow them.',
  'm1.share.dialog.refusal.openParent':
    'Open the page above',
  'm1.share.dialog.loading':
    'Loading who can open this page',
  'm1.share.dialog.people.empty':
    'Nobody else can open this page yet.',
  'm1.share.dialog.people.owner':
    'Owner of this page',
  'm1.share.dialog.people.levelFor':
    'Level for',
  'm1.share.dialog.people.remove':
    'Remove this person',
  'm1.share.dialog.add.label':
    'Person or email to add',
  'm1.share.dialog.add.placeholder':
    'Add a person',
  'm1.share.dialog.add.level':
    'Level for the person you add',
  'm1.share.dialog.add.submit':
    'Add this person',
  'm1.share.dialog.link.title':
    'Link sharing',
  'm1.share.dialog.link.who':
    'Who the link lets in',
  'm1.share.dialog.link.allows':
    'What the link allows',
  'm1.share.dialog.link.creating':
    'The link is being created',
  'm1.share.dialog.link.revoke':
    'Revoke the link',
  'm1.share.dialog.break.why':
    'Breaking lets this page keep its own people and link.',
  'm1.share.dialog.restore.why':
    'Restoring makes this page follow its parent again, and drops the people added here.',
  'm1.share.dialog.break.action':
    'Stop inheriting',
  'm1.share.dialog.restore.action':
    'Restore inheritance',
  'm1.share.dialog.restore.confirm':
    'Restoring removes the people added to this page. Choose Restore again to confirm.',
  'm1.share.dialog.link.off':
    'Only people you share with',
  'm1.share.dialog.link.workspace':
    'Anyone in this workspace with the link',
  'm1.share.dialog.link.anyone':
    'Anyone who has the link',
}
