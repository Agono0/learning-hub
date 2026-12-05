/**
 * Message keys owned by section 6 slice S6-Q: ink regions (spec 18.55 ZNE-001..008). Both locales live in this
 * file and `l6-ink-zones-S6-Q.ar.ts`; keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l6.ink.regions.title': 'Regions',
  'l6.ink.regions.subtitle':
    'Mark a part of the page with a name, so you can find it again and export it.',
  'l6.ink.regions.modeLabel': 'Region tool',
  'l6.ink.regions.mode.draw': 'Write',
  'l6.ink.regions.mode.mark': 'Mark a region',
  'l6.ink.regions.mode.edit': 'Edit regions',
  'l6.ink.regions.keys':
    'In Edit regions, pick a region, then use the arrow keys to move it by {step} of the page, Shift plus an arrow to resize it, Escape to put it back, Delete to remove it.',
  'l6.ink.regions.label': 'Name',
  'l6.ink.regions.labelHint': 'Every region needs a name, or it cannot be found again.',
  'l6.ink.regions.kind': 'Type',
  'l6.ink.regions.kind.text': 'Text',
  'l6.ink.regions.kind.diagram': 'Diagram',
  'l6.ink.regions.kind.math': 'Math',
  'l6.ink.regions.kind.figure': 'Figure',
  'l6.ink.regions.kind.margin': 'Margin note',
  'l6.ink.regions.save': 'Save region',
  'l6.ink.regions.cancel': 'Cancel',
  'l6.ink.regions.search': 'Find a region',
  'l6.ink.regions.filter': 'Show',
  'l6.ink.regions.filterAll': 'All types',
  'l6.ink.regions.count': '{shown} of {total, plural, one {# region} other {# regions}}',
  'l6.ink.regions.empty':
    'No regions yet. Choose Mark a region, then drag over a part of the page.',
  'l6.ink.regions.pageNo': 'Page {page}',
  'l6.ink.regions.matchedText': 'found in its text',
  'l6.ink.regions.asImage': 'exports as an image',
  'l6.ink.regions.jump': 'Show on page',
  'l6.ink.regions.delete': 'Delete region {label}',
  'l6.ink.regions.removed': 'Removed {label}.',
  'l6.ink.regions.undo': 'Undo',
  'l6.ink.regions.exportJson': 'Export list (JSON)',
  'l6.ink.regions.exportText': 'Export list (text)',
  'l6.ink.regions.suggestOn': 'Suggest regions from the spacing of my writing',
  'l6.ink.regions.suggestHint':
    'Off by default. It runs on this device, only offers, and never marks anything until you accept.',
  'l6.ink.regions.suggestRun': 'Look for regions',
  'l6.ink.regions.suggestion': 'A group of {strokes} strokes',
  'l6.ink.regions.accept': 'Name it',
  'l6.ink.regions.discard': 'Discard',
  'l6.ink.regions.sourceLabel': 'Ink region',
  'l6.ink.regions.loadError': 'The regions on this page could not be loaded.',
  'l6.ink.regions.saveError': 'The region was not saved. Your page is unchanged.',
  'l6.ink.regions.labelRequired': 'Give the region a name first.',
  'l6.ink.regions.emptyRegion': 'That region has no area. Drag a larger rectangle.',
  'l6.ink.regions.limit': 'This page has the most regions it can hold. Delete one first.',
}
