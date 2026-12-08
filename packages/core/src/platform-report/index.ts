/**
 * @file index.ts
 * @description "This device" report (spec 25, platform edges).
 *
 * One screen answers the question a person actually asks on a new phone, tablet or desktop:
 * what will this app do here, and why? Every answer is computed by the platform rule module
 * that owns it — this file only picks the rules apart into rows a page can render. Nothing is
 * restated: if a rule changes, this report changes with it.
 *
 * Pure. The caller passes a snapshot of what the device reported (screen, viewport, storage
 * estimate, permission answers, preferences); nothing here reads `window`, `navigator` or disk.
 */

import {
  breakpointChangeAnimated,
  hingeAssumed,
  paneLayout,
  postureChangeLosesState,
  rtlMirrorsPanes,
  sceneRestorationScope,
  THREE_PANE_MIN_WIDTH,
  TWO_PANE_MIN_WIDTH,
} from '../platform-screens'
import {
  barrelButtonMapping,
  COLLAPSE_PRIORITY,
  customDisplayMode,
  foldTransitionLosesState,
  orientationLockedSurfaces,
  pointerModeTargets,
  stylusPressureApplies,
  TOUCH_TARGET_MIN_PT,
  tvInScope,
} from '../platform-large-screen'
import {
  bidiWrapping,
  fontStack,
  layoutSurvivesTextScale,
  MAX_TEXT_SCALE_PERCENT,
  sizePinningAllowed,
  truncateAfterBidiResolution,
} from '../platform-fonts'
import {
  chromeMirrorsInRtl,
  digitsFor,
  missingStringFallback,
  weekStartSource,
} from '../platform-rtl'
import { formatWidgetCount, numberingSystemFor } from '../i18n/widget-format'
import { focusOrder } from '../a11y/focus-order'
import {
  DESTRUCTIVE_SWIPE_TRAVEL_RATIO,
  destructiveSwipeGuard,
  destructiveSwipeFires,
  edgeGestureOwner,
  GESTURE_SET,
  gestureAllowed,
  gestureOnlyAllowed,
  swipeEdge,
} from '../platform-gestures'
import { hapticsAvailable, unqueryableStatus } from '../platform-mobile'
import { INPUT_CHECKPOINT_BOUND_MS } from '../platform-os-edge'
import {
  bootReconcile,
  canApplyUpdate,
  FAILURE_PAUSE_THRESHOLD,
  forcedInstallPoint,
  forcedUpdateAllowed,
  otherSlot,
  UPDATE_CHANNELS,
  UPDATE_CHECK_INTERVAL_MS,
  verificationOutcome,
} from '../platform-updater'
import {
  channelDataRoot,
  FIRST_INTERACTION_TARGET_MS,
  SIZE_BUDGETS,
  sizeRegressionFails,
  uninstallRemoves,
  partialInstallAction,
  downgradeAction,
  installIntegrityVerdict,
} from '../platform-install'
import {
  evictionRecovery,
  INSTALL_PROMPT_DISMISS_DAYS,
  INSTALL_PROMPT_MIN_VISITS,
  installPromptAllowed,
  installPromptBlocksContent,
  offlineNetworkFeature,
  postEvictionPretendsData,
} from '../platform-pwa-edge'
import { certExpiryAlert, noticesSource, sideloadBuildUnsigned } from '../platform-release-edge'
import { unsignedBuildReachesUsers, versionCodeValid } from '../platform-signing'
import {
  capabilityAvailable,
  endOfSupportBlocksData,
  versionSupport,
  VERSION_FLOORS,
} from '../platform-versions'
import {
  databaseOnExternalStorage,
  osBackupExcludes,
  quotaExceededAction,
  STORAGE_LOCATIONS,
  tokenStorageLocation,
  userAuthoredInCache,
  xdgOverrideValid,
} from '../platform-storage-locations'
import {
  PREFETCH_STOP_FREE_BYTES,
  prefetchAllowed,
  restartNoticeAllowed,
  SHED_LADDER,
  shedAtLevel,
} from '../platform-low-resource'
import {
  crashReportConsentRequired,
  deepCorruptionRecovery,
  orphanedTempHandling,
  SAFE_MODE_TRIGGER,
  safeModeDisabled,
  safeModeTriggered,
  tornFilePossible,
  vaultWriteStrategy,
} from '../platform-recovery'
import { boundaryLogContent, CRASH_LOOP, crashLoopDetected } from '../platform-crash'
import { sanitizeExportName } from '../platform-file-handling'
import { filenameWritableOnWindows } from '../platform-fs-edge'
import {
  blockedNavigationLog,
  cspAllowsUnsafeEval,
  httpAllowed,
  navigationDecision,
} from '../platform-webview'
import { mediaRender, sniffImageFormat } from '../platform-media'
import {
  corruptionRecovery,
  inAppSearchWorksDuringRebuild,
  lockedPreview,
  osIndexingEnabled,
  OS_SEARCH_SURFACES,
} from '../platform-search'
import { detectHardenedMode, MODE_CAPABILITIES } from '../platform-lockdown'
import { passkeySurface, securityKeyFailure, webviewPolyfillAllowed } from '../platform-passkeys'
import { ASK_CONTEXT, canPrompt, reminderScheduling } from '../platform-permissions'
import { biometricUnlockAllowed, expiryFirstResponse, webviewHostsSignIn } from '../platform-auth'
import {
  agentAccess,
  appSwitcherCover,
  backupCode,
  leaverRotation,
  notificationAction,
  surfaceLabel,
} from '../vault'
import { backupReadable, restoreFromBackup } from '../private-vault/device-lifecycle'
import {
  createPairingSession,
  generatePairingCode,
  isPairingOpen,
  pairingRemainingMs,
} from '../device-discovery'
import { ARABIC_FONT_KEYS, fontCssVar, LATIN_FONT_KEYS } from '../fonts'
import {
  closeAction,
  escInFullscreen,
  onDisplaySleep,
  restoreGeometry,
  restoreWindowMode,
  scrollStateScope,
  secondLaunch,
  trayAvailable,
  vaultStateScope,
  WINDOW_STATE_SAVE_THROTTLE_MS,
} from '../platform-window'
import {
  installAffordanceMaxPerDevice,
  SECRET_CLIPBOARD_CLEAR_MS,
  sessionOnlyBanner,
  swRegisters,
  swUpdateSurface,
  wakeLockOutsideSession,
} from '../platform-web-ext'
import { gsapInInitialChunk, loaderContract, loaderModuleCount } from '../platform-gsap-loader'
import {
  countUpAnimatesLayout,
  countUpRendersFinalFirst,
  revealChildDelayMs,
  revealTweenDirection,
  serverRenderIsFinal,
} from '../platform-motion-hooks'
import {
  gateIsSynchronous,
  MOTION_PROPERTIES,
  reducedMotionDefault,
  STAGGER_TOTAL_CEILING_MS,
  staggerTotalMs,
  staggerWithinCeiling,
  staticContentIsFinal,
} from '../platform-motion-law'
import { FLAP_LIMIT, type ConnectivityState } from '../platform-network/network'
import { COARSE_TARGET_PX, WCAG_MIN_TARGET_PX } from '../touch-targets'
import { findInBlocks, nextMatch, type FindResult } from '../search/page-find'
import { visibleResults, type ReadAccess } from '../search/visibility'
import { coldLaunchAction, uriActionAllowed } from '../platform-automation-edge'
import { cliOutputMode, credentialStorage } from '../platform-cli-edge'
import { internalBuildRuns, simulationIndicator } from '../platform-dev-edge'
import {
  WINDOWS_FLOOR,
  oemGuidedCardShown,
  webview2State,
  windowsInstallScope,
} from '../platform-deep-dives'
import { bleDenialStep, linuxMdnsMissingSurface } from '../platform-errors'
import { permissionResetAction, sweepNotice } from '../platform-os-upgrades'
import {
  LOOPBACK_MAX_CONNECTIONS,
  LOOPBACK_PORT,
  loopbackBindsTo,
  pairingTokenSyncs,
  tokenComparison,
  uninstallKeepsUserDataByDefault,
  windowStateSyncs,
} from '../platform-desktop'
import {
  announcementAllowed,
  announcementPriority,
  contentChangeAnnounces,
  FOCUS_INDICATOR_MIN_PX,
} from '../platform-accessibility'

