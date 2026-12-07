/**
 * @file platform-failure-facts.ts
 * @description What the platform layer decides when something fails (spec 25, T4).
 *
 * Pure: the panel hands in a case, and this file answers with the rule the platform modules already
 * own - `platform-errors` for permission and transport failures, `platform-crash` for the crash and
 * diagnostics path, `platform-recovery` for what survives a crash, `platform-versions` for a
 * platform too old for the current build. Nothing here reads the device, and nothing is stored or
 * sent; the panel collects the few numbers and states them in.
 */
import {
  IOS_DENIAL_BANNER_MAX_PER_DAY,
  bleDenialStep,
  installsSystemDaemons,
  iosBackgroundDiscoveryClaimed,
  iosBannerAllowed,
  linuxMdnsMissingSurface,
  manualPairingAlwaysAvailable,
  serviceWorkerUpdateFailure,
  webErrorTone,
  type BleDenialStep,
} from '@learning-hub/core/platform-errors'
import {
  BOUNDARY_ACTIONS,
  CRASH_REPORT_FIELDS,
  FAILURE_CAUSE_CLASSES,
  backgroundFailureNotice,
  crashLoopDetected,
  crashUploadsAutomatically,
  nativeCrashAction,
  remoteCrashOptIn,
  safeModeDisables,
} from '@learning-hub/core/platform-crash'
import {
  DIAGNOSTICS_BUNDLE_MAX_BYTES,
  crashReportConsentRequired,
  optOutPurgesQueuedReports,
  recoveryBufferWritePoint,
  reportContainsUsernames,
  safeModeDisabled,
  safeModeEditingWorks,
  safeModeTriggered,
  tornFilePossible,
  vaultWriteStrategy,
} from '@learning-hub/core/platform-recovery'
import {
  VERSION_FLOORS,
  capabilityAvailable,
  endOfSupportBlocksData,
  noJsOutcome,
  unknownLinuxDistroOutcome,
  unsupportedBrowserOutcome,
  userAgentGatingAllowed,
  versionSupport,
} from '@learning-hub/core/platform-versions'

/** Which question a line answers, so the panel can head it. */
export type FailureGroup = 'permission' | 'crash' | 'recovery' | 'version'

/** One line of the answer: what was decided, and which rule decided it. */
/** One line of the answer, as catalog keys and parameters: no English is composed here. */
export interface FailureFactPart {
  /** Stable id for the row, and the suffix of its label and value keys. */
  key: string
  /** Which section of the panel the line belongs to. */
  group: FailureGroup
  /** Catalog key suffix under `platform.failure.` for the label. */
  labelKey: string
  /** Catalog key suffix under `platform.failure.` for the value. */
  valueKey: string
  /** Values the sentence interpolates; a value that names another key is translated first. */
  params: Record<string, string | number>
  /** The rule that decided the answer: an id, not copy, so it is never translated. */
  rule: string
}

/** The case the panel asks about. Every field is something a person can set. */
export interface FailureCase {
  /** How many times Bluetooth permission has been refused in this session. */
  bleDenialsThisSession: number
  /** The day the iOS local-network banner last showed, or null if it never has. */
  iosBannerLastShownDay: string | null
  /** Today, as `YYYY-MM-DD`. */
  today: string
  /** Crashes in the last five minutes. */
  crashesLastFiveMinutes: number
  /** Crashes within a minute of launch. */
  launchCrashesLastMinute: number
  /** Background sync failures in a row. */
  backgroundFailuresInARow: number
  /** The platform the version question is about. */
  platform: 'android' | 'ios' | 'macos' | 'windows' | 'browser'
  /** That platform's version: API level, OS major, or browser major. */
  version: number
  /** The published end-of-support date, when there is one to name. */
  endsSoonDate: string | null
}

/** A starting case: nothing has failed yet, on the platform the browser reports. */
export function defaultFailureCase(today: string): FailureCase {
  return {
    bleDenialsThisSession: 1,
    iosBannerLastShownDay: null,
    today,
    crashesLastFiveMinutes: 0,
    launchCrashesLastMinute: 0,
    backgroundFailuresInARow: 0,
    platform: 'android',
    version: VERSION_FLOORS.androidApi,
    endsSoonDate: null,
  }
}

