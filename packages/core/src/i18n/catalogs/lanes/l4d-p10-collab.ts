/**
 * Message keys owned by the collaboration package lane (P10: comments, history, links, groups,
 * leagues, tutoring). Add this lane's keys here, in both locales, and nowhere else. Keys must be
 * unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'diagnostics.table.caption': 'Index values, {count} measured',
  'diagnostics.column.label': 'Value',
  'diagnostics.column.value': 'Number',
  'diagnostics.column.measured': 'Read at',
  'diagnostics.avg-rows': 'Links per page',
  'diagnostics.last-build': 'Last full build',
  'diagnostics.last-prune': 'Last prune',
  'diagnostics.lag-writes': 'Pages written since the build',
  'diagnostics.lag-seconds': 'Oldest unindexed write (seconds)',
  'diagnostics.failed-pages': 'Pages that failed to index',
  'diagnostics.quarantined-rows': 'Rows set aside',
  'diagnostics.announce.busy': 'Working on the link index.',
  'diagnostics.announce.done': 'Done. {pages} pages were written.',
  'diagnostics.action.rebuild': 'Rebuild the index',
  'diagnostics.action.prune': 'Remove rows for deleted pages',
  'diagnostics.estimate.rebuild': 'Builds {count} pages.',
  'diagnostics.estimate.prune': 'Removes rows for {count} deleted pages.',
  'diagnostics.prune.confirm.title': 'Remove rows for deleted pages?',
  'diagnostics.prune.confirm.body':
    'Only index rows whose page is gone are removed. Page content is not touched.',
  'diagnostics.prune.confirm.yes': 'Remove the rows',
  'diagnostics.prune.confirm.no': 'Cancel',
  'diagnostics.no-workspace': 'Open a page first. The link index belongs to a workspace.',
  'diagnostics.load-failed': 'The link index could not be loaded. The workspace list did not answer.',
  'diagnostics.retry': 'Try again',
  'diagnostics.member-note': 'Only the workspace owner or an admin can open the link index.',
}
