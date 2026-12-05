/**
 * Message keys owned by the AHMED-L34 lane: the card browser and its bulk actions (spec 10.17
 * CBR-002, CBR-003). Add this lane's keys here, in both locales, and nowhere else: no other lane
 * edits this file, so parallel PRs never conflict on the catalog. Keys must be unique across the
 * whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'route.title.cards': 'Card browser',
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
  'cards.browser.activeOnly': 'Active',
  'cards.browser.tag': 'Tag',
  'cards.browser.search': 'Search',
  'cards.browser.searchPlaceholder': 'Words in the card',
  'cards.browser.loading': 'Loading cards…',
  'cards.browser.empty': 'No card matches this filter.',
  'cards.browser.emptyHint': 'Widen a filter, or pick another deck.',
  'cards.browser.failed': 'Could not load the cards.',
  'cards.browser.retry': 'Try again',
  'cards.browser.total': '{n} cards match',
  'cards.browser.totalFloor': 'At least {n} cards match. Narrow the filter to act on all of them.',
  'cards.browser.selected': '{n} selected',
  'cards.browser.selectAll': 'Select all matching',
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
  'cards.browser.preview.title': 'This will change {n} cards',
  'cards.browser.preview.unchanged': '{n} already look like that and will not be touched.',
  'cards.browser.preview.skipped': '{n} cannot be changed.',
  'cards.browser.preview.missing': '{n} no longer exist.',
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
  'cards.browser.applied': 'Changed {n} cards.',
  'cards.browser.undo': 'Undo',
  'cards.browser.undone': 'Put {n} cards back.',
  'cards.browser.undo.refused.reviewed-since':
    'A card here was reviewed after the change, so its new schedule would be lost. Undo refused.',
  'cards.browser.undo.refused.not-undoable':
    'A delete cannot be undone. Restore a backup to get those cards back.',
  'cards.browser.undo.refused.nothing-to-undo':
    'That change touched no card, so there is nothing to undo.',
  'cards.browser.undo.refused.invalid-time':
    'That undo record is dated in the future, so it cannot be trusted. Nothing was changed.',
  'cards.browser.undo.skipped':
    '{n} cards changed another way since, so they were left as they are.',
  'cards.browser.buryDate': 'Bury until',
  'cards.browser.tagValue': 'Tag',
  'cards.browser.targetDeck': 'Deck',
  'cards.browser.actionFailed': 'The action did not run.',
}
