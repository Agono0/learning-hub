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

import { message, renderMessage, type Message } from '@learning-hub/core/i18n/message'

/** The translator's key function, as a screen hands it in. */
export type Translate = (key: string, params?: Record<string, string | number>) => string

/**
 * One line of the answer: what was decided, and which rule decided it.
 *
 * Label and value are catalog messages: this file knows the rule, the numbers and the tokens the
 * rule names, and the screen knows the language. A rule token such as `reload-toast` stays as the
 * rule writes it, in both languages, because the rule line under the answer repeats it.
 */
export interface BrowserFact {
  key: string
  label: Message
  value: Message
  rule: string
}

/** The sentence a flag picks, so a new case is an entry rather than another branch. */
function either(flag: boolean, yes: string, no: string): Message {
  return message(flag ? yes : no)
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
export function installPromptReason(input: BrowserCase): Message {
  if (installPromptAllowed(input.visits, input.dismissedDaysAgo, input.installed))
    return message('platform.browser.fact.installPrompt.allowed')
  if (input.installed) return message('platform.browser.fact.installPrompt.installed')
  if (input.dismissedDaysAgo !== null && input.dismissedDaysAgo < INSTALL_PROMPT_DISMISS_DAYS)
    return message('platform.browser.fact.installPrompt.dismissed', {
      days: input.dismissedDaysAgo,
      hold: INSTALL_PROMPT_DISMISS_DAYS,
    })
  return message('platform.browser.fact.installPrompt.visits', { min: INSTALL_PROMPT_MIN_VISITS })
}

/**
 * The decisions that depend on the case in front of us.
 *
 * Every answer is a catalog message with its values, and every conditional is a key of its own, so
 * a new case is another entry in the catalog rather than another English sentence in this file.
 */
export function browserFacts(input: BrowserCase): BrowserFact[] {
  const [iconFirst, iconSecond] = PWA_MANIFEST.iconSizes
  const [removesFirst, removesSecond] = unsubscribeRemoves()
  const [recoveryFirst, recoverySecond] = evictionRecovery()

  return [
    {
      key: 'install-prompt',
      label: message('platform.browser.fact.installPrompt.label', { visits: input.visits }),
      value: message('platform.browser.fact.installPrompt.value', {
        reason: installPromptReason(input),
        blocking: either(
          installPromptBlocksContent(),
          'platform.browser.frag.blocksContent',
          'platform.browser.frag.neverBlocksContent',
        ),
        max: installAffordanceMaxPerDevice(),
      }),
      rule: 'platform-pwa-edge: installPromptAllowed, platform-web-ext: installAffordanceMaxPerDevice, PLAT-674, PLAT-080',
    },
    {
      key: 'manifest',
      label: message('platform.browser.fact.manifest.label'),
      value: message('platform.browser.fact.manifest.value', {
        name: PWA_MANIFEST.name,
        display: PWA_MANIFEST.display,
        first: iconFirst,
        second: iconSecond,
      }),
      rule: 'platform-web-ext: PWA_MANIFEST, PLAT-080 rule 1',
    },
    {
      key: 'worker',
      label: message(
        input.dev
          ? 'platform.browser.fact.worker.label.dev'
          : 'platform.browser.fact.worker.label.prod',
      ),
      value: message('platform.browser.fact.worker.value', {
        registers: either(
          swRegisters(input.dev),
          'platform.browser.frag.registers',
          'platform.browser.frag.doesNotRegister',
        ),
        surface: swUpdateSurface(),
        caches: either(
          swCachesAuthenticatedData(),
          'platform.browser.frag.cachesAuthenticated',
          'platform.browser.frag.neverCachesAuthenticated',
        ),
      }),
      rule: 'platform-web-ext: swRegisters, PLAT-081',
    },
    {
      key: 'worker-activation',
      label: message('platform.browser.fact.workerActivation.label'),
      value: message('platform.browser.fact.workerActivation.value', {
        reload: either(
          forcedReloadMidEdit(),
          'platform.browser.frag.forcesReload',
          'platform.browser.frag.neverForcesReload',
        ),
        surface: criticalUpdateSurface(),
      }),
      rule: 'platform-pwa-edge: forcedReloadMidEdit, PLAT-677',
    },
    {
      key: 'offline',
      label: message('platform.browser.fact.offline.label'),
      value: message('platform.browser.fact.offline.value', {
        outcome: offlineActionOutcome(),
        feature: offlineNetworkFeature(),
        localized: either(
          offlinePageLocalized(),
          'platform.browser.frag.localized',
          'platform.browser.frag.englishOnly',
        ),
      }),
      rule: 'platform-web-ext: offlineActionOutcome, platform-pwa-edge: offlineNetworkFeature, PLAT-082, PLAT-675',
    },
    {
      key: 'background-sync',
      label: message('platform.browser.fact.backgroundSync.label'),
      value: message('platform.browser.fact.backgroundSync.value', {
        assumed: either(
          periodicSyncAssumed(),
          'platform.browser.frag.assumed',
          'platform.browser.frag.neverAssumed',
        ),
        fallback: noBackgroundSyncFallback(),
      }),
      rule: 'platform-pwa-edge: periodicSyncAssumed, PLAT-681',
    },
    {
      key: 'push',
      label: message('platform.browser.fact.push.label'),
      value: message('platform.browser.fact.push.value', {
        syncs: either(
          pushSubscriptionSyncs(),
          'platform.browser.frag.syncsBetweenDevices',
          'platform.browser.frag.neverSyncs',
        ),
        first: removesFirst,
        second: removesSecond,
      }),
      rule: 'platform-web-ext: pushSubscriptionSyncs, PLAT-083',
    },
    {
      key: 'session-only',
      label: message('platform.browser.fact.sessionOnly.label'),
      value: message('platform.browser.fact.sessionOnly.value', {
        banner: sessionOnlyBanner(),
        first: recoveryFirst,
        second: recoverySecond,
        pretends: either(
          postEvictionPretendsData(),
          'platform.browser.frag.pretendsData',
          'platform.browser.frag.noPretence',
        ),
      }),
      rule: 'platform-web-ext: sessionOnlyBanner, platform-pwa-edge: evictionRecovery, PLAT-085, PLAT-676',
    },
    {
      key: 'focus',
      label: message('platform.browser.fact.focus.label'),
      value: message('platform.browser.fact.focus.value', {
        blocks: either(
          focusPresentationBlocksSession(),
          'platform.browser.frag.blockSession',
          'platform.browser.frag.neverBlockSession',
        ),
        wakeLock: either(
          wakeLockOutsideSession(),
          'platform.browser.frag.wakeLockTaken',
          'platform.browser.frag.wakeLockNeverTaken',
        ),
      }),
      rule: 'platform-web-ext: focusPresentationBlocksSession, PLAT-084',
    },
    {
      key: 'clipboard',
      label: message('platform.browser.fact.clipboard.label'),
      value: message('platform.browser.fact.clipboard.value', {
        seconds: SECRET_CLIPBOARD_CLEAR_MS / 1000,
      }),
      rule: 'platform-web-ext: SECRET_CLIPBOARD_CLEAR_MS, PLAT-086 rule 1',
    },
    {
      key: 'enhancement',
      label: message('platform.browser.fact.enhancement.label'),
      value: message('platform.browser.fact.enhancement.value', {
        fs: either(
          fileSystemAccessRequired(),
          'platform.browser.frag.required',
          'platform.browser.frag.optional',
        ),
        overlay: either(
          windowControlsOverlayRequired(),
          'platform.browser.frag.required',
          'platform.browser.frag.optional',
        ),
      }),
      rule: 'platform-web-ext: fileSystemAccessRequired, platform-pwa-edge: windowControlsOverlayRequired, PLAT-086, PLAT-679',
    },
    {
      key: 'scope',
      label: message('platform.browser.fact.scope.label'),
      value: message('platform.browser.fact.scope.value', {
        target: outOfScopeLinkTarget(),
        uninstall: either(
          uninstallDeletesServerData(),
          'platform.browser.frag.uninstallDeletes',
          'platform.browser.frag.uninstallLeaves',
        ),
      }),
      rule: 'platform-pwa-edge: outOfScopeLinkTarget, PLAT-678, PLAT-680',
    },
    {
      key: 'extension-blocking',
      label: message(
        input.unpaired
          ? 'platform.browser.fact.extensionBlocking.label.unpaired'
          : 'platform.browser.fact.extensionBlocking.label.paired',
      ),
      value: input.unpaired
        ? message('platform.browser.fact.extensionBlocking.value.unpaired', {
            state: unpairedExtensionState(),
            mechanism: extensionBlockingMechanism(),
            shame: either(
              blockedPageShames(),
              'platform.browser.frag.namesAndShames',
              'platform.browser.frag.neverShames',
            ),
          })
        : message('platform.browser.fact.extensionBlocking.value.paired', {
            mechanism: extensionBlockingMechanism(),
            shame: either(
              blockedPageShames(),
              'platform.browser.frag.namesAndShames',
              'platform.browser.frag.neverShames',
            ),
          }),
      rule: 'platform-web-ext: extensionBlockingMechanism, PLAT-100, PLAT-101',
    },
    {
      key: 'extension-history',
      label: message('platform.browser.fact.extensionHistory.label'),
      value: message('platform.browser.fact.extensionHistory.value', {
        history: either(
          extensionRecordsHistory(),
          'platform.browser.frag.recorded',
          'platform.browser.frag.neverRecorded',
        ),
        rules: either(
          staleRulesAfterSessionEnd(),
          'platform.browser.frag.rulesSurvive',
          'platform.browser.frag.rulesClear',
        ),
      }),
      rule: 'platform-web-ext: extensionRecordsHistory, PLAT-101',
    },
    {
      key: 'extension-unreachable',
      label: message('platform.browser.fact.extensionUnreachable.label'),
      value: message('platform.browser.fact.extensionUnreachable.value', {
        mode: unreachableShellMode(),
        update: either(
          midSessionUpdateEnforcesBeforeSync(),
          'platform.browser.frag.enforcesBeforeSync',
          'platform.browser.frag.syncsBeforeEnforcing',
        ),
      }),
      rule: 'platform-web-ext: unreachableShellMode, PLAT-102',
    },
    {
      key: 'tooling',
      label: message('platform.browser.fact.tooling.label'),
      value: message('platform.browser.fact.tooling.value', {
        source: either(
          storeUploadSource() === 'ci-artifacts',
          'platform.browser.frag.ciArtifacts',
          'platform.browser.frag.localBuilds',
        ),
        cli: either(
          cliForksDataModel(),
          'platform.browser.frag.forksDataModel',
          'platform.browser.frag.readsSameDatabase',
        ),
      }),
      rule: 'platform-web-ext: storeUploadSource, PLAT-103, PLAT-104',
    },
  ]
}

/** Every line, in one text block, for a support report the person copies themselves. */
export function browserSummary(input: BrowserCase, t: Translate): string {
  return [
    t('platform.browser.summary.title'),
    ...browserFacts(input).map((fact) =>
      t('platform.browser.summary.line', {
        label: renderMessage(fact.label, t),
        value: renderMessage(fact.value, t),
        rule: fact.rule,
      }),
    ),
  ].join('\n')
}
