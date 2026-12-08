/**
 * Message keys owned by lane L4c for saved shared searches (spec 09 COL-125).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'collab.search.saved.title': 'Saved searches',
  'collab.search.saved.explain':
    'A saved search keeps the words and where to look, not the results. Opening it searches again with what you can read now.',
  'collab.search.saved.none': 'No saved searches yet.',
  'collab.search.saved.open': 'Open',
  'collab.search.saved.delete': 'Delete',
  'collab.search.saved.scope.all': 'Everything',
  'collab.search.saved.scope.shared': 'Shared with me',
  'collab.search.saved.scope.mine': 'My library',
  'collab.search.saved.runsCap':
    'This workspace has used its saved-search runs for this month. It runs again next month.',
  'collab.search.saved.runsUnreadable':
    'This workspace\'s saved-search runs could not be read for this month, so the search was not run.',
  'collab.search.saved.filter.dropped':
    'A filter named someone who is no longer in this workspace, so it was left out and the results are wider.',
}
