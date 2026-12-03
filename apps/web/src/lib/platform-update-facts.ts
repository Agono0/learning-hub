/**
 * @file platform-update-facts.ts
 * @description What the platform layer decides about an update (spec 25, T4).
 *
 * Pure: the panel hands in a case, and this file answers with the rules `platform-updater`,
 * `platform-install` and `platform-release-edge` already own - what gets verified, when an update
 * may apply, what an install or uninstall may touch, and what a release has to satisfy before it
 * ships. Nothing here reads the machine, and nothing is stored or sent.
 */
import {
  FAILURE_PAUSE_THRESHOLD,
  SECURITY_DEFERRAL_WINDOW_DAYS,
  UPDATE_CHECK_INTERVAL_MS,
  UPDATE_FAILURES,
  autoRetryPaused,
  backgroundDownloadAllowed,
  canApplyUpdate,
  corruptDownloadAction,
  deferralAllowed,
  deltaOutcome,
  downloadAllowedDuringSession,
  failureLosesUserData,
  forcedInstallPoint,
  forcedUpdateAllowed,
  otherSlot,
  queuedApplyNeedsSecondDownload,
  readyNotificationAllowed,
  selectApkVariant,
  signatureRetryAllowed,
  updateHashAlgorithm,
  verificationOutcome,
} from '@learning-hub/core/platform-updater'
import {
  FIRST_INTERACTION_TARGET_MS,
  SIZE_BUDGETS,
  SIZE_REGRESSION_FAIL_RATIO,
  channelDataRoot,
  channelsShareDataRoot,
  downgradeAction,
  firstLaunchPermissionAskAllowed,
  firstRunCarouselAllowed,
  installIntegrityVerdict,
  managedInstallSkipsFirstRun,
  partialInstallAction,
  reinstallAfterFullCleanup,
  signInSkippable,
  sizeRegressionFails,
  uninstallRemoves,
  uninstallSurveyAllowed,
  updaterOffersChannel,
} from '@learning-hub/core/platform-install'
import { updatePackageAccepted } from '@learning-hub/core/platform-errors'
import {
  CERT_EXPIRY_ALERT_DAYS,
  betaReportsChannel,
  certExpiryAlert,
  enterpriseChannel,
  metadataRejectionNeedsBuild,
  notarizationSkippable,
  noticesSource,
  renewalChangesIdentity,
  rotationRehearsal,
  sideloadBuildUnsigned,
  sideloadDiffersFromStore,
} from '@learning-hub/core/platform-release-edge'

/** Which question a line answers, so the panel can head it. */
export type UpdateGroup = 'verify' | 'apply' | 'install' | 'release'

/** One line of the answer: what was decided, and which rule decided it. */
export interface UpdateFact {
  key: string
  group: UpdateGroup
  label: string
  value: string
  rule: string
}

/** The case the panel asks about. Every field is something a person can set. */
export interface UpdateCase {
  /** Which channel the install follows. */
  channel: 'stable' | 'nightly'
  /** The version running now. */
  runningVersion: number
  /** The version on offer. */
  offeredVersion: number
  /** Whether the manifest signature verified. */
  manifestSignatureOk: boolean
  /** Whether every file hash matched. */
  fileHashesOk: boolean
  /** Whether a session with unsaved work is live. */
  sessionActive: boolean
  /** Whether the connection is metered. */
  metered: boolean
  /** Whether the delta applies. */
  deltaApplies: boolean
  /** Corrupt downloads already re-fetched. */
  refetchesSoFar: number
  /** Update failures in a row. */
  failuresInARow: number
  /** What kind of update it is. */
  updateKind: 'regular' | 'security' | 'critical-security'
  /** How long the update has been deferred, in days. */
  deferralAgeDays: number
  /** Whether a managing policy forbids deferral. */
  enterpriseDisablesDeferral: boolean
  /** Days left on the signing certificate. */
  certDaysRemaining: number
}

/** A starting case: a stable install, one version behind, nothing verified yet. */
export function defaultUpdateCase(): UpdateCase {
  return {
    channel: 'stable',
    runningVersion: 12,
    offeredVersion: 13,
    manifestSignatureOk: true,
    fileHashesOk: true,
    sessionActive: false,
    metered: false,
    deltaApplies: true,
    refetchesSoFar: 0,
    failuresInARow: 0,
    updateKind: 'regular',
    deferralAgeDays: 0,
    enterpriseDisablesDeferral: false,
    certDaysRemaining: 180,
  }
}

