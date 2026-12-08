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
}
