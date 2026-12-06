/**
 * Message keys for the inbox page literals (section 6 close-out, capture inbox translation).
 * Own file, own prefix `s6m.inbox.`. Keys must be unique across the whole catalog.
 */
export const en: Record<string, string> = {
  's6m.inbox.acceptNote': 'Accept as note',
  's6m.inbox.acceptCard': 'Accept as card',
  's6m.inbox.defer': 'Defer',
  's6m.inbox.discard': 'Discard',
  's6m.inbox.createCard': 'Create card',
  's6m.inbox.cancel': 'Cancel',
  's6m.inbox.restore': 'Restore',
  's6m.inbox.deferTomorrow': 'Defer to tomorrow',
  's6m.inbox.clear': 'Clear',
  's6m.inbox.toastAccepted': 'Capture accepted',
  's6m.inbox.toastDeferred': 'Capture deferred',
  's6m.inbox.quickCapture': 'Quick capture',
  's6m.inbox.backOn': 'back on {date}',
  's6m.inbox.chooseDeckFirst': 'Choose a deck first.',
  's6m.inbox.chooseDeck': 'Choose a deck',
  's6m.inbox.deck': 'Deck',
  's6m.inbox.front': 'Front',
  's6m.inbox.back': 'Back',
  's6m.inbox.bringBackOn': 'Bring it back on',
  's6m.inbox.bringBackHint': 'Tomorrow up to {days} days from today.',
  's6m.inbox.title': 'Inbox',
  's6m.inbox.subtitle':
    'Captures waiting for a decision: make a note or a card, bring them back later, or let them go.',
  's6m.inbox.stateLabel': 'Capture state',
  's6m.inbox.tabNew': 'New',
  's6m.inbox.tabDeferred': 'Deferred',
  's6m.inbox.tabAccepted': 'Accepted',
  's6m.inbox.tabDiscarded': 'Discarded',
  's6m.inbox.selected': '{count, plural, one {# selected} other {# selected}}',
  's6m.inbox.selectCapture': 'Select the capture: {text}',
}