/** How a row reads: neutral fact, something to know, or something the app refuses to do. */
export type DeviceRowTone = 'ok' | 'note' | 'limit'

/** One line of the report. `value` is a technical token, never a sentence. */
export interface DeviceRow {
  id: string
  labelKey: string
  value: string
  tone: DeviceRowTone
}

/** One section of the report: a part of the device a person can recognise. */
export interface DeviceSection {
  id: string
  titleKey: string
  subtitleKey: string
  rows: DeviceRow[]
}

/** The platform the shell is running as, in the vocabulary the rule modules use. */
export type ShellKind = 'web' | 'android' | 'ios' | 'desktop'

/**
 * The connection state the shell computed, as `apps/web/src/platform/connectivity.ts` reports it.
 *
 * The report renders this and never derives a state of its own, so the screen and the banner cannot
 * disagree about whether the reader is online: both come from `observeConnection`, and this section
 * is a view of its answer. A signal nothing measures arrives as null, which the row reads as
 * "not measured" rather than as a state.
 */
export interface ConnectionSnapshot {
  /** `navigator.onLine !== false`, the one signal this shell measures today. */
  platformOnline: boolean
  /** Whether a reachability probe answered, or null when nothing produces one yet. */
  probeReachable: boolean | null
  /** Whether our own API answered, or null when nothing records that yet. */
  apiReachable: boolean | null
  /** The visible state the engine settled on, after the flap window. */
  state: ConnectivityState
  /** The banner the engine says the shell shows for that state (mirrors its `ConnectionBanner`). */
  banner: 'none' | 'offline' | 'server'
  /** How many state changes were recorded inside the flap window. */
  transitions: number
  /** True when this observation moved the visible state. */
  changed: boolean
}

/**
 * Everything the report needs, as the device reported it. Optional fields fall back to the
 * documented default so a partial probe still produces an honest report instead of throwing.
 */
export interface DeviceSnapshot {
  shell: ShellKind
  /**
   * The OS major version (or build number) the shell reports for this device, or null when it
   * reports none. The support row compares it against the floor; a device with no reported version
   * reads `unknown`, because the report cannot vouch for a version it was never told.
   */
  osVersion: number | null
  /** Logical viewport width in CSS pixels. */
  viewportWidthPx: number
  /** Whether the layout is currently right-to-left (Arabic). */
  rtl: boolean
  /** UI locale tag, e.g. `ar-EG`. */
  locale: string
  /** The app origin, used by the navigation policy tester. */
  appOrigin: string
  /** How many times this browser profile has opened the app. */
  visits: number
  /** Days since the install prompt was dismissed, or null when never dismissed. */
  installPromptDismissedDaysAgo: number | null
  /** True when the app is already installed to the home screen. */
  installed: boolean
  /** Free space on the data volume in bytes, or null when the browser cannot report it. */
  freeDiskBytes: number | null
  /** Storage quota in bytes from the Storage API, or null when unavailable. */
  storageQuotaBytes: number | null
  /** Current update channel, as the user chose it. */
  updateChannel: 'stable' | 'nightly'
  /** Whether a study session is running right now (updates never apply mid-session). */
  sessionActive: boolean
  /** Whether iOS Lockdown Mode or Android Advanced Protection is on. */
  hardened: { iosLockdownMode?: boolean; androidAdvancedProtection?: boolean }
  /** Permission answers the browser exposes. */
  permissions: Partial<Record<string, string>>
  /**
   * Days since the last successful biometric unlock, or null when the shell does not report it.
   * Null is not zero: zero says the reader unlocked with a fingerprint a moment ago.
   */
  daysSinceBiometricUnlock: number | null
  /** Age of this build in days (internal builds expire), or null when it is not reported. */
  buildAgeDays: number | null
  /** Launch crashes in the last minute, or null when the shell does not count them. */
  launchCrashesInWindow: number | null
  /** Crashes in the crash-loop window, or null when the shell does not count them. */
  crashesInCrashLoopWindow: number | null
  /** Whether the app is paired with another device right now, or null when it is not reported. */
  paired: boolean | null
  /** Epoch ms used for pairing-session arithmetic. */
  nowMs: number
  /** True when the reader asked the system to reduce motion. */
  reducedMotion: boolean
  /** Window geometry saved on this device, when the shell keeps one. */
  savedGeometry: { x: number; y: number; width: number; height: number } | null
  /** The displays this device currently has attached. */
  displays: { x: number; y: number; width: number; height: number }[]
  /** The connection state the shell computed, when the shell has one to report. */
  connection?: ConnectionSnapshot
}

