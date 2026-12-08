/**
 * Words for `/settings/updates` (the platform update panel): the group headings, the update kinds,
 * the panel's own labels, the check labels and the number labels, as `settingsUpdates.*`.
 *
 * They used to be inline `{ en, ar }` pairs inside `apps/web/src/components/PlatformUpdatePanel.tsx`,
 * so no lane could lint them and no gate counted their Arabic. Add keys here, both halves, nowhere else.
 *
 * A Latin value inside an Arabic sentence carries its U+2068/U+2069 isolates in the Arabic value
 * itself, around the placeholder: `settingsUpdates.facts.channels.value` is the first. Without them a
 * path reverses inside the sentence, and the Arabic test reads the unwrapped Latin as stray English.
 *
 * Every block needs an `other` clause (`packages/core/src/i18n/plural.ts`), an Arabic `plural` needs
 * all six CLDR categories, and a `select` case is a bare word. A `select` whose cases the code always
 * passes exactly still carries `other`, repeating the cautious branch, so a stray value cannot
 * over-promise. `pr-checks` does not run the parser that enforces this; #8086.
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
  // The facts' own lines (#7556). Each fact's label and each of its values is one key, and a
  // number is ICU `{n, number}` so the digits follow the reader's numerals preference rather than a
  // locale pinned in the module.
  'settingsUpdates.facts.verify.label': 'Signature and file hashes',
  'settingsUpdates.facts.verify.verified':
    'Verified: {algorithm} over every file, and the manifest signature. The update proceeds.',
  'settingsUpdates.facts.verify.aborts':
    'Aborts and keeps the running version. Nothing is applied.',
  'settingsUpdates.facts.signatureRetry.label': 'A signature that does not verify',
  'settingsUpdates.facts.signatureRetry.retried': 'Retried with the same artifact.',
  'settingsUpdates.facts.signatureRetry.never': 'Never retried with the same artifact.',
  'settingsUpdates.facts.downgrade.label': 'Offer {offered, number} over {running, number}',
  'settingsUpdates.facts.downgrade.accepted': 'Accepted: the same version or newer.',
  'settingsUpdates.facts.downgrade.rejected':
    'Rejected: an older package never installs, and nothing downgrades automatically.',
  // The `apply` group's own lines (#7556). Same rule as `facts.verify.*`: one key per label and
  // per value, numbers as ICU `{n, number}`, and no locale pinned in the module.
  'settingsUpdates.facts.session.labelOpen':
    'A session is open',
  'settingsUpdates.facts.session.labelNone':
    'No session open',
  'settingsUpdates.facts.session.now':
    'Applies now.',
  'settingsUpdates.facts.session.waits':
    'Waits: it applies when the session ends, without downloading again ({second, select, needed {a second download would be needed} none {no second download} other {a second download would be needed}}), and the download itself may continue ({continues, select, yes {it may} no {it may not} other {it may not}}).',
  'settingsUpdates.facts.metered.labelMetered':
    'Metered connection',
  'settingsUpdates.facts.metered.labelUnmetered':
    'Unmetered connection',
  'settingsUpdates.facts.metered.runs':
    'Background download runs.',
  'settingsUpdates.facts.metered.held':
    'Held while the connection is metered.',
  'settingsUpdates.facts.delta.label':
    'A delta that does not apply',
  'settingsUpdates.facts.delta.applied':
    'Applied.',
  'settingsUpdates.facts.delta.fallsBack':
    'Falls back to the full download automatically.',
  'settingsUpdates.facts.corruptDownload.label':
    '{count, plural, one {Corrupt download, # re-fetch so far} other {Corrupt download, # re-fetches so far}}',
  'settingsUpdates.facts.corruptDownload.discarded':
    'Discarded and fetched once more.',
  'settingsUpdates.facts.corruptDownload.surfaces':
    'Surfaces the error instead of fetching again.',
  'settingsUpdates.facts.retryPause.label':
    '{count, plural, one {# failure in a row} other {# failures in a row}}',
  'settingsUpdates.facts.retryPause.pauses':
    'Auto-retry pauses after {threshold, number} in a row; the failure is named, not generic ({named, number} named states).',
  'settingsUpdates.facts.retryPause.continues':
    'Auto-retry continues; it pauses after {threshold, number} in a row.',
  'settingsUpdates.facts.forced.label':
    '{kind} update',
  'settingsUpdates.facts.forced.now':
    'Applies at a {point}, explained plainly.',
  'settingsUpdates.facts.forced.offered':
    'Never forced; it is offered. Deferral {deferral, select, allowed {allowed} refused {refused} other {refused}}.',
  'settingsUpdates.facts.forced.offeredSecurity':
    'Never forced; it is offered. Deferral {deferral, select, allowed {allowed} refused {refused} other {refused}} (security updates escalate after {days, number} days).',
  'settingsUpdates.facts.checkInterval.label':
    'When it looks for an update',
  'settingsUpdates.facts.checkInterval.value':
    'At launch, then every {hours, number} hours; never per keystroke.',
  'settingsUpdates.facts.notification.label':
    'The ready notice',
  'settingsUpdates.facts.notification.sentOnce':
    'Sent once for this version, not again.',
  'settingsUpdates.facts.notification.alreadySent':
    'Already sent for this version.',
  // The `install` group's own lines (#7556), same shape as `apply`.
  'settingsUpdates.facts.dataSafety.label':
    'A failed update and your data',
  'settingsUpdates.facts.dataSafety.lost':
    'Data is lost.',
  'settingsUpdates.facts.dataSafety.safe':
    'Nothing is lost: the database and settings live outside the update slots.',
  'settingsUpdates.facts.channels.label':
    'The {channel} channel',
  'settingsUpdates.facts.channels.value':
    'Data root {root}; {share, select, yes {channels share data} no {channels do not share data} other {channels do not share data}}; its updater offers {offers, select, own {only its own builds} every {every build} other {every build}}.',
  'settingsUpdates.facts.uninstall.label':
    'An uninstall',
  'settingsUpdates.facts.uninstall.value':
    'App data, caches, registrations and scheduled tasks go; exported files {exports, select, yes {go too} no {are never touched} other {are never touched}}; {survey, select, yes {a survey opens} no {no survey opens on its own} other {no survey opens on its own}}.',
  'settingsUpdates.facts.firstRun.label':
    'A first launch',
  'settingsUpdates.facts.firstRun.value':
    '{ask, select, yes {Permissions are asked} no {No permission is asked} other {No permission is asked}}, signing in {signIn, select, yes {can be skipped} no {is required} other {is required}}, {carousel, select, yes {a carousel runs} no {no carousel} other {no carousel}}; the target is the first interaction within {seconds, number} seconds.',
  'settingsUpdates.facts.size.label':
    'Install size',
  'settingsUpdates.facts.size.value':
    'Budgets: {bundle, number} MB mobile bundle, {desktop, number} MB desktop installer, {web, number} KB compressed web shell. A release more than {percent, number}% larger than the one before {result, select, fails {fails the pipeline} passes {passes} other {fails the pipeline}}.',
  'settingsUpdates.facts.partialInstall.label':
    'An interrupted install',
  'settingsUpdates.facts.partialInstall.value':
    '{onInterrupt} on interruption; a partial state found on the next launch offers {onLaunch}.',
  'settingsUpdates.facts.integrity.label':
    'A tampered install',
  'settingsUpdates.facts.integrity.value':
    '{verdict}: it refuses to run with a typed reason rather than a generic one.',
  'settingsUpdates.facts.goingBack.label':
    'Going back to an older version',
  'settingsUpdates.facts.goingBack.value':
    'Warned before it completes where the data allows it ({allowed}), blocked where it does not ({blocked}); never silently corrupting data.',
  'settingsUpdates.facts.reinstall.label':
    'Reinstalling after a full cleanup',
  'settingsUpdates.facts.reinstall.value':
    '{action}: {firstRun, select, skip {a managed install may skip the consumer first run per policy} always {first run always shows} other {first run always shows}}.',
  // The `release` group and the standing rules (#7556), the last of the module's own copy.
  'settingsUpdates.facts.cert.label':
    '{days, plural, one {# day on the signing certificate} other {# days on the signing certificate}}',
  'settingsUpdates.facts.cert.alerts':
    'Alerts, at {at} days; renewal never changes the app\'s identity ({identity, select, yes {it does} no {it does not} other {it does not}}).',
  'settingsUpdates.facts.cert.noAlert':
    'No alert yet; alerts start at {first, plural, one {# day} other {# days}}.',
  'settingsUpdates.facts.cert.dayCount':
    '{days, number}',
  'settingsUpdates.facts.cert.listSeparator':
    ', ',
  'settingsUpdates.facts.slots.label':
    'Where an update lands',
  'settingsUpdates.facts.slots.value':
    'In the inactive slot ({slot} while {running} runs); promotion flips the pointer, and an unconfirmed boot rolls back to the slot that was running.',
  'settingsUpdates.facts.androidVariant.label':
    'A device with no matching Android package',
  'settingsUpdates.facts.androidVariant.namedFailure':
    'A named failure, never an install built for another ABI.',
  'settingsUpdates.facts.androidVariant.installs':
    'Installs the matching variant.',
  'settingsUpdates.facts.notarization.label':
    'Notarization and metadata',
  'settingsUpdates.facts.notarization.value':
    'Notarization is {notarization, select, skippable {skippable} never {never skipped as a workaround} other {never skipped as a workaround}}; a metadata rejection {metadata, select, build {needs a new build} fix {is fixed without a new build where the store allows} other {needs a new build}}.',
  'settingsUpdates.facts.sideload.label':
    'A sideloaded build',
  'settingsUpdates.facts.sideload.value':
    '{signing, select, unsigned {Unsigned} signed {Signed and checksummed like a store build} other {Signed and checksummed like a store build}}, differing only in {differs}.',
  'settingsUpdates.facts.sideload.listSeparator':
    ', ',
  'settingsUpdates.facts.keyRotation.label':
    'Rotating a signing key',
  'settingsUpdates.facts.keyRotation.value':
    '{rehearsal}: rehearsed before it touches a shipping channel.',
  'settingsUpdates.facts.beta.label':
    'A beta build',
  'settingsUpdates.facts.beta.value':
    '{reports, select, yes {Reports its channel} no {Hides its channel} other {Hides its channel}} in diagnostics, and ships through {channel} for managed installs.',
  'settingsUpdates.facts.notices.label':
    'Third-party notices',
  'settingsUpdates.facts.notices.value':
    'Regenerated {source} - from the manifest, not by hand.',
  'settingsUpdates.facts.summary.heading':
    'What the platform layer decides about an update',
}
