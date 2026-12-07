/**
 * Slice S6-D, the page shell (spec 04.31, 04.39, 05.49 and 05.50): the tree's bulk bar, the
 * "since you last viewed" banner, and the page-surgery menu (merge, split, extract, passage links).
 *
 * Kept in its own lane file so the generated aggregators stay untouched until the section applies
 * them once: `node scripts/gen-lane-catalogs.mjs` picks this file up by name.
 */
export const en: Record<string, string> = {
  's6d.change.title': 'Changed since you last viewed',
  's6d.change.view': 'See what changed',
  's6d.change.dismiss': 'Dismiss',
  's6d.change.unknownCount': 'This page changed since you last viewed it.',
  's6d.change.floor': 'Older versions were not counted.',

  's6d.bulk.selected':
    '{count, plural, zero {No pages selected} one {# page selected} other {# pages selected}}',
  's6d.bulk.announce':
    '{count, plural, zero {No pages selected} one {# page selected} other {# pages selected}}',
  's6d.bulk.selectRow': 'Select',
  's6d.bulk.clear': 'Clear selection',
  's6d.bulk.includeChildren': 'Include subpages',
  's6d.bulk.move': 'Move',
  's6d.bulk.trash': 'Trash',
  's6d.bulk.archive': 'Archive',
  's6d.bulk.restore': 'Restore',
  's6d.bulk.skipped':
    '{count, plural, zero {Nothing will be skipped} one {# page will be skipped} other {# pages will be skipped}}',
  's6d.bulk.reason.target-in-selection': 'The destination is inside the selection',
  's6d.bulk.reason.locked-target': 'The destination is locked',
  's6d.bulk.reason.held': 'Held for approval',
  's6d.bulk.reason.comment-only': 'You may only comment on it',
  's6d.bulk.reason.no-access': 'You cannot edit it',
  's6d.bulk.reason.missing': 'It no longer exists',
  's6d.bulk.limit': 'You can select up to {limit} pages.',
  's6d.bulk.job': 'This runs as a job, with progress and a cancel button.',
  's6d.bulk.confirmTitle': '{count, plural, one {{action} # page?} other {{action} # pages?}}',
  's6d.bulk.confirmTyped': 'Type {word} to confirm',
  's6d.bulk.externalLinked':
    '{count, plural, one {# of them is linked from another page} other {# of them are linked from other pages}}',
  's6d.bulk.done': '{count, plural, one {# page changed} other {# pages changed}}',
  's6d.bulk.undo': 'Undo',
  's6d.bulk.undoWindow': 'Undo for {minutes} minutes',
  's6d.bulk.none': 'Select pages to act on them together',
  's6d.bulk.failed': 'The bulk action failed.',
  's6d.bulk.needsConfirm':
    'This many pages need the count typed before the action runs. Nothing was changed.',
  's6d.bulk.confirmMismatch': 'The number typed does not match the count. Nothing was changed.',
  's6d.bulk.targetInSelection': 'A page cannot be moved inside itself. Pick a different place.',

  's6d.surgery.title': 'Page surgery',
  's6d.surgery.open': 'Merge or split this page',
  's6d.surgery.close': 'Close',
  's6d.surgery.failed': 'That did not go through. Nothing was changed.',
  's6d.surgery.refused.unknown': 'That cannot be done on this page.',
  's6d.merge.title': 'Merge pages',
  's6d.merge.source': 'Merge this page into',
  's6d.merge.target': 'Choose the page to merge into',
  's6d.merge.preview': 'Preview',
  's6d.merge.combined':
    '{count, plural, one {# block moves to the target} other {# blocks move to the target}}',
  's6d.merge.conflicts': '{count, plural, one {# property differs} other {# properties differ}}',
  's6d.merge.conflictRow': '{key}: this page {target}, the other {source}',
  's6d.merge.keepStub': 'Leave a note where this page was',
  's6d.merge.commit': 'Merge',
  's6d.merge.done': 'Merged into {title}',
  's6d.merge.refused.same-note': 'A page cannot be merged into itself.',
  's6d.merge.refused.locked-target': 'The target page is locked.',
  's6d.merge.refused.locked-source': 'This page is locked.',
  's6d.split.title': 'Split by headings',
  's6d.split.level': 'Split at heading level {level}',
  's6d.split.preview':
    '{count, plural, one {# page will be created} other {# pages will be created}}',
  's6d.split.commit': 'Split',
  's6d.split.done': '{count, plural, one {Created # page} other {Created # pages}}',
  's6d.split.refused.no-sections': 'There is no heading at that level.',
  's6d.split.refused.too-many-sections':
    '{max, plural, one {That would create more than # page.} other {That would create more than # pages.}}',
  's6d.extract.title': 'Extract selection',
  's6d.extract.mode.link': 'Replace it with a link',
  's6d.extract.mode.embed': 'Replace it with an embed',
  's6d.extract.commit': 'Extract',
  's6d.extract.done': 'Created {title}',
  's6d.extract.refused.empty-selection': 'Select some text first.',
  's6d.extract.refused.too-long': 'That selection is too long to extract.',
  's6d.extract.refused.no-edit-rights': 'You cannot edit this page.',
  's6d.extract.noSelection': 'Select text in the page to extract it.',
  's6d.passage.copy': 'Copy passage link',
}
