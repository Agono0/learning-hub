/**
 * Slice S6-AJ, the page-shell readers (spec 04.44 PGS-550..555, 05.17 KNW-313, 05.34 KNW-480, 05
 * KNW-510/511, KNW-680): the home arrangement, the workspace note, dead ends, external link
 * checks, human readable ids and heading anchors.
 *
 * Kept in its own lane file so the generated aggregators stay untouched until the section applies
 * them once: `node scripts/gen-lane-catalogs.mjs` picks this file up by name. The external link
 * state badges and the anchor copy/refusal lines ship in lanes a4-external-links and
 * a4-heading-anchors; this lane adds only what those do not carry.
 */
export const en: Record<string, string> = {
  's6aj.home.customize': 'Arrange home',
  's6aj.home.done': 'Done',
  's6aj.home.up': 'Move up',
  's6aj.home.down': 'Move down',
  's6aj.home.show': 'Show',
  's6aj.home.hide': 'Hide',
  's6aj.home.cards': 'Pinned',
  's6aj.home.cardsEmpty': 'Pin pages to see them here.',
  's6aj.home.cardsRemoved':
    '{count, plural, one {# pinned page is not readable, so it was dropped} other {# pinned pages are not readable, so they were dropped}}',
  's6aj.home.note.dismiss': 'Dismiss',
  's6aj.home.landing': 'Where the app opens',
  's6aj.home.landing.home': 'Home',
  's6aj.home.landing.last': 'The last page you had open',
  's6aj.home.landing.daily': 'Today’s daily page',
  's6aj.home.landing.saved': 'Saved',
  's6aj.home.failed': 'The home arrangement could not be saved.',

  's6aj.deadEnds.title': 'Dead ends',
  's6aj.deadEnds.empty': 'Every page links somewhere.',
  's6aj.deadEnds.failed': 'The dead ends could not be read.',
  's6aj.deadEnds.incoming':
    '{count, plural, zero {Nothing links here} one {# page links here} other {# pages link here}}',
  's6aj.deadEnds.suggest': 'It already names',
  's6aj.deadEnds.exempt': 'Left out',
  's6aj.deadEnds.reason.stub': 'Too short to count',
  's6aj.deadEnds.reason.trashed': 'In the trash',
  's6aj.deadEnds.reason.unreadable': 'You cannot open it',

  's6aj.external.title': 'External links',
  's6aj.external.empty': 'This page links nowhere outside the workspace.',
  's6aj.external.failed': 'The external links could not be read.',
  's6aj.external.check': 'Check now',
  's6aj.external.checking': 'Checking…',
  's6aj.external.due': 'Due for a check',
  's6aj.external.never': 'Never checked',
  's6aj.external.crossHost': 'Moves to another site',
  's6aj.external.refused.private': 'A private address is never checked.',
  's6aj.external.refused.loopback': 'A loopback address is never checked.',
  's6aj.external.refused.scheme': 'Only http and https addresses are checked.',
  's6aj.external.refused.malformed': 'That address cannot be read.',

  's6aj.anchors.title': 'Heading links',
  's6aj.anchors.empty': 'This page has no headings yet.',
  's6aj.anchors.failed': 'The heading links could not be read.',
  's6aj.anchors.copied': 'Copied',

  's6aj.humanId.title': 'Page id',
  's6aj.humanId.thisPage': 'This page’s id',
  's6aj.humanId.noId': 'This page has no readable id yet.',
  's6aj.humanId.format': 'Id format for new pages',
  's6aj.humanId.prefix': 'Prefix and number (ZK-0042)',
  's6aj.humanId.timestamp': 'Timestamp (12 digits)',
  's6aj.humanId.prefixLabel': 'Prefix, 1 to {max} letters',
  's6aj.humanId.save': 'Save',
  's6aj.humanId.saved': 'Saved',
  's6aj.humanId.next': 'Next id: {id}',
  's6aj.humanId.mixed': 'This workspace already holds both kinds; existing ids keep their format.',
  's6aj.humanId.none': 'No format chosen yet, so pages keep their long ids.',
  's6aj.humanId.failed': 'The id format could not be saved.',
}