/** Defaults used when a probe cannot answer; each one is the documented platform behaviour. */
export function defaultDeviceSnapshot(): DeviceSnapshot {
  return {
    shell: 'web',
    osVersion: null,
    viewportWidthPx: 390,
    rtl: false,
    locale: 'en',
    appOrigin: 'https://app.learning-hub.local',
    visits: 0,
    installPromptDismissedDaysAgo: null,
    installed: false,
    freeDiskBytes: null,
    storageQuotaBytes: null,
    updateChannel: 'stable',
    sessionActive: false,
    hardened: {},
    permissions: {},
    daysSinceBiometricUnlock: null,
    buildAgeDays: null,
    launchCrashesInWindow: null,
    crashesInCrashLoopWindow: null,
    paired: null,
    nowMs: 0,
    reducedMotion: false,
    savedGeometry: null,
    displays: [{ x: 0, y: 0, width: 1440, height: 900 }],
  }
}

/**
 * What a row says when the shell did not report the fact behind it. A report that answers "no
 * crash loop" or "build fresh" from a default is claiming something it was never told, so a
 * measurement a builder cannot supply stays null and the row says so.
 */
const NOT_REPORTED = 'not-reported'

const row = (
  id: string,
  labelKey: string,
  value: string,
  tone: DeviceRowTone = 'ok',
): DeviceRow => ({
  id,
  labelKey,
  value,
  tone,
})

/**
 * Reads the shell out of a user agent. The report never gates on the user agent (PLAT-611 rule 3);
 * this only decides which *rules* to show, and a wrong answer costs a wrong label, not a wrong
 * behaviour.
 */
export function shellKindOf(userAgent: string | null): ShellKind {
  if (!userAgent) return 'web'
  if (/android/i.test(userAgent)) return 'android'
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'ios'
  if (/windows|macintosh|linux|cros/i.test(userAgent) && !/mobile/i.test(userAgent))
    return 'desktop'
  return 'web'
}

/** Layout rows: panes, mirroring, touch targets, text scale and numeral rendering. */
function layoutSection(s: DeviceSnapshot): DeviceSection {
  const layout = paneLayout(s.viewportWidthPx)
  const pointer = pointerModeTargets(s.shell === 'desktop')
  const numerals = numberingSystemFor(s.locale)
  const sample = formatWidgetCount(3, { one: 'card', other: 'cards' }, { locale: s.locale })
  const stops = focusOrder(
    [
      { id: 'primary', x: 0, y: 0 },
      { id: 'secondary', x: 6, y: 0 },
      { id: 'footer', x: 0, y: 2 },
    ],
    { direction: s.rtl ? 'rtl' : 'ltr' },
  )
  return {
    id: 'layout',
    titleKey: 'platform.device.section.layout.title',
    subtitleKey: 'platform.device.section.layout.subtitle',
    rows: [
      row(
        'layout.panes',
        'platform.device.row.panes',
        `${layout} (${TWO_PANE_MIN_WIDTH}/${THREE_PANE_MIN_WIDTH})`,
      ),
      row('layout.collapse', 'platform.device.row.collapse', COLLAPSE_PRIORITY[0]),
      row(
        'layout.rtl',
        'platform.device.row.rtl',
        `${s.rtl ? 'rtl' : 'ltr'} · mirrors=${rtlMirrorsPanes() && chromeMirrorsInRtl()}`,
      ),
      row('layout.hinge', 'platform.device.row.hinge', hingeAssumed() ? 'assumed' : 'not-assumed'),
      row('layout.touch', 'platform.device.row.touch', `${pointer} · ${TOUCH_TARGET_MIN_PT}pt`),
      row('layout.focus-ring', 'platform.device.row.focusRing', `${FOCUS_INDICATOR_MIN_PX}px`),
      row('layout.focus-order', 'platform.device.row.focusOrder', stops.join(' → ')),
      row(
        'layout.text-scale',
        'platform.device.row.textScale',
        `≤${MAX_TEXT_SCALE_PERCENT}% ${layoutSurvivesTextScale(MAX_TEXT_SCALE_PERCENT) ? 'ok' : 'clips'}`,
      ),
      row(
        'layout.fonts',
        'platform.device.row.fonts',
        fontStack(s.locale.startsWith('ar') ? 'arabic' : 'ui'),
      ),
      row(
        'layout.font-files',
        'platform.device.row.fontFiles',
        `${LATIN_FONT_KEYS.length}+${ARABIC_FONT_KEYS.length} · ${fontCssVar('arabic-naskh') ?? 'none'}`,
      ),
      row(
        'layout.bidi',
        'platform.device.row.bidi',
        `${bidiWrapping()} · truncate=${truncateAfterBidiResolution()}`,
      ),
      row(
        'layout.numerals',
        'platform.device.row.numerals',
        `${numerals} · ${sample} · ${digitsFor('ui-counter', numerals)}`,
      ),
      row(
        'layout.prose-size',
        'platform.device.row.proseSize',
        sizePinningAllowed('prose') ? 'pinned' : 'flows',
      ),
      row(
        'layout.stylus',
        'platform.device.row.stylus',
        stylusPressureApplies(true) ? 'pressure' : 'ignored',
      ),
      row('layout.barrel', 'platform.device.row.barrel', barrelButtonMapping()),
      row(
        'layout.orientation',
        'platform.device.row.orientation',
        orientationLockedSurfaces().join(','),
      ),
      row(
        'layout.fold',
        'platform.device.row.fold',
        foldTransitionLosesState() ? 'loses-state' : 'keeps-state',
      ),
      row(
        'layout.posture',
        'platform.device.row.posture',
        postureChangeLosesState() ? 'loses-state' : 'keeps-state',
      ),
      row('layout.scene', 'platform.device.row.scene', sceneRestorationScope()),
      row(
        'layout.breakpoint',
        'platform.device.row.breakpoint',
        breakpointChangeAnimated() ? 'animated' : 'instant',
      ),
      row('layout.tv', 'platform.device.row.tv', tvInScope() ? 'in-scope' : 'out-of-scope'),
      row(
        'layout.display-mode',
        'platform.device.row.displayMode',
        customDisplayMode() ? 'custom' : 'system',
      ),
      row('layout.week-start', 'platform.device.row.weekStart', weekStartSource()),
      row('layout.fallback', 'platform.device.row.fallback', missingStringFallback()),
      row('layout.window-restore', 'platform.device.row.windowRestore', windowRestoreVerdict(s)),
      row(
        'layout.window-mode',
        'platform.device.row.windowMode',
        restoreWindowMode('fullscreen', s.displays.length > 1),
      ),
      row(
        'layout.second-launch',
        'platform.device.row.secondLaunch',
        secondLaunch('running-locked'),
      ),
      row('layout.close-action', 'platform.device.row.closeAction', closeAction(false)),
      row(
        'layout.tray',
        'platform.device.row.tray',
        trayAvailable(s.shell === 'desktop') ? 'tray' : 'no-tray',
      ),
      row('layout.esc', 'platform.device.row.esc', escInFullscreen(false)),
      row('layout.display-sleep', 'platform.device.row.displaySleep', onDisplaySleep()),
      row(
        'layout.state-scope',
        'platform.device.row.stateScope',
        `${vaultStateScope()}/${scrollStateScope()}`,
      ),
      row(
        'layout.window-save',
        'platform.device.row.windowSave',
        `${WINDOW_STATE_SAVE_THROTTLE_MS}ms`,
      ),
    ],
  }
}

