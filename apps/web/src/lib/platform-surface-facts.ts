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

/** One line of the answer: what was decided, and which rule decided it. */
export type SurfaceParams = Record<string, string | number>

/** A list a sentence joins: an item is either a catalog key or a token that stays as it is. */
export interface SurfaceList {
  joinKey: string
  items: Array<{ key?: string; text?: string; params?: SurfaceParams }>
}

/**
 * One line of the answer, as keys and parameters rather than a sentence. The panel renders it in
 * the reader's language; a parameter that names another key (a `word.` fragment) is translated
 * there, and one that is a token the rules returned is shown as the token.
 */
export interface SurfaceFactPart {
  key: string
  group: SurfaceGroup
  labelKey: string
  labelParams?: SurfaceParams
  valueKey: string
  valueParams?: SurfaceParams
  lists?: Record<string, SurfaceList>
  rule: string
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

const SECOND_LAUNCH_KEYS: Record<SecondLaunchAction, string> = {
  'focus-and-forward': 'value.secondLaunch.focus',
  'queue-until-unlock': 'value.secondLaunch.queue',
  'start-fresh': 'value.secondLaunch.fresh',
}

/** Items joined the way the catalog joins them; a token stays a token. */
function joined(joinKey: string, items: SurfaceList['items']): SurfaceList {
  return { joinKey, items }
}

function tokens(values: readonly string[]): SurfaceList {
  return joined('join.comma', values.map((text) => ({ text })))
}

/** The decisions that depend on the case in front of us. */
export function surfaceFacts(input: SurfaceCase): SurfaceFactPart[] {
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
    return { text: `${feature.replace(/-/g, ' ')}: ${state.state}` }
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
      labelKey: 'label.panes',
      labelParams: { width: input.viewportWidth },
      valueKey: 'value.panes',
      valueParams: { layout, two: TWO_PANE_MIN_WIDTH, three: THREE_PANE_MIN_WIDTH },
      rule: 'platform-screens: paneLayout, PLAT-370 rule 1',
    },
    {
      key: 'rtl',
      group: 'layout',
      labelKey: 'label.rtl',
      valueKey: rtlMirrorsPanes() ? 'value.rtl.yes' : 'value.rtl.no',
      rule: 'platform-screens: rtlMirrorsPanes, PLAT-370 rule 3',
    },
    {
      key: 'posture',
      group: 'layout',
      labelKey: 'label.posture',
      valueKey: 'value.posture',
      valueParams: {
        state: postureChangeLosesState() ? 'word.stateLost' : 'word.stateKept',
        hinge: hingeAssumed() ? 'word.hingeAssumed' : 'word.noHinge',
        scope: sceneRestorationScope(),
      },
      rule: 'platform-screens: postureChangeLosesState, PLAT-370, PLAT-371',
    },
    {
      key: 'persistence',
      group: 'layout',
      labelKey: 'label.persistence',
      // Private mode is one of the two reasons the request is never made, so it shares the
      // not-asked sentence: the rules answer `false` there, and a separate sentence would have
      // claimed a state the case can never be in.
      valueKey: persistenceRequested(input.hasRealData, input.privateMode)
        ? 'value.persistence.asked'
        : 'value.persistence.notAsked',
      lists: { states: tokens(EVICTION_STATES) },
      rule: 'platform-screens: persistenceRequested, PLAT-401',
    },
    {
      key: 'quota',
      group: 'layout',
      labelKey: 'label.quota',
      valueKey: 'value.quota',
      valueParams: {
        percent: Math.round(QUOTA_WARNING_RATIO * 100),
        userData: quotaPressureTouchesUserData() ? 'word.pausedToo' : 'word.neverTouched',
      },
      lists: { pauses: tokens(quotaPressurePauses()) },
      rule: 'platform-screens: quotaPressurePauses, PLAT-400',
    },
    {
      key: 'geometry',
      group: 'window',
      labelKey: input.savedWindowOffscreen ? 'label.geometryOff' : 'label.geometryVisible',
      valueKey: 'value.geometry',
      valueParams: {
        x: restored.x,
        y: restored.y,
        width: restored.width,
        height: restored.height,
      },
      rule: 'platform-window: restoreGeometry, PLAT-240 rule 2, PLAT-562 rule 2',
    },
    {
      key: 'window-mode',
      group: 'window',
      labelKey: 'label.windowMode',
      valueKey:
        mode === 'fullscreen'
          ? 'value.windowMode.fullscreen'
          : input.savedFullscreen
            ? 'value.windowMode.fallback'
            : 'value.windowMode.normal',
      rule: 'platform-window: restoreWindowMode, PLAT-562 rule 3',
    },
    {
      key: 'second-launch',
      group: 'window',
      labelKey: 'label.secondLaunch',
      valueKey: SECOND_LAUNCH_KEYS[secondLaunch(input.secondLaunchState)],
      rule: 'platform-window: secondLaunch, PLAT-241',
    },
    {
      key: 'close',
      group: 'window',
      labelKey: input.keepRunningInBackground ? 'label.closeTray' : 'label.closeDefault',
      valueKey: 'value.close',
      valueParams: {
        action: closeAction(input.keepRunningInBackground) === 'keep-in-tray'
          ? 'word.keepsTray'
          : 'word.quits',
        noTray: trayAvailable(false) ? 'word.trayShown' : 'word.trayNone',
      },
      lists: { tray: tokens(TRAY_ACTIONS) },
      rule: 'platform-window: closeAction, PLAT-242',
    },
    {
      key: 'secondary-window',
      group: 'window',
      labelKey: 'label.secondaryWindow',
      valueKey: 'value.secondaryWindow',
      valueParams: {
        allowed: String(secondaryWindowAllowed()),
        sheet: sheetOutlivesParent() ? 'word.outlives' : 'word.neverOutlives',
      },
      rule: 'platform-window: secondaryWindowAllowed, PLAT-243',
    },
    {
      key: 'display-sleep',
      group: 'window',
      labelKey: 'label.displaySleep',
      valueKey: 'value.displaySleep',
      valueParams: {
        rendering: onDisplaySleep() === 'pause-rendering' ? 'word.pauses' : 'word.continues',
        waking: wakePresentsStaleFrame() ? 'word.showsLastFrame' : 'word.neverStale',
      },
      rule: 'platform-window: onDisplaySleep, PLAT-564',
    },
    {
      key: 'escape',
      group: 'window',
      labelKey: input.modalOpen ? 'label.escapeModal' : 'label.escapeFullscreen',
      valueKey:
        escInFullscreen(input.modalOpen) === 'consume'
          ? 'value.escape.modal'
          : 'value.escape.fullscreen',
      rule: 'platform-window: escInFullscreen, PLAT-565 rule 4',
    },
    {
      key: 'shared-state',
      group: 'window',
      labelKey: 'label.sharedState',
      valueKey: 'value.sharedState',
      valueParams: {
        vault: vaultStateScope(),
        scroll: scrollStateScope(),
        restore: minimizeRestoreFidelity(),
      },
      rule: 'platform-window: vaultStateScope, PLAT-569, PLAT-568',
    },
    {
      key: 'desktop-install',
      group: 'desktop',
      labelKey: 'label.desktopInstall',
      valueKey: 'value.desktopInstall',
      valueParams: {
        mode: windowsInstallMode(),
        uninstall: uninstallKeepsUserDataByDefault()
          ? 'word.keepsData'
          : 'word.removesData',
        signature: unsignedUpdateFallback() ? 'word.unsignedFallback' : 'word.refusesUpdate',
      },
      rule: 'platform-desktop: windowsInstallMode, PLAT-040, PLAT-041',
    },
    {
      key: 'desktop-close',
      group: 'desktop',
      labelKey: input.sessionOrSyncActive ? 'label.desktopCloseActive' : 'label.desktopCloseIdle',
      valueKey: 'value.desktopClose',
      valueParams: {
        action: closeBehavior(input.sessionOrSyncActive) === 'hide-window'
          ? 'word.hidesWindow'
          : 'word.quits',
        quit: quitAlwaysQuits() ? 'word.alwaysQuits' : 'word.mayBeRefused',
        state: windowStateSyncs() ? 'word.syncs' : 'word.staysLocal',
      },
      rule: 'platform-desktop: closeBehavior, PLAT-061 rule 4, PLAT-042',
    },
    {
      key: 'desktop-loopback',
      group: 'desktop',
      labelKey: 'label.desktopLoopback',
      valueKey: 'value.desktopLoopback',
      valueParams: {
        bind: loopbackBindsTo(),
        port: LOOPBACK_PORT,
        compare: tokenComparison(),
        head: LOOPBACK_MAX_HEAD_BYTES,
        connections: LOOPBACK_MAX_CONNECTIONS,
        token: pairingTokenSyncs() ? 'word.syncs' : 'word.neverLeaves',
      },
      rule: 'platform-desktop: loopbackBindsTo, PLAT-047',
    },
    {
      key: 'desktop-hardening',
      group: 'desktop',
      labelKey: 'label.desktopHardening',
      valueKey: 'value.desktopHardening',
      valueParams: {
        scope: hardeningRegistryScope(),
        enabled: hardeningEnabledSilently() ? 'word.silent' : 'word.optIn',
        restore: hardeningRestoreGuarantee(),
      },
      rule: 'platform-desktop: hardeningRegistryScope, PLAT-046',
    },
    {
      key: 'desktop-idle',
      group: 'desktop',
      labelKey: 'label.desktopIdle',
      valueKey: 'value.desktopIdle',
      valueParams: {
        available: String(idleReadFailure().available),
        idleMs: idleReadFailure().idleMs,
        dead: idleTimeSilentlyAbsorbed() ? 'word.absorbed' : 'word.classified',
        gate: linuxIdleGate(),
      },
      rule: 'platform-desktop: idleReadFailure, PLAT-043, PLAT-063',
    },
    {
      key: 'deep-link',
      group: 'desktop',
      labelKey: 'label.deepLink',
      valueKey: 'value.deepLink',
      valueParams: {
        route: unknownDeepLinkRoute(),
        payload: deepLinkPayloadExecuted() ? 'word.runs' : 'word.neverExecutes',
        signing: macOsSigningRequired() ? 'word.required' : 'word.notRequired',
      },
      rule: 'platform-desktop: unknownDeepLinkRoute, PLAT-048, PLAT-060',
    },
    {
      key: 'haptics',
      group: 'mobile',
      labelKey: 'label.haptics',
      labelParams: { platform: input.platform },
      valueKey: hapticsAvailable(input.platform) ? 'value.haptics.available' : 'value.haptics.none',
      valueParams: {
        pattern: HAPTIC_PATTERNS.light.join('/'),
        errors: hapticsShowErrors() ? 'word.showErrors' : 'word.neverSurface',
      },
      rule: 'platform-mobile: hapticsAvailable, PLAT-002',
    },
    {
      key: 'tier1',
      group: 'mobile',
      labelKey: 'label.tier1',
      valueKey: 'value.tier1',
      valueParams: {
        state: tier1Enabled(input.deviceOwner, input.lockTaskPermitted)
          ? 'word.enabled'
          : 'word.off',
        allowlist: lockTaskAllowlistValid(['com.android.dialer'], 'com.android.dialer')
          ? 'word.allowlistOk'
          : 'word.allowlistMissing',
      },
      rule: 'platform-mobile: tier1Enabled, PLAT-004, PLAT-005',
    },
    {
      key: 'sideload',
      group: 'mobile',
      labelKey: input.sideloadGrant ? 'label.sideloadGrant' : 'label.sideloadNoGrant',
      valueKey:
        'consentRequired' in sideloadResult ? 'value.sideload.consent' : 'value.sideload.install',
      valueParams: {
        platform: input.platform,
        supported: sideloadSupported(input.platform) ? 'word.yes' : 'word.no',
        session: 'consentRequired' in sideloadResult ? '' : sideloadResult.sessionId,
      },
      rule: 'platform-mobile: sideload, PLAT-007, PLAT-024',
    },
    {
      key: 'back',
      group: 'mobile',
      labelKey: 'label.back',
      valueKey: 'value.back',
      valueParams: {
        focus: backDuringFocusSession() === 'early-exit-gate' ? 'word.gate' : 'word.exits',
      },
      lists: { order: joined('join.arrow', BACK_ORDER.map((text) => ({ text }))) },
      rule: 'platform-mobile: BACK_ORDER, PLAT-008',
    },
    {
      key: 'widgets',
      group: 'mobile',
      labelKey: 'label.widgets',
      valueKey: 'value.widgets',
      valueParams: {
        content: widgetShowsContent() ? 'word.showsContent' : 'word.neverContent',
        stale: staleWidgetDeepLink(),
      },
      lists: { kinds: tokens(WIDGET_KINDS) },
      rule: 'platform-mobile: WIDGET_KINDS, PLAT-010, PLAT-025',
    },
    {
      key: 'honest-limits',
      group: 'mobile',
      labelKey: 'label.honestLimits',
      valueKey: 'value.honestLimits',
      valueParams: {
        lock: iosHardLockClaimed() ? 'word.claimed' : 'word.notClaimed',
        penalty: midSessionPenalty() ? 'word.penalised' : 'word.notPunished',
        counterpart: missingCounterpartUi(),
        discovery: iosDiscoveryRunsInBackground() ? 'word.background' : 'word.foregroundOnly',
      },
      rule: 'platform-mobile: iosHardLockClaimed, PLAT-020, PLAT-023, PLAT-026',
    },
    {
      key: 'navigation',
      group: 'webview',
      labelKey: 'label.navigation',
      labelParams: { url: input.linkUrl },
      valueKey: navigation === 'app-origin' ? 'value.navigation.inside' : 'value.navigation.outside',
      valueParams: {
        decision: windowOpenDecision(input.linkUrl, APP_ORIGIN),
        log: blockedNavigationLog(input.linkUrl),
      },
      rule: 'platform-webview: navigationDecision, PLAT-132 rule 4, PLAT-581',
    },
    {
      key: 'csp',
      group: 'webview',
      labelKey: 'label.csp',
      valueKey: 'value.csp',
      valueParams: {
        eval: cspAllowsUnsafeEval() ? 'word.allowed' : 'word.neverAllowed',
        mixed: mixedContentAllowed(true) ? 'word.allowed' : 'word.blocked',
      },
      lists: { sources: tokens(Object.keys(TARGET_CSP)) },
      rule: 'platform-webview: TARGET_CSP, PLAT-131, PLAT-582',
    },
    {
      key: 'webview-crash',
      group: 'webview',
      labelKey: 'label.webviewCrash',
      labelParams: { count: input.webviewCrashes },
      valueKey: 'value.webviewCrash',
      valueParams: {
        recovery: crashRecovery(input.webviewCrashes) === 'auto-reload'
          ? 'word.reloadsOnce'
          : 'word.errorView',
        shell: crashKillsShell() ? 'word.goesDown' : 'word.staysUp',
        lock: lockSurvivesReload() ? 'word.survives' : 'word.doesNotSurvive',
      },
      rule: 'platform-webview: crashRecovery, PLAT-321, PLAT-578',
    },
    {
      key: 'memory-pressure',
      group: 'webview',
      labelKey: input.overMemoryBudget ? 'label.memoryOver' : 'label.memoryInside',
      valueKey: memory === 'trim-caches' ? 'value.memory.trim' : 'value.memory.crash',
      rule: 'platform-webview: memoryPressureAction, PLAT-580 rule 1',
    },
    {
      key: 'webview-version',
      group: 'webview',
      labelKey: input.belowMinimumWebview ? 'label.webviewOld' : 'label.webviewCurrent',
      valueKey: 'value.webviewVersion',
      valueParams: {
        action: webviewVersionAction(input.belowMinimumWebview) === 'update-prompt'
          ? 'word.updatePrompt'
          : 'word.noPrompt',
        effect: midSessionUpdateEffect(),
        notified: webviewUpdateNotifiesUser() ? 'word.notified' : 'word.notNotified',
      },
      rule: 'platform-webview: webviewVersionAction, PLAT-579, PLAT-585',
    },
    {
      key: 'scaling',
      group: 'webview',
      labelKey: 'label.scaling',
      valueKey: 'value.scaling',
      valueParams: {
        width: MIN_WINDOW_SIZE.width,
        height: MIN_WINDOW_SIZE.height,
        zoom: pinchZoomEnabled() ? 'word.zoomOn' : 'word.zoomOff',
        own: shellAppliesOwnScaling() ? 'word.ownScaling' : 'word.noScaling',
        forced: shellOverridesForcedColors() ? 'word.overridden' : 'word.passThrough',
      },
      rule: 'platform-webview: MIN_WINDOW_SIZE, PLAT-322',
    },
    {
      key: 'shells',
      group: 'shells',
      labelKey: 'label.shells',
      labelParams: { count: SHELLS.length },
      valueKey: 'value.shells',
      lists: {
        shells: tokens(SHELLS),
        fields: tokens(Object.keys(session)),
        record: tokens(recordShellFields()),
      },
      rule: 'shells: SHELLS, sessionFields, recordShellFields, AMB-3600 rules 1, 2 and 5',
    },
    {
      key: 'shell-differences',
      group: 'shells',
      labelKey: 'label.shellDifferences',
      valueKey: 'value.shellDifferences',
      valueParams: {
        rows: differenceTable().rows,
        stated: statesUnavailable({ shell, feature: 'background audio' }).stated
          ? 'word.stated'
          : 'word.hidden',
      },
      lists: { areas: tokens(DIFFERENCE_AREAS) },
      rule: 'shells: DIFFERENCE_AREAS, differenceTable, statesUnavailable, AMB-3600 rules 3, 4 and 6',
    },
    {
      key: 'shell-audio',
      group: 'shells',
      labelKey: 'label.shellAudio',
      labelParams: { shell },
      valueKey: 'value.shellAudio',
      valueParams: {
        line: backgroundAudioLine(shell),
        stop: whenCannotContinue().pauses ? 'word.pausesRather' : 'word.silence',
        resume: onPlatformStop().offersResume ? 'word.offersResume' : 'word.staysStopped',
      },
      rule: 'shell-audio: backgroundAudioLine, whenCannotContinue, onPlatformStop, AMB-3603 rules 1 to 4',
    },
    {
      key: 'shell-audio-mix',
      group: 'shells',
      labelKey: 'label.shellAudioMix',
      valueKey: askPermission({ refusedBefore: true }).asks
        ? 'value.shellAudioMix'
        : 'value.shellAudioMix.never',
      valueParams: { gain: shellGainChange(shell) },
      rule: 'shell-audio: shellGainChange, askPermission, AMB-3603 rules 5 to 7',
    },
    {
      key: 'shell-fullscreen',
      group: 'shells',
      labelKey: 'label.shellFullscreen',
      valueKey: shell === 'tab' ? 'value.shellFullscreen.help' : 'value.shellFullscreen',
      valueParams: {
        chrome: screen.hidesChrome ? 'word.hidden' : 'word.kept',
        pause: screenChange.pauses ? 'word.pauses' : 'word.neverPauses',
        brightness: screenChange.changesBrightness ? 'word.changes' : 'word.neverTouches',
        help: shell === 'tab' ? tabFullScreenHelp() : '',
      },
      lists: {
        leaves: joined(
          'join.orThe',
          screen.leavesWith.map((text) => ({ text })),
        ),
      },
      rule: 'shells/window-behaviour: fullScreen, onFullScreenChange, tabFullScreenHelp, AMB-3604 rules 1, 3 and 6',
    },
    {
      key: 'shell-tray-widget',
      group: 'shells',
      labelKey: shell === 'desktop' ? 'label.shellTrayDesktop' : 'label.shellTrayOther',
      valueKey: tray.trayText ? 'value.shellTray.reads' : 'value.shellTray.none',
      valueParams: {
        text: tray.trayText ?? '',
        widget: homeWidget.text,
        anim: homeWidget.animates ? 'word.animated' : 'word.neverAnimated',
        controls: widgetControlCalls().length + homeWidget.controls.length,
      },
      rule: 'shells/window-behaviour: minimised, widget, widgetControlCalls, AMB-3604 rules 2, 4, 5 and 7',
    },
    {
      key: 'shell-unavailable',
      group: 'shells',
      labelKey: 'label.shellUnavailable',
      valueKey: coverage.ok ? 'value.shellUnavailable' : 'value.shellUnavailable.missing',
      valueParams: {
        block: blocksSession() ? 'word.blocksOther' : 'word.blocksNothing',
        missing: coverage.missing.join(', '),
      },
      lists: {
        features: joined('join.semicolon', unavailable),
        wording: joined(
          'join.comma',
          PROHIBITED_WORDING.map((word) => ({ key: 'item.prohibitedWording', params: { word } })),
        ),
      },
      rule: 'shells/unavailable: FEATURE_TABLE, shown, blocksSession, tableCovers, AMB-3605 rules 1, 3 and 7',
    },
    {
      key: 'shell-shortcuts',
      group: 'shells',
      labelKey: 'label.shellShortcuts',
      valueKey: clash.conflict ? 'value.shellShortcuts.named' : 'value.shellShortcuts.plain',
      valueParams: {
        conflict: clash.conflict ?? '',
        sync: remapsSync() ? 'word.syncs' : 'word.staysLocal',
        alternative: exampleMap[0]?.alternative ?? '',
        entry: shortcutEntryFor('background-audio', shell) === null ? 'word.noEntry' : 'word.entry',
      },
      rule: 'shells/shortcuts: remap, remapsSync, withAlternative; shells/unavailable: shortcutEntryFor, AMB-3602 rules 3 to 5, AMB-3605 rule 5',
    },
    {
      key: 'shell-background-tab',
      group: 'shells',
      labelKey: 'label.shellBackgroundTab',
      valueKey: 'value.shellBackgroundTab',
      valueParams: {
        seconds: tick.seconds,
        audio: claimsBackgroundAudio() ? 'word.claims' : 'word.neverClaims',
        marked: suspended.marked,
        said: suspended.saysOnReturn ? 'word.saidOnReturn' : 'word.keptSilent',
        frames: back.catchUpFrames,
        due: due.usedScheduledTime ? 'word.scheduled' : 'word.return',
        nags: asksToKeepTabFocused() || warnsAboutThrottling() ? 'word.nags' : 'word.neverNags',
      },
      rule: 'shells/background-tab: elapsed, claimsBackgroundAudio, onAudioSuspended, onReturn, recordedAt, AMB-3601 rules 1 to 7',
    },
    {
      key: 'shell-parity',
      group: 'shells',
      labelKey: 'label.shellParity',
      valueKey: 'value.shellParity',
      valueParams: {
        check: parity.clean ? 'word.avoids' : 'word.failsToAvoid',
        described: describedAs().replace(/-/g, ' '),
        shown: whereShown().replace(/-/g, ' '),
      },
      lists: { phrases: tokens(PROHIBITED_PHRASES) },
      rule: 'shells/parity-statement: PARITY_STATEMENT, wordingCheck, describedAs, whereShown, AMB-3606 rules 1 to 5',
    },
  ]
}