/** The floor a version is measured against, per platform. Browsers are floors of two majors back. */
export function versionFloor(platform: FailureCase['platform'], version: number): number {
  switch (platform) {
    case 'android':
      return VERSION_FLOORS.androidApi
    case 'ios':
      return VERSION_FLOORS.iosMajor
    case 'macos':
      return VERSION_FLOORS.macosMajor
    case 'windows':
      return VERSION_FLOORS.windowsBuild
    case 'browser':
      return Math.max(0, version - VERSION_FLOORS.browserMajorsBack)
  }
}

/** The step a Bluetooth refusal has reached, as the catalog key that words it. */
const BLE_STEP_KEY: Record<BleDenialStep, string> = {
  'rationale-and-reask': 'word.ble.rationaleAndReask',
  'settings-deep-link': 'word.ble.settingsDeepLink',
  silent: 'word.ble.silent',
}

/** The platform names the version question is stated in: catalog keys, not English. */
const PLATFORM_KEY: Record<FailureCase['platform'], string> = {
  android: 'word.platform.android',
  ios: 'word.platform.ios',
  macos: 'word.platform.macos',
  windows: 'word.platform.windows',
  browser: 'word.platform.browser',
}

/**
 * The decisions that depend on the case in front of us, as keys the catalog owns.
 *
 * `failureFacts` used to compose these sentences in English and the panel painted them, so an
 * Arabic reader got an English page. The sentences live in the `l8d-platform` lane in both
 * languages now, and this file only decides which key answers the case and which words the
 * sentence is built from. Labels that carry a count are ICU plurals, because English and Arabic
 * disagree about how many forms a count has and the sentence has to be right in both.
 */
