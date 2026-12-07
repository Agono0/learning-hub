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

import { message, renderMessage, type Message } from '@learning-hub/core/i18n/message'

/** The translator's key function, as a screen hands it in. */
export type Translate = (key: string, params?: Record<string, string | number>) => string

/**
 * One line of the answer: what was decided, and which rule decided it.
 *
 * Label and value are catalog messages: the file knows the rule and the counters, the screen knows
 * the language. The tokens a rule names (`retry`, `write-temp-then-rename`) stay as the rule writes
 * them, in both languages, because the rule line under the answer repeats them.
 */
export interface FailureFact {
  key: string
  group: FailureGroup
  label: Message
  value: Message
  rule: string
}

/** The sentence a flag picks, so a new case is an entry rather than another branch. */
function either(flag: boolean, yes: string, no: string): Message {
  return message(flag ? yes : no)
}

/** A token the rule names, said as it is. */
function token(value: string): Message {
  return message('platform.failure.token.literal', { token: value })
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

const BLE_STEP_TEXT: Record<BleDenialStep, string> = {
  'rationale-and-reask': 'platform.failure.fact.bleDenial.rationale',
  'settings-deep-link': 'platform.failure.fact.bleDenial.settings',
  silent: 'platform.failure.fact.bleDenial.silent',
}

const PLATFORM_LABEL: Record<FailureCase['platform'], string> = {
  android: 'platform.failure.platform.android',
  ios: 'platform.failure.platform.ios',
  macos: 'platform.failure.platform.macos',
  windows: 'platform.failure.platform.windows',
  browser: 'platform.failure.platform.browser',
}

/** The decisions that depend on the case in front of us. */
export function failureFacts(input: FailureCase): FailureFact[] {
  const floor = versionFloor(input.platform, input.version)
  const verdict = versionSupport(
    input.version,
    floor,
    input.endsSoonDate ?? 'its published end date',
  )
  const support: Message =
    verdict.kind === 'supported'
      ? message('platform.failure.fact.versionSupport.supported', {
          platform: message(PLATFORM_LABEL[input.platform]),
          floor,
        })
      : verdict.kind === 'warn-ends-soon'
        ? message('platform.failure.fact.versionSupport.warn', { date: verdict.endDate })
        : message('platform.failure.fact.versionSupport.below', { floor })
  const launchCrashes = input.launchCrashesLastMinute
  const crashLoop = crashLoopDetected(input.crashesLastFiveMinutes)
  const nativeAction = nativeCrashAction(launchCrashes)
  const safeMode = safeModeTriggered(launchCrashes)
  const bannerAllowed = iosBannerAllowed(input.iosBannerLastShownDay, input.today)
  const [stopFirst, stopSecond] = safeModeDisables()
  const [boundaryFirst, boundarySecond] = BOUNDARY_ACTIONS

  return [
    {
      key: 'ble-denial',
      group: 'permission',
      label: message('platform.failure.fact.bleDenial.label', {
        count: input.bleDenialsThisSession,
      }),
      value: message(BLE_STEP_TEXT[bleDenialStep(input.bleDenialsThisSession)]),
      rule: 'platform-errors: bleDenialStep, PLAT-150 rule 1',
    },
    {
      key: 'ios-banner',
      group: 'permission',
      label: message(
        bannerAllowed
          ? 'platform.failure.fact.iosBanner.label.allowed'
          : 'platform.failure.fact.iosBanner.label.shown',
      ),
      value: bannerAllowed
        ? message('platform.failure.fact.iosBanner.value.allowed')
        : message('platform.failure.fact.iosBanner.value.shown', {
            max: IOS_DENIAL_BANNER_MAX_PER_DAY,
          }),
      rule: 'platform-errors: iosBannerAllowed, PLAT-151',
    },
    {
      key: 'pairing-fallback',
      group: 'permission',
      label: message('platform.failure.fact.pairing.label'),
      value: message(
        manualPairingAlwaysAvailable()
          ? 'platform.failure.fact.pairing.value.available'
          : 'platform.failure.fact.pairing.value.unavailable',
      ),
      rule: 'platform-errors: manualPairingAlwaysAvailable, PLAT-150 rule 4',
    },
    {
      key: 'crash-upload',
      group: 'crash',
      label: message('platform.failure.fact.crashUpload.label'),
      value: crashUploadsAutomatically()
        ? message('platform.failure.fact.crashUpload.value.automatic')
        : message('platform.failure.fact.crashUpload.value.deviceOnly', {
            optIn: remoteCrashOptIn(),
          }),
      rule: 'platform-crash: crashUploadsAutomatically, PLAT-300 rules 1-2',
    },
    {
      key: 'crash-fields',
      group: 'crash',
      label: message('platform.failure.fact.crashFields.label'),
      value: message('platform.failure.fact.crashFields.value', {
        fields: CRASH_REPORT_FIELDS.map(token),
      }),
      rule: 'platform-crash: CRASH_REPORT_FIELDS, PLAT-300 rule 3',
    },
    {
      key: 'crash-loop',
      group: 'crash',
      label: message('platform.failure.fact.crashLoop.label', {
        count: input.crashesLastFiveMinutes,
      }),
      value: crashLoop
        ? message('platform.failure.fact.crashLoop.value.safeMode', {
            first: stopFirst,
            second: stopSecond,
          })
        : message('platform.failure.fact.crashLoop.value.normal'),
      rule: 'platform-crash: crashLoopDetected, PLAT-300 rule 4',
    },
    {
      key: 'launch-crashes',
      group: 'crash',
      label: message('platform.failure.fact.launchCrashes.label', { count: launchCrashes }),
      value: safeMode
        ? message('platform.failure.fact.launchCrashes.value.safeMode', {
            off: safeModeDisabled().map(token),
            editing: either(
              safeModeEditingWorks(),
              'platform.failure.frag.editingWorks',
              'platform.failure.frag.editingStops',
            ),
          })
        : nativeAction === 'relaunch-once'
          ? message('platform.failure.fact.launchCrashes.value.relaunch')
          : message('platform.failure.fact.launchCrashes.value.stayClosed'),
      rule: 'platform-crash: nativeCrashAction, platform-recovery: safeModeTriggered, PLAT-531',
    },
    {
      key: 'boundary',
      group: 'crash',
      label: message('platform.failure.fact.boundary.label'),
      value: message('platform.failure.fact.boundary.value', {
        first: boundaryFirst,
        second: boundarySecond,
      }),
      rule: 'platform-crash: BOUNDARY_ACTIONS, PLAT-301 rules 1-2',
    },
    {
      key: 'background-failures',
      group: 'crash',
      label: message('platform.failure.fact.backgroundFailures.label', {
        count: input.backgroundFailuresInARow,
      }),
      value: backgroundFailureNotice(input.backgroundFailuresInARow)
        ? message('platform.failure.fact.backgroundFailures.value.notice', {
            causes: FAILURE_CAUSE_CLASSES.map(token),
          })
        : message('platform.failure.fact.backgroundFailures.value.none'),
      rule: 'platform-crash: backgroundFailureNotice, PLAT-303 rules 1-2',
    },
    {
      key: 'vault-write',
      group: 'recovery',
      label: message('platform.failure.fact.vaultWrite.label'),
      value: tornFilePossible()
        ? message('platform.failure.fact.vaultWrite.value.torn')
        : message('platform.failure.fact.vaultWrite.value.atomic', {
            strategy: vaultWriteStrategy(),
          }),
      rule: 'platform-recovery: vaultWriteStrategy, PLAT-530 rules 1-2',
    },
    {
      key: 'recovery-buffer',
      group: 'recovery',
      label: message('platform.failure.fact.recoveryBuffer.label'),
      value: message('platform.failure.fact.recoveryBuffer.value', {
        point: either(
          recoveryBufferWritePoint() === 'every-change',
          'platform.failure.frag.fromFirstChange',
          'platform.failure.frag.onlyAtClose',
        ),
      }),
      rule: 'platform-recovery: recoveryBufferWritePoint, PLAT-536 rule 2',
    },
    {
      key: 'report-consent',
      group: 'recovery',
      label: message('platform.failure.fact.reportConsent.label'),
      value: message('platform.failure.fact.reportConsent.value', {
        consent: either(
          crashReportConsentRequired(),
          'platform.failure.frag.consentRequired',
          'platform.failure.frag.consentNotRequired',
        ),
        usernames: either(
          reportContainsUsernames(),
          'platform.failure.frag.usernamesInReport',
          'platform.failure.frag.noUsernames',
        ),
        optOut: either(
          optOutPurgesQueuedReports(),
          'platform.failure.frag.purgesQueued',
          'platform.failure.frag.keepsQueued',
        ),
      }),
      rule: 'platform-recovery: PLAT-533',
    },
    {
      key: 'diagnostics-bundle',
      group: 'recovery',
      label: message('platform.failure.fact.diagnostics.label'),
      value: message('platform.failure.fact.diagnostics.value', {
        mb: Math.round(DIAGNOSTICS_BUNDLE_MAX_BYTES / (1024 * 1024)),
      }),
      rule: 'platform-recovery: DIAGNOSTICS_BUNDLE_MAX_BYTES, PLAT-537',
    },
    {
      key: 'version-support',
      group: 'version',
      label: message('platform.failure.fact.versionSupport.label', {
        platform: message(PLATFORM_LABEL[input.platform]),
        version: input.version,
      }),
      value: support,
      rule: 'platform-versions: versionSupport, PLAT-190 rules 3-4',
    },
    {
      key: 'end-of-support',
      group: 'version',
      label: message('platform.failure.fact.endOfSupport.label'),
      value: message(
        endOfSupportBlocksData()
          ? 'platform.failure.fact.endOfSupport.value.blocks'
          : 'platform.failure.fact.endOfSupport.value.keeps',
      ),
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
      label: message('platform.failure.rule.capability.label'),
      value: message('platform.failure.rule.capability.value', {
        follows: either(
          capabilityAvailable(true),
          'platform.failure.frag.followsCapability',
          'platform.failure.frag.followsVersion',
        ),
        agent: either(
          userAgentGatingAllowed(),
          'platform.failure.frag.agentMay',
          'platform.failure.frag.agentMayNot',
        ),
      }),
      rule: 'platform-versions: capabilityAvailable, PLAT-190 rule 2',
    },
    {
      key: 'unsupported-browser',
      group: 'version',
      label: message('platform.failure.rule.unsupportedBrowser.label'),
      value: message('platform.failure.rule.unsupportedBrowser.value', {
        browser: unsupportedBrowserOutcome(),
        noJs: noJsOutcome(),
      }),
      rule: 'platform-versions: PLAT-194 rules 3-4',
    },
    {
      key: 'unknown-linux',
      group: 'version',
      label: message('platform.failure.rule.unknownLinux.label'),
      value: message('platform.failure.rule.unknownLinux.value', {
        outcome: unknownLinuxDistroOutcome(),
      }),
      rule: 'platform-versions: unknownLinuxDistroOutcome, PLAT-193 rule 3',
    },
    {
      key: 'web-tone',
      group: 'crash',
      label: message('platform.failure.rule.webTone.label'),
      value: message('platform.failure.rule.webTone.value', {
        tone: webErrorTone(),
        update: serviceWorkerUpdateFailure(),
      }),
      rule: 'platform-errors: webErrorTone, PLAT-154 rules 3-4',
    },
    {
      key: 'ios-discovery',
      group: 'permission',
      label: message('platform.failure.rule.iosDiscovery.label'),
      value: message(
        iosBackgroundDiscoveryClaimed()
          ? 'platform.failure.rule.iosDiscovery.value.claimed'
          : 'platform.failure.rule.iosDiscovery.value.never',
      ),
      rule: 'platform-errors: iosBackgroundDiscoveryClaimed, PLAT-151 rule 4',
    },
    {
      key: 'system-services',
      group: 'permission',
      label: message('platform.failure.rule.systemServices.label'),
      value: installsSystemDaemons()
        ? message('platform.failure.rule.systemServices.value.daemons')
        : message('platform.failure.rule.systemServices.value.none', {
            surface: linuxMdnsMissingSurface(),
          }),
      rule: 'platform-errors: installsSystemDaemons, PLAT-153 rules 2 and 4',
    },
  ]
}

/**
 * Every line, in one text block, for a support report the person copies themselves.
 *
 * Copied for a support report, so it is written in the reader's language: the caller hands in its
 * translator rather than receiving English it cannot re-language.
 */
export function failureSummary(input: FailureCase, t: Translate): string {
  const facts = [...failureFacts(input), ...standingFailureRules()]
  return [
    t('platform.failure.summary.title'),
    ...facts.map((fact) =>
      t('platform.failure.summary.line', {
        label: renderMessage(fact.label, t),
        value: renderMessage(fact.value, t),
        rule: fact.rule,
      }),
    ),
  ].join('\n')
}
