/**
 * @file platform-refusal-facts.ts
 * @description What this install refuses, and what still works (spec 25, T4).
 *
 * Pure: the panel hands in a case, and this file answers with the rules `platform-policy`,
 * `platform-lockdown`, `platform-auth` and `platform-signing` already own. All four are rules that
 * say no to something, and the question behind each is the same: what is refused, why, and what
 * still works. Nothing here reads the machine, and nothing is stored or sent.
 */
import {
  POLICY_CONTROLLED_FEATURES,
  POLICY_SCHEMA,
  buildInstallAllowed,
  decideSyncPolicy,
  effectiveUpdateChannel,
  existingDataReadable,
  featureCodePathAllowed,
  managedSettingsLine,
  organizationEndpointAllowed,
  parsePolicyPayload,
  policyApplyTiming,
  policyEventFields,
  policyEffectPoint,
  readManagedUpdatePolicy,
  resolveBooleanConflict,
  unenrollSetting,
  updateCheckAllowed,
} from '@learning-hub/core/platform-policy'
import {
  CORE_FLOWS,
  FEATURE_REQUIREMENTS,
  HARDENED_FEATURES,
  HARDENED_MODES,
  coreFlowNeedsJit,
  degradationFailureMode,
  degradationLosesData,
  degradationSeverity,
  detectHardenedMode,
  discoveryPromptRequired,
  featureState,
  needsRevalidation,
  releaseChecklist,
  requiresExplanation,
  type HardenedMode,
} from '@learning-hub/core/platform-lockdown'
import {
  BIOMETRIC_REAUTH_DAYS,
  CLOCK_SKEW_NOTICE_MS,
  REFRESH_BACKOFF_MS,
  SIGNIN_SURFACE,
  authOutageLocalSyncAffected,
  biometricDataCached,
  biometricReplacesSignIn,
  biometricSetChangeInvalidates,
  biometricUnlockAllowed,
  concurrentRefreshCollapses,
  expiryFirstResponse,
  multiAccountSupported,
  passkeyFallback,
  reauthLosesWork,
  refreshFailedMode,
  refreshFailureAction,
  sessionTokenStorage,
  signInCancelShowsError,
  signInDuringSignOut,
  signOutIdempotent,
  signOutWaitsForWrites,
  skewCausesSignOut,
  webviewHostsSignIn,
} from '@learning-hub/core/platform-auth'
import {
  LINUX_V1_FORMATS,
  checksumsPublished,
  debugKeystoreShipped,
  directApkSigningKey,
  entitlementJustified,
  iosAdHocChannel,
  postInstallNeedsExtraRoot,
  supportedPathGatekeeperWarning,
  unstapledBuildReleasable,
  unsignedBuildReachesUsers,
  versionCodeValid,
  windowsStoreInScope,
} from '@learning-hub/core/platform-signing'

/** Which question a line answers, so the panel can head it. */
export type RefusalGroup = 'policy' | 'lockdown' | 'signin' | 'signing'

import { message, renderMessage, type Message } from '@learning-hub/core/i18n/message'

/** The translator's key function, as a screen hands it in. */
export type Translate = (key: string, params?: Record<string, string | number>) => string

/**
 * One line of the answer: what was decided, and which rule decided it.
 *
 * Label and value are catalog messages: the file knows the rule and the flags, the screen knows the
 * language. A token the rule names (`export.disabled`, `plugins`) stays as the rule writes it, in
 * both languages, because the rule line under the answer repeats it.
 */
export interface RefusalFact {
  key: string
  group: RefusalGroup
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
  return message('platform.refusal.token.literal', { token: value })
}