export function failureFactParts(input: FailureCase): FailureFactPart[] {
  const floor = versionFloor(input.platform, input.version)
  const verdict = versionSupport(
    input.version,
    floor,
    input.endsSoonDate ?? 'its published end date',
  )
  const supportKey =
    verdict.kind === 'supported'
      ? 'fact.versionSupport.value.supported'
      : verdict.kind === 'warn-ends-soon'
        ? 'fact.versionSupport.value.warn'
        : 'fact.versionSupport.value.below'
  const launchCrashes = input.launchCrashesLastMinute
  const crashLoop = crashLoopDetected(input.crashesLastFiveMinutes)
  const nativeAction = nativeCrashAction(launchCrashes)
  const safeMode = safeModeTriggered(launchCrashes)
  const bannerAllowed = iosBannerAllowed(input.iosBannerLastShownDay, input.today)

  return [
    {
      key: 'ble-denial',
      group: 'permission',
      labelKey: 'fact.bleDenial.label',
      valueKey: 'fact.bleDenial.value',
      params: {
        count: input.bleDenialsThisSession,
        step: BLE_STEP_KEY[bleDenialStep(input.bleDenialsThisSession)],
      },
      rule: 'platform-errors: bleDenialStep, PLAT-150 rule 1',
    },
    {
      key: 'ios-banner',
      group: 'permission',
      labelKey: bannerAllowed ? 'fact.iosBanner.label.allowed' : 'fact.iosBanner.label.shown',
      valueKey: bannerAllowed ? 'fact.iosBanner.value.allowed' : 'fact.iosBanner.value.shown',
      params: { max: IOS_DENIAL_BANNER_MAX_PER_DAY },
      rule: 'platform-errors: iosBannerAllowed, PLAT-151',
    },
    {
      key: 'pairing-fallback',
      group: 'permission',
      labelKey: 'fact.pairingFallback.label',
      valueKey: manualPairingAlwaysAvailable()
        ? 'fact.pairingFallback.value.available'
        : 'fact.pairingFallback.value.unavailable',
      params: {},
      rule: 'platform-errors: manualPairingAlwaysAvailable, PLAT-150 rule 4',
    },
    {
      key: 'crash-upload',
      group: 'crash',
      labelKey: 'fact.crashUpload.label',
      valueKey: crashUploadsAutomatically()
        ? 'fact.crashUpload.value.automatic'
        : 'fact.crashUpload.value.local',
      params: { policy: remoteCrashOptIn() },
      rule: 'platform-crash: crashUploadsAutomatically, PLAT-300 rules 1-2',
    },
    {
      key: 'crash-fields',
      group: 'crash',
      labelKey: 'fact.crashFields.label',
      valueKey: 'fact.crashFields.value',
      params: { fields: CRASH_REPORT_FIELDS.join(', ') },
      rule: 'platform-crash: CRASH_REPORT_FIELDS, PLAT-300 rule 3',
    },
    {
      key: 'crash-loop',
      group: 'crash',
      labelKey: 'fact.crashLoop.label',
      valueKey: crashLoop ? 'fact.crashLoop.value.safe' : 'fact.crashLoop.value.normal',
      params: {
        count: input.crashesLastFiveMinutes,
        disabled: safeModeDisables().join(', '),
      },
      rule: 'platform-crash: crashLoopDetected, PLAT-300 rule 4',
    },
    {
      key: 'launch-crashes',
      group: 'crash',
      labelKey: 'fact.launchCrashes.label',
      valueKey: safeMode
        ? 'fact.launchCrashes.value.safe'
        : nativeAction === 'relaunch-once'
          ? 'fact.launchCrashes.value.relaunch'
          : 'fact.launchCrashes.value.stayClosed',
      params: {
        count: launchCrashes,
        off: safeModeDisabled().join(', '),
        editing: safeModeEditingWorks() ? 'word.editingWorks' : 'word.editingStops',
      },
      rule: 'platform-crash: nativeCrashAction, platform-recovery: safeModeTriggered, PLAT-531',
    },
    {
      key: 'boundary',
      group: 'crash',
      labelKey: 'fact.boundary.label',
      valueKey: 'fact.boundary.value',
      params: { actions: BOUNDARY_ACTIONS.join(', ') },
      rule: 'platform-crash: BOUNDARY_ACTIONS, PLAT-301 rules 1-2',
    },
    {
      key: 'background-failures',
      group: 'crash',
      labelKey: 'fact.backgroundFailures.label',
      valueKey: backgroundFailureNotice(input.backgroundFailuresInARow)
        ? 'fact.backgroundFailures.value.notice'
        : 'fact.backgroundFailures.value.none',
      params: {
        count: input.backgroundFailuresInARow,
        causes: FAILURE_CAUSE_CLASSES.join(', '),
      },
      rule: 'platform-crash: backgroundFailureNotice, PLAT-303 rules 1-2',
    },
    {
      key: 'vault-write',
      group: 'recovery',
      labelKey: 'fact.vaultWrite.label',
      valueKey: tornFilePossible()
        ? 'fact.vaultWrite.value.torn'
        : 'fact.vaultWrite.value.safe',
      params: { strategy: vaultWriteStrategy() },
      rule: 'platform-recovery: vaultWriteStrategy, PLAT-530 rules 1-2',
    },
    {
      key: 'recovery-buffer',
      group: 'recovery',
      labelKey: 'fact.recoveryBuffer.label',
      valueKey: 'fact.recoveryBuffer.value',
      params: {
        when:
          recoveryBufferWritePoint() === 'every-change'
            ? 'word.fromFirstChange'
            : 'word.onlyAtClose',
      },
      rule: 'platform-recovery: recoveryBufferWritePoint, PLAT-536 rule 2',
    },
    {
      key: 'report-consent',
      group: 'recovery',
      labelKey: 'fact.reportConsent.label',
      valueKey: 'fact.reportConsent.value',
      params: {
        required: crashReportConsentRequired() ? 'word.required' : 'word.notRequired',
        usernames: reportContainsUsernames()
          ? 'word.reportsNameAccounts'
          : 'word.noUsernames',
        purge: optOutPurgesQueuedReports()
          ? 'word.turningOffDeletes'
          : 'word.queuedStay',
      },
      rule: 'platform-recovery: PLAT-533',
    },
    {
      key: 'diagnostics-bundle',
      group: 'recovery',
      labelKey: 'fact.diagnosticsBundle.label',
      valueKey: 'fact.diagnosticsBundle.value',
      params: { mb: Math.round(DIAGNOSTICS_BUNDLE_MAX_BYTES / (1024 * 1024)) },
      rule: 'platform-recovery: DIAGNOSTICS_BUNDLE_MAX_BYTES, PLAT-537',
    },
    {
      key: 'version-support',
      group: 'version',
      labelKey: 'fact.versionSupport.label',
      valueKey: supportKey,
      params: {
        platform: PLATFORM_KEY[input.platform],
        version: input.version,
        floor,
        endDate: verdict.kind === 'warn-ends-soon' ? verdict.endDate : '',
      },
      rule: 'platform-versions: versionSupport, PLAT-190 rules 3-4',
    },
    {
      key: 'end-of-support',
      group: 'version',
      labelKey: 'fact.endOfSupport.label',
      valueKey: endOfSupportBlocksData()
        ? 'fact.endOfSupport.value.blocks'
        : 'fact.endOfSupport.value.never',
      params: {},
      rule: 'platform-versions: endOfSupportBlocksData, PLAT-190 rule 4',
    },
  ]
}

