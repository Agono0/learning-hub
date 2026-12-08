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
export interface FailureFact {
  key: string
  group: FailureGroup
  label: string
  value: string
  rule: string
}

/**
 * The three answers a reader meets before naming a device, resolved by whoever renders them.
 *
 * This file stays pure: it decides, and the panel that paints the answer supplies the words in the
 * reader's language. A caller without them gets the English sentences that used to be the only copy
 * here, which is what the tests below assert.
 */
export interface VersionSupportCopy {
  /** No platform has been chosen yet. */
  noPlatform: string
  /** A platform is chosen and its version is not. Takes the platform, and names it as it is read. */
  noVersion: (platform: FailurePlatform) => string
  /** A platform and a version are set, and the version was not reported. */
  unreported: string
}

/** The platforms the version question can be asked about. */
export type FailurePlatform = 'android' | 'ios' | 'macos' | 'windows' | 'browser'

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
  /**
   * The platform the version question is about, or null before the reader has chosen one. Null is
   * not a platform: the panel opens with the question unasked rather than answered for a device
   * nobody measured.
   */
  platform: FailurePlatform | null
  /** That platform's version: API level, OS major, or browser major; null when it is not set. */
  version: number | null
  /** The published end-of-support date, when there is one to name. */
  endsSoonDate: string | null
}

/**
 * A starting case: nothing has failed yet, and no platform or version is set. The panel used to
 * open on Android at its own floor, which the version rule can only answer with "supported" - a
 * claim about a device the reader never described.
 */
export function defaultFailureCase(today: string): FailureCase {
  return {
    bleDenialsThisSession: 1,
    iosBannerLastShownDay: null,
    today,
    crashesLastFiveMinutes: 0,
    launchCrashesLastMinute: 0,
    backgroundFailuresInARow: 0,
    platform: null,
    version: null,
    endsSoonDate: null,
  }
}

/**
 * The floor a version is measured against, per platform. Browsers are floors of two majors back.
 * Null when either side is missing: a floor for a platform nobody chose is not a floor.
 */
