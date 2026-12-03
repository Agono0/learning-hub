/**
 * The platform edge report: what this device is, and which platform edge rules are in play on it.
 *
 * Every rule module under `core/src/platform-*` answers one question about a platform edge: where
 * the installer puts the app on Windows, whether a swipe is guarded on a phone, what a crash loop
 * does after three crashes, which picker a platform gives you. Read one at a time they are a
 * reference; read together against the device in front of you they are a diagnosis, and that is what
 * this module builds.
 *
 * The report is pure: it takes device facts (detected from the user agent, the viewport and the
 * reader's settings) and returns sections of rows. Each row carries a catalog key for its label and
 * the verdict the owning rule module returned, so the screen states what the device is and what the
 * app will do about it, without restating any rule in prose that could drift from the code.
 *
 * A row marked `internal` is a developer-edge rule: it belongs on the screen for an internal build
 * and is filtered out for everyone else by the caller, using the same permission filter search uses.
 */
import {
  LOCK_WINDOW_LABEL_PREFIX,
  LOOPBACK_MAX_CONNECTIONS,
  LOOPBACK_PORT,
  closeBehavior,
  desktopHardLockClaimed,
  loopbackBindsTo,
  macOsSigningRequired,
  pairingTokenSyncs,
  tokenComparison,
  uninstallKeepsUserDataByDefault,
  windowsInstallMode,
} from '../platform-desktop'
import {
  COLLAPSE_PRIORITY,
  TOUCH_TARGET_MIN_PT,
  castingUsesPlatformMechanism,
  hingeLayoutForced,
  pointerModeTargets,
  relayoutOn,
  stylusPressureApplies,
  tvInScope,
} from '../platform-large-screen'
import {
  DESTRUCTIVE_SWIPE_TRAVEL_RATIO,
  GESTURE_SET,
  backSwipeDecision,
  destructiveSwipeFires,
  destructiveSwipeGuard,
  edgeGestureOwner,
  gestureAllowed,
  hoverAffordancesShown,
  onScreenKeyboardVisible,
  pinchZoomAllowed,
  swipeEdge,
} from '../platform-gestures'
import {
  FOCUS_INDICATOR_MIN_PX,
  SCREEN_READERS,
  announcementAllowed,
  announcementPriority,
  contentChangeAnnounces,
  focusAfterDeletion,
  newContentStealsFocus,
} from '../platform-accessibility'
import {
  FOCUS_COLLAPSE_THRESHOLD,
  focusOrder,
  skipLinks,
  tabStops,
  type FocusablePlacement,
} from '../a11y/focus-order'
import {
  MAX_TEXT_SCALE_PERCENT,
  arabicShapingSafe,
  bidiWrapping,
  fontStack,
  hyphenationAllowed,
  layoutSurvivesTextScale,
} from '../platform-fonts'
import { formatWidgetCount, numberingSystemFor } from '../i18n/widget-format'
import {
  BOUNDARY_ACTIONS,
  CRASH_LOOP,
  backgroundFailureNotice,
  boundaryBlanksApp,
  crashLoopDetected,
  nativeCrashAction,
  safeModeDisables,
} from '../platform-crash'
import {
  IOS_DENIAL_BANNER_MAX_PER_DAY,
  bleDenialStep,
  iosBannerAllowed,
  manualPairingAlwaysAvailable,
  serviceWorkerUpdateFailure,
  webErrorTone,
} from '../platform-errors'
import {
  EXPORT_NAME_MAX_LENGTH,
  defaultExportName,
  importAllowed,
  pickedFileUsage,
  sanitizeExportName,
  vanishedSourceSurface,
} from '../platform-file-handling'
import {
  WATCHER_DEBOUNCE_MS,
  filenameWritableOnWindows,
  hydrationFailureSurface,
  namesCollide,
  networkDriveVault,
  ownWriteEventsIgnored,
} from '../platform-fs-edge'
import {
  FIRST_INTERACTION_TARGET_MS,
  channelDataRoot,
  downgradeAction,
  installIntegrityVerdict,
  partialInstallAction,
  uninstallRemoves,
} from '../platform-install'
import {
  AUTOMATION_PER_MINUTE_CAP,
  MCP_RESULT_MAX_BYTES,
  coldLaunchAction,
  mcpCallLocks,
  mcpTransports,
  passwordClipboardHandled,
  uriActionAllowed,
} from '../platform-automation-edge'
import {
  CLI_EXIT,
  CLI_LOCK_TIMEOUT_MS,
  cliOutputMode,
  colorEnabled,
  credentialStorage,
  lockTimeoutExitCode,
  offlineCommandAllowed,
  readOnlyCommandsLock,
} from '../platform-cli-edge'
import {
  INTERNAL_BUILD_EXPIRY_DAYS,
  SIMULATION_TOOLS,
  devOptionDocComplete,
  internalBuildRuns,
} from '../platform-dev-edge'
import {
  WINDOWS_FLOOR,
  androidReferenceDevice,
  iosBrowserRules,
  linuxTierBy,
  webview2State,
  windowsInstallScope,
} from '../platform-deep-dives'
import {
  BIOMETRIC_REAUTH_DAYS,
  SIGNIN_SURFACE,
  biometricUnlockAllowed,
  sessionTokenStorage,
  webviewHostsSignIn,
} from '../platform-auth'
import {
  backupReadable,
  reinstallCanRead,
  restoreFromBackup,
  uninstallNotice,
} from '../private-vault/device-lifecycle'

