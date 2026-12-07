/**
 * @file platform-surface-facts.ts
 * @description How the app behaves on the screen and in the window it is running in (spec 25, T4).
 *
 * Pure: the panel hands in a case, and this file answers with the rules `platform-screens`,
 * `platform-window`, `platform-desktop`, `platform-mobile` and `platform-webview` already own -
 * what the layout does at each width, what a window remembers, what the desktop and mobile builds
 * do differently, and what the embedded webview allows. Nothing here reads the machine, and
 * nothing is stored or sent.
 */
import {
  EVICTION_STATES,
  QUOTA_WARNING_RATIO,
  THREE_PANE_MIN_WIDTH,
  TWO_PANE_MIN_WIDTH,
  hingeAssumed,
  paneLayout,
  persistenceRequested,
  postureChangeLosesState,
  quotaPressurePauses,
  quotaPressureTouchesUserData,
  rtlMirrorsPanes,
  sceneRestorationScope,
} from '@learning-hub/core/platform-screens'
import {
  TRAY_ACTIONS,
  closeAction,
  escInFullscreen,
  minimizeRestoreFidelity,
  onDisplaySleep,
  restoreGeometry,
  restoreWindowMode,
  scrollStateScope,
  secondLaunch,
  secondaryWindowAllowed,
  sheetOutlivesParent,
  trayAvailable,
  vaultStateScope,
  wakePresentsStaleFrame,
  type SecondLaunchAction,
} from '@learning-hub/core/platform-window'
import {
  LOOPBACK_MAX_CONNECTIONS,
  LOOPBACK_MAX_HEAD_BYTES,
  LOOPBACK_PORT,
  closeBehavior,
  deepLinkPayloadExecuted,
  globalHotkeyInExclusiveFullscreen,
  hardeningEnabledSilently,
  hardeningRegistryScope,
  hardeningRestoreGuarantee,
  idleReadFailure,
  idleTimeSilentlyAbsorbed,
  linuxIdleGate,
  loopbackBindsTo,
  macOsSigningRequired,
  pairingTokenSyncs,
  quitAlwaysQuits,
  shortcutConflictHandling,
  tokenComparison,
  uninstallKeepsUserDataByDefault,
  unsignedUpdateFallback,
  unknownDeepLinkRoute,
  updatePathsCoordinate,
  windowStateSyncs,
  windowsInstallMode,
} from '@learning-hub/core/platform-desktop'
import {
  BACK_ORDER,
  HAPTIC_PATTERNS,
  WATCHER_OBSERVES,
  WIDGET_KINDS,
  backDuringFocusSession,
  enumeratesShareTargets,
  formFactorExclusiveFeatures,
  hapticsAvailable,
  hapticsShowErrors,
  iosDiscoveryRunsInBackground,
  iosHardLockClaimed,
  lockTaskAllowlistValid,
  lockdownFailureMode,
  midSessionPenalty,
  missingCounterpartUi,
  shareDuringFocusSession,
  sideload,
  sideloadSupported,
  staleWidgetDeepLink,
  tier1Enabled,
  unqueryableStatus,
  watcherCollectsContent,
  widgetShowsContent,
  type CurrentPlatform,
} from '@learning-hub/core/platform-mobile'
import {
  CAPABILITY_FILES,
  MIN_WINDOW_SIZE,
  TARGET_CSP,
  blockedNavigationLog,
  capabilityGrantValid,
  crashKillsShell,
  crashRecovery,
  cspAllowsUnsafeEval,
  downloadRoute,
  httpAllowed,
  lockSurvivesReload,
  lostOriginView,
  memoryPressureAction,
  midSessionUpdateEffect,
  mixedContentAllowed,
  navigationDecision,
  pinchZoomEnabled,
  shellAppliesOwnScaling,
  shellOverridesForcedColors,
  webviewUpdateNotifiesUser,
  webviewVersionAction,
  windowOpenDecision,
} from '@learning-hub/core/platform-webview'
import {
  DIFFERENCE_AREAS,
  SHELLS,
  differenceTable,
  recordShellFields,
  sessionFields,
  statesUnavailable,
  type Shell,
} from '@learning-hub/core/shells/shells'
import {
  askPermission,
  backgroundAudioLine,
  onPlatformStop,
  shellGainChange,
  whenCannotContinue,
} from '@learning-hub/core/shells/shell-audio'
import { remap, remapsSync, withAlternative } from '@learning-hub/core/shells/shortcuts'
import {
  FEATURE_TABLE,
  PROHIBITED_WORDING,
  blocksSession,
  shortcutEntryFor,
  shown as shellFeatureShown,
  tableCovers,
} from '@learning-hub/core/shells/unavailable'
import {
  fullScreen,
  minimised,
  onFullScreenChange,
  tabFullScreenHelp,
  widget,
  widgetControlCalls,
} from '@learning-hub/core/shells/window-behaviour'
import {
  asksToKeepTabFocused,
  claimsBackgroundAudio,
  elapsed as backgroundTabElapsed,
  onAudioSuspended,
  onReturn,
  recordedAt,
  warnsAboutThrottling,
} from '@learning-hub/core/shells/background-tab'
import {
  PARITY_STATEMENT,
  PROHIBITED_PHRASES,
  describedAs,
  whereShown,
  wordingCheck as parityWordingCheck,
} from '@learning-hub/core/shells/parity-statement'

/** Which question a line answers, so the panel can head it. */
export type SurfaceGroup = 'layout' | 'window' | 'desktop' | 'mobile' | 'webview' | 'shells'

