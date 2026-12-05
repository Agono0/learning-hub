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

/** One line of the answer: what was decided, and which rule decided it. */
export interface RefusalFact {
  key: string
  group: RefusalGroup
  label: string
  value: string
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

  return [
    {
      key: 'payload',
      group: 'policy',
      label: 'The pushed payload',
      value: payload.invalidJson
        ? 'Not a JSON object: nothing is applied, and the last good values stay.'
        : `${Object.keys(payload.values).length} key${Object.keys(payload.values).length === 1 ? '' : 's'} accepted, ${payload.rejected.length} rejected for a type mismatch, unknown keys dropped. The schema holds ${Object.keys(POLICY_SCHEMA).length} keys.`,
      rule: 'platform-policy: parsePolicyPayload, PLAT-618',
    },
    ...POLICY_CONTROLLED_FEATURES.map((feature) => ({
      key: `feature-${feature}`,
      group: 'policy' as const,
      label: `${feature}`,
      value: featureCodePathAllowed(feature, disabled)
        ? 'Allowed: the code path runs, not just the interface.'
        : `Refused at the code path, not only hidden. Data made with it stays ${existingDataReadable() ? 'readable' : 'unreadable'}, and nothing is deleted.`,
      rule: 'platform-policy: featureCodePathAllowed, PLAT-272',
    })),
    {
      key: 'conflict',
      group: 'policy',
      label: 'Cloud and device disagree on export',
      value: conflict.conflict
        ? `Resolved to ${conflict.value ? 'on' : 'off'} - the restrictive value - and the conflict is logged.`
        : `Resolved to ${conflict.value === undefined ? 'unset' : conflict.value ? 'on' : 'off'} with no conflict.`,
      rule: 'platform-policy: resolveBooleanConflict, PLAT-619',
    },
    {
      key: 'sync',
      group: 'policy',
      label: 'Local sync on this network',
      value: sync.syncAllowed
        ? 'Sync and discovery both run.'
        : `Sync refused (${sync.reason}), discovery ${sync.discoveryAllowed ? 'still runs' : 'refused too'}.`,
      rule: 'platform-policy: decideSyncPolicy, PLAT-624',
    },
    {
      key: 'timing',
      group: 'policy',
      label: 'When a policy change lands',
      value: `Disabling local sync takes effect ${policyApplyTiming('local-sync.disabled')}; disabling export applies ${policyApplyTiming('export.disabled')}; an enforced sign-out waits for the ${policyApplyTiming('sign-out.enforced')}.`,
      rule: 'platform-policy: policyApplyTiming, PLAT-620',
    },
    {
      key: 'event-log',
      group: 'policy',
      label: 'What a policy event records',
      value: `${policyEventFields().join(', ')} - never a value that could carry content.`,
      rule: 'platform-policy: policyEventFields, PLAT-620 rule 4',
    },
    {
      key: 'unenroll',
      group: 'policy',
      label: 'When the device stops being managed',
      value: `A setting the person chose is ${unenrollSetting({ userChose: true, policyForced: true })}; one policy forced and the person never chose is ${unenrollSetting({ userChose: false, policyForced: true })}.`,
      rule: 'platform-policy: unenrollSetting, PLAT-623',
    },
    {
      key: 'managed-line',
      group: 'policy',
      label: 'A managed device in settings',
      value: `${managedSettingsLine(true)}, naming the organization. An organization-bound network call is ${organizationEndpointAllowed() ? 'allowed' : 'not allowed in v1'}.`,
      rule: 'platform-policy: managedSettingsLine, PLAT-270, PLAT-273',
    },
    {
      key: 'managed-update',
      group: 'policy',
      label: `Updates while managed (you chose ${input.userChannel})`,
      value: `Effective channel ${channel}; checks are ${updateCheckAllowed(updatePolicy) ? 'allowed' : 'paused'}; a ${input.userChannel} build ${buildInstallAllowed({ channel: input.userChannel }, updatePolicy) ? 'may install' : 'may not install'}. A change takes effect at the ${policyEffectPoint()}, with no restart.`,
      rule: 'platform-policy: effectiveUpdateChannel, PLAT-271',
    },
    {
      key: 'hardened-mode',
      group: 'lockdown',
      label: 'This device',
      value: `${mode}: one of ${HARDENED_MODES.join(', ')}. A missing flag means standard, never a guess at a hardened mode.`,
      rule: 'platform-lockdown: detectHardenedMode, PLAT-875 rule 1',
    },
    {
      key: 'core-flows',
      group: 'lockdown',
      label: 'The core flows',
      value: `${coreStates.map((entry) => `${entry.flow} ${entry.state}`).join(', ')}; none of them needs just-in-time compilation (${coreFlowNeedsJit() ? 'one does' : 'none does'}).`,
      rule: 'platform-lockdown: featureState, PLAT-028 rule 1',
    },
    {
      key: 'degraded-features',
      group: 'lockdown',
      label: 'Features the mode affects',
      value:
        states
          .filter((entry) => entry.state !== 'available')
          .map(
            (entry) =>
              `${entry.feature} ${entry.state} (needs ${FEATURE_REQUIREMENTS[entry.feature].join(', ')})`,
          )
          .join('; ') || 'None: every feature keeps working.',
      rule: 'platform-lockdown: featureState, PLAT-028 rule 1',
    },
    {
      key: 'explanation',
      group: 'lockdown',
      label: 'How a degraded feature reports itself',
      // The sentence names the behaviour, not the message key. This panel is a settings page a reader
      // can open, and a key printed in it is the raw-key bug with a developer's sentence around it
      // (`scripts/check-prerender-raw-keys.mjs` caught exactly this one on /settings/policy). A reader
      // learns that the explanation is written in their own language; a developer who needs the key
      // itself has `degradationExplanationKey` and the diagnostics surface.
      value: `${requiresExplanation('degraded') ? "Explained in the reader's own language" : 'Silent'}, at ${degradationSeverity()} level, failing as ${degradationFailureMode()}. Data loss: ${degradationLosesData() ? 'possible' : 'never'}.`,
      rule: 'platform-lockdown: degradationExplanationKey, PLAT-028 rule 2, PLAT-875 rule 3',
    },
    {
      key: 'discovery-prompts',
      group: 'lockdown',
      label: 'Local discovery under a hardened mode',
      value: `Still asks for its privileges: ${discoveryPromptRequired() ? 'yes, the mode does not remove the ask' : 'no'}.`,
      rule: 'platform-lockdown: discoveryPromptRequired, PLAT-028 rule 3',
    },
    {
      key: 'release-checks',
      group: 'lockdown',
      label: 'The release checklist',
      value: `${releaseChecklist().length} checks, including ${releaseChecklist().join(', ')}; a mode change ${needsRevalidation(mode, 'standard') ? 'revalidates every affected feature' : 'changes nothing'}.`,
      rule: 'platform-lockdown: releaseChecklist, PLAT-028 rule 4',
    },
    {
      key: 'signin-surface',
      group: 'signin',
      label: `Signing in on ${input.authPlatform}`,
      value: `${SIGNIN_SURFACE[input.authPlatform]}; the embedded webview ${webviewHostsSignIn() ? 'hosts sign-in' : 'never hosts sign-in'}, cancelling ${signInCancelShowsError() ? 'shows an error' : 'shows no error'}, and ${multiAccountSupported() ? 'several accounts are supported' : 'one account per install'} with the token in the ${sessionTokenStorage()}.`,
      rule: 'platform-auth: SIGNIN_SURFACE, PLAT-330, PLAT-331',
    },
    {
      key: 'biometric',
      group: 'signin',
      label: `${input.daysSinceBiometric} days since the last biometric unlock`,
      value: `Biometric unlock is ${biometricUnlockAllowed(input.daysSinceBiometric) ? 'allowed' : 'refused, and the account credential is required'} (the limit is ${BIOMETRIC_REAUTH_DAYS} days); it ${biometricReplacesSignIn() ? 'replaces' : 'never replaces'} sign-in, a changed biometric set ${biometricSetChangeInvalidates() ? 'invalidates it' : 'does not'}, and no biometric data is ${biometricDataCached() ? 'cached' : 'ever cached'}.`,
      rule: 'platform-auth: biometricUnlockAllowed, PLAT-332, PLAT-577',
    },
    {
      key: 'expiry',
      group: 'signin',
      label: 'A session that expires mid-use',
      value: `${expiryFirstResponse()}, then ${refreshFailedMode()}; re-authenticating ${reauthLosesWork() ? 'loses work' : 'never loses work'}.`,
      rule: 'platform-auth: expiryFirstResponse, PLAT-570',
    },
    {
      key: 'refresh',
      group: 'signin',
      label: input.definitiveInvalidGrant ? 'A definitive invalid grant' : 'A refresh that fails',
      value: `${refreshFailureAction(input.definitiveInvalidGrant)}, backing off over ${REFRESH_BACKOFF_MS.map((ms) => `${ms / 1000}s`).join(', ')}; concurrent refreshes ${concurrentRefreshCollapses() ? 'collapse to one' : 'all run'}. Local sync during an outage is ${authOutageLocalSyncAffected() ? 'affected' : 'unaffected'}, and clock skew over ${CLOCK_SKEW_NOTICE_MS / 60000} minutes ${skewCausesSignOut() ? 'signs out' : 'shows a notice and never signs out'}.`,
      rule: 'platform-auth: refreshFailureAction, PLAT-571, PLAT-573, PLAT-574',
    },
    {
      key: 'sign-out',
      group: 'signin',
      label: 'Signing out',
      value: `Waits for in-flight writes: ${signOutWaitsForWrites() ? 'yes' : 'no'}; a second sign-out is ${signOutIdempotent() ? 'idempotent' : 'an error'}, and signing in during it is ${signInDuringSignOut()}.`,
      rule: 'platform-auth: signOutWaitsForWrites, PLAT-575',
    },
    {
      key: 'passkey-fallback',
      group: 'signin',
      label: 'A passkey that fails',
      value: `Other enrolled factors are offered: ${passkeyFallback(['passkey', 'totp', 'recovery-code'], ['recovery-code']).join(', ')} - and a factor the person removed is never offered.`,
      rule: 'platform-auth: passkeyFallback, PLAT-576',
    },
    {
      key: 'version-code',
      group: 'signing',
      label: `Version code ${input.versionCodeCandidate} after ${input.previousMaxVersionCode}`,
      value: `${versionCodeValid(input.versionCodeCandidate, input.previousMaxVersionCode) ? 'Accepted: it only increases, across every channel' : 'Refused: a version code never goes backwards'}. Direct-distribution APKs use ${directApkSigningKey()}, and a debug keystore is ${debugKeystoreShipped() ? 'shipped' : 'never shipped or committed'}.`,
      rule: 'platform-signing: versionCodeValid, PLAT-230',
    },
    {
      key: 'entitlement',
      group: 'signing',
      label: 'An entitlement with no justification',
      value: `${entitlementJustified(input.entitlementComment) ? 'Accepted: the comment says why' : 'Refused: every entitlement carries a justification comment'}.`,
      rule: 'platform-signing: entitlementJustified, PLAT-231 rule 4',
    },
    {
      key: 'distribution',
      group: 'signing',
      label: 'What never reaches a user',
      value: `Unsigned Windows builds ${unsignedBuildReachesUsers() ? 'reach users' : 'never do, betas included'}; the Windows store is ${windowsStoreInScope() ? 'in scope' : 'out of scope for v1'}; an unstapled macOS build ${unstapledBuildReleasable() ? 'is releasable' : 'fails the release'}; Gatekeeper ${supportedPathGatekeeperWarning() ? 'warns' : 'never warns on a supported path'}; ad-hoc iOS ${iosAdHocChannel() ? 'is a channel' : 'is not a channel'}. Linux v1 is ${LINUX_V1_FORMATS.join(' plus ')}; checksums ${checksumsPublished() ? 'publish with the notes' : 'do not publish'}, and a post-install step needs ${postInstallNeedsExtraRoot() ? 'extra root' : 'no root beyond what the format needs'}.`,
      rule: 'platform-signing: PLAT-232, PLAT-233, PLAT-234',
    },
  ]
}

/** Every line, in one text block, for a support report the person copies themselves. */
export function refusalSummary(input: RefusalCase): string {
  return [
    'What this install refuses, and what still works',
    ...refusalFacts(input).map((fact) => `${fact.label}: ${fact.value} (${fact.rule})`),
  ].join('\n')
}
