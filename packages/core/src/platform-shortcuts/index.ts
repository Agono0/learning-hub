/**
 * @file index.ts
 * @description The app's shortcut table and its per-platform labels (spec 25, PLAT-049, PLAT-061,
 * PLAT-170).
 *
 * Pure, no I/O. One table serves the web build, the desktop shells and hardware keyboards on
 * mobile; `mod` is the only modifier that varies, and it resolves through the rules already in
 * `platform-input/shortcuts` so the settings page, the command palette and the global hotkey can
 * never disagree about what a combo is.
 *
 * Every row has a menu or command-palette path (`hasNonKeyboardPath`), so no feature is
 * shortcut-only (PLAT-170 rule 4), and the editing rows keep firing while a text field has focus
 * (rule 3).
 */
import { primaryModifier, type Shortcut, type ShortcutPlatform } from '../platform-input/shortcuts'

export type ShortcutGroup = 'navigation' | 'editing' | 'capture'

export interface AppShortcut extends Shortcut {
  group: ShortcutGroup
  /** Catalog key for the action name; the label itself lives in the catalogs (I18N-001). */
  labelKey: string
  /** True for text-editing actions, which keep working while a text field has focus. */
  editing: boolean
  /** True when the combo is a global hotkey rather than an in-app one (PLAT-049 rule 2). */
  global?: boolean
}

/**
 * The table. `mod` is Command on macOS and Control on Windows and Linux (PLAT-170 rule 1); the
 * rows mirror handlers that exist today, so the settings page describes the app rather than an
 * aspiration.
 */
export const APP_SHORTCUTS: readonly AppShortcut[] = [
  {
    action: 'command-palette',
    keys: ['mod', 'k'],
    group: 'navigation',
    labelKey: 'platform.shortcuts.action.command-palette',
    hasNonKeyboardPath: true,
    editing: false,
  },
  {
    action: 'undo',
    keys: ['mod', 'z'],
    group: 'editing',
    labelKey: 'platform.shortcuts.action.undo',
    hasNonKeyboardPath: true,
    editing: true,
  },
  {
    action: 'redo',
    keys: ['mod', 'shift', 'z'],
    group: 'editing',
    labelKey: 'platform.shortcuts.action.redo',
    hasNonKeyboardPath: true,
    editing: true,
  },
  {
    action: 'bold',
    keys: ['mod', 'b'],
    group: 'editing',
    labelKey: 'platform.shortcuts.action.bold',
    hasNonKeyboardPath: true,
    editing: true,
  },
  {
    action: 'italic',
    keys: ['mod', 'i'],
    group: 'editing',
    labelKey: 'platform.shortcuts.action.italic',
    hasNonKeyboardPath: true,
    editing: true,
  },
  {
    action: 'quick-capture',
    keys: ['mod', 'shift', 'l'],
    group: 'capture',
    labelKey: 'platform.shortcuts.action.quick-capture',
    hasNonKeyboardPath: true,
    editing: false,
    global: true,
  },
]

/** The platform vocabulary the shells report. */
export type ShellPlatform = ShortcutPlatform

/** The primary modifier as the table names it, for a given shell. */
export function modifierName(platform: ShellPlatform): 'command' | 'control' {
  return primaryModifier(platform)
}

/**
 * The combo for one shortcut on one platform, with `mod` resolved. Key names stay English in every
 * locale (PLAT-049, Arabic and RTL note): only the action label is translated.
 */
export function comboFor(shortcut: AppShortcut, platform: ShellPlatform): string[] {
  const modifier = modifierName(platform)
  return shortcut.keys.map((key) => (key === 'mod' ? modifier : key))
}

/** A combo as the settings page shows it: `Ctrl+Shift+L`, `Cmd+K`, keys in English. */
export function formatCombo(shortcut: AppShortcut, platform: ShellPlatform): string {
  return comboFor(shortcut, platform)
    .map((key) => {
      if (key === 'control') return 'Ctrl'
      if (key === 'command') return 'Cmd'
      if (key === 'shift') return 'Shift'
      if (key === 'alt') return 'Alt'
      return key.length === 1 ? key.toUpperCase() : key
    })
    .join('+')
}

/** One row of the settings table. */
export interface ShortcutRow {
  action: string
  labelKey: string
  group: ShortcutGroup
  combo: string
  global: boolean
  /** True when the row cannot be rebound because the OS or an accessibility feature owns it. */
  locked: boolean
}

/** The whole table for one platform, in table order. */
export function shortcutRows(
  platform: ShellPlatform,
  shortcuts: readonly AppShortcut[] = APP_SHORTCUTS,
): ShortcutRow[] {
  return shortcuts.map((shortcut) => ({
    action: shortcut.action,
    labelKey: shortcut.labelKey,
    group: shortcut.group,
    combo: formatCombo(shortcut, platform),
    global: shortcut.global === true,
    locked: shortcut.osReserved === true || shortcut.accessibilityOwned === true,
  }))
}

export interface ShortcutConflict {
  combo: string
  /** The two actions that want the same combo, in table order. */
  actions: [string, string]
}

/**
 * Duplicate combos inside one table (PLAT-049 rule 4): a conflict is reported by name, never
 * silently dropped.
 */
export function findConflicts(
  shortcuts: readonly AppShortcut[],
  platform: ShellPlatform,
): ShortcutConflict[] {
  const seen = new Map<string, string>()
  const conflicts: ShortcutConflict[] = []
  for (const shortcut of shortcuts) {
    const combo = formatCombo(shortcut, platform)
    const owner = seen.get(combo)
    if (owner && owner !== shortcut.action) {
      conflicts.push({ combo, actions: [owner, shortcut.action] })
    } else {
      seen.set(combo, shortcut.action)
    }
  }
  return conflicts
}

/** The global quick-capture row the settings page offers (PLAT-049 rule 2). */
export function globalCaptureShortcut(): AppShortcut {
  const found = APP_SHORTCUTS.find((shortcut) => shortcut.action === 'quick-capture')
  if (!found) throw new Error('quick-capture missing from the shortcut table')
  return found
}

/**
 * Whether the global hotkey may register right now: it is off until the user turns it on, and a
 * fullscreen exclusive app keeps it from stealing focus (PLAT-049 rules 2 and 3).
 *
 * Two of the three inputs are facts no shell in this repository reports yet, and this function has
 * no production caller: the settings page used to call it with `fullscreenExclusive` and
 * `osOwnsCombo` both hard-coded to `false`, so `os-conflict` and `blocked-fullscreen` could never
 * render, and that call is gone (#2768, #4191). The states stay because PLAT-049 names them, and
 * they become reachable the day something supplies the two facts: the desktop shell knows whether
 * its window is fullscreen-exclusive, and the native side knows whether the OS already owns the
 * combo (PLAT-170). Until then no screen should draw a state from this function's answer.
 */
export function globalHotkeyState(input: {
  enabled: boolean
  fullscreenExclusive: boolean
  osOwnsCombo: boolean
}): 'off' | 'blocked-fullscreen' | 'os-conflict' | 'active' {
  if (!input.enabled) return 'off'
  if (input.osOwnsCombo) return 'os-conflict'
  if (input.fullscreenExclusive) return 'blocked-fullscreen'
  return 'active'
}