const HOURS = Math.round(UPDATE_CHECK_INTERVAL_MS / (60 * 60 * 1000))
const BUNDLE_MB = Math.round(SIZE_BUDGETS.mobileBundleBytes / (1024 * 1024))
const DESKTOP_MB = Math.round(SIZE_BUDGETS.desktopInstallerBytes / (1024 * 1024))
const WEB_KB = Math.round(SIZE_BUDGETS.webShellCompressedBytes / 1024)
const REGRESSION_PERCENT = Math.round(SIZE_REGRESSION_FAIL_RATIO * 100)

/** The decisions that depend on the case in front of us. */
export function updateFacts(input: UpdateCase): UpdateFact[] {
  const verification = verificationOutcome(input.manifestSignatureOk, input.fileHashesOk)
  const accepted = updatePackageAccepted(input.offeredVersion, input.runningVersion)
  const applyNow = canApplyUpdate(input.sessionActive)
  const defer = deferralAllowed(
    input.updateKind === 'critical-security' ? 'security' : input.updateKind,
    input.deferralAgeDays,
    input.enterpriseDisablesDeferral,
  )

  return [
    {
      key: 'verify',
      group: 'verify',
      label: 'Signature and file hashes',
      value:
        verification === 'apply'
          ? `Verified: ${updateHashAlgorithm()} over every file, and the manifest signature. The update proceeds.`
          : 'Aborts and keeps the running version. Nothing is applied.',
      rule: 'platform-updater: verificationOutcome, PLAT-121',
    },
    {
      key: 'signature-retry',
      group: 'verify',
      label: 'A signature that does not verify',
      value: signatureRetryAllowed()
        ? 'Retried with the same artifact.'
        : 'Never retried with the same artifact.',
      rule: 'platform-updater: signatureRetryAllowed, PLAT-587 rule 1',
    },
    {
      key: 'downgrade',
      group: 'verify',
      label: `Offer ${input.offeredVersion} over ${input.runningVersion}`,
      value: accepted
        ? 'Accepted: the same version or newer.'
        : 'Rejected: an older package never installs, and nothing downgrades automatically.',
      rule: 'platform-errors: updatePackageAccepted, PLAT-156 rule 3',
    },
    {
      key: 'session',
      group: 'apply',
      label: input.sessionActive ? 'A session is open' : 'No session open',
      value: applyNow
        ? 'Applies now.'
        : `Waits: it applies when the session ends, without downloading again (${queuedApplyNeedsSecondDownload() ? 'a second download would be needed' : 'no second download'}), and the download itself may continue (${downloadAllowedDuringSession() ? 'it may' : 'it may not'}).`,
      rule: 'platform-updater: canApplyUpdate, PLAT-124',
    },
    {
      key: 'metered',
      group: 'apply',
      label: input.metered ? 'Metered connection' : 'Unmetered connection',
      value: backgroundDownloadAllowed(input.metered)
        ? 'Background download runs.'
        : 'Held while the connection is metered.',
      rule: 'platform-updater: backgroundDownloadAllowed, PLAT-586 rule 4',
    },
    {
      key: 'delta',
      group: 'apply',
      label: 'A delta that does not apply',
      value:
        deltaOutcome(input.deltaApplies) === 'applied'
          ? 'Applied.'
          : 'Falls back to the full download automatically.',
      rule: 'platform-updater: deltaOutcome, PLAT-590 rule 1',
    },
    {
      key: 'corrupt-download',
      group: 'apply',
      label: `Corrupt download, ${input.refetchesSoFar} re-fetch${input.refetchesSoFar === 1 ? '' : 'es'} so far`,
      value:
        corruptDownloadAction(input.refetchesSoFar) === 'refetch'
          ? 'Discarded and fetched once more.'
          : 'Surfaces the error instead of fetching again.',
      rule: 'platform-updater: corruptDownloadAction, PLAT-586 rule 2',
    },
    {
      key: 'retry-pause',
      group: 'apply',
      label: `${input.failuresInARow} failure${input.failuresInARow === 1 ? '' : 's'} in a row`,
      value: autoRetryPaused(input.failuresInARow)
        ? `Auto-retry pauses after ${FAILURE_PAUSE_THRESHOLD} in a row; the failure is named, not generic (${UPDATE_FAILURES.length} named states).`
        : `Auto-retry continues; it pauses after ${FAILURE_PAUSE_THRESHOLD} in a row.`,
      rule: 'platform-updater: autoRetryPaused, PLAT-128 rules 1 and 4',
    },
    {
      key: 'forced',
      group: 'apply',
      label: `${input.updateKind} update`,
      value: forcedUpdateAllowed(
        input.updateKind === 'critical-security' ? 'critical-security' : 'regular',
      )
        ? `Applies at a ${forcedInstallPoint()}, explained plainly.`
        : `Never forced; it is offered. Deferral ${defer ? 'allowed' : 'refused'}${
            input.updateKind === 'security'
              ? ` (security updates escalate after ${SECURITY_DEFERRAL_WINDOW_DAYS} days)`
              : ''
          }.`,
      rule: 'platform-updater: forcedUpdateAllowed, deferralAllowed, PLAT-588, PLAT-592',
    },
    {
      key: 'check-interval',
      group: 'apply',
      label: 'When it looks for an update',
      value: `At launch, then every ${HOURS} hours; never per keystroke.`,
      rule: 'platform-updater: UPDATE_CHECK_INTERVAL_MS, PLAT-125 rule 4',
    },
    {
      key: 'notification',
      group: 'apply',
      label: 'The ready notice',
      value: readyNotificationAllowed(String(input.offeredVersion), String(input.runningVersion))
        ? 'Sent once for this version, not again.'
        : 'Already sent for this version.',
      rule: 'platform-updater: readyNotificationAllowed, PLAT-126 rule 2',
    },
    {
      key: 'data-safety',
      group: 'install',
      label: 'A failed update and your data',
      value: failureLosesUserData()
        ? 'Data is lost.'
        : 'Nothing is lost: the database and settings live outside the update slots.',
      rule: 'platform-updater: failureLosesUserData, PLAT-128 rule 5',
    },
    {
      key: 'channels',
      group: 'install',
      label: `The ${input.channel} channel`,
      value: `Data root ${channelDataRoot(input.channel === 'nightly' ? 'beta' : input.channel)}; ${channelsShareDataRoot() ? 'channels share data' : 'channels do not share data'}; its updater offers ${updaterOffersChannel(input.channel === 'nightly' ? 'beta' : input.channel, input.channel === 'nightly' ? 'beta' : input.channel) ? 'only its own builds' : 'every build'}.`,
      rule: 'platform-install: channelDataRoot, PLAT-343',
    },
    {
      key: 'uninstall',
      group: 'install',
      label: 'An uninstall',
      value: `App data, caches, registrations and scheduled tasks go; exported files ${uninstallRemoves('user-exports') ? 'go too' : 'are never touched'}; ${uninstallSurveyAllowed() ? 'a survey opens' : 'no survey opens on its own'}.`,
      rule: 'platform-install: uninstallRemoves, PLAT-342',
    },
    {
      key: 'first-run',
      group: 'install',
      label: 'A first launch',
      value: `${firstLaunchPermissionAskAllowed() ? 'Permissions are asked' : 'No permission is asked'}, signing in ${signInSkippable() ? 'can be skipped' : 'is required'}, ${firstRunCarouselAllowed() ? 'a carousel runs' : 'no carousel'}; the target is the first interaction within ${FIRST_INTERACTION_TARGET_MS / 1000} seconds.`,
      rule: 'platform-install: PLAT-341',
    },
    {
      key: 'size',
      group: 'install',
      label: 'Install size',
      value: `Budgets: ${BUNDLE_MB} MB mobile bundle, ${DESKTOP_MB} MB desktop installer, ${WEB_KB} KB compressed web shell. A release more than ${REGRESSION_PERCENT}% larger than the one before ${sizeRegressionFails(100, 150) ? 'fails the pipeline' : 'passes'}.`,
      rule: 'platform-install: sizeRegressionFails, PLAT-340',
    },
    {
      key: 'partial-install',
      group: 'install',
      label: 'An interrupted install',
      value: `${partialInstallAction('interrupted')} on interruption; a partial state found on the next launch offers ${partialInstallAction('detected-on-launch')}.`,
      rule: 'platform-install: partialInstallAction, PLAT-858',
    },
    {
      key: 'integrity',
      group: 'install',
      label: 'A tampered install',
      value: `${installIntegrityVerdict(false)}: it refuses to run with a typed reason rather than a generic one.`,
      rule: 'platform-install: installIntegrityVerdict, PLAT-865 rule 2',
    },
    {
      key: 'going-back',
      group: 'install',
      label: 'Going back to an older version',
      value: `Warned before it completes where the data allows it (${downgradeAction(true)}), blocked where it does not (${downgradeAction(false)}); never silently corrupting data.`,
      rule: 'platform-install: downgradeAction, PLAT-863 rule 2',
    },
    {
      key: 'reinstall',
      group: 'install',
      label: 'Reinstalling after a full cleanup',
      value: `${reinstallAfterFullCleanup()}: ${managedInstallSkipsFirstRun(true) ? 'a managed install may skip the consumer first run per policy' : 'first run always shows'}.`,
      rule: 'platform-install: reinstallAfterFullCleanup, PLAT-860, PLAT-864',
    },
    {
      key: 'cert',
      group: 'release',
      label: `${input.certDaysRemaining} days on the signing certificate`,
      value: certExpiryAlert(input.certDaysRemaining)
        ? `Alerts, at ${CERT_EXPIRY_ALERT_DAYS.join(', ')} days; renewal never changes the app's identity (${renewalChangesIdentity() ? 'it does' : 'it does not'}).`
        : `No alert yet; alerts start at ${CERT_EXPIRY_ALERT_DAYS[0]} days.`,
      rule: 'platform-release-edge: certExpiryAlert, PLAT-650',
    },
  ]
}