export type OsFamily = 'windows' | 'macos' | 'linux' | 'ios' | 'android' | 'chromeos' | 'unknown'
export type FormFactor = 'phone' | 'tablet' | 'desktop' | 'large-screen'
export type PointerKind = 'fine' | 'coarse' | 'none'
export type InputModality = 'touch' | 'pointer' | 'keyboard'

/** Everything the report needs to know about the device, and nothing it guesses. */
export interface DeviceFacts {
  os: OsFamily
  formFactor: FormFactor
  pointer: PointerKind
  hover: boolean
  keyboard: boolean
  rtl: boolean
  locale: string
  textScalePercent: number
  viewportWidth: number
  /** A device that has joined a workspace can read synced ciphertext; a fresh install cannot. */
  joinedDevice: boolean
  /** The unlock secret is present, so a local backup is readable. */
  hasUnlockSecret: boolean
  /** The device key survived a restore. */
  keySurvived: boolean
  /** Crashes inside the crash-loop window. */
  crashesInWindow: number
  /** Consecutive background delivery failures. */
  backgroundFailures: number
  /** Bluetooth permission denials so far this session. */
  bleDenials: number
  /** Whether the platform keychain is available to the CLI. */
  keychainAvailable: boolean
  isTty: boolean
  noColorEnv: boolean
  /** Age of the installed internal build, in days. */
  buildAgeDays: number
}

export interface EdgeRow {
  /** Catalog key for the row label. */
  key: string
  /** The verdict the owning rule module returned, as a technical token. */
  value: string
  /** Developer-edge rules only apply to an internal build. */
  internal?: boolean
}

export type EdgeSectionId =
  | 'os'
  | 'form'
  | 'input'
  | 'a11y'
  | 'type'
  | 'failure'
  | 'files'
  | 'install'
  | 'automation'
  | 'cli'
  | 'device'
  | 'dev'

export interface EdgeSection {
  id: EdgeSectionId
  rows: EdgeRow[]
}

export interface EdgeReport {
  os: OsFamily
  formFactor: FormFactor
  pointer: PointerKind
  direction: 'ltr' | 'rtl'
  sections: EdgeSection[]
  rowCount: number
}

const DESKTOP_OS: ReadonlySet<OsFamily> = new Set(['windows', 'macos', 'linux'])

/** The OS family a user agent names, or `unknown` when it names none of them. */
export function detectOs(userAgent: string): OsFamily {
  const ua = userAgent.toLowerCase()
  if (ua.includes('android')) return 'android'
  if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) return 'ios'
  if (ua.includes('cros')) return 'chromeos'
  if (ua.includes('windows')) return 'windows'
  if (ua.includes('mac os') || ua.includes('macintosh')) return 'macos'
  if (ua.includes('linux')) return 'linux'
  return 'unknown'
}

/**
 * The form factor from the viewport the app is rendered in. A phone user agent keeps the phone
 * reading below 600 CSS pixels; above 1024 the surface is a large screen and the wide rules apply.
 */
export function detectFormFactor(viewportWidth: number, os: OsFamily): FormFactor {
  if (!Number.isFinite(viewportWidth) || viewportWidth <= 0) return 'desktop'
  if (viewportWidth >= 1024) return 'large-screen'
  if (viewportWidth >= 600) return os === 'ios' || os === 'android' ? 'tablet' : 'desktop'
  return os === 'ios' || os === 'android' ? 'phone' : 'desktop'
}

