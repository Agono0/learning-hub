/**
 * @file index.ts
 * @description Accessibility rules per screen reader, contrast, motion, keyboard discovery and the
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 * audit process (spec 25, PLAT-485..488, PLAT-491, PLAT-607, PLAT-764, PLAT-767, PLAT-769,
 * PLAT-916, PLAT-917, PLAT-919..921).
 *
 * Pure, no I/O. Every screen reader is a separate contract: VoiceOver, TalkBack, Narrator and Orca
 * each reach content their own way, so coverage is recorded per reader and a known gap ships as a
 * known issue rather than silent breakage (PLAT-767 rule 2, PLAT-488 rule 4).
 */

/** The screen readers the app supports, one contract each (PLAT-485..488). */
export const SCREEN_READERS = ['voiceover', 'talkback', 'narrator', 'orca'] as const
export type ScreenReader = (typeof SCREEN_READERS)[number]

/** What one reader is expected to reach on a screen (PLAT-485..488). */
export interface ReaderContract {
  reader: ScreenReader
  swipeOrderMatchesVisual: true
  announcesStateTransitions: true
  customActionsForGestures: true
}

export function readerContract(reader: ScreenReader): ReaderContract {
  return {
    reader,
    swipeOrderMatchesVisual: true,
    announcesStateTransitions: true,
    customActionsForGestures: true,
  }
}

/**
 * A gesture-only action always has an accessibility custom action (PLAT-485 rule 3, PLAT-486
 * rule 2).
 */
export function gestureHasCustomAction(gestureOnly: boolean): boolean {
  return gestureOnly === true
}

/**
 * A live region announces a state change once per transition, never per tick (PLAT-485 rule 2,
 * PLAT-486 rule 3, PLAT-487 rule 2).
 */
export function announceOncePerTransition(
  previous: string,
  next: string,
): { announce: boolean; text: string } {
  return { announce: previous !== next, text: next }
}

/** Labels never expose vault content beyond what the screen shows (PLAT-485 rule 4). */
export function labelExposesMoreThanScreen(): false {
  return false
}

/** OEM screen-reader variants are smoke-tested on the OEM matrix devices (PLAT-486 rule 4). */
export const OEM_READER_VARIANTS = ['samsung-voice-assistant'] as const
export type OemReaderVariant = (typeof OEM_READER_VARIANTS)[number]

export function oemReaderSmokeTested(variant: OemReaderVariant): boolean {
  return variant === 'samsung-voice-assistant'
}

/** UI Automation properties are verified per control set, not assumed (PLAT-487 rule 1). */
export const UIA_PROPERTIES_VERIFIED_PER_CONTROL = false

/** Scan mode reaches all content in reading order (PLAT-487 rule 3). */
export function scanModeReachesAllContent(): true {
  return true
}

/** AT-SPI role exposure per toolkit version is unverified (PLAT-488 rule 1). */
export const AT_SPI_ROLES_VERIFIED_PER_TOOLKIT = false

/** A Wayland gap in screen-reader support is documented in help, not hidden (PLAT-488 rule 3). */
export function linuxReaderGapDocumented(): true {
  return true
}

/** A Linux accessibility regression ships as a known issue (PLAT-488 rule 4). */
export function linuxRegressionShipsAsKnownIssue(): 'known-issue' {
  return 'known-issue'
}

/** Contrast modes the UI must survive (PLAT-491). */
export const CONTRAST_MODES = [
  'windows-high-contrast',
  'web-forced-colors',
  'increase-contrast',
] as const
export type ContrastMode = (typeof CONTRAST_MODES)[number]

/**
 * In a contrast mode the UI uses system colors and keeps focus and selection indicators visible
 * (PLAT-491 rules 1 and 2, PLAT-921 rule 2).
 */
export interface ContrastPlan {
  systemColorsOnly: true
  focusVisible: true
  selectionVisible: true
}

export function contrastPlan(): ContrastPlan {
  return { systemColorsOnly: true, focusVisible: true, selectionVisible: true }
}

/** An icon that carries meaning by color alone gains a shape or text alternative (PLAT-491 r3). */
export function colorOnlyIconNeedsAlternative(reliesOnColorAlone: boolean): boolean {
  return reliesOnColorAlone === true
}

/** macOS and iOS increase-contrast raises border and divider contrast (PLAT-491 rule 4). */
export function increaseContrastRaisesDividers(): true {
  return true
}

/**
 * Reduced motion replaces animation with instant or fade alternatives, and essential progress
 * feedback keeps a non-motion form (PLAT-764 rules 1 and 3, PLAT-916 rules 1 and 2).
 */
export type MotionPreference = 'full' | 'reduced'

export function motionAlternative(preference: MotionPreference): 'animate' | 'fade' | 'instant' {
  return preference === 'reduced' ? 'fade' : 'animate'
}

