/**
 * Message keys for the capacity console's "where the space goes" section (spec 22.19, REL-2101 to
 * REL-2104), written by the wiring lane for #2087. Both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'diagnostics.space.title': 'Where the space goes',
  'diagnostics.space.unmeasured':
    'The space breakdown was not measured on this run, so there is nothing to show here. The rest of the page still works.',
  'diagnostics.space.file': 'Database file: {size}. Free pages inside it: {free}.',
  'diagnostics.space.shrinkNote':
    'Deleting rows frees pages inside the file but does not shrink it.',
  'diagnostics.space.tablesUnavailable':
    'This build of the database cannot report per table sizes, so the families below show unavailable rather than a guess.',
  'diagnostics.space.unavailable': 'unavailable',
  'diagnostics.space.family.row': '{family}: {size} in {tables} tables',
  'diagnostics.space.unbounded': 'These grow forever by design and are kept: {tables}.',
  'diagnostics.space.vacuum': 'Compacting the file needs {needs} of free disk space. {verdict}',
  'diagnostics.space.vacuum.allowed': 'There is enough room.',
  'diagnostics.space.vacuum.needsMoreFreeSpace': 'There is not enough room yet.',
  'diagnostics.space.vacuum.writeInProgress': 'A write is in progress, so it cannot run now.',
  'diagnostics.space.backup.title': 'Backup size',
  'diagnostics.space.backup.line':
    'A backup would be about {size}. The limit is {limit}, and {kept} backups are kept.',
  'diagnostics.space.backup.write': 'It fits, and there is room on the disk.',
  'diagnostics.space.backup.tooLarge': 'It is over the limit, so the backup would be refused.',
  'diagnostics.space.backup.noSpace':
    'The disk does not have room for it, so the backup would be refused.',
  'diagnostics.space.backup.unmeasured': 'The size could not be measured, so no verdict is given.',
  'diagnostics.space.backup.noDisk':
    'Free disk space could not be read here, so no verdict is given.',
  'diagnostics.space.family.review-events': 'Review history',
  'diagnostics.space.family.cards-and-notes': 'Cards and notes',
  'diagnostics.space.family.sessions-and-focus': 'Sessions and focus',
  'diagnostics.space.family.social-and-groups': 'Social and groups',
  'diagnostics.space.family.media-references': 'Media references',
  'diagnostics.space.family.append-only-events': 'Append-only events',
  'diagnostics.space.family.full-text': 'Search index (rebuildable)',
  'diagnostics.space.family.rest': 'Everything else',
}