/** Input rows: gestures, destructive swipes and the checkpoint the OS may kill us between. */
function inputSection(s: DeviceSnapshot): DeviceSection {
  const edge = swipeEdge('left', s.rtl)
  const guard = destructiveSwipeGuard(true, true) ?? 'none'
  return {
    id: 'input',
    titleKey: 'platform.device.section.input.title',
    subtitleKey: 'platform.device.section.input.subtitle',
    rows: [
      row('input.gestures', 'platform.device.row.gestures', GESTURE_SET.join(', ')),
      row(
        'input.gesture-only',
        'platform.device.row.gestureOnly',
        gestureOnlyAllowed() ? 'allowed' : 'never-only',
      ),
      row('input.tap', 'platform.device.row.tap', gestureAllowed('tap') ? 'allowed' : 'refused'),
      row('input.swipe-edge', 'platform.device.row.swipeEdge', `${edge} (from left)`),
      row(
        'input.swipe-guard',
        'platform.device.row.swipeGuard',
        `${guard} · ${DESTRUCTIVE_SWIPE_TRAVEL_RATIO}`,
      ),
      row(
        'input.swipe-fires',
        'platform.device.row.swipeFires',
        destructiveSwipeFires(DESTRUCTIVE_SWIPE_TRAVEL_RATIO) ? 'fires' : 'held',
      ),
      row('input.edge-owner', 'platform.device.row.edgeOwner', edgeGestureOwner()),
      row(
        'input.haptics',
        'platform.device.row.haptics',
        hapticsAvailable(s.shell) ? 'available' : 'silent-degrade',
      ),
      row(
        'input.status-query',
        'platform.device.row.statusQuery',
        unqueryableStatus(s.shell === 'android' ? 'android' : 'other'),
      ),
      row('input.checkpoint', 'platform.device.row.checkpoint', `${INPUT_CHECKPOINT_BOUND_MS}ms`),
      // The two floors the app holds its own hand-written controls to. They are read from the
      // module that declares them, which is what makes this a reader surface rather than a copy.
      row('input.coarse-target', 'platform.device.row.coarseTargetFloor', `${COARSE_TARGET_PX}px`),
      row('input.wcag-target', 'platform.device.row.wcagTargetFloor', `${WCAG_MIN_TARGET_PX}px`),
    ],
  }
}

/** Update and install rows: channel, verification, prompt rules and size budgets. */
function updatesSection(s: DeviceSnapshot): DeviceSection {
  const prompt = installPromptAllowed(s.visits, s.installPromptDismissedDaysAgo, s.installed)
  const support = supportVerdict(s)
  const budget = SIZE_BUDGETS.webShellCompressedBytes
  return {
    id: 'updates',
    titleKey: 'platform.device.section.updates.title',
    subtitleKey: 'platform.device.section.updates.subtitle',
    rows: [
      row(
        'updates.channel',
        'platform.device.row.channel',
        `${s.updateChannel} (${UPDATE_CHANNELS.join('/')})`,
      ),
      row(
        'updates.interval',
        'platform.device.row.updateInterval',
        `${Math.round(UPDATE_CHECK_INTERVAL_MS / 60_000)}min`,
      ),
      row(
        'updates.pause',
        'platform.device.row.updatePause',
        `${FAILURE_PAUSE_THRESHOLD} failures`,
      ),
      row('updates.verify', 'platform.device.row.verify', verificationOutcome(true, true)),
      row(
        'updates.slot',
        'platform.device.row.slot',
        `${otherSlot('a')} · ${bootReconcile('a', 'b', true)}`,
      ),
      row(
        'updates.session',
        'platform.device.row.updateSession',
        canApplyUpdate(s.sessionActive) ? 'applies-now' : 'queued',
      ),
      row(
        'updates.forced',
        'platform.device.row.forced',
        forcedUpdateAllowed('critical-security') ? forcedInstallPoint() : 'never',
      ),
      row(
        'updates.install-prompt',
        'platform.device.row.installPrompt',
        `${prompt ? 'allowed' : 'held'} (${INSTALL_PROMPT_MIN_VISITS} visits, ${INSTALL_PROMPT_DISMISS_DAYS}d)`,
      ),
      row(
        'updates.prompt-blocks',
        'platform.device.row.promptBlocks',
        installPromptBlocksContent() ? 'blocks' : 'never-blocks',
      ),
      row(
        'updates.size',
        'platform.device.row.size',
        `${Math.round(budget / (1024 * 1024))}MB · ${sizeRegressionFails(budget, budget * 1.2) ? 'over' : 'within'}`,
      ),
      row(
        'updates.first-interaction',
        'platform.device.row.firstInteraction',
        `${FIRST_INTERACTION_TARGET_MS}ms`,
      ),
      row(
        'updates.uninstall',
        'platform.device.row.uninstall',
        uninstallRemoves('app-data') ? 'removes-app-data' : 'keeps',
      ),
      row(
        'updates.data-root',
        'platform.device.row.dataRoot',
        channelDataRoot(s.updateChannel === 'nightly' ? 'beta' : 'stable'),
      ),
      row('updates.offline', 'platform.device.row.offline', offlineNetworkFeature()),
      row('updates.eviction', 'platform.device.row.eviction', evictionRecovery().join(' → ')),
      row(
        'updates.eviction-pretends',
        'platform.device.row.evictionPretends',
        postEvictionPretendsData() ? 'pretends' : 'honest',
      ),
      row('updates.cert', 'platform.device.row.cert', certExpiryAlert(30) ? 'alert' : 'quiet'),
      row('updates.notices', 'platform.device.row.notices', noticesSource()),
      row(
        'updates.sideload',
        'platform.device.row.sideload',
        sideloadBuildUnsigned() ? 'unsigned' : 'signed',
      ),
      row(
        'updates.unsigned',
        'platform.device.row.unsigned',
        unsignedBuildReachesUsers() ? 'reaches' : 'blocked',
      ),
      row(
        'updates.version-code',
        'platform.device.row.versionCode',
        versionCodeValid(42, 41) ? 'valid' : 'rejected',
      ),
      row(
        'updates.support',
        'platform.device.row.support',
        support,
        SUPPORT_TONE[support] ?? 'limit',
      ),
      row(
        'updates.capability',
        'platform.device.row.capability',
        capabilityAvailable(true) ? 'runtime-check' : 'absent',
      ),
      row(
        'updates.eos-blocks',
        'platform.device.row.eosBlocks',
        endOfSupportBlocksData() ? 'blocks' : 'never-blocks',
      ),
    ],
  }
}