/** The case the panel asks about. Every field is something a person can set. */
export interface RefusalCase {
  /** A pushed policy payload, as JSON. */
  payloadJson: string
  /** Whether the network is managed. */
  managedNetwork: boolean
  /** Whether the connection is metered. */
  metered: boolean
  /** What the cloud says about the export switch. */
  cloudSwitch: 'unset' | 'on' | 'off'
  /** What the device says about the export switch. */
  deviceSwitch: 'unset' | 'on' | 'off'
  /** The channel the person chose. */
  userChannel: 'stable' | 'beta'
  /** Whether iOS Lockdown Mode is on. */
  iosLockdown: boolean
  /** Whether Android Advanced Protection Mode is on. */
  androidAdvancedProtection: boolean
  /** Days since the last successful biometric unlock. */
  daysSinceBiometric: number
  /** Whether the refresh failed with a definitive invalid grant. */
  definitiveInvalidGrant: boolean
  /** Which platform is signing in. */
  authPlatform: 'ios' | 'android' | 'desktop' | 'web'
  /** The version code a release would use. */
  versionCodeCandidate: number
  /** The highest version code already published. */
  previousMaxVersionCode: number
  /** The justification written next to an entitlement. */
  entitlementComment: string
}

/** A starting case: a payload that disables export, an unmanaged metered link, nothing hardened. */
export function defaultRefusalCase(): RefusalCase {
  return {
    payloadJson:
      '{\n  "export.disabled": true,\n  "local-sync.disabled": false,\n  "unknown.key": 1\n}',
    managedNetwork: false,
    metered: true,
    cloudSwitch: 'on',
    deviceSwitch: 'off',
    userChannel: 'beta',
    iosLockdown: false,
    androidAdvancedProtection: false,
    daysSinceBiometric: 2,
    definitiveInvalidGrant: false,
    authPlatform: 'web',
    versionCodeCandidate: 42,
    previousMaxVersionCode: 41,
    entitlementComment: 'Needed for the local-network sync the spec requires.',
  }
}

/** The payload, parsed by the policy schema; invalid JSON applies nothing. */
export function parsePayload(input: string): {
  values: Record<string, boolean | string>
  rejected: string[]
  invalidJson: boolean
} {
  let raw: unknown
  try {
    raw = JSON.parse(input)
  } catch {
    return { values: {}, rejected: [], invalidJson: true }
  }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { values: {}, rejected: [], invalidJson: true }
  }
  const parsed = parsePolicyPayload(raw as Record<string, unknown>)
  return { values: parsed.values, rejected: parsed.rejected, invalidJson: false }
}

function switchValue(state: RefusalCase['cloudSwitch']): boolean | undefined {
  if (state === 'unset') return undefined
  return state === 'on'
}

/** The features a payload switches off. */
export function disabledFeatures(values: Record<string, boolean | string>): string[] {
  return POLICY_CONTROLLED_FEATURES.filter((feature) => values[`${feature}.disabled`] === true)
}