export function versionFloor(
  platform: FailurePlatform | null,
  version: number | null,
): number | null {
  if (platform === null || version === null || !Number.isFinite(version)) return null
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

const BLE_STEP_TEXT: Record<BleDenialStep, string> = {
  'rationale-and-reask': 'Ask again once, with the reason for the ask.',
  'settings-deep-link': 'Stop asking and link straight to Settings.',
  silent: 'Stay quiet for the rest of this session.',
}

/** The platform as a person names it, for a sentence that is not about a floor. */
const PLATFORM_NAME: Record<FailurePlatform, string> = {
  android: 'Android',
  ios: 'iOS',
  macos: 'macOS',
  windows: 'Windows',
  browser: 'this browser',
}

const PLATFORM_LABEL: Record<FailurePlatform, string> = {
  android: 'Android API level',
  ios: 'iOS major',
  macos: 'macOS major',
  windows: 'Windows build',
  browser: 'browser major',
}

/** The decisions that depend on the case in front of us. */
export function failureFacts(input: FailureCase, copy?: VersionSupportCopy): FailureFact[] {
  const platform = input.platform
  const floor = versionFloor(platform, input.version)
  const verdict =
    platform === null || floor === null || input.version === null
      ? null
      : versionSupport(input.version, floor, input.endsSoonDate ?? 'its published end date')
  // The three answers a reader meets before naming a device come from the caller's copy when it has
  // any: they were the last sentences here composed in code, so an Arabic reader met them in
  // English. The rest of the panel's copy follows in its own change.
  const support =
    platform === null
      ? (copy?.noPlatform ??
        'No platform set, so no support claim is made. Reading and export keep working.')
      : verdict === null
        ? (copy?.noVersion(platform) ??
          `No version set for ${PLATFORM_NAME[platform]}, so no support claim is made. Reading and export keep working.`)
        : verdict.kind === 'supported'
          ? `Supported. The floor is ${PLATFORM_LABEL[platform]} ${floor}.`
          : verdict.kind === 'warn-ends-soon'
            ? `One step behind: warned, with support ending ${verdict.endDate}. Reading and export keep working.`
            : verdict.kind === 'unknown'
              ? (copy?.unreported ??
                'No version reported, so no support claim is made. Reading and export keep working.')
              : `Below the floor of ${floor}: this is the final version for this platform, and reading and export still work.`
  const launchCrashes = input.launchCrashesLastMinute
  const crashLoop = crashLoopDetected(input.crashesLastFiveMinutes)
  const nativeAction = nativeCrashAction(launchCrashes)
  const safeMode = safeModeTriggered(launchCrashes)
  const bannerAllowed = iosBannerAllowed(input.iosBannerLastShownDay, input.today)

  return [
    {
      key: 'ble-denial',
      group: 'permission',
      label: `Bluetooth refused ${input.bleDenialsThisSession} time${input.bleDenialsThisSession === 1 ? '' : 's'} this session`,
      value: BLE_STEP_TEXT[bleDenialStep(input.bleDenialsThisSession)],
      rule: 'platform-errors: bleDenialStep, PLAT-150 rule 1',
    },
    {
      key: 'ios-banner',
      group: 'permission',
      label: bannerAllowed
        ? 'Local network refused today'
        : 'Local network banner already shown today',
      value: bannerAllowed
        ? 'One banner with a Settings link.'
        : `No second banner today: the limit is ${IOS_DENIAL_BANNER_MAX_PER_DAY} a day.`,
      rule: 'platform-errors: iosBannerAllowed, PLAT-151',
    },
    {
      key: 'pairing-fallback',
      group: 'permission',
      label: 'Typing a pairing code by hand',
      value: manualPairingAlwaysAvailable()
        ? 'Available in every error state; no failure removes it.'
        : 'Unavailable.',
      rule: 'platform-errors: manualPairingAlwaysAvailable, PLAT-150 rule 4',
    },
    {
      key: 'crash-upload',
      group: 'crash',
      label: 'A crash report',
      value: crashUploadsAutomatically()
        ? 'Uploaded automatically.'
        : `Stays on the device. Remote reporting would be ${remoteCrashOptIn()}, with a sample shown first.`,
      rule: 'platform-crash: crashUploadsAutomatically, PLAT-300 rules 1-2',
    },
    {
      key: 'crash-fields',
      group: 'crash',
      label: 'What a report would hold',
      value: CRASH_REPORT_FIELDS.join(', '),
      rule: 'platform-crash: CRASH_REPORT_FIELDS, PLAT-300 rule 3',
    },
    {
      key: 'crash-loop',
      group: 'crash',
      label: `${input.crashesLastFiveMinutes} crash${input.crashesLastFiveMinutes === 1 ? '' : 'es'} in five minutes`,
      value: crashLoop
        ? `Safe mode is offered: ${safeModeDisables().join(' and ')} stop.`
        : 'Runs normally; safe mode needs three crashes in five minutes.',
      rule: 'platform-crash: crashLoopDetected, PLAT-300 rule 4',
    },
    {
      key: 'launch-crashes',
      group: 'crash',
      label: `${launchCrashes} crash${launchCrashes === 1 ? '' : 'es'} within a minute of launch`,
      value: safeMode
        ? `Safe mode: ${safeModeDisabled().join(', ')} off, and ${safeModeEditingWorks() ? 'editing still works' : 'editing stops'}.`
        : nativeAction === 'relaunch-once'
          ? 'Relaunch once, keeping the lock state the session had.'
          : 'Stay closed and show the report instead of relaunching again.',
      rule: 'platform-crash: nativeCrashAction, platform-recovery: safeModeTriggered, PLAT-531',
    },
    {
      key: 'boundary',
      group: 'crash',
      label: 'One pane fails',
      value: `The app does not blank. The pane offers ${BOUNDARY_ACTIONS.join(' or ')} and keeps unsaved input.`,
      rule: 'platform-crash: BOUNDARY_ACTIONS, PLAT-301 rules 1-2',
    },
    {
      key: 'background-failures',
      group: 'crash',
      label: `${input.backgroundFailuresInARow} background failure${input.backgroundFailuresInARow === 1 ? '' : 's'} in a row`,
      value: backgroundFailureNotice(input.backgroundFailuresInARow)
        ? `One in-app notice, naming the cause: ${FAILURE_CAUSE_CLASSES.join(', ')}.`
        : 'No notice yet; it takes three in a row.',
      rule: 'platform-crash: backgroundFailureNotice, PLAT-303 rules 1-2',
    },
    {
      key: 'vault-write',
      group: 'recovery',
      label: 'A crash while writing',
      value: tornFilePossible()
        ? 'A half-written file is possible.'
        : `Writes are ${vaultWriteStrategy()}: the last good state survives, and a torn file is not possible.`,
      rule: 'platform-recovery: vaultWriteStrategy, PLAT-530 rules 1-2',
    },
    {
      key: 'recovery-buffer',
      group: 'recovery',
      label: 'Unsaved edits',
      value: `Kept ${recoveryBufferWritePoint() === 'every-change' ? 'from the first change' : 'only at close'}, so a crash does not lose them.`,
      rule: 'platform-recovery: recoveryBufferWritePoint, PLAT-536 rule 2',
    },
    {
      key: 'report-consent',
      group: 'recovery',
      label: 'Consent for crash reports',
      value: `${crashReportConsentRequired() ? 'Required' : 'Not required'}; ${reportContainsUsernames() ? 'reports name accounts' : 'no usernames go in a report'}; ${optOutPurgesQueuedReports() ? 'turning it off deletes what is queued' : 'queued reports stay'}.`,
      rule: 'platform-recovery: PLAT-533',
    },
    {
      key: 'diagnostics-bundle',
      group: 'recovery',
      label: 'The diagnostics bundle',
      value: `Capped at ${Math.round(DIAGNOSTICS_BUNDLE_MAX_BYTES / (1024 * 1024))} MB, oldest entries trimmed first, and it works in safe mode.`,
      rule: 'platform-recovery: DIAGNOSTICS_BUNDLE_MAX_BYTES, PLAT-537',
    },
    {
      key: 'version-support',
      group: 'version',
      label:
        platform === null
          ? 'Platform and version'
          : `${PLATFORM_LABEL[platform]} ${input.version ?? 'not set'}`,
      value: support,
      rule: 'platform-versions: versionSupport, PLAT-190 rules 3-4',
    },
    {
      key: 'end-of-support',
      group: 'version',
      label: 'End of support and existing data',
      value: endOfSupportBlocksData()
        ? 'Blocks reading and export.'
        : 'Never blocks reading or export; both keep working.',
      rule: 'platform-versions: endOfSupportBlocksData, PLAT-190 rule 4',
    },
  ]
}

/**
 * The decisions that hold whatever the case is. A page cannot see crash counters or a pending
 * update, so these lines state the rule rather than an answer about this session.
 */
export function standingFailureRules(): FailureFact[] {
  return [
    {
      key: 'capability-not-version',
      group: 'version',
      label: 'A feature is offered on capability',
      value: `${capabilityAvailable(true) ? 'Follows what the platform can do' : 'Follows a version check'}; a user-agent string decides nothing (${userAgentGatingAllowed() ? 'it may' : 'it may not'}).`,
      rule: 'platform-versions: capabilityAvailable, PLAT-190 rule 2',
    },
    {
      key: 'unsupported-browser',
      group: 'version',
      label: 'An unsupported browser',
      value: `${unsupportedBrowserOutcome()}; with JavaScript off, ${noJsOutcome()}.`,
      rule: 'platform-versions: PLAT-194 rules 3-4',
    },
    {
      key: 'unknown-linux',
      group: 'version',
      label: 'An unknown Linux distribution',
      value: `${unknownLinuxDistroOutcome()}: a warning in the log, not a refusal.`,
      rule: 'platform-versions: unknownLinuxDistroOutcome, PLAT-193 rule 3',
    },
    {
      key: 'web-tone',
      group: 'crash',
      label: 'A web or PWA failure',
      value: `${webErrorTone()}, never a red error screen; a failed worker update ${serviceWorkerUpdateFailure()}.`,
      rule: 'platform-errors: webErrorTone, PLAT-154 rules 3-4',
    },
    {
      key: 'ios-discovery',
      group: 'permission',
      label: 'Background discovery on iOS',
      value: iosBackgroundDiscoveryClaimed()
        ? 'Claimed in the interface.'
        : 'Never claimed, because the platform does not grant it.',
      rule: 'platform-errors: iosBackgroundDiscoveryClaimed, PLAT-151 rule 4',
    },
    {
      key: 'system-services',
      group: 'permission',
      label: 'System services and daemons',
      value: installsSystemDaemons()
        ? 'The app installs its own daemons.'
        : `None installed; on Linux without mDNS the app shows ${linuxMdnsMissingSurface()} instead.`,
      rule: 'platform-errors: installsSystemDaemons, PLAT-153 rules 2 and 4',
    },
  ]
}

/** Every line, in one text block, for a support report the person copies themselves. */
export function failureSummary(input: FailureCase, copy?: VersionSupportCopy): string {
  const facts = [...failureFacts(input, copy), ...standingFailureRules()]
  return [
    'What the platform layer decides when something fails',
    ...facts.map((fact) => `${fact.label}: ${fact.value} (${fact.rule})`),
  ].join('\n')
}
