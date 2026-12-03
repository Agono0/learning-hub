/**
 * A secret typed on a phone keyboard (spec 27.92, ENC-910 to ENC-919). Pure rules with no I/O.
 *
 * 1. A secret field carries the platform's password marking and turns off autocapitalization,
 *    autocorrect and spell check explicitly, since a marking alone is not always honoured. It
 *    never shows a suggestion strip where the platform lets an app suppress it, and a search
 *    field is not a secret field.
 * 2. The product cannot clear a keyboard's dictionary or see which keyboard is in use. The help
 *    names the dictionary and a cloud synced keyboard, and offers the reveal path so a person
 *    can read a stored secret instead of typing it.
 * 3. A paste is allowed, applies the field's own rules, and creates no copy event, since
 *    nothing left the vault. The copy that filled the clipboard did.
 * 4. Where the platform offers a capture block, the app sets it while a secret is revealed and
 *    clears it when the reveal closes. Where it does not, the help says a screenshot can capture
 *    a revealed secret. The product never claims to detect a screenshot.
 * 5. The product offers no action that hands a secret to the platform's password manager, and
 *    where the manager still prompts, the help says to decline.
 * 6. A reveal while typing is a press and hold, ends on focus loss or the stated time, changes
 *    no value, and is never stored, so a reopened item starts masked.
 * 7. Backgrounding masks every revealed secret, shows a plain cover with no item name, and
 *    locks the vault after five minutes. A return shows the cover until the person taps.
 * 8. On a narrow screen a secret wraps in whole groups from the printed sheet, so a group is
 *    never split, the type stays large, and a long secret scrolls rather than shrinking.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export interface SecretFieldAttributes {
  /** The platform's own password marking, which is what stops a keyboard suggesting. */
  platformPasswordMarking: true
  autoCapitalize: 'none'
  autoCorrect: false
  spellCheck: false
  /** Suppressed where the platform allows an app to suppress the strip. */
  suppressSuggestionStrip: true
}

/** The marking comes from the field's own type, so a new secret field inherits it. */
export function secretFieldAttributes(): SecretFieldAttributes {
  return {
    platformPasswordMarking: true,
    autoCapitalize: 'none',
    autoCorrect: false,
    spellCheck: false,
    suppressSuggestionStrip: true,
  }
}

/** A search field is not a secret field, so typing in search still suggests. */
export function searchFieldAttributes(): { suggests: true; platformPasswordMarking: false } {
  return { suggests: true, platformPasswordMarking: false }
}

export function isSecretField(attributes: {
  platformPasswordMarking?: boolean
  autoCapitalize?: string
  autoCorrect?: boolean
  spellCheck?: boolean
}): boolean {
  return (
    attributes.platformPasswordMarking === true &&
    attributes.autoCapitalize === 'none' &&
    attributes.autoCorrect === false &&
    attributes.spellCheck === false
  )
}

/** What the help says about a keyboard. It names no vendor, and it clears no dictionary. */
export const KEYBOARD_HELP = {
  namesDictionary: true,
  namesCloudSync: true,
  namesVendor: false,
  clearsDictionary: false,
  detectsKeyboard: false,
  blocksKeyboard: false,
  mitigation: 'reveal_path',
} as const

export const KEYBOARD_HELP_KEYS = [
  'vault.mobile.help.keyboardDictionary',
  'vault.mobile.help.cloudSyncedKeyboard',
  'vault.mobile.help.revealInsteadOfTyping',
  'vault.mobile.help.keyboardSetting',
] as const

/** The reveal path lets a person read a stored secret instead of typing it. */
export function revealPathOffered(): true {
  return true
}

export type FieldCheck = { ok: boolean }

export interface PasteResult {
  ok: true
  /** A paste is a copy in, so it creates no copy event. The copy out did. */
  createsCopyEvent: false
  fieldCheck: FieldCheck
  /** A phone clipboard is often shared with other apps. */
  clipboardHistoryPossible: true
}

/** A paste is allowed, since a long secret is impractical to type, and the field rules apply. */
export function pasteIntoField(value: string, check: (value: string) => FieldCheck): PasteResult {
  return {
    ok: true,
    createsCopyEvent: false,
    fieldCheck: check(value),
    clipboardHistoryPossible: true,
  }
}

/** The product clears a phone clipboard from its own copy report where the platform allows. */
export const CLIPBOARD_CLEAR_FROM_COPY_REPORT = true

export interface CaptureBlock {
  /** Set only while a secret is revealed, and only where the platform has the flag. */
  flagSet: boolean
  helpLine: { key: string } | null
}

