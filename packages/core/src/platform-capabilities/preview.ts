/**
 * @file preview.ts
 * @description What-if previews for Settings > Platform runtime: the same rules the app runs,
 * asked with the values a person types on the screen (spec 25).
 *
 * Each preview is the rule's own answer, not a second implementation: the screen shows what the
 * app would do with that input before anything is saved or sent. Pure, no I/O.
 */
import {
  INPUT_LOCKOUT_MS,
  MAX_FAILED_ATTEMPTS,
  devicePolicyLevel,
  normalizeIdleTimeout,
  skipsLockOnReturn,
  shouldLockOnIdle,
  syncDisabledClasses,
  unlockInputAllowed,
} from '../platform-lock'
import {
  CLIPBOARD_SECRET_CLEAR_MS,
  auditCsp,
  decideNavigation,
  looksSecretShaped,
  redactSecrets,
  type CspDirective,
  type NavigationDecision,
} from '../platform-security'
import {
  correctManualDate,
  dateOrder,
  hourCycle,
  normalizeDigits,
  parseTimeInput,
  relativeLabelRefreshMs,
  resolveAmbiguousDate,
  timeLabelKind,
  type CorrectedDate,
  type DateOrder,
  type TimeLabel,
} from '../platform-locale'
import {
  DEFAULT_MAX_PAGES_PER_PASS,
  chooseDestination,
  decideOfflinePrint,
  degradationExplanationDue,
  planPdfPasses,
  printPath,
  type OfflinePrintDecision,
  type PdfPass,
  type PrintDestination,
  type PrintPath,
  type PrintPlatform,
} from '../platform-print'
import {
  CLIPBOARD_TRUNCATE_BYTES,
  deniedClipboardFallback,
  dragOutFormat,
  dropAccepted,
  marksSensitive,
  planCopy,
  sanitizePlainPaste,
  truncateClipboardPayload,
  validateDrop,
  type ClipboardFallback,
  type ClipboardWrite,
  type DragOutFormat,
  type DropSurface,
  type DropValidation,
} from '../platform-input'
import {
  badgeConsistent,
  badgeSupported,
  computeBadge,
  decideDelivery,
  groupKey,
  lockScreenContent,
  shouldCollapseBurst,
  suppressedSurface,
  type BadgeComputation,
  type DeliveryDecision,
  type NotificationClass,
} from '../platform-notifications'

export interface TimePreview {
  /** The text after Arabic-Indic digits are folded to ASCII. */
  normalizedInput: string
  ok: boolean
  hour?: number
  minute?: number
  cycle: 'h12' | 'h23'
  /** True when the digits were not ASCII to begin with. */
  foldedDigits: boolean
}

/** Preview a typed time against the locale's hour cycle (PLAT-673 rules 1 and 3). */
export function previewTimeEntry(input: {
  text: string
  localeUses12Hour: boolean
  override: 'h12' | 'h23' | null
}): TimePreview {
  const normalized = normalizeDigits(input.text)
  const parsed = parseTimeInput(normalized)
  return {
    normalizedInput: normalized,
    ok: parsed !== null,
    hour: parsed?.hour,
    minute: parsed?.minute,
    cycle: hourCycle(input.localeUses12Hour, input.override),
    foldedDigits: normalized !== input.text,
  }
}

export interface DateEntryPreview {
  order: DateOrder
  resolved: { month: number; day: number } | null
}

/** Preview an ambiguous numeric date against the region's order (PLAT-673 rule 2). */
export function previewDateEntry(input: {
  first: number
  second: number
  region: string | null
}): DateEntryPreview {
  return {
    order: dateOrder(input.region),
    resolved: resolveAmbiguousDate(input.first, input.second, input.region),
  }
}

export interface ManualDatePreview {
  ok: boolean
  corrected: boolean
  date: CorrectedDate | null
}

/** Preview a manual date entry; an out-of-range day clamps and says so (PLAT-671 rule 2). */
export function previewManualDate(input: {
  year: number
  month: number
  day: number
}): ManualDatePreview {
  const date = correctManualDate(input.year, input.month, input.day)
  return { ok: date !== null, corrected: date?.corrected === true, date }
}

export interface RelativeLabelPreview {
  kind: TimeLabel
  refreshMs: number | null
}

