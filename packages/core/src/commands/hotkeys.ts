/**
 * Hotkey grammar v2 for the command system.
 *
 * Extends the task-shortcut grammar (ctrl/alt/shift + key) with:
 *   - `mod`: Cmd on macOS, Ctrl elsewhere, so one default works everywhere;
 *   - `meta`: the literal Cmd / Windows key;
 *   - chords: space-separated steps such as `g d` or `mod+k mod+s`;
 *   - platform formatting (⌘⇧K on macOS, Ctrl+Shift+K elsewhere);
 *   - reserved browser/OS combos that a user may not bind.
 *
 * A "hotkey" is a canonical string: steps joined by one space, each step is
 * modifiers in the fixed order mod, meta, ctrl, alt, shift followed by a key
 * name. Canonicalisation makes equality and conflict checks plain string work.
 */

export type HotkeyPlatform = 'mac' | 'other'

/** One parsed step of a chord. */
export interface HotkeyStep {
  mod: boolean
  meta: boolean
  ctrl: boolean
  alt: boolean
  shift: boolean
  key: string
}

const MODIFIER_ORDER = ['mod', 'meta', 'ctrl', 'alt', 'shift'] as const
type ModifierName = (typeof MODIFIER_ORDER)[number]

/** Aliases accepted on input, mapped to the canonical modifier name. */
const MODIFIER_ALIASES: Record<string, ModifierName> = {
  mod: 'mod',
  cmd: 'meta',
  command: 'meta',
  meta: 'meta',
  win: 'meta',
  super: 'meta',
  ctrl: 'ctrl',
  control: 'ctrl',
  alt: 'alt',
  option: 'alt',
  opt: 'alt',
  shift: 'shift',
}

/** Named keys. Values are the canonical spelling. */
const KEY_ALIASES: Record<string, string> = {
  esc: 'escape',
  escape: 'escape',
  return: 'enter',
  enter: 'enter',
  del: 'delete',
  delete: 'delete',
  backspace: 'backspace',
  tab: 'tab',
  space: 'space',
  spacebar: 'space',
  ' ': 'space',
  up: 'arrowup',
  arrowup: 'arrowup',
  down: 'arrowdown',
  arrowdown: 'arrowdown',
  left: 'arrowleft',
  arrowleft: 'arrowleft',
  right: 'arrowright',
  arrowright: 'arrowright',
  home: 'home',
  end: 'end',
  pageup: 'pageup',
  pagedown: 'pagedown',
  plus: '+',
  comma: ',',
  period: '.',
  slash: '/',
}

const SYMBOL_KEYS = new Set([
  '?',
  '/',
  '.',
  ',',
  ';',
  "'",
  '[',
  ']',
  '\\',
  '-',
  '=',
  '`',
  '+',
  '<',
  '>',
  ':',
  '"',
  '!',
  '@',
  '#',
  '$',
  '%',
  '^',
  '&',
  '*',
  '(',
  ')',
  '_',
  '{',
  '}',
  '|',
  '~',
])

/** True for a canonical final key: a-z, 0-9, F1-F24, a named key, or a symbol. */
function canonicalKey(raw: string): string | null {
  const lower = raw.toLowerCase()
  if (lower in KEY_ALIASES) return KEY_ALIASES[lower]!
  if (/^[a-z0-9]$/.test(lower)) return lower
  if (/^f([1-9]|1\d|2[0-4])$/.test(lower)) return lower
  if (SYMBOL_KEYS.has(raw)) return raw
  return null
}

/** Maximum steps in one chord; longer sequences are rejected as unusable. */
export const MAX_CHORD_STEPS = 3

/** Split one step on '+', treating a trailing '+' (as in `mod++`) as the plus key. */
function splitStep(step: string): string[] {
  if (step === '+') return ['+']
  if (step.endsWith('++')) return [...step.slice(0, -2).split('+'), '+']
  return step.split('+')
}

