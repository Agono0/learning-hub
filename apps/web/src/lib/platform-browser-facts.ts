/**
 * @file platform-browser-facts.ts
 * @description What the browser install and the extension do (spec 25, T4).
 *
 * Pure: the panel hands in a case, and this file answers with the rules `platform-web-ext` and
 * `platform-pwa-edge` already own - when an install prompt may appear, what the worker does, what
 * an offline action does, what the extension is allowed to see and keep. Nothing here reads the
 * browser, and nothing is stored or sent.
 *
 * This file carries no copy: it answers with the values to interpolate, the flags that choose which
 * sentence applies, and the core tokens that name a rule's outcome. `platform-browser-copy.ts` is
 * the only place those become words, through one literal catalog call per sentence, so
 * `gen-surface-catalogs` can see every key it paints.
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

/** The sixteen questions this panel answers, in the order it answers them. */
export type BrowserFactKey =
  | 'install-prompt'
  | 'manifest'
  | 'worker'
  | 'worker-activation'
  | 'offline'
  | 'background-sync'
  | 'push'
  | 'session-only'
  | 'focus'
  | 'clipboard'
  | 'enhancement'
  | 'scope'
  | 'extension-blocking'
  | 'extension-history'
  | 'extension-unreachable'
  | 'tooling'

/** Why the install prompt is allowed or refused, as a token the copy turns into a sentence. */
export type InstallPromptReason = 'allowed' | 'installed' | 'dismissed' | 'visits'

/** One line of the answer: the values it interpolates, and which rule decided it. */
export interface BrowserFact {
  key: BrowserFactKey
  /**
   * What the sentence interpolates: counts, day counts, names, and the core tokens that name an
   * outcome (`reload-toast`, `ci-artifacts`). Never a sentence, and never a word a reader reads as
   * English.
   */
  data: Record<string, string | number | boolean>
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

/** Which of the four answers applies, and the counts the sentence needs. */
export function installPromptReason(input: BrowserCase): InstallPromptReason {
  if (installPromptAllowed(input.visits, input.dismissedDaysAgo, input.installed)) return 'allowed'
  if (input.installed) return 'installed'
  if (input.dismissedDaysAgo !== null && input.dismissedDaysAgo < INSTALL_PROMPT_DISMISS_DAYS)
    return 'dismissed'
  return 'visits'
}

/** The decisions that depend on the case in front of us. */
export function browserFacts(input: BrowserCase): BrowserFact[] {
  return [
    {
      key: 'install-prompt',
      data: {
        visits: input.visits,
        reason: installPromptReason(input),
        days: input.dismissedDaysAgo ?? 0,
        hold: INSTALL_PROMPT_DISMISS_DAYS,
        min: INSTALL_PROMPT_MIN_VISITS,
        blocks: installPromptBlocksContent(),
        max: installAffordanceMaxPerDevice(),
      },
      rule: 'platform-pwa-edge: installPromptAllowed, platform-web-ext: installAffordanceMaxPerDevice, PLAT-674, PLAT-080',
    },
    {
      key: 'manifest',
      data: {
        name: PWA_MANIFEST.name,
        display: PWA_MANIFEST.display,
        sizes: PWA_MANIFEST.iconSizes.join('|'),
      },
      rule: 'platform-web-ext: PWA_MANIFEST, PLAT-080 rule 1',
    },
    {
      key: 'worker',
      data: {
        dev: input.dev,
        registers: swRegisters(input.dev),
        surface: swUpdateSurface(),
        caches: swCachesAuthenticatedData(),
      },
      rule: 'platform-web-ext: swRegisters, PLAT-081',
    },
    {
      key: 'worker-activation',
      data: { forced: forcedReloadMidEdit(), surface: criticalUpdateSurface() },
      rule: 'platform-pwa-edge: forcedReloadMidEdit, PLAT-677',
    },
    {
      key: 'offline',
      data: {
        outcome: offlineActionOutcome(),
        feature: offlineNetworkFeature(),
        localized: offlinePageLocalized(),
      },
      rule: 'platform-web-ext: offlineActionOutcome, platform-pwa-edge: offlineNetworkFeature, PLAT-082, PLAT-675',
    },
    {
      key: 'background-sync',
      data: { periodic: periodicSyncAssumed(), fallback: noBackgroundSyncFallback() },
      rule: 'platform-pwa-edge: periodicSyncAssumed, PLAT-681',
    },
    {
      key: 'push',
      data: { syncs: pushSubscriptionSyncs(), removes: unsubscribeRemoves().join('|') },
      rule: 'platform-web-ext: pushSubscriptionSyncs, PLAT-083',
    },
    {
      key: 'session-only',
      data: {
        banner: sessionOnlyBanner(),
        recovery: evictionRecovery().join('|'),
        pretends: postEvictionPretendsData(),
      },
      rule: 'platform-web-ext: sessionOnlyBanner, platform-pwa-edge: evictionRecovery, PLAT-085, PLAT-676',
    },
    {
      key: 'focus',
      data: {
        blocks: focusPresentationBlocksSession(),
        wakeLock: wakeLockOutsideSession(),
      },
      rule: 'platform-web-ext: focusPresentationBlocksSession, PLAT-084',
    },
    {
      key: 'clipboard',
      data: { seconds: SECRET_CLIPBOARD_CLEAR_MS / 1000 },
      rule: 'platform-web-ext: SECRET_CLIPBOARD_CLEAR_MS, PLAT-086 rule 1',
    },
    {
      key: 'enhancement',
      data: {
        fsa: fileSystemAccessRequired(),
        overlay: windowControlsOverlayRequired(),
      },
      rule: 'platform-web-ext: fileSystemAccessRequired, platform-pwa-edge: windowControlsOverlayRequired, PLAT-086, PLAT-679',
    },
    {
      key: 'scope',
      data: { target: outOfScopeLinkTarget(), uninstallDeletes: uninstallDeletesServerData() },
      rule: 'platform-pwa-edge: outOfScopeLinkTarget, PLAT-678, PLAT-680',
    },
    {
      key: 'extension-blocking',
      data: {
        unpaired: input.unpaired,
        state: unpairedExtensionState(),
        mechanism: extensionBlockingMechanism(),
        shames: blockedPageShames(),
      },
      rule: 'platform-web-ext: extensionBlockingMechanism, PLAT-100, PLAT-101',
    },
    {
      key: 'extension-history',
      data: { records: extensionRecordsHistory(), stale: staleRulesAfterSessionEnd() },
      rule: 'platform-web-ext: extensionRecordsHistory, PLAT-101',
    },
    {
      key: 'extension-unreachable',
      data: { mode: unreachableShellMode(), enforces: midSessionUpdateEnforcesBeforeSync() },
      rule: 'platform-web-ext: unreachableShellMode, PLAT-102',
    },
    {
      key: 'tooling',
      data: { source: storeUploadSource(), forks: cliForksDataModel() },
      rule: 'platform-web-ext: storeUploadSource, PLAT-103, PLAT-104',
    },
  ]
}
