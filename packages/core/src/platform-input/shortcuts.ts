/**
 * @file shortcuts.ts
 * @description Keyboard shortcut rules (spec 25, PLAT-170, PLAT-555 rule 3, PLAT-556, PLAT-557).
 *
 * Pure, no I/O. macOS uses Command as the primary modifier, Windows and Linux use Control; every
 * shortcut table lists both forms (PLAT-170 rule 1). Every shortcut has a menu or
 * command-palette equivalent; no feature is shortcut-only (rule 4).
 */

export type ShortcutPlatform = 'macos' | 'windows' | 'linux' | 'web'

export function primaryModifier(platform: ShortcutPlatform): 'command' | 'control' {
  return platform === 'macos' ? 'command' : 'control'
}

/** A combo the app ships, in platform-independent form: `mod` is the primary modifier. */
export interface Shortcut {
  action: string
  /** e.g. ['mod', 'k']; `mod` resolves per platform. */
  keys: readonly string[]
  /** True when a menu or command-palette path exists (PLAT-170 rule 4). */
  hasNonKeyboardPath: boolean
  /** True when the combo is OS-reserved and may never be rebound (PLAT-557 rule 1). */
  osReserved?: boolean
  /** True when an accessibility feature owns the combo; accessibility always wins (rule 4). */
  accessibilityOwned?: boolean
}

/** Whether an app shortcut may claim a combo at all (PLAT-557 rules 1 and 4). */
export function comboAssignable(
  shortcut: Pick<Shortcut, 'osReserved' | 'accessibilityOwned'>,
): boolean {
  return shortcut.osReserved !== true && shortcut.accessibilityOwned !== true
}

/**
 * Whether a shortcut fires right now. With a text field focused, only editing shortcuts apply;
 * app shortcuts never override text editing (PLAT-170 rule 3).
 */
export function shortcutFires(shortcut: { editing: boolean }, textFieldFocused: boolean): boolean {
  if (textFieldFocused) return shortcut.editing
  return true
}

export type RemapResult =
  | { ok: true }
  | { ok: false; reason: 'conflict'; actionA: string; actionB: string }
  | { ok: false; reason: 'os-reserved'; warning: boolean }

/**
 * Apply a per-device remap (PLAT-170 rule 5). A conflict with another app shortcut is rejected
 * naming both actions. A collision with a known OS shortcut rejects too; the settings UI shows
 * the warning (PLAT-557 rule 3).
 */
export function remapShortcut(
  action: string,
  keys: readonly string[],
  existing: Readonly<Record<string, readonly string[]>>,
  osReservedCombos: ReadonlyArray<readonly string[]>,
): RemapResult {
  const key = keys.join('+')
  if (osReservedCombos.some((combo) => combo.join('+') === key)) {
    return { ok: false, reason: 'os-reserved', warning: true }
  }
  for (const [otherAction, otherKeys] of Object.entries(existing)) {
    if (otherAction !== action && otherKeys.join('+') === key) {
      return { ok: false, reason: 'conflict', actionA: action, actionB: otherAction }
    }
  }
  return { ok: true }
}

/** A layout change mid-chord cancels the chord safely, never sticks keys (PLAT-555 rule 3). */
export function layoutChangeDuringChord(): 'cancel-chord' {
  return 'cancel-chord'
}

/** No global hotkey registers by default (PLAT-170 rule 2). */
export function defaultGlobalHotkey(): null {
  return null
}

export type GlobalHotkeyResult = { ok: true } | { ok: false; reason: 'os-conflict' }

/** Opting into the quick-capture hotkey surfaces an OS conflict as an error (PLAT-170 rule 2). */
export function registerGlobalHotkey(osOwnsCombo: boolean): GlobalHotkeyResult {
  return osOwnsCombo ? { ok: false, reason: 'os-conflict' } : { ok: true }
}

/**
 * Hardware keyboards on mobile get the core desktop shortcut set (PLAT-556 rule 1) and attach or
 * detach mid-session without a restart (rule 3).
 */
export function hardwareKeyboardShortcuts<T>(desktopShortcuts: readonly T[]): readonly T[] {
  return desktopShortcuts
}