export function essentialProgressKeepsNonMotion(): true {
  return true
}

/** Parallax and autoplay never run behind the reduced-motion setting (PLAT-764 r2, PLAT-916 r3). */
export function parallaxAllowed(preference: MotionPreference): boolean {
  return preference === 'full'
}

/** Coverage matrices record tested flows per reader (PLAT-767 rule 1). */
export interface ReaderCoverage {
  reader: ScreenReader
  testedFlows: readonly string[]
}

export function readerCoverage(
  reader: ScreenReader,
  testedFlows: readonly string[],
): ReaderCoverage {
  return { reader, testedFlows }
}

/** A known gap carries a workaround and a target fix (PLAT-767 rule 2). */
export interface CoverageGap {
  reader: ScreenReader
  workaround: string
  targetFix: string
}

export function coverageGap(
  reader: ScreenReader,
  workaround: string,
  targetFix: string,
): CoverageGap {
  return { reader, workaround, targetFix }
}

/** A coverage regression blocks release (PLAT-767 rule 4, PLAT-920 rule 3). */
export function coverageRegressionBlocksRelease(regressed: boolean): boolean {
  return regressed === true
}

/** The audit checklist versions with the app and gains items with new features (PLAT-769 r1, r2). */
export function auditChecklistVersioned(appVersion: string): { version: string; items: number } {
  return { version: appVersion, items: 0 }
}

/** Every audit finding gets an owner and a target release (PLAT-769 rule 3, PLAT-920 rule 2). */
export interface AuditFinding {
  id: string
  owner: string
  targetRelease: string
  severity: 'blocker' | 'major' | 'minor'
}

export function auditFinding(
  id: string,
  owner: string,
  targetRelease: string,
  severity: AuditFinding['severity'],
): AuditFinding {
  return { id, owner, targetRelease, severity }
}

/** An audit finding is complete only with an owner and a target release (PLAT-769 rule 3). */
export function auditFindingComplete(finding: AuditFinding): boolean {
  return finding.owner.trim().length > 0 && finding.targetRelease.trim().length > 0
}

/** Media carries alt text, captions where the format allows, and a decorative mark (PLAT-607). */
export interface MediaAccessibility {
  altText: string | null
  decorative: boolean
  captions: boolean
}

export function mediaAccessibility(input: {
  altText?: string | null
  decorative?: boolean
  captions?: boolean
}): MediaAccessibility {
  const decorative = input.decorative === true
  return {
    altText: decorative ? null : (input.altText ?? null),
    decorative,
    captions: input.captions === true,
  }
}

/** A missing alt text on a meaningful image flags in the audit (PLAT-607 rule 1). */
export function missingAltTextFlagsAudit(media: MediaAccessibility): boolean {
  return !media.decorative && (media.altText === null || media.altText.trim().length === 0)
}

/** Alt text syncs with the item it describes (PLAT-607 rule 4). */
export function altTextSyncsWithItem(): true {
  return true
}

/** Narrator scan-mode quirks record in the lab matrix (PLAT-917 rule 3). */
export function narratorQuirkRecorded(quirk: string): { quirk: string; recorded: true } {
  return { quirk, recorded: true }
}

/** WebView2 content exposes UIA correctly (PLAT-917 rule 2). */
export function webView2ExposesUia(): true {
  return true
}

/**
 * An external keyboard switches shortcut hints, and disconnecting mid-session restores touch
 * affordances without losing state (PLAT-919 rules 1 and 2).
 */
export interface KeyboardPlan {
  shortcutHints: boolean
  touchAffordances: boolean
  stateLost: false
}

export function keyboardPlan(attached: boolean): KeyboardPlan {
  return { shortcutHints: attached, touchAffordances: !attached, stateLost: false }
}

/** A keyboard layout change remaps shortcuts through the locale rules (PLAT-919 rule 3). */
export function keyboardLayoutRemapsShortcuts(): true {
  return true
}

/** Every release audit covers new screens plus a rotating sample of old ones (PLAT-920 rule 1). */
export function auditScope(newScreens: number, rotatingSample: number): { covers: number } {
  return { covers: Math.max(0, newScreens) + Math.max(0, rotatingSample) }
}

/** All themes meet contrast ratios; the exact WCAG targets are unverified here (PLAT-921 rule 1). */
export const WCAG_TARGETS_VERIFIED = false

/** A custom accent color validates contrast before it applies (PLAT-921 rule 3). */
export function accentColorAllowed(contrastRatio: number, minimum: number): boolean {
  return Number.isFinite(contrastRatio) && Number.isFinite(minimum) && contrastRatio >= minimum
}

/** A contrast failure reports per element in the audit (PLAT-921 rule 4). */
export function contrastFailureElement(element: string): { element: string; reported: true } {
  return { element, reported: true }
}