/** Parse one step such as `Shift+Mod+K`. Returns null for anything malformed. */
export function parseHotkeyStep(input: string): HotkeyStep | null {
  const trimmed = input.trim()
  if (trimmed === '') return null
  const parts = splitStep(trimmed).map((p) => p.trim())
  const keyRaw = parts.pop()
  if (keyRaw === undefined || keyRaw === '') return null
  const key = canonicalKey(keyRaw)
  if (key === null) return null
  const step: HotkeyStep = { mod: false, meta: false, ctrl: false, alt: false, shift: false, key }
  for (const p of parts) {
    const name = MODIFIER_ALIASES[p.toLowerCase()]
    if (!name) return null
    if (step[name]) return null // duplicate modifier
    step[name] = true
  }
  // `mod` already means meta-or-ctrl, so combining it with either is ambiguous.
  if (step.mod && (step.meta || step.ctrl)) return null
  return step
}

/** Canonical text for one step. */
export function stepToString(step: HotkeyStep): string {
  const mods = MODIFIER_ORDER.filter((m) => step[m])
  return [...mods, step.key].join('+')
}

/** Parse a whole hotkey (one or more steps). Null when any step is invalid. */
export function parseHotkey(input: string): HotkeyStep[] | null {
  const raw = input.trim().split(/\s+/).filter(Boolean)
  // A lone "space" key is spelled out, so a bare ' ' input is not a chord.
  if (raw.length === 0 || raw.length > MAX_CHORD_STEPS) return null
  const steps: HotkeyStep[] = []
  for (const r of raw) {
    const s = parseHotkeyStep(r)
    if (!s) return null
    steps.push(s)
  }
  return steps
}

/** Canonical hotkey string, or null when invalid. */
export function normalizeHotkey(input: string): string | null {
  const steps = parseHotkey(input)
  return steps ? steps.map(stepToString).join(' ') : null
}

/** Glyphs and labels used when showing a hotkey to people. */
const MAC_GLYPH: Record<string, string> = {
  mod: '⌘',
  meta: '⌘',
  ctrl: '⌃',
  alt: '⌥',
  shift: '⇧',
}
const KEY_LABEL: Record<string, string> = {
  escape: 'Esc',
  enter: 'Enter',
  delete: 'Del',
  backspace: 'Backspace',
  tab: 'Tab',
  space: 'Space',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
  home: 'Home',
  end: 'End',
  pageup: 'PgUp',
  pagedown: 'PgDn',
}

function keyLabel(key: string): string {
  if (key in KEY_LABEL) return KEY_LABEL[key]!
  return key.length === 1 ? key.toUpperCase() : key.toUpperCase()
}

/** Pieces of a formatted step, for rendering as separate keycaps. */
export function formatHotkeyParts(step: HotkeyStep, platform: HotkeyPlatform): string[] {
  const parts: string[] = []
  for (const m of MODIFIER_ORDER) {
    if (!step[m]) continue
    if (platform === 'mac') parts.push(MAC_GLYPH[m]!)
    else parts.push(m === 'mod' ? 'Ctrl' : m === 'meta' ? 'Win' : m[0]!.toUpperCase() + m.slice(1))
  }
  parts.push(keyLabel(step.key))
  return parts
}

/** Human text for a hotkey: "⌘⇧K" on macOS, "Ctrl+Shift+K" elsewhere, chords joined by a space. */
export function formatHotkey(input: string, platform: HotkeyPlatform): string {
  const steps = parseHotkey(input)
  if (!steps) return input
  return steps
    .map((s) => {
      const parts = formatHotkeyParts(s, platform)
      return platform === 'mac' ? parts.join('') : parts.join('+')
    })
    .join(' ')
}

/** Combos the browser or OS owns. Binding them would never fire or would break the page. */
const RESERVED_NON_MAC = new Set([
  'ctrl+w',
  'ctrl+t',
  'ctrl+n',
  'ctrl+shift+n',
  'ctrl+shift+t',
  'ctrl+tab',
  'ctrl+shift+w',
  'ctrl+l',
  'ctrl+r',
  'ctrl+shift+r',
  'ctrl+q',
  'alt+f4',
  'f5',
  'f11',
  'f12',
  'ctrl+p',
  'ctrl+s',
])
const RESERVED_MAC = new Set([
  'meta+w',
  'meta+t',
  'meta+n',
  'meta+shift+n',
  'meta+shift+t',
  'meta+q',
  'meta+l',
  'meta+r',
  'meta+shift+r',
  'meta+h',
  'meta+m',
  'meta+tab',
  'meta+space',
  'f5',
  'f11',
  'f12',
  'meta+p',
  'meta+s',
])

