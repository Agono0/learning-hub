/**
 * Shortcuts in focus mode (AMB-701).
 *
 * A small documented set that never takes a browser or operating system
 * combination, does nothing while a text field has focus except Escape, and is
 * listed in full in a help sheet opened with `?`. A rebind that duplicates an
 * existing binding is refused and names the action it clashes with.
 */

/** The default map (rule 1). */
export const DEFAULT_SHORTCUTS = {
  ' ': 'pause',
  m: 'mute',
  f: 'fullscreen',
  n: 'next-block',
  s: 'skip-break',
  '?': 'help',
  Escape: 'exit-fullscreen',
} as const

export type ShortcutAction = (typeof DEFAULT_SHORTCUTS)[keyof typeof DEFAULT_SHORTCUTS]

/**
 * Combinations the app refuses to bind (rule 2). Browser and operating system
 * reserved keys; the list is deliberately conservative.
 */
export const RESERVED_COMBINATIONS = [
  'ctrl+w',
  'ctrl+t',
  'ctrl+n',
  'ctrl+shift+w',
  'ctrl+shift+t',
  'ctrl+l',
  'ctrl+d',
  'alt+f4',
  'alt+tab',
  'meta+w',
  'meta+t',
  'meta+n',
  'meta+q',
  'f5',
  'f11',
  'f12',
] as const

/** Normalises a key combination for comparison. */
export function normalizeCombo(combo: string): string {
  const parts = combo
    .trim()
    .toLowerCase()
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length === 1) return parts[0]
  const modifiers = parts.slice(0, -1).sort()
  return [...modifiers, parts[parts.length - 1]].join('+')
}

/** True when the combination is reserved and may not be bound (rule 2). */
export function isReserved(combo: string): boolean {
  const norm = normalizeCombo(combo)
  return (RESERVED_COMBINATIONS as readonly string[]).includes(norm)
}

export type BindingMap = Record<string, ShortcutAction>

export type RebindResult =
  | { ok: true; bindings: BindingMap }
  | { ok: false; reason: 'reserved'; combo: string }
  | { ok: false; reason: 'duplicate'; combo: string; action: ShortcutAction }

/** Rebinds one action, refusing reserved keys and duplicates (rules 5 and 6). */
export function rebind(bindings: BindingMap, combo: string, action: ShortcutAction): RebindResult {
  if (isReserved(combo)) return { ok: false, reason: 'reserved', combo }
  const norm = normalizeCombo(combo)
  for (const [existingCombo, existingAction] of Object.entries(bindings)) {
    if (existingAction === action) continue
    if (normalizeCombo(existingCombo) === norm) {
      return { ok: false, reason: 'duplicate', combo: norm, action: existingAction }
    }
  }
  const next: BindingMap = {}
  for (const [existingCombo, existingAction] of Object.entries(bindings)) {
    if (existingAction !== action) next[existingCombo] = existingAction
  }
  next[combo] = action
  return { ok: true, bindings: next }
}

/** Shortcuts do nothing while a text field has focus, except Escape (rule 3). */
export function shortcutActive(combo: string, textFieldFocused: boolean): boolean {
  if (!textFieldFocused) return true
  return normalizeCombo(combo) === 'escape'
}

/** The help sheet lists every binding, grouped by area (rule 4). */
export function helpSheet(bindings: BindingMap): {
  openKey: '?'
  rows: { combo: string; action: ShortcutAction; area: string }[]
} {
  const area = (action: ShortcutAction): string => {
    if (action === 'mute') return 'audio'
    if (action === 'help' || action === 'exit-fullscreen' || action === 'fullscreen') return 'view'
    return 'session'
  }
  return {
    openKey: '?',
    rows: Object.entries(bindings)
      .map(([combo, action]) => ({ combo, action, area: area(action) }))
      .sort((a, b) => a.area.localeCompare(b.area)),
  }
}

/** The one line first visit hint, once per account (rule 7). */
export function firstVisitHint(seen: boolean): { show: boolean; key: string } {
  return { show: !seen, key: 'ambient.shortcuts.hint' }
}