/**
 * The support verdict for this shell, from the version floors the module declares. A device whose
 * version the shell did not report reads `unknown`: there is nothing to compare it against, and a
 * row that says `supported` on no evidence is worse than one that says it does not know.
 */
function supportVerdict(s: DeviceSnapshot): string {
  const floor =
    s.shell === 'android'
      ? VERSION_FLOORS.androidApi
      : s.shell === 'ios'
        ? VERSION_FLOORS.iosMajor
        : VERSION_FLOORS.macosMajor
  if (s.osVersion === null || !Number.isFinite(s.osVersion)) return 'unknown'
  const verdict = versionSupport(s.osVersion, floor, '2027-01-01')
  return verdict.kind === 'supported' ? 'supported' : verdict.kind
}

/** Row tone for a support verdict: a pass is quiet, a version we were never told is a note. */
const SUPPORT_TONE: Record<string, DeviceRowTone> = { supported: 'ok', unknown: 'note' }

/** Storage and recovery rows: where data lives, what happens when space runs out, safe mode. */
function storageSection(s: DeviceSnapshot): DeviceSection {
  const locations = STORAGE_LOCATIONS[platformFor(s.shell)]
  const used = s.storageQuotaBytes && s.storageQuotaBytes > 0 ? 0 : 0
  return {
    id: 'storage',
    titleKey: 'platform.device.section.storage.title',
    subtitleKey: 'platform.device.section.storage.subtitle',
    rows: [
      row('storage.database', 'platform.device.row.database', locations.database),
      row('storage.caches', 'platform.device.row.caches', locations.caches),
      row(
        'storage.external',
        'platform.device.row.external',
        databaseOnExternalStorage() ? 'external' : 'internal',
      ),
      row(
        'storage.cache-authored',
        'platform.device.row.cacheAuthored',
        userAuthoredInCache() ? 'in-cache' : 'never',
      ),
      row(
        'storage.backup-exclude',
        'platform.device.row.backupExclude',
        osBackupExcludes('derived-data') ? 'derived-excluded' : 'included',
      ),
      row('storage.token', 'platform.device.row.token', tokenStorageLocation()),
      row(
        'storage.xdg',
        'platform.device.row.xdg',
        xdgOverrideValid('/home/u/.local/share/learning-hub') ? 'valid' : 'rejected',
      ),
      row(
        'storage.quota',
        'platform.device.row.quota',
        `${quotaExceededAction()}${s.storageQuotaBytes === null ? '' : ` · ${used}`}`,
      ),
      row(
        'storage.prefetch',
        'platform.device.row.prefetch',
        s.freeDiskBytes === null
          ? 'unknown'
          : prefetchAllowed(s.freeDiskBytes)
            ? 'prefetch'
            : 'stop',
      ),
      row(
        'storage.prefetch-floor',
        'platform.device.row.prefetchFloor',
        `${Math.round(PREFETCH_STOP_FREE_BYTES / (1024 * 1024))}MB`,
      ),
      row(
        'storage.shed',
        'platform.device.row.shed',
        `${SHED_LADDER[0]} → ${shedAtLevel(2).join(' → ')}`,
      ),
      row(
        'storage.restart-notice',
        'platform.device.row.restartNotice',
        restartNoticeAllowed(false) ? 'allowed' : 'held',
      ),
      row('storage.vault-write', 'platform.device.row.vaultWrite', vaultWriteStrategy()),
      row('storage.torn', 'platform.device.row.torn', tornFilePossible() ? 'possible' : 'never'),
      row('storage.temp', 'platform.device.row.temp', orphanedTempHandling()),
      row('storage.corruption', 'platform.device.row.corruption', deepCorruptionRecovery()),
      row(
        'storage.safe-mode',
        'platform.device.row.safeMode',
        s.launchCrashesInWindow === null
          ? NOT_REPORTED
          : safeModeTriggered(s.launchCrashesInWindow)
            ? 'on'
            : 'off',
        s.launchCrashesInWindow === null ? 'note' : 'ok',
      ),
      row(
        'storage.safe-mode-trigger',
        'platform.device.row.safeModeTrigger',
        `${SAFE_MODE_TRIGGER.crashes}/${Math.round(SAFE_MODE_TRIGGER.windowMs / 1000)}s`,
      ),
      row(
        'storage.safe-mode-off',
        'platform.device.row.safeModeOff',
        safeModeDisabled().join(', '),
      ),
      row(
        'storage.crash-loop',
        'platform.device.row.crashLoop',
        s.crashesInCrashLoopWindow === null
          ? NOT_REPORTED
          : crashLoopDetected(s.crashesInCrashLoopWindow)
            ? 'loop'
            : 'no-loop',
        s.crashesInCrashLoopWindow === null ? 'note' : 'ok',
      ),
      row(
        'storage.crash-loop-window',
        'platform.device.row.crashLoopWindow',
        `${CRASH_LOOP.crashes}/${Math.round(CRASH_LOOP.windowMs / 1000)}s`,
      ),
      row(
        'storage.crash-consent',
        'platform.device.row.crashConsent',
        crashReportConsentRequired() ? 'required' : 'not-required',
      ),
      row('storage.boundary-log', 'platform.device.row.boundaryLog', boundaryLogContent()),
      row(
        'storage.export-name',
        'platform.device.row.exportName',
        sanitizeExportName('deck: week 3/4?.apkg'),
      ),
      row(
        'storage.windows-name',
        'platform.device.row.windowsName',
        filenameWritableOnWindows('notes:2026') ? 'writable' : 'renamed',
      ),
    ],
  }
}

/** The platform key the storage-location table uses for this shell. */
function platformFor(shell: ShellKind): 'android' | 'ios' | 'windows' | 'macos' | 'linux' | 'web' {
  if (shell === 'android' || shell === 'ios') return shell
  return 'web'
}