/** The modality the reader is using, from the pointer and keyboard facts the browser reports. */
export function inputModality(facts: Pick<DeviceFacts, 'pointer' | 'keyboard'>): InputModality {
  if (facts.pointer === 'coarse') return 'touch'
  if (facts.keyboard && facts.pointer === 'none') return 'keyboard'
  return 'pointer'
}

/** Facts with every default filled in, so a caller passes only what it actually measured. */
export function deviceFacts(
  input: Partial<DeviceFacts> & { userAgent?: string; viewportWidth?: number },
): DeviceFacts {
  const os = input.os ?? detectOs(input.userAgent ?? '')
  const viewportWidth = input.viewportWidth ?? 1280
  return {
    os,
    formFactor: input.formFactor ?? detectFormFactor(viewportWidth, os),
    pointer: input.pointer ?? (DESKTOP_OS.has(os) ? 'fine' : 'coarse'),
    hover: input.hover ?? DESKTOP_OS.has(os),
    keyboard: input.keyboard ?? DESKTOP_OS.has(os),
    rtl: input.rtl ?? false,
    locale: input.locale ?? 'en',
    textScalePercent: input.textScalePercent ?? 100,
    viewportWidth,
    joinedDevice: input.joinedDevice ?? false,
    hasUnlockSecret: input.hasUnlockSecret ?? false,
    keySurvived: input.keySurvived ?? false,
    crashesInWindow: input.crashesInWindow ?? 0,
    backgroundFailures: input.backgroundFailures ?? 0,
    bleDenials: input.bleDenials ?? 0,
    keychainAvailable: input.keychainAvailable ?? false,
    isTty: input.isTty ?? false,
    noColorEnv: input.noColorEnv ?? false,
    buildAgeDays: input.buildAgeDays ?? 0,
  }
}

/** Widget placements the focus-order rules are asked about: three widgets across two rows. */
const SAMPLE_PLACEMENTS: readonly FocusablePlacement[] = [
  { id: 'summary', x: 0, y: 0, w: 4, interactiveChildren: 2 },
  { id: 'actions', x: 8, y: 0, w: 4, interactiveChildren: 7 },
  { id: 'detail', x: 0, y: 1, w: 12, interactiveChildren: 1 },
]

/** The sign-in surface keys are the four the auth module names, not the seven OS families. */
function signInSurfaceKey(os: OsFamily): 'ios' | 'android' | 'desktop' | 'web' {
  if (os === 'ios' || os === 'android') return os
  if (os === 'windows' || os === 'macos' || os === 'linux') return 'desktop'
  return 'web'
}

function osRows(facts: DeviceFacts): EdgeRow[] {
  const rows: EdgeRow[] = [
    { key: 'edge.os.signin', value: SIGNIN_SURFACE[signInSurfaceKey(facts.os)] },
    { key: 'edge.os.webviewSignIn', value: String(webviewHostsSignIn()) },
    { key: 'edge.os.tokenStore', value: sessionTokenStorage() },
  ]
  if (facts.os === 'windows') {
    rows.push(
      { key: 'edge.os.floor', value: WINDOWS_FLOOR },
      { key: 'edge.os.installScope', value: windowsInstallScope() },
      { key: 'edge.os.installMode', value: windowsInstallMode() },
      { key: 'edge.os.webview2', value: webview2State(false, false) },
    )
  }
  if (facts.os === 'android') {
    rows.push({ key: 'edge.os.referenceDevice', value: androidReferenceDevice() })
  }
  if (facts.os === 'ios') {
    rows.push({ key: 'edge.os.iosGate', value: iosBrowserRules('safari') })
  }
  if (facts.os === 'linux') {
    rows.push({ key: 'edge.os.linuxTier', value: linuxTierBy() })
  }
  if (facts.os === 'macos') {
    rows.push({ key: 'edge.os.signing', value: String(macOsSigningRequired()) })
  }
  if (DESKTOP_OS.has(facts.os)) {
    rows.push(
      { key: 'edge.os.uninstallKeepsData', value: String(uninstallKeepsUserDataByDefault()) },
      { key: 'edge.os.closeBehavior', value: closeBehavior(false) },
      { key: 'edge.os.lockWindow', value: LOCK_WINDOW_LABEL_PREFIX },
      { key: 'edge.os.hardLock', value: String(desktopHardLockClaimed()) },
      { key: 'edge.os.loopback', value: loopbackBindsTo() },
      { key: 'edge.os.loopbackPort', value: `${LOOPBACK_PORT} / ${LOOPBACK_MAX_CONNECTIONS}` },
      { key: 'edge.os.tokenCompare', value: tokenComparison() },
      { key: 'edge.os.pairingTokenSyncs', value: String(pairingTokenSyncs()) },
    )
  }
  return rows
}

