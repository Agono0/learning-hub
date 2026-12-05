/**
 * @file platform-browser-facts.ts
 * @description What the browser install and the extension do (spec 25, T4).
 *
 * Pure: the panel hands in a case, and this file answers with the rules `platform-web-ext` and
 * `platform-pwa-edge` already own - when an install prompt may appear, what the worker does, what
 * an offline action does, what the extension is allowed to see and keep. Nothing here reads the
 * browser, and nothing is stored or sent.
 */
import {
  PWA_MANIFEST,
  SECRET_CLIPBOARD_CLEAR_MS,
  blockedPageShames,
  cliForksDataModel,
  extensionBlockingMechanism,
  extensionRecordsHistory,
  fileSystemAccessRequired,
  focusPresentationBlocksSession,
  installAffordanceMaxPerDevice,
  midSessionUpdateEnforcesBeforeSync,
  offlineActionOutcome,
  pushSubscriptionSyncs,
  sessionOnlyBanner,
  staleRulesAfterSessionEnd,
  storeUploadSource,
  swCachesAuthenticatedData,
  swRegisters,
  swUpdateSurface,
  unpairedExtensionState,
  unreachableShellMode,
  unsubscribeRemoves,
  wakeLockOutsideSession,
} from '@learning-hub/core/platform-web-ext'
import {
  INSTALL_PROMPT_DISMISS_DAYS,
  INSTALL_PROMPT_MIN_VISITS,
  criticalUpdateSurface,
  evictionRecovery,
  forcedReloadMidEdit,
  installPromptAllowed,
  installPromptBlocksContent,
  noBackgroundSyncFallback,
  offlineNetworkFeature,
  offlinePageLocalized,
  outOfScopeLinkTarget,
  periodicSyncAssumed,
  postEvictionPretendsData,
  uninstallDeletesServerData,
  windowControlsOverlayRequired,
} from '@learning-hub/core/platform-pwa-edge'

/** One line of the answer: what was decided, and which rule decided it. */
export interface BrowserFact {
  key: string
  label: string
  value: string
  rule: string
}

/** The case the panel asks about. Every field is something a person can set. */
export interface BrowserCase {
  /** How many times this browser has visited. */
  visits: number
  /** Days since the install prompt was dismissed, or null if it never was. */
  dismissedDaysAgo: number | null
  /** Whether the app is already installed. */
  installed: boolean
  /** Whether this is a development build. */
  dev: boolean
  /** Whether the extension is unpaired. */
  unpaired: boolean
}

/** A starting case: a first visit, not installed, nothing dismissed. */
export function defaultBrowserCase(): BrowserCase {
  return { visits: 1, dismissedDaysAgo: null, installed: false, dev: false, unpaired: true }
}

/** Why the install prompt is allowed or refused, in one sentence. */
export function installPromptReason(input: BrowserCase): string {
  if (installPromptAllowed(input.visits, input.dismissedDaysAgo, input.installed))
    return 'Allowed: the visit count is met and nothing is pending.'
  if (input.installed) return 'Refused: the app is already installed.'
  if (input.dismissedDaysAgo !== null && input.dismissedDaysAgo < INSTALL_PROMPT_DISMISS_DAYS)
    return `Refused: dismissed ${input.dismissedDaysAgo} days ago, and a dismissal holds for ${INSTALL_PROMPT_DISMISS_DAYS} days.`
  return `Refused: it takes ${INSTALL_PROMPT_MIN_VISITS} visits.`
}