/** Browser rows: what a link does, what a file is, what search keeps. */
function browserSection(s: DeviceSnapshot): DeviceSection {
  const inside = navigationDecision(`${s.appOrigin}/today`, s.appOrigin)
  const outside = navigationDecision('https://example.com/article', s.appOrigin)
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  return {
    id: 'browser',
    titleKey: 'platform.device.section.browser.title',
    subtitleKey: 'platform.device.section.browser.subtitle',
    rows: [
      row('browser.inside', 'platform.device.row.linkInside', inside),
      row('browser.outside', 'platform.device.row.linkOutside', outside),
      row(
        'browser.blocked-log',
        'platform.device.row.blockedLog',
        blockedNavigationLog('https://example.com/private/path?token=1'),
      ),
      row(
        'browser.http',
        'platform.device.row.http',
        httpAllowed('http', true, false, true) ? 'loopback-ok' : 'blocked',
      ),
      row(
        'browser.csp',
        'platform.device.row.csp',
        cspAllowsUnsafeEval() ? 'unsafe-eval' : 'no-unsafe-eval',
      ),
      row('browser.sniff', 'platform.device.row.sniff', sniffImageFormat(png) ?? 'unknown'),
      row('browser.render', 'platform.device.row.render', mediaRender(30 * 1024 * 1024)),
      row('browser.search-surface', 'platform.device.row.searchSurface', OS_SEARCH_SURFACES[0]),
      row(
        'browser.search-index',
        'platform.device.row.searchIndex',
        osIndexingEnabled(OS_SEARCH_SURFACES[0]) ? 'on' : 'off',
      ),
      row('browser.search-preview', 'platform.device.row.searchPreview', lockedPreview(true).title),
      row('browser.search-rebuild', 'platform.device.row.searchRebuild', corruptionRecovery()),
      row(
        'browser.search-during',
        'platform.device.row.searchDuring',
        inAppSearchWorksDuringRebuild() ? 'works' : 'blocked',
      ),
    ],
  }
}

/** Sign-in, vault and pairing rows: what unlocks, what is refused, what a pair request shows. */
function securitySection(s: DeviceSnapshot): DeviceSection {
  const mode = detectHardenedMode(s.hardened)
  const capabilities = MODE_CAPABILITIES[mode]
  const session = createPairingSession({
    sessionId: 'pair-session-0001',
    code: generatePairingCode((length) => new Uint8Array(length).fill(3)),
    initiator: {
      deviceId: 'report-device-0001',
      name: 'This device',
      platform:
        s.shell === 'web'
          ? 'web'
          : s.shell === 'ios'
            ? 'ios'
            : s.shell === 'android'
              ? 'android'
              : 'windows',
      appVersion: '0.0.0-report',
      protocolVersion: 1,
      minProtocolVersion: 1,
      capabilities: [],
    },
    nowMs: s.nowMs,
  })
  return {
    id: 'security',
    titleKey: 'platform.device.section.security.title',
    subtitleKey: 'platform.device.section.security.subtitle',
    rows: [
      row('security.hardened', 'platform.device.row.hardened', mode),
      row('security.wasm', 'platform.device.row.wasm', capabilities['wasm-jit']),
      row(
        'security.local-network',
        'platform.device.row.localNetwork',
        capabilities['local-network-discovery'],
      ),
      row('security.push-cap', 'platform.device.row.pushCapability', capabilities['web-push']),
      row(
        'security.passkey-surface',
        'platform.device.row.passkeySurface',
        passkeySurface(s.shell),
      ),
      row(
        'security.passkey-polyfill',
        'platform.device.row.passkeyPolyfill',
        webviewPolyfillAllowed() ? 'allowed' : 'refused',
      ),
      row('security.security-key', 'platform.device.row.securityKey', securityKeyFailure(3)),
      row(
        'security.webview-signin',
        'platform.device.row.webviewSignIn',
        webviewHostsSignIn() ? 'hosts' : 'system-browser',
      ),
      row(
        'security.biometric',
        'platform.device.row.biometric',
        s.daysSinceBiometricUnlock === null
          ? NOT_REPORTED
          : biometricUnlockAllowed(s.daysSinceBiometricUnlock)
            ? 'unlocks'
            : 're-asks',
        s.daysSinceBiometricUnlock === null ? 'note' : 'ok',
      ),
      row('security.expiry', 'platform.device.row.expiry', expiryFirstResponse()),
      row(
        'security.prompt',
        'platform.device.row.permissionPrompt',
        canPrompt('notifications') ? ASK_CONTEXT.notifications : 'manual',
      ),
      row('security.exact-alarms', 'platform.device.row.exactAlarms', reminderScheduling(false)),
      row(
        'security.vault-surface',
        'platform.device.row.vaultSurface',
        `${surfaceLabel().labelKey} · fixed`,
      ),
      row(
        'security.vault-clipboard',
        'platform.device.row.vaultClipboard',
        appSwitcherCover({ itemOpen: true, backgrounded: true }).appliedBeforeTheSnapshot
          ? 'covered-before-snapshot'
          : 'not-needed',
      ),
      row(
        'security.vault-notify',
        'platform.device.row.vaultNotify',
        notificationAction({ vaultThread: true }).actionRegistered
          ? 'action-registered'
          : 'not-registered · tap-opens-lock',
      ),
      row(
        'security.backup-code',
        'platform.device.row.backupCode',
        backupCode({ unlocked: false }).generated ? 'generated' : 'locked · not-generated',
      ),
      row(
        'security.agent-access',
        'platform.device.row.agentAccess',
        agentAccess({ agentRequestedUnlock: true }).unlockRefused ? 'unlock-refused' : 'unlocked',
      ),
      row(
        'security.script-secret',
        'platform.device.row.scriptSecret',
        leaverRotation({ personLeft: true, consumers: 2 }).rotationDue
          ? 'rotation-due · names-consumers'
          : 'no-rotation',
      ),
      row(
        'security.backup-readable',
        'platform.device.row.backupReadable',
        backupReadable({ hasUnlockSecret: false }).readable ? 'readable' : 'unreadable',
      ),
      row(
        'security.restore',
        'platform.device.row.restore',
        restoreFromBackup({ keySurvived: false }).path === 'sameDevice'
          ? 'same-device · identity-kept'
          : 'missing-key · offers join/recovery',
      ),
      row(
        'security.pairing',
        'platform.device.row.pairing',
        isPairingOpen(session, s.nowMs)
          ? `${Math.round(pairingRemainingMs(session, s.nowMs) / 1000)}s`
          : 'closed',
      ),
      row(
        'security.paired',
        'platform.device.row.paired',
        s.paired === null ? NOT_REPORTED : s.paired ? 'paired' : 'unpaired',
        s.paired === null ? 'note' : 'ok',
      ),
    ],
  }
}