/** The decisions that hold whatever the case is. */
export function standingSurfaceRules(): SurfaceFactPart[] {
  return [
    {
      key: 'capability-files',
      group: 'webview',
      labelKey: 'label.capabilityFiles',
      valueKey: 'value.capabilityFiles',
      valueParams: {
        grant: capabilityGrantValid({ name: 'geolocation', reason: '  ' })
          ? 'word.accepted'
          : 'word.refused',
      },
      lists: { files: tokens(CAPABILITY_FILES) },
      rule: 'platform-webview: capabilityGrantValid, PLAT-129',
    },
    {
      key: 'plain-http',
      group: 'webview',
      labelKey: 'label.plainHttp',
      valueKey: 'value.plainHttp',
      valueParams: {
        loopback: httpAllowed('http', true, false, true) ? 'word.loopbackPasses' : 'word.loopbackRefused',
        internet: httpAllowed('http', false, false, true)
          ? 'word.internetPasses'
          : 'word.internetRefused',
      },
      rule: 'platform-webview: httpAllowed, PLAT-130 rule 4',
    },
    {
      key: 'downloads',
      group: 'webview',
      labelKey: 'label.downloads',
      valueKey: 'value.downloads',
      valueParams: { route: downloadRoute(), lost: lostOriginView() },
      rule: 'platform-webview: downloadRoute, PLAT-320',
    },
    {
      key: 'automation',
      group: 'mobile',
      labelKey: 'label.automation',
      valueKey: 'value.automation',
      valueParams: {
        content: watcherCollectsContent() ? 'word.content' : 'word.noContent',
        targets: enumeratesShareTargets() ? 'word.enumerates' : 'word.neverEnumerates',
        share: shareDuringFocusSession(),
      },
      lists: { observes: tokens(WATCHER_OBSERVES) },
      rule: 'platform-mobile: WATCHER_OBSERVES, PLAT-006, PLAT-009',
    },
    {
      key: 'unqueryable',
      group: 'mobile',
      labelKey: 'label.unqueryable',
      valueKey: 'value.unqueryable',
      valueParams: {
        android: unqueryableStatus('android'),
        other: unqueryableStatus('other'),
      },
      rule: 'platform-mobile: unqueryableStatus, PLAT-003 rule 2',
    },
    {
      key: 'form-factor',
      group: 'mobile',
      labelKey: 'label.formFactor',
      valueKey: 'value.formFactor',
      valueParams: {
        exist: formFactorExclusiveFeatures() ? 'word.exist' : 'word.noneBeyond',
        lockdown: lockdownFailureMode(),
      },
      rule: 'platform-mobile: formFactorExclusiveFeatures, PLAT-027, PLAT-028',
    },
    {
      key: 'hotkeys',
      group: 'desktop',
      labelKey: 'label.hotkeys',
      valueKey: 'value.hotkeys',
      valueParams: {
        fullscreen: globalHotkeyInExclusiveFullscreen() ? 'word.theyDo' : 'word.theyDoNot',
        conflict: shortcutConflictHandling() === 'report' ? 'word.reported' : 'word.dropped',
      },
      rule: 'platform-desktop: globalHotkeyInExclusiveFullscreen, PLAT-049',
    },
    {
      key: 'update-paths',
      group: 'desktop',
      labelKey: 'label.updatePaths',
      valueKey: updatePathsCoordinate() ? 'value.updatePaths.coordinate' : 'value.updatePaths.race',
      rule: 'platform-desktop: updatePathsCoordinate, PLAT-041 rule 5',
    },
  ]
}