/**
 * The decisions that hold whatever the case is. These are about a release rather than about the
 * machine the page runs on, so they are stated as rules and not as an answer.
 */
export function standingUpdateRules(): UpdateFact[] {
  return [
    {
      key: 'slots',
      group: 'apply',
      label: 'Where an update lands',
      value: `In the inactive slot (${otherSlot('a')} while ${'a'} runs); promotion flips the pointer, and an unconfirmed boot rolls back to the slot that was running.`,
      rule: 'platform-updater: otherSlot, bootReconcile, PLAT-122',
    },
    {
      key: 'android-variant',
      group: 'apply',
      label: 'A device with no matching Android package',
      value:
        selectApkVariant('arm64-v8a', ['armeabi-v7a']).kind === 'named-failure'
          ? 'A named failure, never an install built for another ABI.'
          : 'Installs the matching variant.',
      rule: 'platform-updater: selectApkVariant, PLAT-125 rule 2',
    },
    {
      key: 'notarization',
      group: 'release',
      label: 'Notarization and metadata',
      value: `Notarization is ${notarizationSkippable() ? 'skippable' : 'never skipped as a workaround'}; a metadata rejection ${metadataRejectionNeedsBuild() ? 'needs a new build' : 'is fixed without a new build where the store allows'}.`,
      rule: 'platform-release-edge: PLAT-651, PLAT-652',
    },
    {
      key: 'sideload',
      group: 'release',
      label: 'A sideloaded build',
      value: `${sideloadBuildUnsigned() ? 'Unsigned' : 'Signed and checksummed like a store build'}, differing only in ${sideloadDiffersFromStore().join(', ')}.`,
      rule: 'platform-release-edge: sideloadBuildUnsigned, PLAT-653',
    },
    {
      key: 'key-rotation',
      group: 'release',
      label: 'Rotating a signing key',
      value: `${rotationRehearsal()}: rehearsed before it touches a shipping channel.`,
      rule: 'platform-release-edge: rotationRehearsal, PLAT-654 rule 3',
    },
    {
      key: 'beta',
      group: 'release',
      label: 'A beta build',
      value: `${betaReportsChannel() ? 'Reports its channel' : 'Hides its channel'} in diagnostics, and ships through ${enterpriseChannel()} for managed installs.`,
      rule: 'platform-release-edge: betaReportsChannel, enterpriseChannel, PLAT-655, PLAT-656',
    },
    {
      key: 'notices',
      group: 'release',
      label: 'Third-party notices',
      value: `Regenerated ${noticesSource()} - from the manifest, not by hand.`,
      rule: 'platform-release-edge: noticesSource, PLAT-657 rule 2',
    },
  ]
}

/** Every line, in one text block, for a support report the person copies themselves. */
export function updateSummary(input: UpdateCase): string {
  const facts = [...updateFacts(input), ...standingUpdateRules()]
  return [
    'What the platform layer decides about an update',
    ...facts.map((fact) => `${fact.label}: ${fact.value} (${fact.rule})`),
  ].join('\n')
}
