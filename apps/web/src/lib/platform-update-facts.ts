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

/** The two languages the panel speaks. English is the default so a caller that does not say gets today's text. */
export type UpdateLang = 'en' | 'ar'

/** Which question a line answers, so the panel can head it. */
export type UpdateGroup = 'verify' | 'apply' | 'install' | 'release'

/** Fills a catalog sentence. `isolate: false` because every parameter is already formatted the
 * way the sentence needs it - `num()` writes the reader's digits, `days()` the Arabic agreement,
 * `iso()` the direction - and a second isolation would change the string that ships. */
export type Translate = (
  key: string,
  params?: Record<string, string | number>,
  options?: { isolate?: boolean },
) => string

/** One line of the answer: what was decided, and which rule decided it. */
export interface UpdateFact {
  key: string
  group: UpdateGroup
  labelKey: string
  valueKey: string
  params: Record<string, string | number>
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

/** The state names core returns, in words. A name core adds later falls back to itself. */

/** Digits in the reader's own numerals. */
function num(lang: UpdateLang, n: number): string {
  return n.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en')
}

/** A count of days with the Arabic number agreement: one, two, three to ten, then the singular. */
function days(lang: UpdateLang, n: number): string {
  if (lang === 'en') return `${n} days`
  const digits = num(lang, n)
  if (n === 1) return 'يوم واحد'
  if (n === 2) return 'يومان'
  return n >= 3 && n <= 10 ? `${digits} أيام` : `${digits} يومًا`
}

/**
 * Wraps a Latin or numeric token so it keeps its own direction inside an Arabic sentence. English
 * text is returned unchanged. U+2068 and U+2069 are the first-strong isolate pair the app already
 * uses for interpolated values.
 */
function iso(lang: UpdateLang, text: string): string {
  return lang === 'ar' ? `\u2068${text}\u2069` : text
}


/** A state name core returns, in the reader's words. A name the catalog does not have stays the
 * token it is, which is what the page showed before the words moved. */
function stateName(t: Translate, token: string): string {
  const key = `platform.update.state.${token}`
  const text = t(key, undefined, { isolate: false })
  return text === key ? token : text
}

/** The decisions that depend on the case in front of us. */
export function updateFacts(input: UpdateCase, t: Translate, lang: UpdateLang = 'en'): UpdateFact[] {
  /** A state name as the sentence wants it: the token in English, the Arabic name inside an
   * isolate in Arabic. This is exactly what the two inline tables did before the move. */
  const word = (token: string) => (lang === 'ar' ? stateName(t, token) : token)
  const isoWord = (token: string) => (lang === 'ar' ? iso(lang, stateName(t, token)) : token)
  const verification = verificationOutcome(input.manifestSignatureOk, input.fileHashesOk)
  const accepted = updatePackageAccepted(input.offeredVersion, input.runningVersion)
  const applyNow = canApplyUpdate(input.sessionActive)
  const defer = deferralAllowed(
    input.updateKind === 'critical-security' ? 'security' : input.updateKind,
    input.deferralAgeDays,
    input.enterpriseDisablesDeferral,
  )
  const nightly = input.channel === 'nightly'
  // Nightly ships from the beta channel. Narrowed on the channel itself rather than on `nightly`,
  // so the value stays 'stable' | 'beta' for the helpers below that take that union.
  const coreChannel: 'stable' | 'beta' = input.channel === 'nightly' ? 'beta' : input.channel
  const kindName = t(`platform.update.kind.${input.updateKind}`, undefined, { isolate: false })

  return [
    {
      key: 'verify',
      group: 'verify',
      labelKey: 'platform.update.fact.verify.label',
      valueKey:
        verification === 'apply'
          ? 'platform.update.fact.verify.value.applied'
          : 'platform.update.fact.verify.value.aborts',
      params:
        verification === 'apply' ? { algorithm: isoWord(updateHashAlgorithm()) } : {},
      rule: 'platform-updater: verificationOutcome, PLAT-121',
    },
    {
      key: 'signature-retry',
      group: 'verify',
      labelKey: 'platform.update.fact.signatureRetry.label',
      valueKey: signatureRetryAllowed()
        ? 'platform.update.fact.signatureRetry.value.retried'
        : 'platform.update.fact.signatureRetry.value.never',
      params: {},
      rule: 'platform-updater: signatureRetryAllowed, PLAT-587 rule 1',
    },
    {
      key: 'downgrade',
      group: 'verify',
      labelKey: 'platform.update.fact.downgrade.label',
      valueKey: accepted
        ? 'platform.update.fact.downgrade.value.accepted'
        : 'platform.update.fact.downgrade.value.rejected',
      params: {
        offered: num(lang, input.offeredVersion),
        running: num(lang, input.runningVersion),
      },
      rule: 'platform-errors: updatePackageAccepted, PLAT-156 rule 3',
    },
    {
      key: 'session',
      group: 'apply',
      labelKey: input.sessionActive
        ? 'platform.update.fact.session.label.open'
        : 'platform.update.fact.session.label.none',
      valueKey: applyNow
        ? 'platform.update.fact.session.value.applies'
        : 'platform.update.fact.session.value.waits',
      params: applyNow
        ? {}
        : {
            second: t(
              queuedApplyNeedsSecondDownload()
                ? 'platform.update.word.secondDownload'
                : 'platform.update.word.noSecondDownload',
              undefined,
              { isolate: false },
            ),
            may: t(
              downloadAllowedDuringSession()
                ? 'platform.update.word.downloadMay'
                : 'platform.update.word.downloadMayNot',
              undefined,
              { isolate: false },
            ),
          },
      rule: 'platform-updater: canApplyUpdate, PLAT-124',
    },
    {
      key: 'metered',
      group: 'apply',
      labelKey: input.metered
        ? 'platform.update.fact.metered.label.on'
        : 'platform.update.fact.metered.label.off',
      valueKey: backgroundDownloadAllowed(input.metered)
        ? 'platform.update.fact.metered.value.runs'
        : 'platform.update.fact.metered.value.held',
      params: {},
      rule: 'platform-updater: backgroundDownloadAllowed, PLAT-586 rule 4',
    },
    {
      key: 'delta',
      group: 'apply',
      labelKey: 'platform.update.fact.delta.label',
      valueKey:
        deltaOutcome(input.deltaApplies) === 'applied'
          ? 'platform.update.fact.delta.value.applied'
          : 'platform.update.fact.delta.value.fallback',
      params: {},
      rule: 'platform-updater: deltaOutcome, PLAT-590 rule 1',
    },
    {
      key: 'corrupt-download',
      group: 'apply',
      labelKey: 'platform.update.fact.corruptDownload.label',
      valueKey:
        corruptDownloadAction(input.refetchesSoFar) === 'refetch'
          ? 'platform.update.fact.corruptDownload.value.discarded'
          : 'platform.update.fact.corruptDownload.value.surfaced',
      params: {
        count: num(lang, input.refetchesSoFar),
        refetch: t(
          input.refetchesSoFar === 1
            ? 'platform.update.word.refetchOne'
            : 'platform.update.word.refetchMany',
          undefined,
          { isolate: false },
        ),
      },
      rule: 'platform-updater: corruptDownloadAction, PLAT-586 rule 2',
    },
    {
      key: 'retry-pause',
      group: 'apply',
      labelKey: 'platform.update.fact.retryPause.label',
      valueKey: autoRetryPaused(input.failuresInARow)
        ? 'platform.update.fact.retryPause.value.paused'
        : 'platform.update.fact.retryPause.value.continues',
      params: {
        count: num(lang, input.failuresInARow),
        failure: t(
          input.failuresInARow === 1
            ? 'platform.update.word.failureOne'
            : 'platform.update.word.failureMany',
          undefined,
          { isolate: false },
        ),
        threshold: num(lang, FAILURE_PAUSE_THRESHOLD),
        states: num(lang, UPDATE_FAILURES.length),
      },
      rule: 'platform-updater: autoRetryPaused, PLAT-128 rules 1 and 4',
    },
    {
      key: 'forced',
      group: 'apply',
      labelKey: 'platform.update.fact.forced.label',
      valueKey: forcedUpdateAllowed(
        input.updateKind === 'critical-security' ? 'critical-security' : 'regular',
      )
        ? 'platform.update.fact.forced.value.at'
        : input.updateKind === 'security'
          ? 'platform.update.fact.forced.value.offeredEscalating'
          : 'platform.update.fact.forced.value.offered',
      params: forcedUpdateAllowed(
        input.updateKind === 'critical-security' ? 'critical-security' : 'regular',
      )
        ? { kind: kindName, point: word(forcedInstallPoint()) }
        : input.updateKind === 'security'
          ? {
              kind: kindName,
              deferral: t(
                defer ? 'platform.update.word.deferralAllowed' : 'platform.update.word.deferralRefused',
                undefined,
                { isolate: false },
              ),
              days: days(lang, SECURITY_DEFERRAL_WINDOW_DAYS),
            }
          : {
              kind: kindName,
              deferral: t(
                defer ? 'platform.update.word.deferralAllowed' : 'platform.update.word.deferralRefused',
                undefined,
                { isolate: false },
              ),
            },
      rule: 'platform-updater: forcedUpdateAllowed, deferralAllowed, PLAT-588, PLAT-592',
    },
    {
      key: 'check-interval',
      group: 'apply',
      labelKey: 'platform.update.fact.checkInterval.label',
      valueKey: 'platform.update.fact.checkInterval.value',
      params: { hours: num(lang, HOURS) },
      rule: 'platform-updater: UPDATE_CHECK_INTERVAL_MS, PLAT-125 rule 4',
    },
    {
      key: 'notification',
      group: 'apply',
      labelKey: 'platform.update.fact.notification.label',
      valueKey: readyNotificationAllowed(String(input.offeredVersion), String(input.runningVersion))
        ? 'platform.update.fact.notification.value.once'
        : 'platform.update.fact.notification.value.already',
      params: {},
      rule: 'platform-updater: readyNotificationAllowed, PLAT-126 rule 2',
    },
    {
      key: 'data-safety',
      group: 'install',
      labelKey: 'platform.update.fact.dataSafety.label',
      valueKey: failureLosesUserData()
        ? 'platform.update.fact.dataSafety.value.lost'
        : 'platform.update.fact.dataSafety.value.kept',
      params: {},
      rule: 'platform-updater: failureLosesUserData, PLAT-128 rule 5',
    },
    {
      key: 'channels',
      group: 'install',
      labelKey: 'platform.update.fact.channels.label',
      valueKey: 'platform.update.fact.channels.value',
      params: {
        channel: t(
          nightly ? 'platform.update.channelName.nightly' : 'platform.update.channelName.stable',
          undefined,
          { isolate: false },
        ),
        root: iso(lang, channelDataRoot(coreChannel)),
        share: t(
          channelsShareDataRoot()
            ? 'platform.update.word.channelsShare'
            : 'platform.update.word.channelsDoNotShare',
          undefined,
          { isolate: false },
        ),
        offers: t(
          updaterOffersChannel(coreChannel, coreChannel)
            ? 'platform.update.word.onlyOwnBuilds'
            : 'platform.update.word.everyBuild',
          undefined,
          { isolate: false },
        ),
      },
      rule: 'platform-install: channelDataRoot, PLAT-343',
    },
    {
      key: 'uninstall',
      group: 'install',
      labelKey: 'platform.update.fact.uninstall.label',
      valueKey: 'platform.update.fact.uninstall.value',
      params: {
        exports: t(
          uninstallRemoves('user-exports')
            ? 'platform.update.word.exportsGo'
            : 'platform.update.word.exportsKept',
          undefined,
          { isolate: false },
        ),
        survey: t(
          uninstallSurveyAllowed()
            ? 'platform.update.word.surveyOpens'
            : 'platform.update.word.noSurvey',
          undefined,
          { isolate: false },
        ),
      },
      rule: 'platform-install: uninstallRemoves, PLAT-342',
    },
    {
      key: 'first-run',
      group: 'install',
      labelKey: 'platform.update.fact.firstRun.label',
      valueKey: 'platform.update.fact.firstRun.value',
      params: {
        permissions: t(
          firstLaunchPermissionAskAllowed()
            ? 'platform.update.word.permissionsAsked'
            : 'platform.update.word.noPermissionsAsked',
          undefined,
          { isolate: false },
        ),
        signIn: t(
          signInSkippable() ? 'platform.update.word.signInSkippable' : 'platform.update.word.signInRequired',
          undefined,
          { isolate: false },
        ),
        carousel: t(
          firstRunCarouselAllowed()
            ? 'platform.update.word.carouselRuns'
            : 'platform.update.word.noCarousel',
          undefined,
          { isolate: false },
        ),
        seconds: num(lang, FIRST_INTERACTION_TARGET_MS / 1000),
      },
      rule: 'platform-install: PLAT-341',
    },
    {
      key: 'size',
      group: 'install',
      labelKey: 'platform.update.fact.size.label',
      valueKey: 'platform.update.fact.size.value',
      // The English sentence printed these four without a group separator and the Arabic one with
      // the reader's digits, so the parameter is formatted per language rather than through num()
      // alone: 2048 KB is what shipped, not 2,048 KB.
      params: {
        mobile: lang === 'ar' ? num(lang, BUNDLE_MB) : String(BUNDLE_MB),
        desktop: lang === 'ar' ? num(lang, DESKTOP_MB) : String(DESKTOP_MB),
        web: lang === 'ar' ? num(lang, WEB_KB) : String(WEB_KB),
        percent: lang === 'ar' ? num(lang, REGRESSION_PERCENT) : String(REGRESSION_PERCENT),
        verdict: t(
          sizeRegressionFails(100, 150)
            ? 'platform.update.word.failsPipeline'
            : 'platform.update.word.passes',
          undefined,
          { isolate: false },
        ),
      },
      rule: 'platform-install: sizeRegressionFails, PLAT-340',
    },
    {
      key: 'partial-install',
      group: 'install',
      labelKey: 'platform.update.fact.partialInstall.label',
      valueKey: 'platform.update.fact.partialInstall.value',
      params: {
        interrupted: word(partialInstallAction('interrupted')),
        detected: word(partialInstallAction('detected-on-launch')),
      },
      rule: 'platform-install: partialInstallAction, PLAT-858',
    },
    {
      key: 'integrity',
      group: 'install',
      labelKey: 'platform.update.fact.integrity.label',
      valueKey: 'platform.update.fact.integrity.value',
      params: { verdict: word(installIntegrityVerdict(false)) },
      rule: 'platform-install: installIntegrityVerdict, PLAT-865 rule 2',
    },
    {
      key: 'going-back',
      group: 'install',
      labelKey: 'platform.update.fact.goingBack.label',
      valueKey: 'platform.update.fact.goingBack.value',
      params: {
        warned: word(downgradeAction(true)),
        blocked: word(downgradeAction(false)),
      },
      rule: 'platform-install: downgradeAction, PLAT-863 rule 2',
    },
    {
      key: 'reinstall',
      group: 'install',
      labelKey: 'platform.update.fact.reinstall.label',
      valueKey: 'platform.update.fact.reinstall.value',
      params: {
        verdict: word(reinstallAfterFullCleanup()),
        managed: t(
          managedInstallSkipsFirstRun(true)
            ? 'platform.update.word.managedMaySkip'
            : 'platform.update.word.firstRunAlways',
          undefined,
          { isolate: false },
        ),
      },
      rule: 'platform-install: reinstallAfterFullCleanup, PLAT-860, PLAT-864',
    },
    {
      key: 'cert',
      group: 'release',
      labelKey: 'platform.update.fact.cert.label',
      valueKey: certExpiryAlert(input.certDaysRemaining)
        ? 'platform.update.fact.cert.value.alerting'
        : 'platform.update.fact.cert.value.none',
      params: certExpiryAlert(input.certDaysRemaining)
        ? {
            days: days(lang, input.certDaysRemaining),
            thresholds:
              lang === 'ar'
                ? CERT_EXPIRY_ALERT_DAYS.map((d) => num(lang, d)).join(' و')
                : CERT_EXPIRY_ALERT_DAYS.join(', '),
            changes: t(
              renewalChangesIdentity()
                ? 'platform.update.word.changesIdentity'
                : 'platform.update.word.keepsIdentity',
              undefined,
              { isolate: false },
            ),
          }
        : {
            days: days(lang, input.certDaysRemaining),
            first: lang === 'ar' ? days(lang, CERT_EXPIRY_ALERT_DAYS[0] ?? 0) : String(CERT_EXPIRY_ALERT_DAYS[0] ?? 0),
          },
      rule: 'platform-release-edge: certExpiryAlert, PLAT-650',
    },
  ]
}

/**
 * The decisions that hold whatever the case is. These are about a release rather than about the
 * machine the page runs on, so they are stated as rules and not as an answer.
 */
export function standingUpdateRules(t: Translate, lang: UpdateLang = 'en'): UpdateFact[] {
  const word = (token: string) => (lang === 'ar' ? stateName(t, token) : token)
  const isoWord = (token: string) => (lang === 'ar' ? iso(lang, stateName(t, token)) : token)
  return [
    {
      key: 'slots',
      group: 'apply',
      labelKey: 'platform.update.fact.slots.label',
      valueKey: 'platform.update.fact.slots.value',
      params: { other: isoWord(otherSlot('a')), running: iso(lang, 'a') },
      rule: 'platform-updater: otherSlot, bootReconcile, PLAT-122',
    },
    {
      key: 'android-variant',
      group: 'apply',
      labelKey: 'platform.update.fact.androidVariant.label',
      valueKey:
        selectApkVariant('arm64-v8a', ['armeabi-v7a']).kind === 'named-failure'
          ? 'platform.update.fact.androidVariant.value.named'
          : 'platform.update.fact.androidVariant.value.installs',
      params: {},
      rule: 'platform-updater: selectApkVariant, PLAT-125 rule 2',
    },
    {
      key: 'notarization',
      group: 'release',
      labelKey: 'platform.update.fact.notarization.label',
      valueKey: 'platform.update.fact.notarization.value',
      params: {
        notarization: t(
          notarizationSkippable()
            ? 'platform.update.word.notarizationSkippable'
            : 'platform.update.word.notarizationNever',
          undefined,
          { isolate: false },
        ),
        metadata: t(
          metadataRejectionNeedsBuild()
            ? 'platform.update.word.metadataNeedsBuild'
            : 'platform.update.word.metadataFixed',
          undefined,
          { isolate: false },
        ),
      },
      rule: 'platform-release-edge: PLAT-651, PLAT-652',
    },
    {
      key: 'sideload',
      group: 'release',
      labelKey: 'platform.update.fact.sideloadBuild.label',
      valueKey: 'platform.update.fact.sideloadBuild.value',
      params: {
        signing: t(
          sideloadBuildUnsigned()
            ? 'platform.update.word.unsigned'
            : 'platform.update.word.signedLikeStore',
          undefined,
          { isolate: false },
        ),
        differences:
          lang === 'ar'
            ? sideloadDiffersFromStore().map(word).join('، ')
            : sideloadDiffersFromStore().join(', '),
      },
      rule: 'platform-release-edge: sideloadBuildUnsigned, PLAT-653',
    },
    {
      key: 'key-rotation',
      group: 'release',
      labelKey: 'platform.update.fact.keyRotation.label',
      valueKey: 'platform.update.fact.keyRotation.value',
      params: { verdict: word(rotationRehearsal()) },
      rule: 'platform-release-edge: rotationRehearsal, PLAT-654 rule 3',
    },
    {
      key: 'beta',
      group: 'release',
      labelKey: 'platform.update.fact.beta.label',
      valueKey: 'platform.update.fact.beta.value',
      params: {
        reports: t(
          betaReportsChannel()
            ? 'platform.update.word.reportsChannel'
            : 'platform.update.word.hidesChannel',
          undefined,
          { isolate: false },
        ),
        channel: word(enterpriseChannel()),
      },
      rule: 'platform-release-edge: betaReportsChannel, enterpriseChannel, PLAT-655, PLAT-656',
    },
    {
      key: 'notices',
      group: 'release',
      labelKey: 'platform.update.fact.notices.label',
      valueKey: 'platform.update.fact.notices.value',
      params: { source: word(noticesSource()) },
      rule: 'platform-release-edge: noticesSource, PLAT-657 rule 2',
    },
  ]
}

/** Every line, in one text block, for a support report the person copies themselves. */
export function updateSummary(input: UpdateCase, t: Translate, lang: UpdateLang = 'en'): string {
  const facts = [...updateFacts(input, t, lang), ...standingUpdateRules(t, lang)]
  return [
    t('platform.update.summaryTitle', undefined, { isolate: false }),
    ...facts.map(
      (fact) =>
        `${t(fact.labelKey, fact.params, { isolate: false })}: ${t(fact.valueKey, fact.params, {
          isolate: false,
        })} (${fact.rule})`,
    ),
  ].join('\n')
}
