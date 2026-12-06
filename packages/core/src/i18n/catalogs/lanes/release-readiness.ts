/**
 * Message keys for the release readiness panel (ReleaseReadinessPanel), moved out of the panel's own
 * copy module so every string resolves from the catalog like the rest of the app: the translator
 * carries the reader's numerals preference and bidi isolation, instead of the panel writing digits
 * and direction into the markup by hand. Both locales live here and nowhere else, and no other lane
 * edits this file.
 */

const EN = {
  'release.title': 'Release readiness',
  'release.intro':
    'Check a build against the release rules before it ships: what its channel may do, whether an installed version is still supported, who is inside a staged rollout, whether the notes name what is not done, and whether a store submission has its evidence. Nothing here is stored or sent.',
  'release.channel': 'Build channel',
  'release.channelAllows': 'This channel may',
  'release.channelDenies': 'This channel may not',
  'release.selfUpdateOn': 'The in-app updater is on for this channel.',
  'release.selfUpdateOff':
    'The in-app updater is off for this channel; the store delivers updates.',
  'release.readiness.platform': 'Platform',
  'release.installed': 'Installed version',
  'release.latest': 'Latest version (optional)',
  'release.invalidVersion': 'Write a version as MAJOR.MINOR.PATCH, for example 0.1.0.',
  'release.newerOffered': 'A newer version is on offer.',
  'release.upToDate': 'Nothing newer is on offer.',
  'release.version.supported': 'This version is supported.',
  'release.version.update-available': 'This version works, and an update is available.',
  'release.version.unsupported':
    'This version is too old to work with current data. Update to continue.',
  'release.version.unknown-platform':
    'This platform has no support rule, so nothing is promised for it.',
  'release.moveTo': 'Move to version',
  'release.rolloutHeading': 'Staged rollout',
  'release.installId': 'Install id',
  'release.stages': 'Rollout stages (percent, comma separated)',
  'release.stagesHint': 'Each stage must be larger than the one before and the last must be {max}.',
  'release.bucket': 'This install falls in bucket {bucket}.',
  'release.inRollout': 'This install is inside the first stage.',
  'release.outOfRollout': 'This install is not inside the first stage yet.',
  'release.planOk': 'The plan is valid.',
  'release.notesHeading': 'Release notes',
  'release.notesHint': 'Paste the notes. They need Added, Fixed and Not done sections.',
  'release.notesOk': 'The notes name what was added, what was fixed and what is not done.',
  'release.notesMissing': 'Missing from the notes',
  'release.storeHeading': 'Store submission',
  'release.storeEvidence': 'Evidence (a path, a link or a log line)',
  'release.storeReady': 'Every blocking item has evidence. The build may be submitted.',
  'release.storeBlocked': 'Blocked: these items have no evidence yet',
  'release.storeWarnings': 'Advisory items without evidence',
  'release.blocking': 'Blocking',
  'release.advisory': 'Advisory',
  'release.store.signed-build.title': 'Signed build',
  'release.store.signed-build.requirement':
    'The uploaded artefact is signed with the release key and its version code is above the last one.',
  'release.store.version-code.title': 'Version code',
  'release.store.version-code.requirement':
    'The version code follows the single-source rule (REL-803).',
  'release.store.store-channel-build.title': 'Store channel build',
  'release.store.store-channel-build.requirement':
    'The store build is built for the store channel, so the in-app updater is off.',
  'release.store.listing-text.title': 'Store listing text',
  'release.store.listing-text.requirement':
    'Title, short description and screenshots match this build and both languages.',
  'release.store.data-safety.title': 'Data safety',
  'release.store.data-safety.requirement':
    'The data-safety form lists exactly what the app collects, and telemetry can be switched off.',
  'release.store.content-rating.title': 'Content rating',
  'release.store.content-rating.requirement':
    'The content rating questionnaire is answered for this build.',
  'release.store.accessibility-statement.title': 'Accessibility statement',
  'release.store.accessibility-statement.requirement':
    'The accessibility statement names what works and what does not.',
  'release.store.release-notes-gaps.title': 'Release notes gaps',
  'release.store.release-notes-gaps.requirement':
    'The release notes include a reviewed "Not done" section.',
  'release.capability.self-update': 'update itself',
  'release.capability.crash-upload': 'upload crash reports',
  'release.capability.telemetry': 'send telemetry',
  'release.capability.experiments': 'run experiments',
  'release.capability.debug-menu': 'show the debug menu',
  'release.capability.store-submission': 'be submitted to a store',
} as const

/**
 * The store checklist items this lane has words for, and the ids its `release.store.<id>.*` keys are
 * built from. A test keeps this in step with core's STORE_CHECKLIST; an item with no key here falls
 * back to core's own English requirement text.
 */
export const STORE_ITEM_IDS = [
  'signed-build',
  'version-code',
  'store-channel-build',
  'listing-text',
  'data-safety',
  'content-rating',
  'accessibility-statement',
  'release-notes-gaps',
] as const
export type StoreItemId = (typeof STORE_ITEM_IDS)[number]

/** Every key this lane defines. A locale map that misses one is a type error at the map. */
export type ReleaseReadinessKey = keyof typeof EN

export const en: Record<ReleaseReadinessKey, string> = EN