import { message, renderMessage, type Message } from '@learning-hub/core/i18n/message'

/** The translator's key function, as a screen hands it in. */
export type Translate = (key: string, params?: Record<string, string | number>) => string

/**
 * One line of the answer: what was decided, and which rule decided it.
 *
 * Label and value are catalog messages: this file knows the rule, the shell and the counters, the
 * screen knows the language. A token the rule names (`corner-control`, `auto-reload`) stays as the
 * rule writes it, in both languages, because the rule line under the answer repeats it.
 */
export interface SurfaceFact {
  key: string
  group: SurfaceGroup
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
  return message('platform.surface.token.literal', { token: value })
}

/** The app origin the shell loads; anything else is somebody else's page. */
export const APP_ORIGIN = 'https://app.learning-hub.example'

/** The parity statement, rendered above the shell differences table (AMB-3606 rule 1). */
export const SHELL_PARITY_STATEMENT = PARITY_STATEMENT

/** The build the case describes maps to one of the three shells (AMB-3600 rule 1). */
export function shellForPlatform(platform: CurrentPlatform): Shell {
  if (platform === 'desktop') return 'desktop'
  if (platform === 'android' || platform === 'ios') return 'phone'
  return 'tab'
}

/**
 * The shell this page is running in, from the user agent and whether the native shell is
 * present. A server render has no navigator, so it says `tab` - the shell a plain browser
 * page always is. Never guesses a shell it cannot see.
 */
export function detectShell(userAgent: string | null, nativeShell: boolean): Shell {
  const ua = userAgent ?? ''
  const phone = /android|iphone|ipad|ipod|mobile/i.test(ua)
  if (nativeShell) return phone ? 'phone' : 'desktop'
  return phone ? 'phone' : 'tab'
}

/** The case the panel asks about. Every field is something a person can set. */
export interface SurfaceCase {
  /** Viewport width in logical pixels. */
  viewportWidth: number
  /** The display the window is on, in logical pixels. */
  screenWidth: number
  screenHeight: number
  /** Whether the saved window position would be off every display. */
  savedWindowOffscreen: boolean
  /** Whether the saved window mode was fullscreen. */
  savedFullscreen: boolean
  /** Whether the display the window was saved on is still connected. */
  savedDisplayConnected: boolean
  /** Whether the person asked the app to keep running in the tray. */
  keepRunningInBackground: boolean
  /** Whether a session or a sync is live. */
  sessionOrSyncActive: boolean
  /** Whether a modal is open. */
  modalOpen: boolean
  /** What the instance was doing when it was launched a second time. */
  secondLaunchState: 'running-unlocked' | 'running-locked' | 'stale-marker'
  /** A link to open from inside the shell. */
  linkUrl: string
  /** Webview crashes inside the reload window. */
  webviewCrashes: number
  /** Whether the webview is below the minimum version. */
  belowMinimumWebview: boolean
  /** Whether the webview is over its memory budget. */
  overMemoryBudget: boolean
  /** Whether caches are trimmable when it is. */
  cachesTrimmable: boolean
  /** Which build is running. */
  platform: CurrentPlatform
  /** Android device-owner status, which tier 1 needs. */
  deviceOwner: boolean
  /** Android lock-task permission, which tier 1 needs. */
  lockTaskPermitted: boolean
  /** Whether the sideload grant is present. */
  sideloadGrant: boolean
  /** Whether real data exists, which persistence needs. */
  hasRealData: boolean
  /** Whether the browser is in private mode. */
  privateMode: boolean
}

/** A starting case: a full-size window on a 1920x1080 display, nothing unusual. */
export function defaultSurfaceCase(): SurfaceCase {
  return {
    viewportWidth: THREE_PANE_MIN_WIDTH,
    screenWidth: 1920,
    screenHeight: 1080,
    savedWindowOffscreen: false,
    savedFullscreen: false,
    savedDisplayConnected: true,
    keepRunningInBackground: false,
    sessionOrSyncActive: false,
    modalOpen: false,
    secondLaunchState: 'running-unlocked',
    linkUrl: 'https://example.com/article',
    webviewCrashes: 0,
    belowMinimumWebview: false,
    overMemoryBudget: false,
    cachesTrimmable: true,
    platform: 'web',
    deviceOwner: false,
    lockTaskPermitted: false,
    sideloadGrant: false,
    hasRealData: true,
    privateMode: false,
  }
}

const SECOND_LAUNCH_TEXT: Record<SecondLaunchAction, string> = {
  'focus-and-forward': 'platform.surface.fact.secondLaunch.focusAndForward',
  'queue-until-unlock': 'platform.surface.fact.secondLaunch.queueUntilUnlock',
  'start-fresh': 'platform.surface.fact.secondLaunch.startFresh',
}

