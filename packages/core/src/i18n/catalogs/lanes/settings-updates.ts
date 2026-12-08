/**
 * Words for `/settings/updates` (the platform update panel): the group headings, the update kinds,
 * the panel's own labels, the check labels and the number labels, as `settingsUpdates.*`.
 *
 * They used to be inline `{ en, ar }` pairs inside `apps/web/src/components/PlatformUpdatePanel.tsx`,
 * so no lane could lint them and no gate counted their Arabic. Add keys here, both halves, nowhere else.
 */
export const en: Record<string, string> = {
  'settingsUpdates.number.runningVersion': 'Running version',
  'settingsUpdates.number.offeredVersion': 'Version on offer',
  'settingsUpdates.number.refetchesSoFar': 'Corrupt downloads re-fetched',
  'settingsUpdates.number.failuresInARow': 'Failures in a row',
  'settingsUpdates.number.deferralAgeDays': 'Deferred for (days)',
  'settingsUpdates.number.certDaysRemaining': 'Signing certificate (days left)',
  'settingsUpdates.check.manifestSignatureOk': 'The manifest signature verified',
  'settingsUpdates.check.fileHashesOk': 'Every file hash matched',
  'settingsUpdates.check.sessionActive': 'A session with unsaved work is open',
  'settingsUpdates.check.metered': 'The connection is metered',
  'settingsUpdates.check.deltaApplies': 'The delta applies',
  'settingsUpdates.check.enterpriseDisablesDeferral': 'A managing policy forbids deferral',
  'settingsUpdates.copy.title': 'Updates',
  'settingsUpdates.copy.copy': 'Copy summary',
  'settingsUpdates.copy.intro': 'What the platform layer does with an update, and the rule behind each answer. Set the case below; nothing here installs anything, stores anything, or leaves the device.',
  'settingsUpdates.copy.channel': 'Channel',
  'settingsUpdates.copy.stable': 'stable',
  'settingsUpdates.copy.nightly': 'nightly',
  'settingsUpdates.copy.kind': 'Kind of update',
  'settingsUpdates.copy.always': 'Whatever the case is',
  'settingsUpdates.copy.copied': 'Summary copied.',
  'settingsUpdates.copy.clipboard': 'The clipboard is unavailable here; select the lines above instead.',
  'settingsUpdates.kind.regular': 'Regular',
  'settingsUpdates.kind.security': 'Security',
  'settingsUpdates.kind.critical-security': 'Critical security',
  'settingsUpdates.group.verify': 'What it verifies',
  'settingsUpdates.group.apply': 'When it may apply',
  'settingsUpdates.group.install': 'What an install or uninstall may touch',
  'settingsUpdates.group.release': 'What a release has to satisfy',
}