/** Expand `mod` to the real modifier for `platform` so reserved lookups are literal. */
export function resolveMod(step: HotkeyStep, platform: HotkeyPlatform): HotkeyStep {
  if (!step.mod) return step
  const out = { ...step, mod: false }
  if (platform === 'mac') out.meta = true
  else out.ctrl = true
  return out
}

/** Why a hotkey cannot be bound, or null when it is fine. */
export type HotkeyProblem = 'invalid' | 'reserved' | 'bare-key-in-field' | 'too-long'

/**
 * Validate a user-chosen hotkey. A bare printable key (no ctrl/alt/meta/mod)
 * is allowed only as a chord step and flagged otherwise, because it would
 * fire while typing; function keys, escape and arrows are exempt.
 */
export function hotkeyProblem(input: string): HotkeyProblem | null {
  if (input.trim().split(/\s+/).filter(Boolean).length > MAX_CHORD_STEPS) return 'too-long'
  const steps = parseHotkey(input)
  if (!steps) return 'invalid'
  for (const platform of ['mac', 'other'] as const) {
    const reserved = platform === 'mac' ? RESERVED_MAC : RESERVED_NON_MAC
    if (steps.length === 1 && reserved.has(stepToString(resolveMod(steps[0]!, platform))))
      return 'reserved'
  }
  const first = steps[0]!
  const printable = /^[a-z0-9]$/.test(first.key) || SYMBOL_KEYS.has(first.key)
  const hasCommandModifier = first.mod || first.meta || first.ctrl || first.alt
  if (printable && !hasCommandModifier && steps.length === 1) return 'bare-key-in-field'
  return null
}

/** The slice of a KeyboardEvent the matcher needs (lets tests pass plain objects). */
export interface KeyEventLike {
  key: string
  metaKey: boolean
  ctrlKey: boolean
  altKey: boolean
  shiftKey: boolean
  code?: string
}

/**
 * Build the step a key event represents, or null for a bare modifier press.
 * Letters come from `code` when present so Alt/Option layouts that rewrite
 * `key` (Option+N is "˜" on macOS) still resolve to "alt+n".
 */
export function stepFromEvent(event: KeyEventLike): HotkeyStep | null {
  const k = event.key
  if (k === 'Shift' || k === 'Control' || k === 'Alt' || k === 'Meta' || k === 'AltGraph')
    return null
  let key: string | null = null
  if (event.code) {
    const m = /^Key([A-Z])$/.exec(event.code)
    if (m) key = m[1]!.toLowerCase()
    const d = /^Digit(\d)$/.exec(event.code)
    if (!key && d) key = d[1]!
  }
  if (!key) key = canonicalKey(k.length === 1 ? k : k)
  if (!key) return null
  return {
    mod: false,
    meta: event.metaKey,
    ctrl: event.ctrlKey,
    alt: event.altKey,
    shift:
      event.shiftKey &&
      !(
        key.length === 1 &&
        SYMBOL_KEYS.has(key) &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ),
    key,
  }
}

/** True when a recorded `event` step satisfies a binding step on `platform`. */
export function stepMatches(
  binding: HotkeyStep,
  actual: HotkeyStep,
  platform: HotkeyPlatform,
): boolean {
  const b = resolveMod(binding, platform)
  return (
    b.meta === actual.meta &&
    b.ctrl === actual.ctrl &&
    b.alt === actual.alt &&
    b.shift === actual.shift &&
    b.key === actual.key
  )
}

/** Record a pressed event as a canonical single-step hotkey, preferring `mod` over meta/ctrl. */
export function hotkeyFromEvent(event: KeyEventLike, platform: HotkeyPlatform): string | null {
  const step = stepFromEvent(event)
  if (!step) return null
  const primary = platform === 'mac' ? step.meta : step.ctrl
  const other = platform === 'mac' ? step.ctrl : step.meta
  const out: HotkeyStep = { ...step }
  // With both Ctrl and Cmd held, `mod` would be ambiguous (and unparseable), so keep them literal.
  if (primary && !other) {
    out.mod = true
    if (platform === 'mac') out.meta = false
    else out.ctrl = false
  }
  return stepToString(out)
}