/** The decisions that depend on the case in front of us. */
export function surfaceFacts(input: SurfaceCase): SurfaceFact[] {
  const layout = paneLayout(input.viewportWidth)
  const saved = input.savedWindowOffscreen
    ? { x: input.screenWidth + 400, y: 120, width: 1200, height: 800 }
    : { x: 120, y: 120, width: 1200, height: 800 }
  const restored = restoreGeometry(saved, [
    { x: 0, y: 0, width: input.screenWidth, height: input.screenHeight },
  ])
  const mode = restoreWindowMode(
    input.savedFullscreen ? 'fullscreen' : 'normal',
    input.savedDisplayConnected,
  )
  const sideloadResult = sideload(input.sideloadGrant, 'session-1')
  const navigation = navigationDecision(input.linkUrl, APP_ORIGIN)
  const memory = memoryPressureAction(input.overMemoryBudget, input.cachesTrimmable)
  const shell = shellForPlatform(input.platform)
  const session = sessionFields()
  const screen = fullScreen()
  const screenChange = onFullScreenChange()
  const tray = minimised(shell, 600)
  const homeWidget = widget(600)
  const unavailable = Object.keys(FEATURE_TABLE).map((feature) => {
    const state = shellFeatureShown(feature, shell)
    return `${feature.replace(/-/g, ' ')}: ${state.state}`
  })
  const coverage = tableCovers(Object.keys(FEATURE_TABLE))
  const exampleMap = [withAlternative('Quick capture', 'mod+shift+c', 'Ctrl+Alt+C')]
  const clash = remap(exampleMap, 'New note', 'mod+shift+c')
  const tick = backgroundTabElapsed({ startedAtMs: 0, nowMs: 61_000 })
  const suspended = onAudioSuspended()
  const back = onReturn()
  const due = recordedAt('2026-12-04T10:00:00.000Z', '2026-12-04T10:00:25.000Z')
  const parity = parityWordingCheck(PARITY_STATEMENT)

  return [
    {
      key: 'panes',
      group: 'layout',
      label: message('platform.surface.fact.panes.label', { width: input.viewportWidth }),
      value: message('platform.surface.fact.panes.value', {
        layout,
        two: TWO_PANE_MIN_WIDTH,
        three: THREE_PANE_MIN_WIDTH,
      }),
      rule: 'platform-screens: paneLayout, PLAT-370 rule 1',
    },
    {
      key: 'rtl',
      group: 'layout',
      label: message('platform.surface.fact.rtl.label'),
      value: message(
        rtlMirrorsPanes()
          ? 'platform.surface.fact.rtl.value.mirrors'
          : 'platform.surface.fact.rtl.value.stay',
      ),
      rule: 'platform-screens: rtlMirrorsPanes, PLAT-370 rule 3',
    },
    {
      key: 'posture',
      group: 'layout',
      label: message('platform.surface.fact.posture.label'),
      value: message('platform.surface.fact.posture.value', {
        state: either(
          postureChangeLosesState(),
          'platform.surface.frag.stateLost',
          'platform.surface.frag.stateKept',
        ),
        hinge: either(
          hingeAssumed(),
          'platform.surface.frag.hingeAssumed',
          'platform.surface.frag.hingeNone',
        ),
        scope: sceneRestorationScope(),
      }),
      rule: 'platform-screens: postureChangeLosesState, PLAT-370, PLAT-371',
    },
    {
      key: 'persistence',
      group: 'layout',
      label: message('platform.surface.fact.persistence.label'),
      value: message(
        input.privateMode
          ? 'platform.surface.fact.persistence.value.private'
          : 'platform.surface.fact.persistence.value.public',
        {
          asked: either(
            persistenceRequested(input.hasRealData, input.privateMode),
            'platform.surface.frag.asked',
            'platform.surface.frag.notAsked',
          ),
          states: EVICTION_STATES.map(token),
        },
      ),
      rule: 'platform-screens: persistenceRequested, PLAT-401',
    },
    {
      key: 'quota',
      group: 'layout',
      label: message('platform.surface.fact.quota.label'),
      value: message('platform.surface.fact.quota.value', {
        percent: Math.round(QUOTA_WARNING_RATIO * 100),
        pauses: quotaPressurePauses().map(token),
        userData: either(
          quotaPressureTouchesUserData(),
          'platform.surface.frag.userDataPaused',
          'platform.surface.frag.userDataUntouched',
        ),
      }),
      rule: 'platform-screens: quotaPressurePauses, PLAT-400',
    },
    {
      key: 'geometry',
      group: 'window',
      label: message(
        input.savedWindowOffscreen
          ? 'platform.surface.fact.geometry.label.offscreen'
          : 'platform.surface.fact.geometry.label.visible',
      ),
      value: message('platform.surface.fact.geometry.value', {
        x: restored.x,
        y: restored.y,
        width: restored.width,
        height: restored.height,
      }),
      rule: 'platform-window: restoreGeometry, PLAT-240 rule 2, PLAT-562 rule 2',
    },
    {
      key: 'window-mode',
      group: 'window',
      label: message('platform.surface.fact.windowMode.label'),
      value: message(
        mode === 'fullscreen'
          ? 'platform.surface.fact.windowMode.value.restored'
          : input.savedFullscreen
            ? 'platform.surface.fact.windowMode.value.fallsBack'
            : 'platform.surface.fact.windowMode.value.normal',
      ),
      rule: 'platform-window: restoreWindowMode, PLAT-562 rule 3',
    },
    {
      key: 'second-launch',
      group: 'window',
      label: message('platform.surface.fact.secondLaunch.label'),
      value: message(SECOND_LAUNCH_TEXT[secondLaunch(input.secondLaunchState)]),
      rule: 'platform-window: secondLaunch, PLAT-241',
    },
    {
      key: 'close',
      group: 'window',
      label: message(
        input.keepRunningInBackground
          ? 'platform.surface.fact.close.label.tray'
          : 'platform.surface.fact.close.label.default',
      ),
      value: message('platform.surface.fact.close.value', {
        action: either(
          closeAction(input.keepRunningInBackground) === 'keep-in-tray',
          'platform.surface.frag.keepsRunning',
          'platform.surface.frag.quits',
        ),
        tray: TRAY_ACTIONS.map(token),
        availability: either(
          trayAvailable(false),
          'platform.surface.frag.trayShows',
          'platform.surface.frag.trayNone',
        ),
      }),
      rule: 'platform-window: closeAction, PLAT-242',
    },
    {
      key: 'secondary-window',
      group: 'window',
      label: message('platform.surface.fact.secondaryWindow.label'),
      value: message('platform.surface.fact.secondaryWindow.value', {
        allowed: secondaryWindowAllowed(),
        outlives: either(
          sheetOutlivesParent(),
          'platform.surface.frag.outlives',
          'platform.surface.frag.neverOutlives',
        ),
      }),
      rule: 'platform-window: secondaryWindowAllowed, PLAT-243',
    },
    {
      key: 'display-sleep',
      group: 'window',
      label: message('platform.surface.fact.displaySleep.label'),
      value: message('platform.surface.fact.displaySleep.value', {
        rendering: either(
          onDisplaySleep() === 'pause-rendering',
          'platform.surface.frag.renderingPauses',
          'platform.surface.frag.renderingContinues',
        ),
        waking: either(
          wakePresentsStaleFrame(),
          'platform.surface.frag.wakingStale',
          'platform.surface.frag.wakingFresh',
        ),
      }),
      rule: 'platform-window: onDisplaySleep, PLAT-564',
    },
    {
      key: 'escape',
      group: 'window',
      label: message(
        input.modalOpen
          ? 'platform.surface.fact.escape.label.modal'
          : 'platform.surface.fact.escape.label.fullscreen',
      ),
      value: message(
        escInFullscreen(input.modalOpen) === 'consume'
          ? 'platform.surface.fact.escape.value.modal'
          : 'platform.surface.fact.escape.value.fullscreen',
      ),
      rule: 'platform-window: escInFullscreen, PLAT-565 rule 4',
    },
    {
      key: 'shared-state',
      group: 'window',
      label: message('platform.surface.fact.sharedState.label'),
      value: message('platform.surface.fact.sharedState.value', {
        vault: vaultStateScope(),
        scroll: scrollStateScope(),
        restore: minimizeRestoreFidelity(),
      }),
      rule: 'platform-window: vaultStateScope, PLAT-569, PLAT-568',
    },
    {
      key: 'desktop-install',
      group: 'desktop',
      label: message('platform.surface.fact.desktopInstall.label'),
      value: message('platform.surface.fact.desktopInstall.value', {
        mode: windowsInstallMode(),
        uninstall: either(
          uninstallKeepsUserDataByDefault(),
          'platform.surface.frag.uninstallKeeps',
          'platform.surface.frag.uninstallRemoves',
        ),
        signature: either(
          unsignedUpdateFallback(),
          'platform.surface.frag.signatureUnsigned',
          'platform.surface.frag.signatureRefuses',
        ),
      }),
      rule: 'platform-desktop: windowsInstallMode, PLAT-040, PLAT-041',
    },
    {
      key: 'desktop-close',
      group: 'desktop',
      label: message(
        input.sessionOrSyncActive
          ? 'platform.surface.fact.desktopClose.label.active'
          : 'platform.surface.fact.desktopClose.label.idle',
      ),
      value: message('platform.surface.fact.desktopClose.value', {
        close: either(
          closeBehavior(input.sessionOrSyncActive) === 'hide-window',
          'platform.surface.frag.closeHides',
          'platform.surface.frag.closeQuits',
        ),
        quit: either(
          quitAlwaysQuits(),
          'platform.surface.frag.quitAlways',
          'platform.surface.frag.quitRefused',
        ),
        windowState: either(
          windowStateSyncs(),
          'platform.surface.frag.windowStateSyncs',
          'platform.surface.frag.windowStateLocal',
        ),
      }),
      rule: 'platform-desktop: closeBehavior, PLAT-061 rule 4, PLAT-042',
    },
    {
      key: 'desktop-loopback',
      group: 'desktop',
      label: message('platform.surface.fact.loopback.label'),
      value: message('platform.surface.fact.loopback.value', {
        binds: loopbackBindsTo(),
        port: LOOPBACK_PORT,
        compare: tokenComparison(),
        head: LOOPBACK_MAX_HEAD_BYTES,
        connections: LOOPBACK_MAX_CONNECTIONS,
        token: either(
          pairingTokenSyncs(),
          'platform.surface.frag.tokenSyncs',
          'platform.surface.frag.tokenStays',
        ),
      }),
      rule: 'platform-desktop: loopbackBindsTo, PLAT-047',
    },
    {
      key: 'desktop-hardening',
      group: 'desktop',
      label: message('platform.surface.fact.hardening.label'),
      value: message('platform.surface.fact.hardening.value', {
        scope: hardeningRegistryScope(),
        enabled: either(
          hardeningEnabledSilently(),
          'platform.surface.frag.hardeningSilent',
          'platform.surface.frag.hardeningOptIn',
        ),
        restore: hardeningRestoreGuarantee(),
      }),
      rule: 'platform-desktop: hardeningRegistryScope, PLAT-046',
    },
    {
      key: 'desktop-idle',
      group: 'desktop',
      label: message('platform.surface.fact.idle.label'),
      value: message('platform.surface.fact.idle.value', {
        available: idleReadFailure().available,
        idleMs: idleReadFailure().idleMs,
        deadTime: either(
          idleTimeSilentlyAbsorbed(),
          'platform.surface.frag.deadTimeAbsorbed',
          'platform.surface.frag.deadTimeClassified',
        ),
        gate: linuxIdleGate(),
      }),
      rule: 'platform-desktop: idleReadFailure, PLAT-043, PLAT-063',
    },
    {
      key: 'deep-link',
      group: 'desktop',
      label: message('platform.surface.fact.deepLink.label'),
      value: message('platform.surface.fact.deepLink.value', {
        route: unknownDeepLinkRoute(),
        payload: either(
          deepLinkPayloadExecuted(),
          'platform.surface.frag.payloadRuns',
          'platform.surface.frag.payloadNever',
        ),
        signing: either(
          macOsSigningRequired(),
          'platform.surface.frag.signingRequired',
          'platform.surface.frag.signingOptional',
        ),
      }),
      rule: 'platform-desktop: unknownDeepLinkRoute, PLAT-048, PLAT-060',
    },
    {
      key: 'haptics',
      group: 'mobile',
      label: message('platform.surface.fact.haptics.label', { platform: input.platform }),
      value: message(
        hapticsAvailable(input.platform)
          ? 'platform.surface.fact.haptics.value.available'
          : 'platform.surface.fact.haptics.value.noop',
        {
          pattern: HAPTIC_PATTERNS.light.join('/'),
          errors: either(
            hapticsShowErrors(),
            'platform.surface.frag.errorsShown',
            'platform.surface.frag.errorsNever',
          ),
        },
      ),
      rule: 'platform-mobile: hapticsAvailable, PLAT-002',
    },
    {
      key: 'tier1',
      group: 'mobile',
      label: message('platform.surface.fact.tier1.label'),
      value: message('platform.surface.fact.tier1.value', {
        enabled: either(
          tier1Enabled(input.deviceOwner, input.lockTaskPermitted),
          'platform.surface.frag.enabled',
          'platform.surface.frag.off',
        ),
        allowlist: either(
          lockTaskAllowlistValid(['com.android.dialer'], 'com.android.dialer'),
          'platform.surface.frag.allowlistHasDialer',
          'platform.surface.frag.allowlistMissesDialer',
        ),
      }),
      rule: 'platform-mobile: tier1Enabled, PLAT-004, PLAT-005',
    },
    {
      key: 'sideload',
      group: 'mobile',
      label: message(
        input.sideloadGrant
          ? 'platform.surface.fact.sideload.label.grant'
          : 'platform.surface.fact.sideload.label.noGrant',
      ),
      value:
        'consentRequired' in sideloadResult
          ? message('platform.surface.fact.sideload.value.consent', {
              platform: input.platform,
              supported: either(
                sideloadSupported(input.platform),
                'platform.surface.frag.yes',
                'platform.surface.frag.no',
              ),
            })
          : message('platform.surface.fact.sideload.value.installs', {
              session: sideloadResult.sessionId,
            }),
      rule: 'platform-mobile: sideload, PLAT-007, PLAT-024',
    },
    {
      key: 'back',
      group: 'mobile',
      label: message('platform.surface.fact.back.label'),
      value: message('platform.surface.fact.back.value', {
        order: BACK_ORDER.join(' -> '),
        during: either(
          backDuringFocusSession() === 'early-exit-gate',
          'platform.surface.frag.backGate',
          'platform.surface.frag.backExits',
        ),
      }),
      rule: 'platform-mobile: BACK_ORDER, PLAT-008',
    },
    {
      key: 'widgets',
      group: 'mobile',
      label: message('platform.surface.fact.widgets.label'),
      value: message('platform.surface.fact.widgets.value', {
        kinds: WIDGET_KINDS.map(token),
        content: either(
          widgetShowsContent(),
          'platform.surface.frag.widgetShowsContent',
          'platform.surface.frag.widgetCountsOnly',
        ),
        stale: staleWidgetDeepLink(),
      }),
      rule: 'platform-mobile: WIDGET_KINDS, PLAT-010, PLAT-025',
    },
    {
      key: 'honest-limits',
      group: 'mobile',
      label: message('platform.surface.fact.honestLimits.label'),
      value: message('platform.surface.fact.honestLimits.value', {
        hardLock: either(
          iosHardLockClaimed(),
          'platform.surface.frag.hardLockClaimed',
          'platform.surface.frag.hardLockNotClaimed',
        ),
        penalty: either(
          midSessionPenalty(),
          'platform.surface.frag.midSessionPenalised',
          'platform.surface.frag.midSessionNotPunished',
        ),
        counterpart: missingCounterpartUi(),
        discovery: either(
          iosDiscoveryRunsInBackground(),
          'platform.surface.frag.discoveryBackground',
          'platform.surface.frag.discoveryForeground',
        ),
      }),
      rule: 'platform-mobile: iosHardLockClaimed, PLAT-020, PLAT-023, PLAT-026',
    },
    {
      key: 'navigation',
      group: 'webview',
      label: message('platform.surface.fact.navigation.label', { link: input.linkUrl }),
      value:
        navigation === 'app-origin'
          ? message('platform.surface.fact.navigation.value.inside')
          : message('platform.surface.fact.navigation.value.outside', {
              open: windowOpenDecision(input.linkUrl, APP_ORIGIN),
              log: blockedNavigationLog(input.linkUrl),
            }),
      rule: 'platform-webview: navigationDecision, PLAT-132 rule 4, PLAT-581',
    },
    {
      key: 'csp',
      group: 'webview',
      label: message('platform.surface.fact.csp.label'),
      value: message('platform.surface.fact.csp.value', {
        targets: Object.keys(TARGET_CSP).map(token),
        unsafeEval: either(
          cspAllowsUnsafeEval(),
          'platform.surface.frag.unsafeEvalAllowed',
          'platform.surface.frag.unsafeEvalNever',
        ),
        mixed: either(
          mixedContentAllowed(true),
          'platform.surface.frag.mixedAllowed',
          'platform.surface.frag.mixedBlocked',
        ),
      }),
      rule: 'platform-webview: TARGET_CSP, PLAT-131, PLAT-582',
    },
    {
      key: 'webview-crash',
      group: 'webview',
      label: message('platform.surface.fact.webviewCrash.label', { count: input.webviewCrashes }),
      value: message('platform.surface.fact.webviewCrash.value', {
        recovery: either(
          crashRecovery(input.webviewCrashes) === 'auto-reload',
          'platform.surface.frag.autoReload',
          'platform.surface.frag.errorView',
        ),
        shell: either(
          crashKillsShell(),
          'platform.surface.frag.shellDown',
          'platform.surface.frag.shellUp',
        ),
        lock: either(
          lockSurvivesReload(),
          'platform.surface.frag.lockSurvives',
          'platform.surface.frag.lockLost',
        ),
      }),
      rule: 'platform-webview: crashRecovery, PLAT-321, PLAT-578',
    },
    {
      key: 'memory-pressure',
      group: 'webview',
      label: message(
        input.overMemoryBudget
          ? 'platform.surface.fact.memoryPressure.label.over'
          : 'platform.surface.fact.memoryPressure.label.inside',
      ),
      value: message(
        memory === 'trim-caches'
          ? 'platform.surface.fact.memoryPressure.value.trim'
          : 'platform.surface.fact.memoryPressure.value.crash',
      ),
      rule: 'platform-webview: memoryPressureAction, PLAT-580 rule 1',
    },
    {
      key: 'webview-version',
      group: 'webview',
      label: message(
        input.belowMinimumWebview
          ? 'platform.surface.fact.webviewVersion.label.below'
          : 'platform.surface.fact.webviewVersion.label.current',
      ),
      value: message('platform.surface.fact.webviewVersion.value', {
        action: either(
          webviewVersionAction(input.belowMinimumWebview) === 'update-prompt',
          'platform.surface.frag.updatePrompt',
          'platform.surface.frag.noPrompt',
        ),
        effect: midSessionUpdateEffect(),
        notified: either(
          webviewUpdateNotifiesUser(),
          'platform.surface.frag.notified',
          'platform.surface.frag.notNotified',
        ),
      }),
      rule: 'platform-webview: webviewVersionAction, PLAT-579, PLAT-585',
    },
    {
      key: 'scaling',
      group: 'webview',
      label: message('platform.surface.fact.scaling.label'),
      value: message('platform.surface.fact.scaling.value', {
        width: MIN_WINDOW_SIZE.width,
        height: MIN_WINDOW_SIZE.height,
        zoom: either(
          pinchZoomEnabled(),
          'platform.surface.frag.zoomOn',
          'platform.surface.frag.zoomOff',
        ),
        scaling: either(
          shellAppliesOwnScaling(),
          'platform.surface.frag.ownScaling',
          'platform.surface.frag.noSecondScaling',
        ),
        colors: either(
          shellOverridesForcedColors(),
          'platform.surface.frag.colorsOverridden',
          'platform.surface.frag.colorsPassThrough',
        ),
      }),
      rule: 'platform-webview: MIN_WINDOW_SIZE, PLAT-322',
    },
    {
      key: 'shells',
      group: 'shells',
      label: message('platform.surface.fact.shells.label', { count: SHELLS.length }),
      value: message('platform.surface.fact.shells.value', {
        shells: SHELLS.map(token),
        fields: Object.keys(session).map(token),
        record: recordShellFields().map(token),
      }),
      rule: 'shells: SHELLS, sessionFields, recordShellFields, AMB-3600 rules 1, 2 and 5',
    },
    {
      key: 'shell-differences',
      group: 'shells',
      label: message('platform.surface.fact.shellDifferences.label'),
      value: message('platform.surface.fact.shellDifferences.value', {
        areas: DIFFERENCE_AREAS.map(token),
        rows: differenceTable().rows,
        missing: either(
          statesUnavailable({ shell, feature: 'background audio' }).stated,
          'platform.surface.frag.missingStated',
          'platform.surface.frag.missingHidden',
        ),
      }),
      rule: 'shells: DIFFERENCE_AREAS, differenceTable, statesUnavailable, AMB-3600 rules 3, 4 and 6',
    },
    {
      key: 'shell-audio',
      group: 'shells',
      label: message('platform.surface.fact.shellAudio.label', { shell }),
      value: message('platform.surface.fact.shellAudio.value', {
        line: backgroundAudioLine(shell),
        pause: either(
          whenCannotContinue().pauses,
          'platform.surface.frag.pauses',
          'platform.surface.frag.playsSilence',
        ),
        resume: either(
          onPlatformStop().offersResume,
          'platform.surface.frag.offersResume',
          'platform.surface.frag.staysStopped',
        ),
      }),
      rule: 'shell-audio: backgroundAudioLine, whenCannotContinue, onPlatformStop, AMB-3603 rules 1 to 4',
    },
    {
      key: 'shell-audio-mix',
      group: 'shells',
      label: message('platform.surface.fact.shellAudioMix.label'),
      value: message(
        askPermission({ refusedBefore: true }).asks
          ? 'platform.surface.fact.shellAudioMix.value.asks'
          : 'platform.surface.fact.shellAudioMix.value.askedOnce',
        { gain: shellGainChange(shell) },
      ),
      rule: 'shell-audio: shellGainChange, askPermission, AMB-3603 rules 5 to 7',
    },
    {
      key: 'shell-fullscreen',
      group: 'shells',
      label: message('platform.surface.fact.shellFullscreen.label'),
      value: message(
        shell === 'tab'
          ? 'platform.surface.fact.shellFullscreen.value.tab'
          : 'platform.surface.fact.shellFullscreen.value.other',
        {
          chrome: either(
            screen.hidesChrome,
            'platform.surface.frag.chromeHidden',
            'platform.surface.frag.chromeKept',
          ),
          leaveFirst: screen.leavesWith[0],
          leaveSecond: screen.leavesWith[1],
          pause: either(
            screenChange.pauses,
            'platform.surface.frag.fullScreenPauses',
            'platform.surface.frag.fullScreenNeverPauses',
          ),
          brightness: either(
            screenChange.changesBrightness,
            'platform.surface.frag.brightnessChanges',
            'platform.surface.frag.brightnessUntouched',
          ),
          help: tabFullScreenHelp(),
        },
      ),
      rule: 'shells/window-behaviour: fullScreen, onFullScreenChange, tabFullScreenHelp, AMB-3604 rules 1, 3 and 6',
    },
    {
      key: 'shell-tray-widget',
      group: 'shells',
      label: message(
        shell === 'desktop'
          ? 'platform.surface.fact.shellTrayWidget.label.desktop'
          : 'platform.surface.fact.shellTrayWidget.label.other',
      ),
      value: message(
        tray.trayText === null
          ? 'platform.surface.fact.shellTrayWidget.value.noTray'
          : 'platform.surface.fact.shellTrayWidget.value.tray',
        {
          tray: tray.trayText ?? token(''),
          widget: homeWidget.text,
          animation: either(
            homeWidget.animates,
            'platform.surface.frag.widgetAnimated',
            'platform.surface.frag.widgetNeverAnimated',
          ),
          controls: widgetControlCalls().length + homeWidget.controls.length,
        },
      ),
      rule: 'shells/window-behaviour: minimised, widget, widgetControlCalls, AMB-3604 rules 2, 4, 5 and 7',
    },
    {
      key: 'shell-unavailable',
      group: 'shells',
      label: message('platform.surface.fact.shellUnavailable.label'),
      value: message(
        coverage.ok
          ? 'platform.surface.fact.shellUnavailable.value.covered'
          : 'platform.surface.fact.shellUnavailable.value.missing',
        {
          list: unavailable.map(token),
          prohibited: PROHIBITED_WORDING.map(token),
          blocks: either(
            blocksSession(),
            'platform.surface.frag.blocksOthers',
            'platform.surface.frag.blocksNothing',
          ),
          absent: coverage.missing.map(token),
        },
      ),
      rule: 'shells/unavailable: FEATURE_TABLE, shown, blocksSession, tableCovers, AMB-3605 rules 1, 3 and 7',
    },
    {
      key: 'shell-shortcuts',
      group: 'shells',
      label: message('platform.surface.fact.shellShortcuts.label'),
      value: message('platform.surface.fact.shellShortcuts.value', {
        clash: clash.conflict
          ? message('platform.surface.frag.clashNamed', { conflict: clash.conflict })
          : '',
        remaps: either(
          remapsSync(),
          'platform.surface.frag.remapsSync',
          'platform.surface.frag.remapsLocal',
        ),
        alternative: exampleMap[0]?.alternative ?? '',
        entry: either(
          shortcutEntryFor('background-audio', shell) === null,
          'platform.surface.frag.noShortcutEntry',
          'platform.surface.frag.shortcutEntry',
        ),
      }),
      rule: 'shells/shortcuts: remap, remapsSync, withAlternative; shells/unavailable: shortcutEntryFor, AMB-3602 rules 3 to 5, AMB-3605 rule 5',
    },
    {
      key: 'shell-background-tab',
      group: 'shells',
      label: message('platform.surface.fact.backgroundTab.label'),
      value: message('platform.surface.fact.backgroundTab.value', {
        seconds: tick.seconds,
        claims: either(
          claimsBackgroundAudio(),
          'platform.surface.frag.claimsAudio',
          'platform.surface.frag.neverClaimsAudio',
        ),
        marked: suspended.marked,
        said: either(
          suspended.saysOnReturn,
          'platform.surface.frag.saidOnReturn',
          'platform.surface.frag.keptSilent',
        ),
        frames: back.catchUpFrames,
        due: either(
          due.usedScheduledTime,
          'platform.surface.frag.dueScheduled',
          'platform.surface.frag.dueReturn',
        ),
        nags: either(
          asksToKeepTabFocused() || warnsAboutThrottling(),
          'platform.surface.frag.nags',
          'platform.surface.frag.neverNags',
        ),
      }),
      rule: 'shells/background-tab: elapsed, claimsBackgroundAudio, onAudioSuspended, onReturn, recordedAt, AMB-3601 rules 1 to 7',
    },
    {
      key: 'shell-parity',
      group: 'shells',
      label: message('platform.surface.fact.shellParity.label'),
      value: message('platform.surface.fact.shellParity.value', {
        avoids: either(
          parity.clean,
          'platform.surface.frag.parityAvoids',
          'platform.surface.frag.parityFails',
        ),
        phrases: PROHIBITED_PHRASES.map(token),
        described: token(describedAs().replace(/-/g, ' ')),
        where: token(whereShown().replace(/-/g, ' ')),
      }),
      rule: 'shells/parity-statement: PARITY_STATEMENT, wordingCheck, describedAs, whereShown, AMB-3606 rules 1 to 5',
    },
  ]
}

