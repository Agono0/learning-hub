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

/** One line of the answer, as catalog keys and parameters: no English is composed here. */
export interface BrowserFactPart {
  /** Stable id for the row, and the suffix of its label and value keys. */
  key: string
  /** Catalog key suffix under `platform.browser.` for the label. */
  labelKey: string
  /** Catalog key suffix under `platform.browser.` for the value. */
  valueKey: string
  /** Values the sentence interpolates; a value that names another key is translated first. */
  params: Record<string, string | number>
  /** The rule that decided the answer: an id, not copy, so it is never translated. */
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

/** Why the install prompt is allowed or refused: a key and the values its sentence carries. */
export function installPromptReasonPart(input: BrowserCase): {
  valueKey: string
  params: Record<string, string | number>
} {
  if (installPromptAllowed(input.visits, input.dismissedDaysAgo, input.installed))
    return { valueKey: 'reason.allowed', params: {} }
  if (input.installed) return { valueKey: 'reason.installed', params: {} }
  if (input.dismissedDaysAgo !== null && input.dismissedDaysAgo < INSTALL_PROMPT_DISMISS_DAYS)
    return {
      valueKey: 'reason.dismissed',
      params: { days: input.dismissedDaysAgo, hold: INSTALL_PROMPT_DISMISS_DAYS },
    }
  return { valueKey: 'reason.visits', params: { needed: INSTALL_PROMPT_MIN_VISITS } }
}

/**
 * The decisions that depend on the case in front of us, as keys the catalog owns.
 *
 * `browserFacts` used to compose these sentences in English and the panel painted them, so an
 * Arabic reader got an English page inside an Arabic app. The sentences live in the `l8d-platform`
 * lane in both languages now, and this file only decides which key answers the case and which
 * words the sentence is built from. A word that a rule returns (`mirrors` / `stays put`) is its
 * own key, so the test can prove the sentence and every word in it exist in both languages.
 */
export function browserFactParts(input: BrowserCase): BrowserFactPart[] {
  const reason = installPromptReasonPart(input)
  const storeSource = storeUploadSource()

  return [
    {
      key: 'install-prompt',
      labelKey: 'fact.installPrompt.label',
      valueKey: 'fact.installPrompt.value',
      params: {
        visits: input.visits,
        reason: reason.valueKey,
        ...reason.params,
        blocks: installPromptBlocksContent() ? 'word.blocksContent' : 'word.neverBlocksContent',
        max: installAffordanceMaxPerDevice(),
      },
      rule: 'platform-pwa-edge: installPromptAllowed, platform-web-ext: installAffordanceMaxPerDevice, PLAT-674, PLAT-080',
    },
    {
      key: 'manifest',
      labelKey: 'fact.manifest.label',
      valueKey: 'fact.manifest.value',
      params: {
        name: PWA_MANIFEST.name,
        display: PWA_MANIFEST.display,
        sizes: PWA_MANIFEST.iconSizes.join(', '),
      },
      rule: 'platform-web-ext: PWA_MANIFEST, PLAT-080 rule 1',
    },
    {
      key: 'worker',
      labelKey: input.dev ? 'fact.worker.label.dev' : 'fact.worker.label.prod',
      valueKey: 'fact.worker.value',
      params: {
        registers: swRegisters(input.dev) ? 'word.registers' : 'word.doesNotRegister',
        surface: swUpdateSurface(),
        caches: swCachesAuthenticatedData() ? 'word.cachesAuth' : 'word.neverCachesAuth',
      },
      rule: 'platform-web-ext: swRegisters, PLAT-081',
    },
    {
      key: 'worker-activation',
      labelKey: 'fact.workerActivation.label',
      valueKey: 'fact.workerActivation.value',
      params: {
        reload: forcedReloadMidEdit() ? 'word.forcesReload' : 'word.neverForcesReload',
        surface: criticalUpdateSurface(),
      },
      rule: 'platform-pwa-edge: forcedReloadMidEdit, PLAT-677',
    },
    {
      key: 'offline',
      labelKey: 'fact.offline.label',
      valueKey: 'fact.offline.value',
      params: {
        outcome: offlineActionOutcome(),
        feature: offlineNetworkFeature(),
        localized: offlinePageLocalized() ? 'word.localized' : 'word.englishOnly',
      },
      rule: 'platform-web-ext: offlineActionOutcome, platform-pwa-edge: offlineNetworkFeature, PLAT-082, PLAT-675',
    },
    {
      key: 'background-sync',
      labelKey: 'fact.backgroundSync.label',
      valueKey: 'fact.backgroundSync.value',
      params: {
        assumed: periodicSyncAssumed() ? 'word.assumed' : 'word.neverAssumed',
        fallback: noBackgroundSyncFallback(),
      },
      rule: 'platform-pwa-edge: periodicSyncAssumed, PLAT-681',
    },
    {
      key: 'push',
      labelKey: 'fact.push.label',
      valueKey: 'fact.push.value',
      params: {
        syncs: pushSubscriptionSyncs() ? 'word.syncsBetweenDevices' : 'word.neverSyncsOrExports',
        removes: unsubscribeRemoves().join(', '),
      },
      rule: 'platform-web-ext: pushSubscriptionSyncs, PLAT-083',
    },
    {
      key: 'session-only',
      labelKey: 'fact.sessionOnly.label',
      valueKey: 'fact.sessionOnly.value',
      params: {
        banner: sessionOnlyBanner(),
        recovery: evictionRecovery().join(', '),
        pretends: postEvictionPretendsData() ? 'word.presentsData' : 'word.nothingPretends',
      },
      rule: 'platform-web-ext: sessionOnlyBanner, platform-pwa-edge: evictionRecovery, PLAT-085, PLAT-676',
    },
    {
      key: 'focus',
      labelKey: 'fact.focus.label',
      valueKey: 'fact.focus.value',
      params: {
        block: focusPresentationBlocksSession() ? 'word.blockSession' : 'word.neverBlock',
        wakeLock: wakeLockOutsideSession() ? 'word.taken' : 'word.neverTaken',
      },
      rule: 'platform-web-ext: focusPresentationBlocksSession, PLAT-084',
    },
    {
      key: 'clipboard',
      labelKey: 'fact.clipboard.label',
      valueKey: 'fact.clipboard.value',
      params: { seconds: SECRET_CLIPBOARD_CLEAR_MS / 1000 },
      rule: 'platform-web-ext: SECRET_CLIPBOARD_CLEAR_MS, PLAT-086 rule 1',
    },
    {
      key: 'enhancement',
      labelKey: 'fact.enhancement.label',
      valueKey: 'fact.enhancement.value',
      params: {
        fs: fileSystemAccessRequired() ? 'word.required' : 'word.optional',
        overlay: windowControlsOverlayRequired() ? 'word.required' : 'word.optional',
      },
      rule: 'platform-web-ext: fileSystemAccessRequired, platform-pwa-edge: windowControlsOverlayRequired, PLAT-086, PLAT-679',
    },
    {
      key: 'scope',
      labelKey: 'fact.scope.label',
      valueKey: 'fact.scope.value',
      params: {
        target: outOfScopeLinkTarget(),
        uninstall: uninstallDeletesServerData()
          ? 'word.deletesServerData'
          : 'word.leavesServerData',
      },
      rule: 'platform-pwa-edge: outOfScopeLinkTarget, PLAT-678, PLAT-680',
    },
    {
      key: 'extension-blocking',
      labelKey: input.unpaired
        ? 'fact.extensionBlocking.label.unpaired'
        : 'fact.extensionBlocking.label.paired',
      valueKey: input.unpaired
        ? 'fact.extensionBlocking.value.unpaired'
        : 'fact.extensionBlocking.value.paired',
      params: {
        state: unpairedExtensionState(),
        mechanism: extensionBlockingMechanism(),
        shames: blockedPageShames() ? 'word.namesAndShames' : 'word.neverShames',
      },
      rule: 'platform-web-ext: extensionBlockingMechanism, PLAT-100, PLAT-101',
    },
    {
      key: 'extension-history',
      labelKey: 'fact.extensionHistory.label',
      valueKey: 'fact.extensionHistory.value',
      params: {
        history: extensionRecordsHistory() ? 'word.recorded' : 'word.neverRecorded',
        stale: staleRulesAfterSessionEnd() ? 'word.survive' : 'word.clearFully',
      },
      rule: 'platform-web-ext: extensionRecordsHistory, PLAT-101',
    },
    {
      key: 'extension-unreachable',
      labelKey: 'fact.extensionUnreachable.label',
      valueKey: 'fact.extensionUnreachable.value',
      params: {
        mode: unreachableShellMode(),
        update: midSessionUpdateEnforcesBeforeSync()
          ? 'word.enforcesBeforeSync'
          : 'word.resyncsBeforeEnforcing',
      },
      rule: 'platform-web-ext: unreachableShellMode, PLAT-102',
    },
    {
      key: 'tooling',
      labelKey: 'fact.tooling.label',
      valueKey: 'fact.tooling.value',
      params: {
        source: storeSource === 'ci-artifacts' ? 'word.ciArtifacts' : storeSource,
        cli: cliForksDataModel() ? 'word.forksDataModel' : 'word.sameLocalDb',
      },
      rule: 'platform-web-ext: storeUploadSource, PLAT-103, PLAT-104',
    },
  ]
}