/** The capture flag is set while a secret is revealed and cleared when the reveal closes. */
export function captureBlock(platformSupports: boolean, revealed: boolean): CaptureBlock {
  if (!platformSupports) {
    return { flagSet: false, helpLine: { key: 'vault.mobile.screenshotPossible' } }
  }
  return { flagSet: revealed, helpLine: null }
}

/** The product never claims to detect a screenshot. */
export function detectsScreenshot(): false {
  return false
}

export const PLATFORM_PASSWORD_MANAGER = {
  offersSave: false,
  handsSecretToManager: false,
  autofillInsideVaultOnly: true,
} as const

/** There is no action that hands a secret to the platform's password manager. */
export function managerSaveAction(): null {
  return null
}

/** Where the manager still prompts, the help says to decline. */
export function declineManagerPromptLine(): { key: string } {
  return { key: 'vault.mobile.declineManagerPrompt' }
}

/** The reveal is a press and hold, so a stray tap does not expose a secret. */
export const REVEAL_HOLD_MS = 600

/** The reveal ends after the stated time at the latest. */
export const REVEAL_MAX_MS = 30_000

export function pressAndHold(heldMs: number): boolean {
  return heldMs >= REVEAL_HOLD_MS
}

export interface RevealEnd {
  focused: boolean
  elapsedMs: number
}

/** The reveal ends on focus loss or after the stated time, whichever comes first. */
export function revealActive(reveal: RevealEnd): boolean {
  return reveal.focused && reveal.elapsedMs < REVEAL_MAX_MS
}

/** The reveal changes no value and is never stored, so a reopened item starts masked. */
export function revealPersisted(): false {
  return false
}

/** Reading the screen is allowed on a shared device, so the reveal is too. */
export function revealOnSharedDevice(): true {
  return true
}

export const BACKGROUND_LOCK_MS = 5 * 60_000

export interface BackgroundState {
  /** Every revealed secret is masked at once. */
  maskedAll: true
  cover: { plain: true; noItemName: true }
  locksAt: number
}

/** Backgrounding masks the reveals and shows a plain cover with no item name. */
export function onBackground(at: number): BackgroundState {
  return {
    maskedAll: true,
    cover: { plain: true, noItemName: true },
    locksAt: at + BACKGROUND_LOCK_MS,
  }
}

export interface ForegroundState {
  showCover: boolean
  locked: boolean
}

/** A return shows the cover until the person taps, and locks after five minutes away. */
export function onForeground(backgroundedAt: number, now: number): ForegroundState {
  return { showCover: true, locked: now - backgroundedAt >= BACKGROUND_LOCK_MS }
}

/** A platform may keep a preview despite the cover, and the help says it is best effort. */
export const TASK_SWITCHER_COVER_BEST_EFFORT = true

/** The same group size the printed sheet uses (ENC-671). */
export const PRINT_GROUP_SIZE = 4

/**
 * A secret wraps in whole groups, and a group is never split across lines. The wrap changes no
 * character of the value, so a copy from the screen is the same secret.
 */
export function wrapGroups(secret: string, width: number): string[] {
  if (width < PRINT_GROUP_SIZE) return [secret]
  const groups: string[] = []
  for (let index = 0; index < secret.length; index += PRINT_GROUP_SIZE) {
    groups.push(secret.slice(index, index + PRINT_GROUP_SIZE))
  }
  const lines: string[] = []
  let line = ''
  for (const group of groups) {
    const candidate = line ? `${line} ${group}` : group
    if (candidate.length > width && line) {
      lines.push(line)
      line = group
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines
}

/** The narrowest supported width, and the type size that stays readable at arm's length. */
export const MIN_SCREEN_WIDTH = 320

export function typeSize(width: number): number {
  return width < MIN_SCREEN_WIDTH ? 18 : 20
}

/** A long secret scrolls within the field rather than shrinking the type. */
export const LONG_SECRET_SCROLLS = true

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const MOBILE_LIMITS = [
  'vault.mobile.limit.thirdPartyKeyboard',
  'vault.mobile.limit.noCaptureBlock',
  'vault.mobile.limit.managerCanCapture',
  'vault.mobile.limit.clipboardHistory',
  'vault.mobile.limit.cameraOrOnlooker',
  'vault.mobile.limit.taskSwitcherCover',
  'vault.mobile.limit.securityWins',
] as const

/** A conflict between a phone convenience and a security rule resolves for the security rule. */
export const MOBILE_CONFLICT_RULE = { resolvesFor: 'security', recordedAs: 'decision' } as const