/** The decisions that depend on the case in front of us. */
export function browserFacts(input: BrowserCase): BrowserFact[] {
  return [
    {
      key: 'install-prompt',
      label: `Install prompt at visit ${input.visits}`,
      value: `${installPromptReason(input)} It ${installPromptBlocksContent() ? 'blocks content' : 'never blocks content'}, and the app's own affordance appears at most ${installAffordanceMaxPerDevice()} time per device.`,
      rule: 'platform-pwa-edge: installPromptAllowed, platform-web-ext: installAffordanceMaxPerDevice, PLAT-674, PLAT-080',
    },
    {
      key: 'manifest',
      label: 'What the install declares',
      value: `${PWA_MANIFEST.name}, ${PWA_MANIFEST.display}, icons at ${PWA_MANIFEST.iconSizes.join(' and ')} pixels.`,
      rule: 'platform-web-ext: PWA_MANIFEST, PLAT-080 rule 1',
    },
    {
      key: 'worker',
      label: input.dev ? 'A development build' : 'A production build',
      value: `The service worker ${swRegisters(input.dev) ? 'registers' : 'does not register'}; a new version offers a ${swUpdateSurface()}, and it ${swCachesAuthenticatedData() ? 'caches authenticated data' : 'never caches authenticated data'}.`,
      rule: 'platform-web-ext: swRegisters, PLAT-081',
    },
    {
      key: 'worker-activation',
      label: 'A new worker while someone is editing',
      value: `It ${forcedReloadMidEdit() ? 'forces a reload' : 'never forces a reload'}; a critical update offers ${criticalUpdateSurface()}, preserving state.`,
      rule: 'platform-pwa-edge: forcedReloadMidEdit, PLAT-677',
    },
    {
      key: 'offline',
      label: 'An action that needs the network',
      value: `It ${offlineActionOutcome()}, a network-only feature shows ${offlineNetworkFeature()}, and the offline page is ${offlinePageLocalized() ? 'localized' : 'English only'}.`,
      rule: 'platform-web-ext: offlineActionOutcome, platform-pwa-edge: offlineNetworkFeature, PLAT-082, PLAT-675',
    },
    {
      key: 'background-sync',
      label: 'Background sync',
      value: `Periodic sync is ${periodicSyncAssumed() ? 'assumed' : 'never assumed'}; without it the app syncs ${noBackgroundSyncFallback()}, with an honest indicator.`,
      rule: 'platform-pwa-edge: periodicSyncAssumed, PLAT-681',
    },
    {
      key: 'push',
      label: 'Push notifications',
      value: `A subscription ${pushSubscriptionSyncs() ? 'syncs between devices' : 'never syncs or exports'}; unsubscribing removes ${unsubscribeRemoves().join(' and ')}.`,
      rule: 'platform-web-ext: pushSubscriptionSyncs, PLAT-083',
    },
    {
      key: 'session-only',
      label: 'A session-only install',
      value: `${sessionOnlyBanner()}, and after an eviction recovery needs ${evictionRecovery().join(' and ')}; ${postEvictionPretendsData() ? 'the app presents data as still present' : 'nothing pretends data is still there'}.`,
      rule: 'platform-web-ext: sessionOnlyBanner, platform-pwa-edge: evictionRecovery, PLAT-085, PLAT-676',
    },
    {
      key: 'focus',
      label: 'A focus session in the browser',
      value: `Presentation failures ${focusPresentationBlocksSession() ? 'block the session' : 'never block it'}, and a wake lock outside a session is ${wakeLockOutsideSession() ? 'taken' : 'never taken'}.`,
      rule: 'platform-web-ext: focusPresentationBlocksSession, PLAT-084',
    },
    {
      key: 'clipboard',
      label: 'Copying a secret',
      value: `The clipboard is cleared after ${SECRET_CLIPBOARD_CLEAR_MS / 1000} seconds where the platform allows it.`,
      rule: 'platform-web-ext: SECRET_CLIPBOARD_CLEAR_MS, PLAT-086 rule 1',
    },
    {
      key: 'enhancement',
      label: 'Progressive enhancement',
      value: `The File System Access API is ${fileSystemAccessRequired() ? 'required' : 'optional'}, and window controls overlay is ${windowControlsOverlayRequired() ? 'required' : 'optional'}.`,
      rule: 'platform-web-ext: fileSystemAccessRequired, platform-pwa-edge: windowControlsOverlayRequired, PLAT-086, PLAT-679',
    },
    {
      key: 'scope',
      label: 'A link outside the install scope',
      value: `Opens in ${outOfScopeLinkTarget()}; uninstalling ${uninstallDeletesServerData() ? 'deletes server data' : 'leaves server data alone, because deletion follows the account flow'}.`,
      rule: 'platform-pwa-edge: outOfScopeLinkTarget, PLAT-678, PLAT-680',
    },
    {
      key: 'extension-blocking',
      label: input.unpaired ? 'The extension, unpaired' : 'The extension, paired',
      value: input.unpaired
        ? `It shows ${unpairedExtensionState()}, not a broken gate; blocking uses ${extensionBlockingMechanism()}, and the blocked page ${blockedPageShames() ? 'names and shames' : 'never shames'}.`
        : `Blocking uses ${extensionBlockingMechanism()}; the blocked page ${blockedPageShames() ? 'names and shames' : 'never shames'}.`,
      rule: 'platform-web-ext: extensionBlockingMechanism, PLAT-100, PLAT-101',
    },
    {
      key: 'extension-history',
      label: 'What the extension remembers',
      value: `Browsing history: ${extensionRecordsHistory() ? 'recorded' : 'never recorded'}; rules from a session ${staleRulesAfterSessionEnd() ? 'survive it' : 'clear fully when it ends'}.`,
      rule: 'platform-web-ext: extensionRecordsHistory, PLAT-101',
    },
    {
      key: 'extension-unreachable',
      label: 'The shell is unreachable',
      value: `${unreachableShellMode()}: no new blocks, and existing rules expire by alarm. A mid-session extension update ${midSessionUpdateEnforcesBeforeSync() ? 'enforces before syncing' : 're-syncs before enforcing'}.`,
      rule: 'platform-web-ext: unreachableShellMode, PLAT-102',
    },
    {
      key: 'tooling',
      label: 'Where builds and data come from',
      value: `Store uploads come from ${storeUploadSource() === 'ci-artifacts' ? 'CI artifacts, not local builds' : storeUploadSource()}, and the CLI ${cliForksDataModel() ? 'forks the data model' : 'reads and writes the same local database as the app'}.`,
      rule: 'platform-web-ext: storeUploadSource, PLAT-103, PLAT-104',
    },
  ]
}

/** Every line, in one text block, for a support report the person copies themselves. */
export function browserSummary(input: BrowserCase): string {
  return [
    'What the browser install and the extension do',
    ...browserFacts(input).map((fact) => `${fact.label}: ${fact.value} (${fact.rule})`),
  ].join('\n')
}