/** The decisions that hold whatever the case is. */
export function standingSurfaceRules(): SurfaceFact[] {
  return [
    {
      key: 'capability-files',
      group: 'webview',
      label: message('platform.surface.rule.capabilityFiles.label'),
      value: message('platform.surface.rule.capabilityFiles.value', {
        files: CAPABILITY_FILES.map(token),
        reason: either(
          capabilityGrantValid({ name: 'geolocation', reason: '  ' }),
          'platform.surface.frag.grantAccepted',
          'platform.surface.frag.grantRefused',
        ),
      }),
      rule: 'platform-webview: capabilityGrantValid, PLAT-129',
    },
    {
      key: 'plain-http',
      group: 'webview',
      label: message('platform.surface.rule.plainHttp.label'),
      value: message('platform.surface.rule.plainHttp.value', {
        loopback: either(
          httpAllowed('http', true, false, true),
          'platform.surface.frag.loopbackPasses',
          'platform.surface.frag.loopbackRefused',
        ),
        internet: either(
          httpAllowed('http', false, false, true),
          'platform.surface.frag.internetPasses',
          'platform.surface.frag.internetRefused',
        ),
      }),
      rule: 'platform-webview: httpAllowed, PLAT-130 rule 4',
    },
    {
      key: 'downloads',
      group: 'webview',
      label: message('platform.surface.rule.downloads.label'),
      value: message('platform.surface.rule.downloads.value', {
        route: downloadRoute(),
        lost: lostOriginView(),
      }),
      rule: 'platform-webview: downloadRoute, PLAT-320',
    },
    {
      key: 'automation',
      group: 'mobile',
      label: message('platform.surface.rule.automation.label'),
      value: message('platform.surface.rule.automation.value', {
        observes: WATCHER_OBSERVES.map(token),
        content: either(
          watcherCollectsContent(),
          'platform.surface.frag.watcherContent',
          'platform.surface.frag.watcherNoContent',
        ),
        targets: either(
          enumeratesShareTargets(),
          'platform.surface.frag.enumeratesTargets',
          'platform.surface.frag.neverEnumerates',
        ),
        share: shareDuringFocusSession(),
      }),
      rule: 'platform-mobile: WATCHER_OBSERVES, PLAT-006, PLAT-009',
    },
    {
      key: 'unqueryable',
      group: 'mobile',
      label: message('platform.surface.rule.unqueryable.label'),
      value: message('platform.surface.rule.unqueryable.value', {
        android: unqueryableStatus('android'),
        other: unqueryableStatus('other'),
      }),
      rule: 'platform-mobile: unqueryableStatus, PLAT-003 rule 2',
    },
    {
      key: 'form-factor',
      group: 'mobile',
      label: message('platform.surface.rule.formFactor.label'),
      value: message('platform.surface.rule.formFactor.value', {
        exclusive: either(
          formFactorExclusiveFeatures(),
          'platform.surface.frag.formFactorExist',
          'platform.surface.frag.formFactorNone',
        ),
        mode: lockdownFailureMode(),
      }),
      rule: 'platform-mobile: formFactorExclusiveFeatures, PLAT-027, PLAT-028',
    },
    {
      key: 'hotkeys',
      group: 'desktop',
      label: message('platform.surface.rule.hotkeys.label'),
      value: message('platform.surface.rule.hotkeys.value', {
        fullscreen: either(
          globalHotkeyInExclusiveFullscreen(),
          'platform.surface.frag.hotkeyFires',
          'platform.surface.frag.hotkeyNeverFires',
        ),
        conflict: either(
          shortcutConflictHandling() === 'report',
          'platform.surface.frag.conflictReported',
          'platform.surface.frag.conflictDropped',
        ),
      }),
      rule: 'platform-desktop: globalHotkeyInExclusiveFullscreen, PLAT-049',
    },
    {
      key: 'update-paths',
      group: 'desktop',
      label: message('platform.surface.rule.updatePaths.label'),
      value: message(
        updatePathsCoordinate()
          ? 'platform.surface.rule.updatePaths.value.coordinate'
          : 'platform.surface.rule.updatePaths.value.race',
      ),
      rule: 'platform-desktop: updatePathsCoordinate, PLAT-041 rule 5',
    },
  ]
}

/**
 * Every line, in one text block, for a support report the person copies themselves.
 *
 * Copied for a support report, so it is written in the reader's language: the caller hands in its
 * translator rather than receiving English it cannot re-language.
 */
export function surfaceSummary(input: SurfaceCase, t: Translate): string {
  const facts = [...surfaceFacts(input), ...standingSurfaceRules()]
  return [
    t('platform.surface.summary.title'),
    ...facts.map((fact) =>
      t('platform.surface.summary.line', {
        label: renderMessage(fact.label, t),
        value: renderMessage(fact.value, t),
        rule: fact.rule,
      }),
    ),
  ].join('\n')
}
