/**
 * Learning HUB: keyboard shortcut map and custom bindings (KBD-001, KBD-002).
 * Bindings use physical key codes (LAN-005). The user's changes are per device
 * and never sync, because input methods differ across devices (KBD-002 rule 4).
 */

export const SHORTCUT_SCOPES = ['global', 'review', 'exam', 'editor'] as const
export type ShortcutScope = (typeof SHORTCUT_SCOPES)[number]

export interface KeyBinding {
  /** A physical key code such as `KeyK` or `Digit1`. */
  code: string
  ctrl?: boolean
  meta?: boolean
  alt?: boolean
  shift?: boolean
}

export interface ShortcutDef {
  /** Stable action id. Its label is a catalog key, never a literal. */
  action: string
  scope: ShortcutScope
  labelKey: string
  default: KeyBinding
}

/** Stored changes, keyed by action id. They live on the device only. */
export type ShortcutOverrides = Readonly<Record<string, KeyBinding>>

export const SHORTCUT_OVERRIDES_SYNC = 'device-local' as const

/** Canonical text for a binding, so two spellings of one chord compare equal. */
export function bindingKey(b: KeyBinding): string {
  return [b.ctrl && 'Ctrl', b.meta && 'Meta', b.alt && 'Alt', b.shift && 'Shift', b.code]
    .filter(Boolean)
    .join('+')
}

/**
 * Chords the system or the browser owns. A binding on one of these is refused
 * (KBD-002 rule 2). [unverified] The list covers the common ones; a platform
 * check can add more.
 */
export const RESERVED_BINDINGS: readonly string[] = [
  'Ctrl+KeyW',
  'Ctrl+KeyT',
  'Ctrl+KeyN',
  'Ctrl+KeyR',
  'Ctrl+KeyQ',
  'Ctrl+Tab',
  'Ctrl+Shift+KeyT',
  'Ctrl+Shift+KeyN',
  'Alt+F4',
  'F5',
  'F11',
  'F12',
  'Meta+KeyQ',
  'Meta+KeyW',
  'Meta+KeyT',
  'Meta+Space',
]

export function isReservedBinding(b: KeyBinding): boolean {
  return RESERVED_BINDINGS.includes(bindingKey(b))
}

/** The binding an action uses now: the device's change, else the default. */
export function currentBinding(def: ShortcutDef, overrides: ShortcutOverrides): KeyBinding {
  return overrides[def.action] ?? def.default
}

function sharesScope(a: ShortcutScope, b: ShortcutScope): boolean {
  return a === b || a === 'global' || b === 'global'
}

export type RebindResult =
  | { ok: true; overrides: ShortcutOverrides }
  | { ok: false; reason: 'unknown-action' | 'reserved' | 'conflict'; conflictsWith?: string }

/**
 * Rebinds one action. It refuses a reserved chord and a chord another action
 * in the same scope already uses, and names that action (rule 1). A global
 * action shares a scope with every other, so it cannot collide silently.
 */
export function rebind(
  registry: readonly ShortcutDef[],
  overrides: ShortcutOverrides,
  action: string,
  binding: KeyBinding,
): RebindResult {
  const def = registry.find((d) => d.action === action)
  if (!def) return { ok: false, reason: 'unknown-action' }
  if (isReservedBinding(binding)) return { ok: false, reason: 'reserved' }
  const wanted = bindingKey(binding)
  const clash = registry.find(
    (d) =>
      d.action !== action &&
      sharesScope(d.scope, def.scope) &&
      bindingKey(currentBinding(d, overrides)) === wanted,
  )
  if (clash) return { ok: false, reason: 'conflict', conflictsWith: clash.action }
  return { ok: true, overrides: { ...overrides, [action]: binding } }
}

