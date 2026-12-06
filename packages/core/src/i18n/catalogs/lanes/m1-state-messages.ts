/**
 * State-message keys (m1): sentences a component keeps in state and renders into a callout, a
 * status line or a hint, found by the state-setter literal scan (#2884 follow-up). Add this lane's
 * keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'm1.arena.noDueCards': 'No due cards found for that selection. Try another deck or a longer run.',
  'm1.arena.unreachable': 'The arena could not be reached. Check the connection and try again.',
  'm1.arena.drillNotStarted': 'The drill could not be started. Check the connection and try again.',
  'm1.review.speech.reading': 'Reading prompt…',
  'm1.review.speech.listening': 'Listening for your answer…',
  'm1.review.speech.noAnswer': 'No answer heard. Tap a grade or speak.',
  'm1.review.speech.error': 'Voice recognition error. You can answer manually.',
  'm1.review.speech.heard': 'Heard: "{spoken}". Evaluating…',
  'm1.operator.workspaceListUnreadable': 'The workspace list could not be read.',
  'm1.operator.workspaceUnreadable': 'The console could not read this workspace.',
  'm1.hud.semanticUnavailable':
    'Semantic model unavailable on this device. Build the index from Settings.',
  'm1.hud.embeddingFailed': 'Embedding failed. Try again.',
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
}