function formRows(facts: DeviceFacts): EdgeRow[] {
  const pointerAttached = facts.pointer === 'fine'
  return [
    { key: 'edge.form.targets', value: pointerModeTargets(pointerAttached) },
    { key: 'edge.form.touchTarget', value: `${TOUCH_TARGET_MIN_PT}` },
    { key: 'edge.form.hinge', value: String(hingeLayoutForced()) },
    { key: 'edge.form.relayout', value: relayoutOn(false) },
    { key: 'edge.form.stylusPressure', value: String(stylusPressureApplies(true)) },
    { key: 'edge.form.tv', value: String(tvInScope()) },
    { key: 'edge.form.casting', value: String(castingUsesPlatformMechanism()) },
    { key: 'edge.form.collapseOrder', value: COLLAPSE_PRIORITY.join(' > ') },
  ]
}

function inputRows(facts: DeviceFacts): EdgeRow[] {
  const modality = inputModality(facts)
  const guard = destructiveSwipeGuard(true, false)
  return [
    { key: 'edge.input.modality', value: modality },
    { key: 'edge.input.gestures', value: GESTURE_SET.join(', ') },
    { key: 'edge.input.tapAllowed', value: String(gestureAllowed('tap')) },
    { key: 'edge.input.leadingEdge', value: swipeEdge('left', facts.rtl) },
    { key: 'edge.input.trailingEdge', value: swipeEdge('right', facts.rtl) },
    { key: 'edge.input.edgeOwner', value: edgeGestureOwner() },
    { key: 'edge.input.backSwipe', value: backSwipeDecision(false) },
    { key: 'edge.input.destructiveGuard', value: guard ?? 'none' },
    { key: 'edge.input.swipeThreshold', value: `${DESTRUCTIVE_SWIPE_TRAVEL_RATIO}` },
    { key: 'edge.input.swipeFires', value: String(destructiveSwipeFires(0.75)) },
    { key: 'edge.input.pinchEditor', value: String(pinchZoomAllowed('editor')) },
    { key: 'edge.input.hoverAffordances', value: String(hoverAffordancesShown(modality)) },
    { key: 'edge.input.keyboardVisible', value: String(onScreenKeyboardVisible(false)) },
  ]
}

function a11yRows(facts: DeviceFacts): EdgeRow[] {
  const direction = facts.rtl ? 'rtl' : 'ltr'
  const order = focusOrder(SAMPLE_PLACEMENTS, { direction })
  const stops = tabStops(SAMPLE_PLACEMENTS, { direction })
  const links = skipLinks(SAMPLE_PLACEMENTS, { direction })
  return [
    { key: 'edge.a11y.focusOrder', value: order.join(' > ') },
    { key: 'edge.a11y.tabStops', value: stops.map((s) => (s.collapsed ? `${s.id}*` : s.id)).join(', ') },
    { key: 'edge.a11y.collapseThreshold', value: `${FOCUS_COLLAPSE_THRESHOLD}` },
    { key: 'edge.a11y.skipLink', value: links.toWidgets ?? 'none' },
    { key: 'edge.a11y.focusRing', value: `${FOCUS_INDICATOR_MIN_PX}px` },
    { key: 'edge.a11y.readers', value: SCREEN_READERS.join(', ') },
    { key: 'edge.a11y.priority', value: announcementPriority(false) },
    { key: 'edge.a11y.dedupe', value: String(announcementAllowed('saved', 'saved')) },
    { key: 'edge.a11y.decorative', value: String(contentChangeAnnounces('decorative')) },
    { key: 'edge.a11y.afterDelete', value: focusAfterDeletion() },
    { key: 'edge.a11y.stealsFocus', value: String(newContentStealsFocus()) },
  ]
}