/**
 * The decisions that hold whatever the case is. A page cannot see crash counters or a pending
 * update, so these lines state the rule rather than an answer about this session.
 */
export function standingFailureRuleParts(): FailureFactPart[] {
  return [
    {
      key: 'capability-not-version',
      group: 'version',
      labelKey: 'standing.capabilityNotVersion.label',
      valueKey: 'standing.capabilityNotVersion.value',
      params: {
        follows: capabilityAvailable(true)
          ? 'word.followsCapability'
          : 'word.followsVersion',
        gating: userAgentGatingAllowed() ? 'word.may' : 'word.mayNot',
      },
      rule: 'platform-versions: capabilityAvailable, PLAT-190 rule 2',
    },
    {
      key: 'unsupported-browser',
      group: 'version',
      labelKey: 'standing.unsupportedBrowser.label',
      valueKey: 'standing.unsupportedBrowser.value',
      params: { outcome: unsupportedBrowserOutcome(), noJs: noJsOutcome() },
      rule: 'platform-versions: PLAT-194 rules 3-4',
    },
    {
      key: 'unknown-linux',
      group: 'version',
      labelKey: 'standing.unknownLinux.label',
      valueKey: 'standing.unknownLinux.value',
      params: { outcome: unknownLinuxDistroOutcome() },
      rule: 'platform-versions: unknownLinuxDistroOutcome, PLAT-193 rule 3',
    },
    {
      key: 'web-tone',
      group: 'crash',
      labelKey: 'standing.webTone.label',
      valueKey: 'standing.webTone.value',
      params: { tone: webErrorTone(), swUpdate: serviceWorkerUpdateFailure() },
      rule: 'platform-errors: webErrorTone, PLAT-154 rules 3-4',
    },
    {
      key: 'ios-discovery',
      group: 'permission',
      labelKey: 'standing.iosDiscovery.label',
      valueKey: iosBackgroundDiscoveryClaimed()
        ? 'standing.iosDiscovery.value.claimed'
        : 'standing.iosDiscovery.value.never',
      params: {},
      rule: 'platform-errors: iosBackgroundDiscoveryClaimed, PLAT-151 rule 4',
    },
    {
      key: 'system-services',
      group: 'permission',
      labelKey: 'standing.systemServices.label',
      valueKey: installsSystemDaemons()
        ? 'standing.systemServices.value.installs'
        : 'standing.systemServices.value.none',
      params: { surface: linuxMdnsMissingSurface() },
      rule: 'platform-errors: installsSystemDaemons, PLAT-153 rules 2 and 4',
    },
  ]
}
