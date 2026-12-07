/**
 * State-message keys (m1): sentences a component keeps in state and renders into a callout, a
 * status line or a hint, found by the state-setter literal scan (#2884 follow-up). Add this lane's
 * keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'm1.operator.workspaceListUnreadable': 'The workspace list could not be read.',
  'm1.operator.workspaceUnreadable': 'The console could not read this workspace.',
  'm1.comments.threadNotRestored': 'That thread could not be put back. Nothing changed.',
  'm1.comments.threadNotDeleted': 'That thread could not be deleted. Nothing changed.',
  'm1.links.pageNotCreated':
    'That page could not be created. A page with that title may already exist.',
  'm1.share.channelUnhosted':
    'This hub no longer hosts that channel. Existing subscribers keep their copies.',
  'm1.share.hostedChannelUnreadable': 'Could not read the hosted channel.',
  'm1.share.noWebAddress': 'This window has no web address to fetch the channel from.',
  'm1.share.channelNotFound': 'That channel was not found on its host.',
  'm1.study.listNotChecked': 'Could not check the list. Preview again and try once more.',
  'm1.pages.refreshAfterWriteFailed':
    'The change went through, but the list could not be refreshed, so it may be out of date.',
}
