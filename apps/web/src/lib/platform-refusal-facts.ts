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

/** A list a sentence renders item by item, joined with a separator the catalog owns. */
export interface RefusalList {
  /** Catalog key suffix for the separator, under `platform.refusal.`. */
  joinKey: string
  /** One entry per item; each is translated with its own parameters before joining. */
  items: Array<{ key: string; params: Record<string, string | number> }>
}

/** One line of the answer, as catalog keys and parameters: no English is composed here. */
export interface RefusalFactPart {
  /** Stable id for the row, and the suffix of its label and value keys. */
  key: string
  /** Which section of the panel the line belongs to. */
  group: RefusalGroup
  /** Catalog key suffix under `platform.refusal.` for the label. */
  labelKey: string
  /** Catalog key suffix under `platform.refusal.` for the value. */
  valueKey: string
  /** Values the sentence interpolates; a value that names another key is translated first. */
  params: Record<string, string | number>
  /** Lists the sentence renders, keyed by the parameter name the sentence uses. */
  lists: Record<string, RefusalList>
  /** The rule that decided the answer: an id, not copy, so it is never translated. */
  rule: string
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

/**
 * The decisions that depend on the case in front of us, as keys the catalog owns.
 *
 * `refusalFacts` used to compose these sentences in English and the panel painted them. The
 * sentences live in the `l8d-platform` lane in both languages now, and this file decides which key
 * answers the case and which words the sentence is built from.
 *
 * The core modules answer with enum tokens, not prose (`managed-line`, `keep-user-value`,
 * `silent-refresh`, `after-sync-drain`), so those render as the tokens they are and the sentence
 * around them is translated. A boolean that reads as a word in a sentence (`readable`, `never`,
 * `idempotent`) is its own key. Lists are `lists`, joined by a separator key, because Arabic and
 * English do not join lists the same way.
 */
export function refusalFactParts(input: RefusalCase): RefusalFactPart[] {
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
  const checklist = releaseChecklist()
  const conflictWord =
    conflict.value === undefined ? 'word.unset' : conflict.value ? 'word.on' : 'word.off'

  return [
    {
      key: 'payload',
      group: 'policy',
      labelKey: 'fact.payload.label',
      valueKey: payload.invalidJson ? 'fact.payload.value.invalid' : 'fact.payload.value.valid',
      params: {
        count: Object.keys(payload.values).length,
        rejected: payload.rejected.length,
        schema: Object.keys(POLICY_SCHEMA).length,
      },
      lists: {},
      rule: 'platform-policy: parsePolicyPayload, PLAT-618',
    },
    ...POLICY_CONTROLLED_FEATURES.map((feature) => ({
      key: `feature-${feature}`,
      group: 'policy' as const,
      labelKey: 'fact.feature.label',
      valueKey: featureCodePathAllowed(feature, disabled)
        ? 'fact.feature.value.allowed'
        : 'fact.feature.value.refused',
      params: {
        feature,
        readable: existingDataReadable() ? 'word.readable' : 'word.unreadable',
      },
      lists: {},
      rule: 'platform-policy: featureCodePathAllowed, PLAT-272',
    })),
    {
      key: 'conflict',
      group: 'policy',
      labelKey: 'fact.conflict.label',
      valueKey: conflict.conflict
        ? 'fact.conflict.value.conflict'
        : 'fact.conflict.value.plain',
      params: { value: conflictWord },
      lists: {},
      rule: 'platform-policy: resolveBooleanConflict, PLAT-619',
    },
    {
      key: 'sync',
      group: 'policy',
      labelKey: 'fact.sync.label',
      valueKey: sync.syncAllowed ? 'fact.sync.value.allowed' : 'fact.sync.value.refused',
      params: {
        reason: String(sync.reason ?? ''),
        discovery: sync.discoveryAllowed ? 'word.stillRuns' : 'word.refusedToo',
      },
      lists: {},
      rule: 'platform-policy: decideSyncPolicy, PLAT-624',
    },
    {
      key: 'timing',
      group: 'policy',
      labelKey: 'fact.timing.label',
      valueKey: 'fact.timing.value',
      params: {
        sync: policyApplyTiming('local-sync.disabled'),
        export: policyApplyTiming('export.disabled'),
        signOut: policyApplyTiming('sign-out.enforced'),
      },
      lists: {},
      rule: 'platform-policy: policyApplyTiming, PLAT-620',
    },
    {
      key: 'event-log',
      group: 'policy',
      labelKey: 'fact.eventLog.label',
      valueKey: 'fact.eventLog.value',
      params: {},
      lists: {
        fields: {
          joinKey: 'join.comma',
          items: policyEventFields().map((field) => ({ key: 'fact.eventLog.item', params: { field } })),
        },
      },
      rule: 'platform-policy: policyEventFields, PLAT-620 rule 4',
    },
    {
      key: 'unenroll',
      group: 'policy',
      labelKey: 'fact.unenroll.label',
      valueKey: 'fact.unenroll.value',
      params: {
        chosen: unenrollSetting({ userChose: true, policyForced: true }),
        forced: unenrollSetting({ userChose: false, policyForced: true }),
      },
      lists: {},
      rule: 'platform-policy: unenrollSetting, PLAT-623',
    },
    {
      key: 'managed-line',
      group: 'policy',
      labelKey: 'fact.managedLine.label',
      valueKey: 'fact.managedLine.value',
      params: {
        line: managedSettingsLine(true) ?? '',
        endpoint: organizationEndpointAllowed() ? 'word.allowed' : 'word.notAllowedInV1',
      },
      lists: {},
      rule: 'platform-policy: managedSettingsLine, PLAT-270, PLAT-273',
    },
    {
      key: 'managed-update',
      group: 'policy',
      labelKey: 'fact.managedUpdate.label',
      valueKey: 'fact.managedUpdate.value',
      params: {
        userChannel: input.userChannel,
        channel,
        checks: updateCheckAllowed(updatePolicy) ? 'word.allowed' : 'word.paused',
        install: buildInstallAllowed({ channel: input.userChannel }, updatePolicy)
          ? 'word.mayInstall'
          : 'word.mayNotInstall',
        effectPoint: policyEffectPoint(),
      },
      lists: {},
      rule: 'platform-policy: effectiveUpdateChannel, PLAT-271',
    },
    {
      key: 'hardened-mode',
      group: 'lockdown',
      labelKey: 'fact.hardenedMode.label',
      valueKey: 'fact.hardenedMode.value',
      params: { mode, modes: HARDENED_MODES.join(', ') },
      lists: {},
      rule: 'platform-lockdown: detectHardenedMode, PLAT-875 rule 1',
    },
    {
      key: 'core-flows',
      group: 'lockdown',
      labelKey: 'fact.coreFlows.label',
      valueKey: 'fact.coreFlows.value',
      params: { jit: coreFlowNeedsJit() ? 'word.oneDoes' : 'word.noneDoes' },
      lists: {
        flows: {
          joinKey: 'join.comma',
          items: coreStates.map((entry) => ({
            key: 'fact.coreFlows.item',
            params: { flow: entry.flow, state: entry.state },
          })),
        },
      },
      rule: 'platform-lockdown: featureState, PLAT-028 rule 1',
    },
    {
      key: 'degraded-features',
      group: 'lockdown',
      labelKey: 'fact.degraded.label',
      valueKey: degraded.length === 0 ? 'fact.degraded.value.none' : 'fact.degraded.value.list',
      params: {},
      lists: {
        features: {
          joinKey: 'join.semicolon',
          items: degraded.map((entry) => ({
            key: 'fact.degraded.item',
            params: {
              feature: entry.feature,
              state: entry.state,
              needs: FEATURE_REQUIREMENTS[entry.feature].join(', '),
            },
          })),
        },
      },
      rule: 'platform-lockdown: featureState, PLAT-028 rule 1',
    },
    {
      key: 'explanation',
      group: 'lockdown',
      labelKey: 'fact.explanation.label',
      valueKey: 'fact.explanation.value',
      params: {
        explained: requiresExplanation('degraded') ? 'word.explained' : 'word.silent',
        severity: degradationSeverity(),
        failureMode: degradationFailureMode(),
        dataLoss: degradationLosesData() ? 'word.possible' : 'word.never',
      },
      lists: {},
      rule: 'platform-lockdown: degradationExplanationKey, PLAT-028 rule 2, PLAT-875 rule 3',
    },
    {
      key: 'discovery-prompts',
      group: 'lockdown',
      labelKey: 'fact.discoveryPrompts.label',
      valueKey: 'fact.discoveryPrompts.value',
      params: { answer: discoveryPromptRequired() ? 'word.yesAsks' : 'word.no' },
      lists: {},
      rule: 'platform-lockdown: discoveryPromptRequired, PLAT-028 rule 3',
    },
    {
      key: 'release-checks',
      group: 'lockdown',
      labelKey: 'fact.releaseChecks.label',
      valueKey: 'fact.releaseChecks.value',
      params: {
        count: checklist.length,
        revalidation: needsRevalidation(mode, 'standard') ? 'word.revalidates' : 'word.changesNothing',
      },
      lists: {
        checks: {
          joinKey: 'join.comma',
          items: checklist.map((id) => ({ key: 'fact.releaseChecks.item', params: { id } })),
        },
      },
      rule: 'platform-lockdown: releaseChecklist, PLAT-028 rule 4',
    },
    {
      key: 'signin-surface',
      group: 'signin',
      labelKey: 'fact.signinSurface.label',
      valueKey: 'fact.signinSurface.value',
      params: {
        platform: input.authPlatform,
        surface: SIGNIN_SURFACE[input.authPlatform],
        webview: webviewHostsSignIn() ? 'word.hostsSignIn' : 'word.neverHosts',
        cancel: signInCancelShowsError() ? 'word.showsError' : 'word.showsNoError',
        accounts: multiAccountSupported() ? 'word.severalAccounts' : 'word.onePerInstall',
        tokenStorage: sessionTokenStorage(),
      },
      lists: {},
      rule: 'platform-auth: SIGNIN_SURFACE, PLAT-330, PLAT-331',
    },
    {
      key: 'biometric',
      group: 'signin',
      labelKey: 'fact.biometric.label',
      valueKey: 'fact.biometric.value',
      params: {
        days: input.daysSinceBiometric,
        unlock: biometricUnlockAllowed(input.daysSinceBiometric)
          ? 'word.allowed'
          : 'word.refusedCredential',
        limit: BIOMETRIC_REAUTH_DAYS,
        replaces: biometricReplacesSignIn() ? 'word.replaces' : 'word.neverReplaces',
        setChange: biometricSetChangeInvalidates() ? 'word.invalidates' : 'word.doesNot',
        cached: biometricDataCached() ? 'word.cached' : 'word.everCached',
      },
      lists: {},
      rule: 'platform-auth: biometricUnlockAllowed, PLAT-332, PLAT-577',
    },
    {
      key: 'expiry',
      group: 'signin',
      labelKey: 'fact.expiry.label',
      valueKey: 'fact.expiry.value',
      params: {
        first: expiryFirstResponse(),
        refreshMode: refreshFailedMode(),
        losesWork: reauthLosesWork() ? 'word.losesWork' : 'word.neverLosesWork',
      },
      lists: {},
      rule: 'platform-auth: expiryFirstResponse, PLAT-570',
    },
    {
      key: 'refresh',
      group: 'signin',
      labelKey: input.definitiveInvalidGrant
        ? 'fact.refresh.label.definitive'
        : 'fact.refresh.label.failing',
      valueKey: 'fact.refresh.value',
      params: {
        action: refreshFailureAction(input.definitiveInvalidGrant),
        backoff: REFRESH_BACKOFF_MS.map((ms) => `${ms / 1000}s`).join(', '),
        collapse: concurrentRefreshCollapses() ? 'word.collapseToOne' : 'word.allRun',
        syncAffected: authOutageLocalSyncAffected() ? 'word.affected' : 'word.unaffected',
        skewMinutes: CLOCK_SKEW_NOTICE_MS / 60000,
        skew: skewCausesSignOut() ? 'word.signsOut' : 'word.noticeNeverSignsOut',
      },
      lists: {},
      rule: 'platform-auth: refreshFailureAction, PLAT-571, PLAT-573, PLAT-574',
    },
    {
      key: 'sign-out',
      group: 'signin',
      labelKey: 'fact.signOut.label',
      valueKey: 'fact.signOut.value',
      params: {
        waits: signOutWaitsForWrites() ? 'word.yes' : 'word.no',
        second: signOutIdempotent() ? 'word.idempotent' : 'word.anError',
        during: signInDuringSignOut(),
      },
      lists: {},
      rule: 'platform-auth: signOutWaitsForWrites, PLAT-575',
    },
    {
      key: 'passkey-fallback',
      group: 'signin',
      labelKey: 'fact.passkey.label',
      valueKey: 'fact.passkey.value',
      params: {},
      lists: {
        factors: {
          joinKey: 'join.comma',
          items: passkeyFallback(['passkey', 'totp', 'recovery-code'], ['recovery-code']).map(
            (factor) => ({ key: 'fact.passkey.item', params: { factor } }),
          ),
        },
      },
      rule: 'platform-auth: passkeyFallback, PLAT-576',
    },
    {
      key: 'version-code',
      group: 'signing',
      labelKey: 'fact.versionCode.label',
      valueKey: versionCodeValid(input.versionCodeCandidate, input.previousMaxVersionCode)
        ? 'fact.versionCode.value.accepted'
        : 'fact.versionCode.value.refused',
      params: {
        candidate: input.versionCodeCandidate,
        previous: input.previousMaxVersionCode,
        key: directApkSigningKey(),
        debug: debugKeystoreShipped() ? 'word.shipped' : 'word.neverShipped',
      },
      lists: {},
      rule: 'platform-signing: versionCodeValid, PLAT-230',
    },
    {
      key: 'entitlement',
      group: 'signing',
      labelKey: 'fact.entitlement.label',
      valueKey: entitlementJustified(input.entitlementComment)
        ? 'fact.entitlement.value.accepted'
        : 'fact.entitlement.value.refused',
      params: {},
      lists: {},
      rule: 'platform-signing: entitlementJustified, PLAT-231 rule 4',
    },
    {
      key: 'distribution',
      group: 'signing',
      labelKey: 'fact.distribution.label',
      valueKey: 'fact.distribution.value',
      params: {
        unsigned: unsignedBuildReachesUsers() ? 'word.reachUsers' : 'word.neverReach',
        store: windowsStoreInScope() ? 'word.inScope' : 'word.outOfScope',
        unstapled: unstapledBuildReleasable() ? 'word.releasable' : 'word.failsRelease',
        gatekeeper: supportedPathGatekeeperWarning() ? 'word.warns' : 'word.neverWarns',
        adHoc: iosAdHocChannel() ? 'word.isChannel' : 'word.notChannel',
        checksums: checksumsPublished() ? 'word.publishWithNotes' : 'word.doNotPublish',
        root: postInstallNeedsExtraRoot() ? 'word.extraRoot' : 'word.noExtraRoot',
      },
      lists: {
        formats: {
          joinKey: 'join.plus',
          items: LINUX_V1_FORMATS.map((format) => ({
            key: 'fact.distribution.item',
            params: { format },
          })),
        },
      },
      rule: 'platform-signing: PLAT-232, PLAT-233, PLAT-234',
    },
  ]
}
