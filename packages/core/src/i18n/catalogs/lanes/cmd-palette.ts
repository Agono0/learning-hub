/**
 * The command palette's own words: the two-line block at the top of the pane, the nine ambient
 * commands that have no `titleKey` on the bus, and the three states the empty list shows.
 *
 * The palette paints on every route because the shell mounts it on demand, and its older keys
 * (`palette.placeholder`, `palette.focus`, `palette.decks`, `palette.commandsHint`) are still in the
 * legacy catalog. These are new keys, so they go here and the palette imports this lane through the
 * shared components surface (`apps/web/src/components/shared-lanes.ts`).
 */
export const en: Record<string, string> = {
  'palette.headerTitle': 'Everything, one search',
  'palette.headerSubtitle': 'Commands, workspaces and notes',
  'palette.commuteAudio': 'Start Commute Audio',
  'palette.sleepTmr': 'Start Sleep TMR',
  'palette.memoryPalace3d': 'Enter 3D Memory Palace',
  'palette.constellation': 'Open Knowledge Constellation',
  'palette.voiceTutor': 'Start Socratic Voice Tutor',
  'palette.mockExam': 'Take Timed Mock Exam',
  'palette.weaknessRadar': 'Open Weakness Radar v2',
  'palette.notificationCenter': 'Open Notification Center',
  'palette.permissionCenter': 'Open Permission Center',
  'palette.searching': 'Searching…',
  'palette.searchUnavailable': 'Search is unavailable right now.',
  'palette.noMatches': 'No matches — try fewer words.',
  'palette.groupSearch': 'Search',
  'palette.groupRecent': 'Recent',
  'palette.groupActions': 'Actions',
  'palette.searchAllFor': 'Search everything for “{query}”',
  'palette.resultsFullText': 'Results · full-text',
  'palette.resultsSubstring': 'Results · substring',
}