/** Preview whether a timestamp reads as "3 hours ago" or as a date (PLAT-670 rule 2). */
export function previewRelativeLabel(input: {
  instantMs: number
  nowMs: number
}): RelativeLabelPreview {
  return {
    kind: timeLabelKind(input.instantMs, input.nowMs),
    refreshMs: relativeLabelRefreshMs(true),
  }
}

export interface RedactionPreview {
  looksSecret: boolean
  redacted: string
  changed: boolean
  clipboardClearsAfterMs: number
}

/** Preview what the app does with pasted text that may carry a secret (PLAT-663, PLAT-660). */
export function previewRedaction(input: { text: string }): RedactionPreview {
  const redacted = redactSecrets(input.text)
  return {
    looksSecret: looksSecretShaped(input.text),
    redacted,
    changed: redacted !== input.text,
    clipboardClearsAfterMs: CLIPBOARD_SECRET_CLEAR_MS,
  }
}

export interface NavigationPreview {
  decision: NavigationDecision
  /** Where the decision sends the person, in words the screen can show. */
  outcome: string
}

/** Preview where a link opens from inside the app (PLAT-260 rule 3). */
export function previewNavigation(input: {
  url: string
  appOrigin: string
  whitelist: readonly string[]
}): NavigationPreview {
  const decision = decideNavigation(input.url, input.appOrigin, input.whitelist)
  return {
    decision,
    outcome:
      decision === 'navigate-in-app'
        ? 'opens in this app'
        : decision === 'open-system-browser'
          ? 'opens in the system browser'
          : 'is blocked',
  }
}

export interface CspPreview {
  findings: { directive: string; problem: string }[]
  clean: boolean
}

/** Audit a content security policy; the screen runs this against the app's own policy (PLAT-260). */
export function previewCsp(input: {
  policy: Partial<Record<CspDirective, readonly string[]>>
}): CspPreview {
  const findings = auditCsp(input.policy).map((finding) => ({
    directive: finding.directive,
    problem: finding.problem,
  }))
  return { findings, clean: findings.length === 0 }
}

export interface PrintPreview {
  path: PrintPath
  destination: PrintDestination
  passes: PdfPass[]
  explainDegradation: boolean
  offline: OfflinePrintDecision
}

/** Preview how a print request is served on this form factor (PLAT-250, PLAT-900, PLAT-903). */
export function previewPrint(input: {
  formFactor: PrintPlatform
  pageCount: number
  printerAvailable: boolean
  localContent: boolean
  maxPagesPerPass?: number
}): PrintPreview {
  const passes = planPdfPasses(input.pageCount, input.maxPagesPerPass ?? DEFAULT_MAX_PAGES_PER_PASS)
  return {
    path: printPath(input.formFactor),
    destination: chooseDestination(input.printerAvailable),
    passes,
    explainDegradation: degradationExplanationDue(passes),
    offline: decideOfflinePrint({ local: input.localContent }),
  }
}

export interface DeliveryPreview {
  decision: DeliveryDecision
  collapse: boolean
  groupKey: string
  suppressedSurface: string
}

/** Preview whether a notification posts now, and how a burst is folded (PLAT-726, PLAT-725). */
export function previewDelivery(input: {
  cls: NotificationClass
  postsInLastHour: number
  lastSyncPostAt: number | null
  now: number
  sameClassInWindow: number
}): DeliveryPreview {
  return {
    decision: decideDelivery(input.cls, input.postsInLastHour, input.lastSyncPostAt, input.now),
    collapse: shouldCollapseBurst(input.sameClassInWindow),
    groupKey: groupKey(input.cls),
    suppressedSurface: suppressedSurface(),
  }
}

export interface BadgePreview {
  badge: BadgeComputation
  supported: boolean
  consistent: boolean
}

/** Preview the launcher badge for a due count (PLAT-723, PLAT-517 rule 4). */
export function previewBadge(input: {
  dueCount: number
  launcherSupportsBadges: boolean
}): BadgePreview {
  const badge = computeBadge(input.dueCount)
  return {
    badge,
    supported: badgeSupported(input.launcherSupportsBadges),
    consistent: badgeConsistent(badge.count, input.dueCount),
  }
}

export interface PastePreview {
  plain: string
  truncated: boolean
  removedMarkup: boolean
}