function typeRows(facts: DeviceFacts): EdgeRow[] {
  const stack = fontStack('arabic')
  return [
    { key: 'edge.type.arabicStack', value: stack },
    { key: 'edge.type.shapingSafe', value: String(arabicShapingSafe(stack)) },
    { key: 'edge.type.maxScale', value: `${MAX_TEXT_SCALE_PERCENT}` },
    { key: 'edge.type.survivesScale', value: String(layoutSurvivesTextScale(facts.textScalePercent)) },
    { key: 'edge.type.hyphenation', value: String(hyphenationAllowed('arabic')) },
    { key: 'edge.type.bidi', value: bidiWrapping() },
    { key: 'edge.type.digits', value: numberingSystemFor(facts.locale, 'locale') },
    {
      key: 'edge.type.count',
      value: formatWidgetCount(3, { one: 'row', other: 'rows' }, { locale: facts.locale }),
    },
  ]
}

function failureRows(facts: DeviceFacts): EdgeRow[] {
  return [
    { key: 'edge.failure.loopDetected', value: String(crashLoopDetected(facts.crashesInWindow)) },
    { key: 'edge.failure.loopWindow', value: `${CRASH_LOOP.crashes}/${CRASH_LOOP.windowMs}ms` },
    { key: 'edge.failure.nativeAction', value: nativeCrashAction(facts.crashesInWindow) },
    { key: 'edge.failure.safeMode', value: safeModeDisables().join(', ') },
    { key: 'edge.failure.blankApp', value: String(boundaryBlanksApp()) },
    { key: 'edge.failure.actions', value: BOUNDARY_ACTIONS.join(', ') },
    {
      key: 'edge.failure.backgroundNotice',
      value: String(backgroundFailureNotice(facts.backgroundFailures)),
    },
    { key: 'edge.failure.bleStep', value: bleDenialStep(facts.bleDenials) },
    {
      key: 'edge.failure.iosBanner',
      value: String(iosBannerAllowed(null, '2026-12-03')) + ` (max ${IOS_DENIAL_BANNER_MAX_PER_DAY}/day)`,
    },
    { key: 'edge.failure.manualPairing', value: String(manualPairingAlwaysAvailable()) },
    { key: 'edge.failure.webTone', value: webErrorTone() },
    { key: 'edge.failure.swUpdate', value: serviceWorkerUpdateFailure() },
  ]
}

function fileRows(facts: DeviceFacts): EdgeRow[] {
  const sample = 'Q3 report: cells/cards?.csv'
  return [
    { key: 'edge.files.picker', value: pickedFileUsage() },
    { key: 'edge.files.sanitized', value: sanitizeExportName(sample) },
    { key: 'edge.files.maxName', value: `${EXPORT_NAME_MAX_LENGTH}` },
    {
      key: 'edge.files.defaultName',
      value: defaultExportName('export', new Date(Date.UTC(2026, 11, 3))),
    },
    { key: 'edge.files.windowsName', value: String(filenameWritableOnWindows(sample)) },
    { key: 'edge.files.collision', value: String(namesCollide('Notes.md', 'notes.md')) },
    { key: 'edge.files.vanished', value: vanishedSourceSurface() },
    { key: 'edge.files.importAllowed', value: String(importAllowed({ formatVersionOk: true, schemaOk: true, sizeOk: true })) },
    { key: 'edge.files.watcher', value: `${WATCHER_DEBOUNCE_MS}ms` },
    { key: 'edge.files.ownWrites', value: String(ownWriteEventsIgnored()) },
    { key: 'edge.files.networkDrive', value: networkDriveVault() },
    { key: 'edge.files.hydration', value: hydrationFailureSurface() },
    { key: 'edge.files.os', value: facts.os },
  ]
}

function installRows(facts: DeviceFacts): EdgeRow[] {
  return [
    { key: 'edge.install.partial', value: partialInstallAction('interrupted') },
    { key: 'edge.install.downgrade', value: downgradeAction(true) },
    { key: 'edge.install.integrity', value: installIntegrityVerdict(true) },
    { key: 'edge.install.channel', value: channelDataRoot('stable') },
    { key: 'edge.install.uninstallRemoves', value: uninstallRemoves('app-data') ? 'app-data' : 'keeps-data' },
    { key: 'edge.install.firstPaint', value: `${FIRST_INTERACTION_TARGET_MS}ms` },
    { key: 'edge.install.os', value: facts.os },
  ]
}