/** Restores defaults for one scope, or for every scope when none is given (rule 3). */
export function resetBindings(
  registry: readonly ShortcutDef[],
  overrides: ShortcutOverrides,
  scope?: ShortcutScope,
): ShortcutOverrides {
  if (scope === undefined) return {}
  const inScope = new Set(registry.filter((d) => d.scope === scope).map((d) => d.action))
  return Object.fromEntries(Object.entries(overrides).filter(([action]) => !inScope.has(action)))
}

/** Actions whose current bindings collide inside a shared scope. A healthy registry has none. */
export function findConflicts(
  registry: readonly ShortcutDef[],
  overrides: ShortcutOverrides = {},
): [string, string][] {
  const out: [string, string][] = []
  for (let i = 0; i < registry.length; i += 1) {
    for (let j = i + 1; j < registry.length; j += 1) {
      const a = registry[i]!
      const b = registry[j]!
      if (
        sharesScope(a.scope, b.scope) &&
        bindingKey(currentBinding(a, overrides)) === bindingKey(currentBinding(b, overrides))
      ) {
        out.push([a.action, b.action])
      }
    }
  }
  return out
}

export type Platform = 'mac' | 'other'

const KEY_NAMES: Record<string, string> = {
  Space: 'Space',
  Tab: 'Tab',
  Escape: 'Esc',
  Enter: 'Enter',
}

/** A label for the key, from the physical code. */
function keyLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3)
  if (code.startsWith('Digit')) return code.slice(5)
  return KEY_NAMES[code] ?? code
}

/** The text shown for a binding with the platform's modifier names (KBD-001 rule 2). */
export function bindingLabel(b: KeyBinding, platform: Platform): string {
  const mods =
    platform === 'mac'
      ? [b.ctrl && '⌃', b.alt && '⌥', b.shift && '⇧', b.meta && '⌘']
      : [b.ctrl && 'Ctrl', b.meta && 'Win', b.alt && 'Alt', b.shift && 'Shift']
  return [...mods.filter(Boolean), keyLabel(b.code)].join(platform === 'mac' ? '' : '+')
}

export interface ShortcutMapRow {
  action: string
  scope: ShortcutScope
  labelKey: string
  label: string
  /** Shortcut glyphs stay left to right in a right-to-left layout (KBD-001 rule 2). */
  dir: 'ltr'
  changed: boolean
}

/**
 * The settings map: every registered shortcut grouped by screen, in registry
 * order, with its current binding. Nothing registered is left out (KBD-001
 * acceptance), and the same rows give the plain table for screen readers.
 */
export function buildShortcutMap(
  registry: readonly ShortcutDef[],
  overrides: ShortcutOverrides,
  platform: Platform,
): Record<ShortcutScope, ShortcutMapRow[]> {
  const map: Record<ShortcutScope, ShortcutMapRow[]> = {
    global: [],
    review: [],
    exam: [],
    editor: [],
  }
  for (const def of registry) {
    map[def.scope].push({
      action: def.action,
      scope: def.scope,
      labelKey: def.labelKey,
      label: bindingLabel(currentBinding(def, overrides), platform),
      dir: 'ltr',
      changed: overrides[def.action] !== undefined,
    })
  }
  return map
}

function isKeyBinding(value: unknown): value is KeyBinding {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  if (typeof v.code !== 'string' || v.code === '') return false
  return (['ctrl', 'meta', 'alt', 'shift'] as const).every(
    (k) => v[k] === undefined || typeof v[k] === 'boolean',
  )
}

/**
 * Cleans stored changes before use. An unknown action, a malformed chord, a
 * reserved chord or one that now collides is dropped, so that action goes back
 * to its default instead of leaving two actions on one key.
 */
export function sanitizeOverrides(
  registry: readonly ShortcutDef[],
  raw: unknown,
): ShortcutOverrides {
  if (typeof raw !== 'object' || raw === null) return {}
  let kept: ShortcutOverrides = {}
  for (const [action, binding] of Object.entries(raw as Record<string, unknown>)) {
    if (!isKeyBinding(binding)) continue
    const result = rebind(registry, kept, action, binding)
    if (result.ok) kept = result.overrides
  }
  return kept
}