/** Preview a paste into a plain-text field (PLAT-173 rule 4, PLAT-559 rule 1). */
export function previewPaste(input: { markup: string; limitBytes?: number }): PastePreview {
  const plain = sanitizePlainPaste(input.markup)
  const truncated = truncateClipboardPayload(plain, input.limitBytes ?? CLIPBOARD_TRUNCATE_BYTES)
  return {
    plain: truncated.text,
    truncated: truncated.truncated,
    removedMarkup: plain !== input.markup,
  }
}

export interface DropPreview {
  surfaceAccepts: boolean
  validation: DropValidation
  dragOut: DragOutFormat
}

/** Preview a drop before any upload starts (PLAT-174 rules 1 to 3). */
export function previewDrop(input: {
  surface: DropSurface
  type: string
  sizeBytes: number
  acceptedTypes: readonly string[]
  limitBytes: number
  dragKind: 'text' | 'file'
}): DropPreview {
  return {
    surfaceAccepts: dropAccepted(input.surface),
    validation: validateDrop(
      { type: input.type, sizeBytes: input.sizeBytes },
      input.acceptedTypes,
      input.limitBytes,
    ),
    dragOut: dragOutFormat({ kind: input.dragKind }),
  }
}

export interface CopyPreview {
  write: ClipboardWrite
  sensitive: boolean
  fallbackIfDenied: ClipboardFallback
}

/** Preview a copy, including what a denied clipboard degrades to (PLAT-173 rules 1 to 3). */
export function previewCopy(input: {
  text: string
  targetAcceptsRich: boolean
  html?: string
  kind: 'recovery-code' | 'pairing-code' | 'ordinary'
}): CopyPreview {
  return {
    write: planCopy(input.text, input.targetAcceptsRich, input.html),
    sensitive: marksSensitive(input.kind),
    fallbackIfDenied: deniedClipboardFallback('write'),
  }
}

export interface LockPreview {
  locksNow: boolean
  timeoutMinutes: number
  unlockAllowed: boolean
  retryInMs: number
  skipsReturn: boolean
  policyLevel: string
  restrictedSyncClasses: readonly string[]
}

/** Preview the lock rules with the values a person sets on the screen (PLAT-220, PLAT-746, PLAT-661). */
export function previewLock(input: {
  idleTimeoutMinutes: number
  idleForMs: number
  failures: number
  lastFailureAt: number | null
  now: number
  backgroundDelayMs: number
  backgroundedForMs: number
  inSystemDialog: boolean
  deviceIntegrity: 'unmodified' | 'modified' | 'unknown'
  enterpriseMandatesBlock: boolean
}): LockPreview {
  const timeoutMinutes = normalizeIdleTimeout(input.idleTimeoutMinutes)
  const unlockAllowed = unlockInputAllowed(input.failures, input.lastFailureAt, input.now)
  const policyLevel = devicePolicyLevel(input.deviceIntegrity)
  return {
    locksNow: shouldLockOnIdle(input.now - input.idleForMs, input.now, timeoutMinutes),
    timeoutMinutes,
    unlockAllowed,
    retryInMs:
      unlockAllowed || input.lastFailureAt === null
        ? 0
        : Math.max(0, INPUT_LOCKOUT_MS - (input.now - input.lastFailureAt)),
    skipsReturn: skipsLockOnReturn(
      input.now - input.backgroundedForMs,
      input.now,
      input.backgroundDelayMs,
      input.inSystemDialog,
    ),
    policyLevel,
    restrictedSyncClasses: syncDisabledClasses(policyLevel),
  }
}

export interface LockScreenPreview {
  content: 'content' | 'sender-only' | 'generic-count'
}

/** Preview what a notification may show on the lock screen (PLAT-911, PLAT-728). */
export function previewLockScreen(input: {
  cls: 'sync' | 'reminder' | 'sharing' | 'account' | 'security' | 'pairing'
  sensitive: boolean
  setting: 'full' | 'sender-only' | 'hidden'
  appLockEnabled: boolean
}): LockScreenPreview {
  return {
    content: lockScreenContent(input.cls, input.sensitive, input.setting, input.appLockEnabled),
  }
}

/** The failure budget the lock screen states, so the screen does not hardcode it. */
export const UNLOCK_ATTEMPT_BUDGET = MAX_FAILED_ATTEMPTS
