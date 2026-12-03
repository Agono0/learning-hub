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

/** Which question a line answers, so the panel can head it. */
export type SurfaceGroup = 'layout' | 'window' | 'desktop' | 'mobile' | 'webview'

/** One line of the answer: what was decided, and which rule decided it. */
export interface SurfaceFact {
  key: string
  group: SurfaceGroup
  label: string
  value: string
  rule: string
}

/** The app origin the shell loads; anything else is somebody else's page. */
export const APP_ORIGIN = 'https://app.learning-hub.example'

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
  'focus-and-forward': 'Focus the running window and forward the link to it.',
  'queue-until-unlock': 'Queue the link until the app is unlocked.',
  'start-fresh': 'Start a fresh instance and log the recovery.',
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

  return [
    {
      key: 'panes',
      group: 'layout',
      label: `${input.viewportWidth} logical pixels wide`,
      value: `${layout}: ${TWO_PANE_MIN_WIDTH} brings a second pane, ${THREE_PANE_MIN_WIDTH} a third.`,
      rule: 'platform-screens: paneLayout, PLAT-370 rule 1',
    },
    {
      key: 'rtl',
      group: 'layout',
      label: 'A right-to-left locale',
      value: rtlMirrorsPanes()
        ? 'Both panes mirror; the content inside them does not.'
        : 'Panes stay put.',
      rule: 'platform-screens: rtlMirrorsPanes, PLAT-370 rule 3',
    },
    {
      key: 'posture',
      group: 'layout',
      label: 'A fold, a rotation or a breakpoint change',
      value: `${postureChangeLosesState() ? 'State is lost' : 'Nothing is lost'}; ${hingeAssumed() ? 'the layout assumes a hinge' : 'no layout assumes a hinge'}, and scenes restore ${sceneRestorationScope()}.`,
      rule: 'platform-screens: postureChangeLosesState, PLAT-370, PLAT-371',
    },
    {
      key: 'persistence',
      group: 'layout',
      label: 'Asking the browser to keep data',
      value: `${persistenceRequested(input.hasRealData, input.privateMode) ? 'Asked' : 'Not asked'} until real data exists${input.privateMode ? ', and never in private mode' : ''}; the states shown are ${EVICTION_STATES.join(', ')}.`,
      rule: 'platform-screens: persistenceRequested, PLAT-401',
    },
    {
      key: 'quota',
      group: 'layout',
      label: 'Storage near the quota',
      value: `Remaining space is shown under ${Math.round(QUOTA_WARNING_RATIO * 100)}%; caching pauses first (${quotaPressurePauses().join(', ')}), and user data is ${quotaPressureTouchesUserData() ? 'paused too' : 'never touched'}.`,
      rule: 'platform-screens: quotaPressurePauses, PLAT-400',
    },
    {
      key: 'geometry',
      group: 'window',
      label: input.savedWindowOffscreen
        ? 'The saved position is off every display'
        : 'The saved position is visible',
      value: `The window opens at ${restored.x}, ${restored.y}, ${restored.width} by ${restored.height}.`,
      rule: 'platform-window: restoreGeometry, PLAT-240 rule 2, PLAT-562 rule 2',
    },
    {
      key: 'window-mode',
      group: 'window',
      label: 'The saved window mode',
      value:
        mode === 'fullscreen'
          ? 'Fullscreen is restored, because its display is still connected.'
          : input.savedFullscreen
            ? 'Fullscreen falls back to a normal window, because its display is gone.'
            : 'Normal window, restored as it was.',
      rule: 'platform-window: restoreWindowMode, PLAT-562 rule 3',
    },
    {
      key: 'second-launch',
      group: 'window',
      label: 'Launching a second time',
      value: SECOND_LAUNCH_TEXT[secondLaunch(input.secondLaunchState)],
      rule: 'platform-window: secondLaunch, PLAT-241',
    },
    {
      key: 'close',
      group: 'window',
      label: input.keepRunningInBackground ? 'Close with the tray enabled' : 'Close, by default',
      value: `${closeAction(input.keepRunningInBackground) === 'keep-in-tray' ? 'Keeps running in the tray' : 'Quits'}; the tray offers ${TRAY_ACTIONS.join(', ')}, and a system without a tray ${trayAvailable(false) ? 'still shows it' : 'simply has none'}.`,
      rule: 'platform-window: closeAction, PLAT-242',
    },
    {
      key: 'secondary-window',
      group: 'window',
      label: 'A second window',
      value: `Only a transient ${secondaryWindowAllowed()}; it ${sheetOutlivesParent() ? 'outlives' : 'never outlives'} its parent.`,
      rule: 'platform-window: secondaryWindowAllowed, PLAT-243',
    },
    {
      key: 'display-sleep',
      group: 'window',
      label: 'The display sleeps',
      value: `Rendering ${onDisplaySleep() === 'pause-rendering' ? 'pauses' : 'continues'}, and waking ${wakePresentsStaleFrame() ? 'shows the last frame' : 'never shows a stale frame'}.`,
      rule: 'platform-window: onDisplaySleep, PLAT-564',
    },
    {
      key: 'escape',
      group: 'window',
      label: input.modalOpen ? 'Esc with a modal open' : 'Esc in fullscreen',
      value:
        escInFullscreen(input.modalOpen) === 'consume'
          ? 'The modal takes it; fullscreen stays.'
          : 'Leaves fullscreen, keeping scroll and selection.',
      rule: 'platform-window: escInFullscreen, PLAT-565 rule 4',
    },
    {
      key: 'shared-state',
      group: 'window',
      label: 'Two windows on one vault',
      value: `Vault state is ${vaultStateScope()}, scroll and selection are ${scrollStateScope()}; restore from minimize returns ${minimizeRestoreFidelity()}.`,
      rule: 'platform-window: vaultStateScope, PLAT-569, PLAT-568',
    },
    {
      key: 'desktop-install',
      group: 'desktop',
      label: 'Installing on Windows',
      value: `${windowsInstallMode()} install with no admin prompt; uninstall ${uninstallKeepsUserDataByDefault() ? 'keeps user data by default' : 'removes it'}; a signature failure ${unsignedUpdateFallback() ? 'falls back to unsigned' : 'refuses the update'}.`,
      rule: 'platform-desktop: windowsInstallMode, PLAT-040, PLAT-041',
    },
    {
      key: 'desktop-close',
      group: 'desktop',
      label: input.sessionOrSyncActive
        ? 'Closing during a session or sync'
        : 'Closing when nothing is running',
      value: `${closeBehavior(input.sessionOrSyncActive) === 'hide-window' ? 'Hides the window and keeps working' : 'Quits'}; Quit ${quitAlwaysQuits() ? 'always quits' : 'may be refused'}. Window state ${windowStateSyncs() ? 'syncs' : 'stays on this device'}.`,
      rule: 'platform-desktop: closeBehavior, PLAT-061 rule 4, PLAT-042',
    },
    {
      key: 'desktop-loopback',
      group: 'desktop',
      label: 'The pairing server',
      value: `Binds ${loopbackBindsTo()} on port ${LOOPBACK_PORT}, ${tokenComparison()} token compare, ${LOOPBACK_MAX_HEAD_BYTES} byte heads, ${LOOPBACK_MAX_CONNECTIONS} connections; the token ${pairingTokenSyncs() ? 'syncs' : 'never leaves this device'}.`,
      rule: 'platform-desktop: loopbackBindsTo, PLAT-047',
    },
    {
      key: 'desktop-hardening',
      group: 'desktop',
      label: 'Task Manager hardening',
      value: `${hardeningRegistryScope()} only, ${hardeningEnabledSilently() ? 'enabled silently' : 'opt-in per session'}, and restored by ${hardeningRestoreGuarantee()} rather than best effort.`,
      rule: 'platform-desktop: hardeningRegistryScope, PLAT-046',
    },
    {
      key: 'desktop-idle',
      group: 'desktop',
      label: 'Reading idle time',
      value: `On failure it reports available=${idleReadFailure().available} with ${idleReadFailure().idleMs} ms, never a guess; dead time is ${idleTimeSilentlyAbsorbed() ? 'absorbed silently' : 'classified by the person'}, and on Linux the gate is ${linuxIdleGate()}.`,
      rule: 'platform-desktop: idleReadFailure, PLAT-043, PLAT-063',
    },
    {
      key: 'deep-link',
      group: 'desktop',
      label: 'An unknown deep link',
      value: `${unknownDeepLinkRoute()}; its payload ${deepLinkPayloadExecuted() ? 'runs' : 'never executes'}. Signing: ${macOsSigningRequired() ? 'required' : 'not required on macOS, with the Gatekeeper steps documented'}.`,
      rule: 'platform-desktop: unknownDeepLinkRoute, PLAT-048, PLAT-060',
    },
    {
      key: 'haptics',
      group: 'mobile',
      label: `Haptics on ${input.platform}`,
      value: `${hapticsAvailable(input.platform) ? `Available (${HAPTIC_PATTERNS.light.join('/')} ms for a light tap)` : 'No-op silently'}; haptics ${hapticsShowErrors() ? 'show errors' : 'never surface an error'}.`,
      rule: 'platform-mobile: hapticsAvailable, PLAT-002',
    },
    {
      key: 'tier1',
      group: 'mobile',
      label: 'Lock-task mode',
      value: `${tier1Enabled(input.deviceOwner, input.lockTaskPermitted) ? 'Enabled' : 'Off'}: it needs device owner and lock-task permission, and the allowlist ${lockTaskAllowlistValid(['com.android.dialer'], 'com.android.dialer') ? 'carries the emergency dialer' : 'is missing it'}.`,
      rule: 'platform-mobile: tier1Enabled, PLAT-004, PLAT-005',
    },
    {
      key: 'sideload',
      group: 'mobile',
      label: input.sideloadGrant ? 'Sideloading with the grant' : 'Sideloading without the grant',
      value:
        'consentRequired' in sideloadResult
          ? `The system consent screen opens; nothing installs silently. Supported on ${input.platform}: ${sideloadSupported(input.platform) ? 'yes' : 'no'}.`
          : `Installs into session ${sideloadResult.sessionId}, only because the grant is present.`,
      rule: 'platform-mobile: sideload, PLAT-007, PLAT-024',
    },
    {
      key: 'back',
      group: 'mobile',
      label: 'The back gesture',
      value: `${BACK_ORDER.join(' -> ')}; during a focus session it ${backDuringFocusSession() === 'early-exit-gate' ? 'shows the early-exit gate' : 'exits'}.`,
      rule: 'platform-mobile: BACK_ORDER, PLAT-008',
    },
    {
      key: 'widgets',
      group: 'mobile',
      label: 'Home-screen widgets',
      value: `${WIDGET_KINDS.join(', ')}, counts only: they ${widgetShowsContent() ? 'show note content' : 'never show note content'}, and a stale link opens ${staleWidgetDeepLink()}.`,
      rule: 'platform-mobile: WIDGET_KINDS, PLAT-010, PLAT-025',
    },
    {
      key: 'honest-limits',
      group: 'mobile',
      label: 'What the mobile builds will not claim',
      value: `Hard lock is ${iosHardLockClaimed() ? 'claimed' : 'not claimed'} on iOS and leaving mid-session is ${midSessionPenalty() ? 'penalised' : 'not punished'}; a feature with no counterpart is ${missingCounterpartUi()}, and discovery ${iosDiscoveryRunsInBackground() ? 'runs in the background' : 'stops when the app leaves the foreground'}.`,
      rule: 'platform-mobile: iosHardLockClaimed, PLAT-020, PLAT-023, PLAT-026',
    },
    {
      key: 'navigation',
      group: 'webview',
      label: input.linkUrl,
      value:
        navigation === 'app-origin'
          ? 'Stays inside the shell.'
          : `Opens in the system browser; window.open follows the same rule (${windowOpenDecision(input.linkUrl, APP_ORIGIN)}), and a blocked navigation logs ${blockedNavigationLog(input.linkUrl)} only.`,
      rule: 'platform-webview: navigationDecision, PLAT-132 rule 4, PLAT-581',
    },
    {
      key: 'csp',
      group: 'webview',
      label: 'What the page may load',
      value: `${Object.keys(TARGET_CSP).join(', ')}; unsafe-eval is ${cspAllowsUnsafeEval() ? 'allowed' : 'never allowed'}, and mixed content on the app origin is ${mixedContentAllowed(true) ? 'allowed' : 'blocked'}.`,
      rule: 'platform-webview: TARGET_CSP, PLAT-131, PLAT-582',
    },
    {
      key: 'webview-crash',
      group: 'webview',
      label: `${input.webviewCrashes} webview crash${input.webviewCrashes === 1 ? '' : 'es'} in a minute`,
      value: `${crashRecovery(input.webviewCrashes) === 'auto-reload' ? 'Reloads once automatically' : 'Shows the error view with manual retry'}; the shell ${crashKillsShell() ? 'goes down too' : 'stays up'}, and the lock ${lockSurvivesReload() ? 'survives the reload' : 'does not'}.`,
      rule: 'platform-webview: crashRecovery, PLAT-321, PLAT-578',
    },
    {
      key: 'memory-pressure',
      group: 'webview',
      label: input.overMemoryBudget ? 'Over the memory budget' : 'Inside the memory budget',
      value:
        memory === 'trim-caches'
          ? 'Trims caches before anything else.'
          : 'Crashes with an error view, because there is nothing left to trim.',
      rule: 'platform-webview: memoryPressureAction, PLAT-580 rule 1',
    },
    {
      key: 'webview-version',
      group: 'webview',
      label: input.belowMinimumWebview ? 'A webview below the minimum' : 'A current webview',
      value: `${webviewVersionAction(input.belowMinimumWebview) === 'update-prompt' ? 'Asks for an update' : 'No prompt'}; a mid-session update takes effect ${midSessionUpdateEffect()}, and the person is ${webviewUpdateNotifiesUser() ? 'notified' : 'not notified'}.`,
      rule: 'platform-webview: webviewVersionAction, PLAT-579, PLAT-585',
    },
    {
      key: 'scaling',
      group: 'webview',
      label: 'Size and scaling',
      value: `Minimum window ${MIN_WINDOW_SIZE.width} by ${MIN_WINDOW_SIZE.height}; pinch zoom ${pinchZoomEnabled() ? 'is on' : 'is off'}, the shell ${shellAppliesOwnScaling() ? 'adds its own scaling' : 'adds no second scaling factor'}, and forced-colors modes ${shellOverridesForcedColors() ? 'are overridden' : 'pass through'}.`,
      rule: 'platform-webview: MIN_WINDOW_SIZE, PLAT-322',
    },
  ]
}

