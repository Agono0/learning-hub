/**
 * Message keys owned by the AHMED-L34 lane: the card browser and its bulk actions (spec 10.17
 * CBR-002, CBR-003). Add this lane's keys here, in both locales, and nowhere else: no other lane
 * edits this file, so parallel PRs never conflict on the catalog. Keys must be unique across the
 * whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'cards.browser.title': 'Card browser',
  'cards.browser.subtitle': 'Filter your cards, then act on all of them at once.',
  'cards.browser.deck': 'Deck',
  'cards.browser.allDecks': 'Any deck',
  'cards.browser.state': 'State',
  'cards.browser.anyState': 'Any state',
  'cards.browser.state.0': 'New',
  'cards.browser.state.1': 'Learning',
  'cards.browser.state.2': 'Review',
  'cards.browser.state.3': 'Relearning',
  'cards.browser.suspension': 'Suspension',
  'cards.browser.anySuspension': 'Any',
  'cards.browser.suspendedOnly': 'Suspended',
  'cards.browser.suspendedBadge': 'Suspended',
  'cards.browser.activeOnly': 'Active',
  'cards.browser.tag': 'Tag',
  'cards.browser.search': 'Search',
  'cards.browser.searchPlaceholder': 'Words in the card',
  'cards.browser.loading': 'Loading cards…',
  'cards.browser.empty': 'No card matches this filter.',
  'cards.browser.emptyHint': 'Widen a filter, or pick another deck.',
  'cards.browser.failed': 'Could not load the cards.',
  'cards.browser.retry': 'Try again',
  'cards.browser.total': '{n, plural, one {# card matches} other {# cards match}}',
  'cards.browser.totalFloor':
    'At least {n, plural, one {# card matches} other {# cards match}}. Narrow the filter to act on all of them.',
  'cards.browser.selected': '{n} selected',
  'cards.browser.selectAll': 'Select this page',
  'cards.browser.clearSelection': 'Clear selection',
  'cards.browser.selectRow': 'Select this card',
  'cards.browser.column.card': 'Card',
  'cards.browser.column.state': 'State',
  'cards.browser.column.tags': 'Tags',
  'cards.browser.column.due': 'Due',
  'cards.browser.noDue': 'No due date yet',
  'cards.browser.action.suspend': 'Suspend',
  'cards.browser.action.unsuspend': 'Unsuspend',
  'cards.browser.action.bury': 'Bury until',
  'cards.browser.action.move-deck': 'Move to deck',
  'cards.browser.action.add-tags': 'Add tag',
  'cards.browser.action.remove-tags': 'Remove tag',
  'cards.browser.action.delete': 'Delete',
  'cards.browser.effect.suspend':
    'Leaves the review queue until you unsuspend it. No grade, no schedule change.',
  'cards.browser.effect.unsuspend':
    'Returns to the review queue on its own due date. No schedule change.',
  'cards.browser.effect.bury':
    'Out of the queue until the date you pick, then due again. No grade.',
  'cards.browser.effect.move-deck':
    'Changes which deck owns the card. Its schedule and history move with it.',
  'cards.browser.effect.add-tags': 'Adds a tag. Nothing about scheduling changes.',
  'cards.browser.effect.remove-tags': 'Removes a tag. Nothing about scheduling changes.',
  'cards.browser.effect.delete':
    'Deletes the cards and their review history. This cannot be undone from here.',
  'cards.browser.preview.title':
    '{n, plural, one {This will change # card} other {This will change # cards}}',
  'cards.browser.preview.titleOne': 'This will change “{title}”',
  'cards.browser.preview.names': 'Selected: {names}',
  'cards.browser.preview.unchanged':
    '{n, plural, one {# already looks like that and will not be touched.} other {# already look like that and will not be touched.}}',
  'cards.browser.preview.skipped':
    '{n, plural, one {# cannot be changed.} other {# cannot be changed.}}',
  'cards.browser.preview.missing':
    '{n, plural, one {# no longer exists.} other {# no longer exist.}}',
  'cards.browser.pageSize': 'Cards per page',
  'cards.browser.pageSizeClamped':
    'You asked for {asked}; this page shows {showing}, which is the most one read returns.',
  'cards.browser.preview.coverage':
    '{changed} of the {total} cards this action covers will change.',
  'cards.browser.preview.notUndoable':
    'There is no undo for this: the review history goes with the cards, and restoring a backup is the only way back.',
  'cards.browser.preview.confirm': 'Apply',
  'cards.browser.preview.cancel': 'Cancel',
  'cards.browser.preview.typeWord': 'Type {word} to confirm.',
  'cards.browser.applied': '{n, plural, one {Changed # card.} other {Changed # cards.}}',
  'cards.browser.undo': 'Undo',
  'cards.browser.undo.lastChange': 'The last change can still be undone.',
  'cards.browser.pagePrev': 'Previous page',
  'cards.browser.pageNext': 'Next page',
  'cards.browser.sort': 'Sort by',
  'cards.browser.sort.created': 'Recently added',
  'cards.browser.sort.due': 'Due date',
  'cards.browser.sort.text': 'Card text',
  'cards.browser.sort.dir': 'Sort direction',
  'cards.browser.sort.asc': 'Ascending',
  'cards.browser.sort.desc': 'Descending',
  'cards.browser.undone': '{n, plural, one {Put # card back.} other {Put # cards back.}}',
  'cards.browser.undo.refused.reviewed-since':
    'A card here was reviewed after the change, so its new schedule would be lost. Undo refused.',
  'cards.browser.undo.refused.not-undoable':
    'A delete cannot be undone. Restore a backup to get those cards back.',
  'cards.browser.undo.refused.nothing-to-undo':
    'That change touched no card, so there is nothing to undo.',
  'cards.browser.undo.skipped':
    '{n, plural, one {# card changed another way since, so it was left as it is.} other {# cards changed another way since, so they were left as they are.}}',
  'cards.browser.buryDate': 'Bury until',
  'cards.browser.tagValue': 'Tag',
  'cards.browser.targetDeck': 'Deck',
  'cards.browser.awaitFilter': 'No filter yet.',
  'cards.browser.awaitFilterHint': 'Pick a deck, a state, a tag or a search above to list cards.',
  'cards.browser.selectedHidden': '{n} of them are on another page.',
  'cards.browser.selectionLimit': 'At most {n} cards can be selected at once.',
  'cards.browser.bulkBar': 'Bulk actions for the selected cards',
  'cards.browser.bulkScopeSelection':
    '{n, plural, one {These actions run on the # card you selected.} other {These actions run on the # cards you selected.}}',
  'cards.browser.bulkScopeFilter':
    '{n, plural, one {These actions run on the # card this filter matches, not only the page you see.} other {These actions run on all # cards this filter matches, not only the page you see.}}',
  'cards.browser.bulkScopeNone': 'Nothing matches yet, so there is nothing to act on.',
  'cards.browser.moreActions': 'More actions',
  'cards.browser.addCard': 'Add a card',
  'cards.browser.addCard.front': 'Front',
  'cards.browser.addCard.back': 'Back',
  'cards.browser.addCard.frontPlaceholder': 'The question or prompt',
  'cards.browser.addCard.backPlaceholder': 'The answer',
  'cards.browser.addCard.save': 'Add card',
  'cards.browser.addCard.added': 'Card added.',
  'cards.browser.addCard.failed': 'The card was not added.',
  'cards.browser.addCard.noDeck':
    'A card belongs to a deck. Create a deck first, then add the card here.',
  'cards.browser.addCard.openDecks': 'Open decks',
  'cards.browser.actionFailed': 'The action did not run.',
}