/** Automation and developer edges: what a link can start, what a build exposes, what a failure says. */
function automationSection(s: DeviceSnapshot): DeviceSection {
  return {
    id: 'automation',
    titleKey: 'platform.device.section.automation.title',
    subtitleKey: 'platform.device.section.automation.subtitle',
    rows: [
      row(
        'automation.uri',
        'platform.device.row.uri',
        uriActionAllowed('capture', ['capture', 'review']) ? 'allowed' : 'refused',
      ),
      row('automation.cold-launch', 'platform.device.row.coldLaunch', coldLaunchAction()),
      row('automation.cli-mode', 'platform.device.row.cliMode', cliOutputMode(false, false, false)),
      row(
        'automation.cli-credential',
        'platform.device.row.cliCredential',
        credentialStorage(true),
      ),
      row(
        'automation.internal-build',
        'platform.device.row.internalBuild',
        s.buildAgeDays === null
          ? NOT_REPORTED
          : internalBuildRuns(s.buildAgeDays)
            ? 'runs'
            : 'expired',
        s.buildAgeDays === null ? 'note' : 'ok',
      ),
      row('automation.simulation', 'platform.device.row.simulation', simulationIndicator()),
      row('automation.webview2', 'platform.device.row.webview2', webview2State(true, false)),
      row('automation.install-scope', 'platform.device.row.installScope', windowsInstallScope()),
      row(
        'automation.oem-card',
        'platform.device.row.oemCard',
        oemGuidedCardShown(true) ? 'shown' : 'hidden',
      ),
      row('automation.ble', 'platform.device.row.ble', bleDenialStep(2)),
      row('automation.mdns', 'platform.device.row.mdns', linuxMdnsMissingSurface()),
      row('automation.sweep', 'platform.device.row.sweep', sweepNotice(1)),
      row(
        'automation.permission-reset',
        'platform.device.row.permissionReset',
        permissionResetAction(),
      ),
      row(
        'automation.uninstall-data',
        'platform.device.row.uninstallData',
        uninstallKeepsUserDataByDefault() ? 'kept' : 'removed',
      ),
      row(
        'automation.window-state',
        'platform.device.row.windowState',
        windowStateSyncs() ? 'synced' : 'per-device',
      ),
      row(
        'automation.announce-priority',
        'platform.device.row.announcePriority',
        announcementPriority(true),
      ),
      row(
        'automation.announce-rate',
        'platform.device.row.announceRate',
        announcementAllowed('Saved', 'Saved') ? 'allowed' : 'rate-limited',
      ),
      row(
        'automation.content-change',
        'platform.device.row.contentChange',
        contentChangeAnnounces('meaningful') ? 'announces' : 'silent',
      ),
    ],
  }
}

/** Where the window opens: the saved position when it is still visible, otherwise centered. */
function windowRestoreVerdict(s: DeviceSnapshot): string {
  const restored = restoreGeometry(s.savedGeometry, s.displays)
  if (!s.savedGeometry) return 'centered'
  return restored.x === s.savedGeometry.x && restored.y === s.savedGeometry.y
    ? 'restored'
    : 'centered'
}

/** Motion rows: what moves, what the ceiling is, and what happens when motion is off. */
function motionSection(s: DeviceSnapshot): DeviceSection {
  return {
    id: 'motion',
    titleKey: 'platform.device.section.motion.title',
    subtitleKey: 'platform.device.section.motion.subtitle',
    rows: [
      row(
        'motion.reduced',
        'platform.device.row.reducedMotion',
        s.reducedMotion ? 'reduced' : 'full',
      ),
      row(
        'motion.default',
        'platform.device.row.reducedDefault',
        reducedMotionDefault() ? 'reduced' : 'full',
      ),
      row(
        'motion.gate',
        'platform.device.row.motionGate',
        gateIsSynchronous() ? 'synchronous' : 'async',
      ),
      row(
        'motion.properties',
        'platform.device.row.motionProperties',
        MOTION_PROPERTIES.join(', '),
      ),
      row(
        'motion.stagger',
        'platform.device.row.motionStagger',
        `${staggerTotalMs(6, 60)}ms / ${STAGGER_TOTAL_CEILING_MS}ms`,
      ),
      row(
        'motion.stagger-ceiling',
        'platform.device.row.motionStaggerCeiling',
        staggerWithinCeiling(6, 60) ? 'within' : 'capped',
      ),
      row('motion.reveal', 'platform.device.row.motionReveal', `${revealChildDelayMs(9, 40)}ms`),
      row('motion.tween', 'platform.device.row.motionTween', revealTweenDirection()),
      row(
        'motion.server',
        'platform.device.row.motionServer',
        serverRenderIsFinal() ? 'final-first' : 'hidden-first',
      ),
      row(
        'motion.count-up',
        'platform.device.row.motionCountUp',
        countUpRendersFinalFirst() ? 'final-first' : 'counts',
      ),
      row(
        'motion.count-layout',
        'platform.device.row.motionCountLayout',
        countUpAnimatesLayout() ? 'animates-layout' : 'text-only',
      ),
      row(
        'motion.loader',
        'platform.device.row.motionLoader',
        `${loaderModuleCount()} module · ${gsapInInitialChunk() ? 'eager' : 'lazy'} · ${loaderContract().loadsOnce ? 'once' : 'each'}`,
      ),
      row(
        'motion.static',
        'platform.device.row.motionStatic',
        staticContentIsFinal() ? 'final' : 'animated',
      ),
      row(
        'motion.sw',
        'platform.device.row.sw',
        `${swRegisters(false) ? 'registers' : 'none'} · ${swUpdateSurface()}`,
      ),
      row('motion.session-banner', 'platform.device.row.sessionBanner', sessionOnlyBanner()),
      row(
        'motion.wake-lock',
        'platform.device.row.wakeLock',
        wakeLockOutsideSession() ? 'outside-session' : 'session-only',
      ),
      row(
        'motion.install-affordance',
        'platform.device.row.installAffordance',
        String(installAffordanceMaxPerDevice()),
      ),
      row(
        'motion.clipboard',
        'platform.device.row.clipboardClear',
        `${Math.round(SECRET_CLIPBOARD_CLEAR_MS / 1000)}s`,
      ),
    ],
  }
}

/**
 * Builds the whole report. Sections are stable and ordered; a row is present even when the
 * device cannot answer, because "we cannot tell" is itself a fact the page should show.
 */
/**
 * The install floor and the pairing socket: what the oldest supported Windows is, what an
 * interrupted or downgraded install does, whether a tampered package runs, and where the desktop
 * app's loopback socket listens. These are the rows a person checks when an install misbehaves, so
 * they sit together rather than scattered through the other sections.
 */