/** The decisions that hold whatever the case is. */
export function standingSurfaceRules(): SurfaceFact[] {
  return [
    {
      key: 'capability-files',
      group: 'webview',
      label: 'Webview capabilities',
      value: `Split across ${CAPABILITY_FILES.join(', ')}; a grant without a written reason is ${capabilityGrantValid({ name: 'geolocation', reason: '  ' }) ? 'accepted' : 'refused'}.`,
      rule: 'platform-webview: capabilityGrantValid, PLAT-129',
    },
    {
      key: 'plain-http',
      group: 'webview',
      label: 'Plain HTTP',
      value: `Allowed in production only for loopback and paired LAN sessions (${httpAllowed('http', true, false, true) ? 'loopback passes' : 'loopback is refused'}, ${httpAllowed('http', false, false, true) ? 'the open internet passes' : 'the open internet is refused'}).`,
      rule: 'platform-webview: httpAllowed, PLAT-130 rule 4',
    },
    {
      key: 'downloads',
      group: 'webview',
      label: 'A download from the shell',
      value: `Routes through the ${downloadRoute()}; a lost app origin shows a ${lostOriginView()}.`,
      rule: 'platform-webview: downloadRoute, PLAT-320',
    },
    {
      key: 'automation',
      group: 'mobile',
      label: 'The accessibility watcher and shares',
      value: `The watcher sees ${WATCHER_OBSERVES.join(', ')} and ${watcherCollectsContent() ? 'content' : 'no content or keystrokes'}; outbound shares use the system sheet (the app ${enumeratesShareTargets() ? 'enumerates targets' : 'never enumerates targets'}), and a share during a focus session ${shareDuringFocusSession()}.`,
      rule: 'platform-mobile: WATCHER_OBSERVES, PLAT-006, PLAT-009',
    },
    {
      key: 'unqueryable',
      group: 'mobile',
      label: 'A status the platform will not answer',
      value: `Android resolves it to ${unqueryableStatus('android')}, anything else to ${unqueryableStatus('other')}; a native call on the wrong host returns nothing rather than crashing.`,
      rule: 'platform-mobile: unqueryableStatus, PLAT-003 rule 2',
    },
    {
      key: 'form-factor',
      group: 'mobile',
      label: 'Phone-only or tablet-only features',
      value: `${formFactorExclusiveFeatures() ? 'Exist' : 'None beyond platform-gated items'}; a feature failing under Lockdown Mode fails as ${lockdownFailureMode()}, never as data loss.`,
      rule: 'platform-mobile: formFactorExclusiveFeatures, PLAT-027, PLAT-028',
    },
    {
      key: 'hotkeys',
      group: 'desktop',
      label: 'Global hotkeys',
      value: `Never fire during another app's exclusive fullscreen (${globalHotkeyInExclusiveFullscreen() ? 'they do' : 'they do not'}); a conflict with the OS is ${shortcutConflictHandling() === 'report' ? 'reported' : 'dropped'}, never dropped silently.`,
      rule: 'platform-desktop: globalHotkeyInExclusiveFullscreen, PLAT-049',
    },
    {
      key: 'update-paths',
      group: 'desktop',
      label: 'Shell and asset updates',
      value: `${updatePathsCoordinate() ? 'Never race' : 'Can race'}: the shell updater and the web-asset slot coordinate.`,
      rule: 'platform-desktop: updatePathsCoordinate, PLAT-041 rule 5',
    },
  ]
}

/** Every line, in one text block, for a support report the person copies themselves. */
export function surfaceSummary(input: SurfaceCase): string {
  const facts = [...surfaceFacts(input), ...standingSurfaceRules()]
  return [
    'How the app behaves on this screen and in this window',
    ...facts.map((fact) => `${fact.label}: ${fact.value} (${fact.rule})`),
  ].join('\n')
}