function automationRows(facts: DeviceFacts): EdgeRow[] {
  return [
    { key: 'edge.automation.uri', value: String(uriActionAllowed('capture', ['capture', 'review'])) },
    { key: 'edge.automation.coldLaunch', value: coldLaunchAction() },
    { key: 'edge.automation.cap', value: `${AUTOMATION_PER_MINUTE_CAP}/min` },
    { key: 'edge.automation.clipboard', value: passwordClipboardHandled() },
    { key: 'edge.automation.mcpTransports', value: mcpTransports().join(', ') },
    { key: 'edge.automation.mcpLock', value: String(mcpCallLocks(true)) },
    { key: 'edge.automation.mcpBytes', value: `${MCP_RESULT_MAX_BYTES}` },
    { key: 'edge.automation.os', value: facts.os },
  ]
}

function cliRows(facts: DeviceFacts): EdgeRow[] {
  return [
    { key: 'edge.cli.mode', value: cliOutputMode(facts.isTty, false, false) },
    { key: 'edge.cli.color', value: String(colorEnabled(facts.isTty, facts.noColorEnv)) },
    { key: 'edge.cli.credentials', value: credentialStorage(facts.keychainAvailable) },
    { key: 'edge.cli.offline', value: String(offlineCommandAllowed(false)) },
    { key: 'edge.cli.lock', value: `${CLI_LOCK_TIMEOUT_MS}ms -> ${lockTimeoutExitCode()}` },
    { key: 'edge.cli.readOnlyLocks', value: String(readOnlyCommandsLock()) },
    { key: 'edge.cli.exitOk', value: `${CLI_EXIT.success}` },
  ]
}

function devRows(facts: DeviceFacts): EdgeRow[] {
  const doc = { behavior: 'throttles to 3G', risk: 'slow tests', resetPath: 'restart' }
  return [
    { key: 'edge.dev.internalRuns', value: String(internalBuildRuns(facts.buildAgeDays)), internal: true },
    { key: 'edge.dev.expiry', value: `${INTERNAL_BUILD_EXPIRY_DAYS}d`, internal: true },
    { key: 'edge.dev.simulations', value: SIMULATION_TOOLS.join(', '), internal: true },
    { key: 'edge.dev.docComplete', value: String(devOptionDocComplete(doc)), internal: true },
  ]
}

function deviceRows(facts: DeviceFacts): EdgeRow[] {
  const notice = uninstallNotice()
  const restore = restoreFromBackup({ keySurvived: facts.keySurvived })
  return [
    { key: 'edge.device.joined', value: String(reinstallCanRead(facts.joinedDevice).readable) },
    { key: 'edge.device.backupReadable', value: String(backupReadable({ hasUnlockSecret: facts.hasUnlockSecret }).readable) },
    { key: 'edge.device.restore', value: restore.path },
    { key: 'edge.device.uninstallLeaves', value: notice.leaves.join(', ') },
    { key: 'edge.device.uninstallRemoves', value: notice.removes.join(', ') },
    { key: 'edge.device.biometricDays', value: `${BIOMETRIC_REAUTH_DAYS}` },
    { key: 'edge.device.biometric', value: String(biometricUnlockAllowed(BIOMETRIC_REAUTH_DAYS)) },
  ]
}

/**
 * The report, in the order a person reads it: what the device is, then how it is driven, then what
 * happens when something fails, then what is stored on it.
 */
export function buildEdgeReport(facts: DeviceFacts): EdgeReport {
  const sections: EdgeSection[] = [
    { id: 'os', rows: osRows(facts) },
    { id: 'form', rows: formRows(facts) },
    { id: 'input', rows: inputRows(facts) },
    { id: 'a11y', rows: a11yRows(facts) },
    { id: 'type', rows: typeRows(facts) },
    { id: 'failure', rows: failureRows(facts) },
    { id: 'files', rows: fileRows(facts) },
    { id: 'install', rows: installRows(facts) },
    { id: 'automation', rows: automationRows(facts) },
    { id: 'cli', rows: cliRows(facts) },
    { id: 'device', rows: deviceRows(facts) },
    { id: 'dev', rows: devRows(facts) },
  ]
  return {
    os: facts.os,
    formFactor: facts.formFactor,
    pointer: facts.pointer,
    direction: facts.rtl ? 'rtl' : 'ltr',
    sections,
    rowCount: sections.reduce((total, section) => total + section.rows.length, 0),
  }
}