/** A signal's value, given that nothing measuring it yet is a different answer from a false one. */
function signalValue(value: boolean | null, whenTrue: string, whenFalse: string): string {
  if (value === null) return 'not-measured'
  return value ? whenTrue : whenFalse
}

/**
 * Connection rows: the signals the shell has, what the engine made of them, and what the banner shows.
 *
 * This section exists because the report's most time-sensitive fact is "can this device talk to us
 * right now". It restates no rule: the state and the banner are the engine's answer, passed in, and
 * the basis row says how much of that answer rests on measurement rather than on the platform's own
 * claim — which today is all of it, because nothing probes and nothing records an API answer.
 */
function connectionSection(s: DeviceSnapshot): DeviceSection {
  const c = s.connection
  const probe = c ? c.probeReachable : null
  const api = c ? c.apiReachable : null
  const state: ConnectivityState = c ? c.state : 'online'
  const banner = c ? c.banner : 'none'
  const measured = (probe === null ? 0 : 1) + (api === null ? 0 : 1)
  const basis = measured === 2 ? 'all-signals' : measured === 1 ? 'partial' : 'platform-only'
  return {
    id: 'connection',
    titleKey: 'platform.device.section.connection.title',
    subtitleKey: 'platform.device.section.connection.subtitle',
    rows: [
      row(
        'connection.platform',
        'platform.device.row.connectionPlatform',
        c ? (c.platformOnline ? 'online' : 'offline') : 'not-measured',
        c && !c.platformOnline ? 'note' : 'ok',
      ),
      row(
        'connection.probe',
        'platform.device.row.connectionProbe',
        signalValue(probe, 'reachable', 'unreachable'),
        probe === null ? 'note' : 'ok',
      ),
      row(
        'connection.api',
        'platform.device.row.connectionApi',
        signalValue(api, 'answers', 'silent'),
        api === null ? 'note' : 'ok',
      ),
      row(
        'connection.state',
        'platform.device.row.connectionState',
        state === 'server_down' ? 'server-down' : state,
        state === 'online' ? 'ok' : state === 'server_down' ? 'note' : 'limit',
      ),
      row(
        'connection.banner',
        'platform.device.row.connectionBanner',
        banner,
        banner === 'none' ? 'ok' : 'note',
      ),
      row(
        'connection.basis',
        'platform.device.row.connectionBasis',
        basis,
        basis === 'all-signals' ? 'ok' : 'note',
      ),
      row(
        'connection.flaps',
        'platform.device.row.connectionFlaps',
        `${c ? c.transitions : 0}/${FLAP_LIMIT}`,
      ),
    ],
  }
}

function floorSection(s: DeviceSnapshot): DeviceSection {
  return {
    id: 'floor',
    titleKey: 'platform.device.section.floor.title',
    subtitleKey: 'platform.device.section.floor.subtitle',
    rows: [
      row('floor.windows', 'platform.device.row.windowsFloor', WINDOWS_FLOOR),
      row('floor.scope', 'platform.device.row.installScope', windowsInstallScope()),
      row(
        'floor.partial',
        'platform.device.row.partialInstall',
        partialInstallAction('interrupted'),
      ),
      row('floor.downgrade', 'platform.device.row.downgrade', downgradeAction(true)),
      row('floor.integrity', 'platform.device.row.integrity', installIntegrityVerdict(true)),
      row(
        'floor.loopback',
        'platform.device.row.loopback',
        `${loopbackBindsTo()} · ${LOOPBACK_PORT}`,
      ),
      row(
        'floor.loopback-connections',
        'platform.device.row.loopbackConnections',
        `${LOOPBACK_MAX_CONNECTIONS}`,
      ),
      row('floor.token', 'platform.device.row.pairingToken', tokenComparison()),
      row(
        'floor.pairing-sync',
        'platform.device.row.pairingSync',
        pairingTokenSyncs() ? 'syncs' : 'device-only',
      ),
      row(
        'floor.build-age',
        'platform.device.row.buildAge',
        s.buildAgeDays === null ? NOT_REPORTED : `${s.buildAgeDays}d`,
        s.buildAgeDays === null ? 'note' : 'ok',
      ),
    ],
  }
}

export function buildDeviceReport(snapshot: DeviceSnapshot): DeviceSection[] {
  return [
    connectionSection(snapshot),
    layoutSection(snapshot),
    motionSection(snapshot),
    inputSection(snapshot),
    updatesSection(snapshot),
    storageSection(snapshot),
    browserSection(snapshot),
    securitySection(snapshot),
    automationSection(snapshot),
    floorSection(snapshot),
  ]
}

/** One row as a find block, so the page's find box searches exactly what is rendered. */
function reportBlocks(sections: readonly DeviceSection[]): { id: string; text: string }[] {
  return sections.flatMap((section) =>
    section.rows.map((row) => ({
      id: `${section.id}.${row.id}`,
      text: `${row.labelKey} ${row.value}`,
    })),
  )
}

/**
 * Finds a term across the rendered rows. The page passes the same sections it draws, so the count
 * and the jumps always describe what is on screen (COL-124 rules 1-4).
 */
export function findInReport(
  sections: readonly DeviceSection[],
  query: string,
  options: { ignoreDiacritics?: boolean } = {},
): FindResult {
  return findInBlocks(reportBlocks(sections), query, options)
}

/** The next match index for the find box, wrapping in either direction. */
export function nextReportMatch(total: number, current: number, direction: 1 | -1 = 1): number {
  return nextMatch(total, current, direction)
}

/**
 * Drops the rows the reader may not see before anything renders, so a locked device never flashes
 * a vault or pairing row and the count the page shows is the count of what is displayed (COL-121).
 */
export function visibleReport(
  sections: readonly DeviceSection[],
  access: ReadAccess,
): DeviceSection[] {
  return sections
    .map((section) => ({
      ...section,
      rows: visibleResults(
        section.rows.map((row) => ({ ...row, pageId: section.id, blockId: row.id })),
        access,
      ).map(({ pageId: _pageId, blockId: _blockId, ...rest }) => rest as DeviceRow),
    }))
    .filter((section) => section.rows.length > 0)
}

/** Counts the rows the report shows, for the page's summary line and for tests. */
export function deviceReportRowCount(sections: readonly DeviceSection[]): number {
  return sections.reduce((total, section) => total + section.rows.length, 0)
}

/** Every row id in order, so a test can prove a section did not silently lose a rule. */
export function deviceReportRowIds(sections: readonly DeviceSection[]): string[] {
  return sections.flatMap((section) => section.rows.map((r) => r.id))
}