/** The decisions that depend on the case in front of us. */
export function refusalFacts(input: RefusalCase): RefusalFact[] {
  const payload = parsePayload(input.payloadJson)
  const disabled = disabledFeatures(payload.values)
  const conflict = resolveBooleanConflict(
    switchValue(input.cloudSwitch),
    switchValue(input.deviceSwitch),
  )
  const sync = decideSyncPolicy(payload.values, {
    managed: input.managedNetwork,
    metered: input.metered,
  })
  const updatePolicy = readManagedUpdatePolicy(payload.values)
  const channel = effectiveUpdateChannel(input.userChannel, updatePolicy)
  const mode: HardenedMode = detectHardenedMode({
    iosLockdownMode: input.iosLockdown,
    androidAdvancedProtection: input.androidAdvancedProtection,
  })
  const states = HARDENED_FEATURES.map((feature) => ({
    feature,
    state: featureState(feature, mode),
  }))
  const coreStates = CORE_FLOWS.map((flow) => ({ flow, state: featureState(flow, mode) }))
  const degraded = states.filter((entry) => entry.state !== 'available')

  const switchWord = (state: 'unset' | 'on' | 'off'): Message =>
    message(
      state === 'unset'
        ? 'platform.refusal.frag.unset'
        : state === 'on'
          ? 'platform.refusal.frag.on'
          : 'platform.refusal.frag.off',
    )

  return [
    {
      key: 'payload',
      group: 'policy',
      label: message('platform.refusal.fact.payload.label'),
      value: payload.invalidJson
        ? message('platform.refusal.fact.payload.value.invalid')
        : message('platform.refusal.fact.payload.value.accepted', {
            accepted: Object.keys(payload.values).length,
            rejected: payload.rejected.length,
            schema: Object.keys(POLICY_SCHEMA).length,
          }),
      rule: 'platform-policy: parsePolicyPayload, PLAT-618',
    },
    ...POLICY_CONTROLLED_FEATURES.map((feature) => ({
      key: `feature-${feature}`,
      group: 'policy' as const,
      label: token(feature),
      value: featureCodePathAllowed(feature, disabled)
        ? message('platform.refusal.fact.feature.value.allowed')
        : message('platform.refusal.fact.feature.value.refused', {
            readable: either(
              existingDataReadable(),
              'platform.refusal.frag.readable',
              'platform.refusal.frag.unreadable',
            ),
          }),
      rule: 'platform-policy: featureCodePathAllowed, PLAT-272',
    })),
    {
      key: 'conflict',
      group: 'policy',
      label: message('platform.refusal.fact.conflict.label'),
      value: conflict.conflict
        ? message('platform.refusal.fact.conflict.value.conflict', {
            value: switchWord(conflict.value === undefined ? 'unset' : conflict.value ? 'on' : 'off'),
          })
        : message('platform.refusal.fact.conflict.value.plain', {
            value: switchWord(conflict.value === undefined ? 'unset' : conflict.value ? 'on' : 'off'),
          }),
      rule: 'platform-policy: resolveBooleanConflict, PLAT-619',
    },
    {
      key: 'sync',
      group: 'policy',
      label: message('platform.refusal.fact.sync.label'),
      value: sync.syncAllowed
        ? message('platform.refusal.fact.sync.value.allowed')
        : message('platform.refusal.fact.sync.value.refused', {
            reason: sync.reason,
            discovery: either(
              sync.discoveryAllowed,
              'platform.refusal.frag.discoveryStillRuns',
              'platform.refusal.frag.discoveryRefused',
            ),
          }),
      rule: 'platform-policy: decideSyncPolicy, PLAT-624',
    },
    {
      key: 'timing',
      group: 'policy',
      label: message('platform.refusal.fact.timing.label'),
      value: message('platform.refusal.fact.timing.value', {
        localSync: policyApplyTiming('local-sync.disabled'),
        export: policyApplyTiming('export.disabled'),
        signOut: policyApplyTiming('sign-out.enforced'),
      }),
      rule: 'platform-policy: policyApplyTiming, PLAT-620',
    },
    {
      key: 'event-log',
      group: 'policy',
      label: message('platform.refusal.fact.eventLog.label'),
      value: message('platform.refusal.fact.eventLog.value', {
        fields: policyEventFields().map(token),
      }),
      rule: 'platform-policy: policyEventFields, PLAT-620 rule 4',
    },
    {
      key: 'unenroll',
      group: 'policy',
      label: message('platform.refusal.fact.unenroll.label'),
      value: message('platform.refusal.fact.unenroll.value', {
        chosen: unenrollSetting({ userChose: true, policyForced: true }),
        forced: unenrollSetting({ userChose: false, policyForced: true }),
      }),
      rule: 'platform-policy: unenrollSetting, PLAT-623',
    },
    {
      key: 'managed-line',
      group: 'policy',
      label: message('platform.refusal.fact.managedLine.label'),
      value: message('platform.refusal.fact.managedLine.value', {
        line: managedSettingsLine(true),
        endpoint: either(
          organizationEndpointAllowed(),
          'platform.refusal.frag.endpointAllowed',
          'platform.refusal.frag.endpointNotAllowed',
        ),
      }),
      rule: 'platform-policy: managedSettingsLine, PLAT-270, PLAT-273',
    },
    {
      key: 'managed-update',
      group: 'policy',
      label: message('platform.refusal.fact.managedUpdate.label', { channel: input.userChannel }),
      value: message('platform.refusal.fact.managedUpdate.value', {
        effective: channel,
        checks: either(
          updateCheckAllowed(updatePolicy),
          'platform.refusal.frag.checksAllowed',
          'platform.refusal.frag.checksPaused',
        ),
        chosen: input.userChannel,
        install: either(
          buildInstallAllowed({ channel: input.userChannel }, updatePolicy),
          'platform.refusal.frag.mayInstall',
          'platform.refusal.frag.mayNotInstall',
        ),
        effectPoint: policyEffectPoint(),
      }),
      rule: 'platform-policy: effectiveUpdateChannel, PLAT-271',
    },
    {
      key: 'hardened-mode',
      group: 'lockdown',
      label: message('platform.refusal.fact.hardenedMode.label'),
      value: message('platform.refusal.fact.hardenedMode.value', {
        mode,
        modes: HARDENED_MODES.map(token),
      }),
      rule: 'platform-lockdown: detectHardenedMode, PLAT-875 rule 1',
    },
    {
      key: 'core-flows',
      group: 'lockdown',
      label: message('platform.refusal.fact.coreFlows.label'),
      value: message('platform.refusal.fact.coreFlows.value', {
        states: coreStates.map((entry) =>
          message('platform.refusal.fact.coreFlows.entry', {
            flow: entry.flow,
            state: entry.state,
          }),
        ),
        jit: either(
          coreFlowNeedsJit(),
          'platform.refusal.frag.jitOne',
          'platform.refusal.frag.jitNone',
        ),
      }),
      rule: 'platform-lockdown: featureState, PLAT-028 rule 1',
    },
    {
      key: 'degraded-features',
      group: 'lockdown',
      label: message('platform.refusal.fact.degraded.label'),
      value:
        degraded.length === 0
          ? message('platform.refusal.fact.degraded.value.none')
          : message('platform.refusal.fact.degraded.value', {
              entries: degraded.map((entry) =>
                message('platform.refusal.fact.degraded.entry', {
                  feature: entry.feature,
                  state: entry.state,
                  requirements: FEATURE_REQUIREMENTS[entry.feature].map(token),
                }),
              ),
            }),
      rule: 'platform-lockdown: featureState, PLAT-028 rule 1',
    },
    {
      key: 'explanation',
      group: 'lockdown',
      label: message('platform.refusal.fact.explanation.label'),
      // The sentence names the behaviour, not the message key. This panel is a settings page a reader
      // can open, and a key printed in it is the raw-key bug with a developer's sentence around it
      // (`scripts/check-prerender-raw-keys.mjs` caught exactly this one on /settings/policy). A reader
      // learns that the explanation is written in their own language; a developer who needs the key
      // itself has `degradationExplanationKey` and the diagnostics surface.
      value: message('platform.refusal.fact.explanation.value', {
        explained: either(
          requiresExplanation('degraded'),
          'platform.refusal.frag.explained',
          'platform.refusal.frag.silent',
        ),
        severity: degradationSeverity(),
        failureMode: degradationFailureMode(),
        dataLoss: either(
          degradationLosesData(),
          'platform.refusal.frag.dataLossPossible',
          'platform.refusal.frag.dataLossNever',
        ),
      }),
      rule: 'platform-lockdown: degradationExplanationKey, PLAT-028 rule 2, PLAT-875 rule 3',
    },
    {
      key: 'discovery-prompts',
      group: 'lockdown',
      label: message('platform.refusal.fact.discoveryPrompts.label'),
      value: message('platform.refusal.fact.discoveryPrompts.value', {
        answer: either(
          discoveryPromptRequired(),
          'platform.refusal.frag.askStays',
          'platform.refusal.frag.noAsk',
        ),
      }),
      rule: 'platform-lockdown: discoveryPromptRequired, PLAT-028 rule 3',
    },
    {
      key: 'release-checks',
      group: 'lockdown',
      label: message('platform.refusal.fact.releaseChecks.label'),
      value: message('platform.refusal.fact.releaseChecks.value', {
        count: releaseChecklist().length,
        checks: releaseChecklist().map(token),
        revalidation: either(
          needsRevalidation(mode, 'standard'),
          'platform.refusal.frag.revalidates',
          'platform.refusal.frag.changesNothing',
        ),
      }),
      rule: 'platform-lockdown: releaseChecklist, PLAT-028 rule 4',
    },
    {
      key: 'signin-surface',
      group: 'signin',
      label: message('platform.refusal.fact.signinSurface.label', { platform: input.authPlatform }),
      value: message('platform.refusal.fact.signinSurface.value', {
        surface: SIGNIN_SURFACE[input.authPlatform],
        webview: either(
          webviewHostsSignIn(),
          'platform.refusal.frag.webviewHosts',
          'platform.refusal.frag.webviewNever',
        ),
        cancel: either(
          signInCancelShowsError(),
          'platform.refusal.frag.cancelShowsError',
          'platform.refusal.frag.cancelNoError',
        ),
        accounts: either(
          multiAccountSupported(),
          'platform.refusal.frag.severalAccounts',
          'platform.refusal.frag.oneAccount',
        ),
        storage: sessionTokenStorage(),
      }),
      rule: 'platform-auth: SIGNIN_SURFACE, PLAT-330, PLAT-331',
    },
    {
      key: 'biometric',
      group: 'signin',
      label: message('platform.refusal.fact.biometric.label', { days: input.daysSinceBiometric }),
      value: message('platform.refusal.fact.biometric.value', {
        allowed: either(
          biometricUnlockAllowed(input.daysSinceBiometric),
          'platform.refusal.frag.biometricAllowed',
          'platform.refusal.frag.biometricRefused',
        ),
        limit: BIOMETRIC_REAUTH_DAYS,
        replaces: either(
          biometricReplacesSignIn(),
          'platform.refusal.frag.biometricReplaces',
          'platform.refusal.frag.biometricNeverReplaces',
        ),
        invalidates: either(
          biometricSetChangeInvalidates(),
          'platform.refusal.frag.setChangeInvalidates',
          'platform.refusal.frag.setChangeDoesNot',
        ),
        cached: either(
          biometricDataCached(),
          'platform.refusal.frag.dataCached',
          'platform.refusal.frag.dataEverCached',
        ),
      }),
      rule: 'platform-auth: biometricUnlockAllowed, PLAT-332, PLAT-577',
    },
    {
      key: 'expiry',
      group: 'signin',
      label: message('platform.refusal.fact.expiry.label'),
      value: message('platform.refusal.fact.expiry.value', {
        first: expiryFirstResponse(),
        mode: refreshFailedMode(),
        reauth: either(
          reauthLosesWork(),
          'platform.refusal.frag.reauthLosesWork',
          'platform.refusal.frag.reauthKeepsWork',
        ),
      }),
      rule: 'platform-auth: expiryFirstResponse, PLAT-570',
    },
    {
      key: 'refresh',
      group: 'signin',
      label: message(
        input.definitiveInvalidGrant
          ? 'platform.refusal.fact.refresh.label.invalidGrant'
          : 'platform.refusal.fact.refresh.label.fails',
      ),
      value: message('platform.refusal.fact.refresh.value', {
        action: refreshFailureAction(input.definitiveInvalidGrant),
        backoff: REFRESH_BACKOFF_MS.map((ms) => token(`${ms / 1000}s`)),
        collapse: either(
          concurrentRefreshCollapses(),
          'platform.refusal.frag.refreshCollapses',
          'platform.refusal.frag.refreshAllRun',
        ),
        localSync: either(
          authOutageLocalSyncAffected(),
          'platform.refusal.frag.localSyncAffected',
          'platform.refusal.frag.localSyncUnaffected',
        ),
        minutes: CLOCK_SKEW_NOTICE_MS / 60000,
        skew: either(
          skewCausesSignOut(),
          'platform.refusal.frag.skewSignsOut',
          'platform.refusal.frag.skewNotices',
        ),
      }),
      rule: 'platform-auth: refreshFailureAction, PLAT-571, PLAT-573, PLAT-574',
    },
    {
      key: 'sign-out',
      group: 'signin',
      label: message('platform.refusal.fact.signOut.label'),
      value: message('platform.refusal.fact.signOut.value', {
        waits: either(
          signOutWaitsForWrites(),
          'platform.refusal.frag.yes',
          'platform.refusal.frag.no',
        ),
        second: either(
          signOutIdempotent(),
          'platform.refusal.frag.idempotent',
          'platform.refusal.frag.anError',
        ),
        during: signInDuringSignOut(),
      }),
      rule: 'platform-auth: signOutWaitsForWrites, PLAT-575',
    },
    {
      key: 'passkey-fallback',
      group: 'signin',
      label: message('platform.refusal.fact.passkey.label'),
      value: message('platform.refusal.fact.passkey.value', {
        factors: passkeyFallback(['passkey', 'totp', 'recovery-code'], ['recovery-code']).map(token),
      }),
      rule: 'platform-auth: passkeyFallback, PLAT-576',
    },
    {
      key: 'version-code',
      group: 'signing',
      label: message('platform.refusal.fact.versionCode.label', {
        candidate: input.versionCodeCandidate,
        previous: input.previousMaxVersionCode,
      }),
      value: message('platform.refusal.fact.versionCode.value', {
        verdict: either(
          versionCodeValid(input.versionCodeCandidate, input.previousMaxVersionCode),
          'platform.refusal.frag.versionCodeAccepted',
          'platform.refusal.frag.versionCodeRefused',
        ),
        key: directApkSigningKey(),
        debug: either(
          debugKeystoreShipped(),
          'platform.refusal.frag.debugKeystoreShipped',
          'platform.refusal.frag.debugKeystoreNever',
        ),
      }),
      rule: 'platform-signing: versionCodeValid, PLAT-230',
    },
    {
      key: 'entitlement',
      group: 'signing',
      label: message('platform.refusal.fact.entitlement.label'),
      value: message(
        entitlementJustified(input.entitlementComment)
          ? 'platform.refusal.fact.entitlement.value.accepted'
          : 'platform.refusal.fact.entitlement.value.refused',
      ),
      rule: 'platform-signing: entitlementJustified, PLAT-231 rule 4',
    },
    {
      key: 'distribution',
      group: 'signing',
      label: message('platform.refusal.fact.distribution.label'),
      value: message('platform.refusal.fact.distribution.value', {
        unsigned: either(
          unsignedBuildReachesUsers(),
          'platform.refusal.frag.unsignedReach',
          'platform.refusal.frag.unsignedNever',
        ),
        store: either(
          windowsStoreInScope(),
          'platform.refusal.frag.storeInScope',
          'platform.refusal.frag.storeOutOfScope',
        ),
        unstapled: either(
          unstapledBuildReleasable(),
          'platform.refusal.frag.unstapledReleasable',
          'platform.refusal.frag.unstapledFails',
        ),
        gatekeeper: either(
          supportedPathGatekeeperWarning(),
          'platform.refusal.frag.gatekeeperWarns',
          'platform.refusal.frag.gatekeeperSilent',
        ),
        adhoc: either(
          iosAdHocChannel(),
          'platform.refusal.frag.adhocChannel',
          'platform.refusal.frag.adhocNotChannel',
        ),
        formatFirst: LINUX_V1_FORMATS[0],
        formatSecond: LINUX_V1_FORMATS[1],
        checksums: either(
          checksumsPublished(),
          'platform.refusal.frag.checksumsPublish',
          'platform.refusal.frag.checksumsQuiet',
        ),
        root: either(
          postInstallNeedsExtraRoot(),
          'platform.refusal.frag.extraRoot',
          'platform.refusal.frag.noExtraRoot',
        ),
      }),
      rule: 'platform-signing: PLAT-232, PLAT-233, PLAT-234',
    },
  ]
}

/**
 * Every line, in one text block, for a support report the person copies themselves.
 *
 * Copied for a support report, so it is written in the reader's language: the caller hands in its
 * translator rather than receiving English it cannot re-language.
 */
export function refusalSummary(input: RefusalCase, t: Translate): string {
  return [
    t('platform.refusal.summary.title'),
    ...refusalFacts(input).map((fact) =>
      t('platform.refusal.summary.line', {
        label: renderMessage(fact.label, t),
        value: renderMessage(fact.value, t),
        rule: fact.rule,
      }),
    ),
  ].join('\n')
}
