/**
 * Keyboard shortcuts (S3-35) — the configurable task-shortcut map.
 *
 * Defaults mirror what the tasks page ships (S3-73): `j`/`k` walk the list
 * cursor, `x` selects, `enter` opens the detail, `?` opens the cheat sheet,
 * `escape` cancels. Users override any binding per-device (the settings
 * section persists overrides via `@/lib/shortcut-overrides`); the core owns
 * the normalization, conflict detection and event matching so the page, the
 * cheat sheet and the settings section share one resolver.
 *
 * Combo grammar: lowercase `key` with ordered modifiers — `ctrl`, `alt`,
 * `shift` (e.g. `ctrl+shift+j`). Single letters/symbols only as the final
 * key. Pure: no event objects cross the boundary (a plain shape does).
 */

/** One binding: a stable id, its default combo and its human label. */
export interface ShortcutBinding {
  id: string
  /** The default combo (combo grammar below). */
  defaultCombo: string
  /** Human label for the cheat sheet + settings rows. */
  label: string
  /** Where the binding applies (the page gates on this). */
  surface: 'task-list' | 'page' | 'global' | 'reader'
}

/** The shipped defaults (S3-73's page behavior, promoted to the map). */
export const DEFAULT_SHORTCUTS: readonly ShortcutBinding[] = [
  {
    id: 'task.cursor-down',
    defaultCombo: 'j',
    label: 'Move the cursor down',
    surface: 'task-list',
  },
  { id: 'task.cursor-up', defaultCombo: 'k', label: 'Move the cursor up', surface: 'task-list' },
  {
    id: 'task.select',
    defaultCombo: 'x',
    label: 'Select / deselect the cursor row',
    surface: 'task-list',
  },
  { id: 'task.open', defaultCombo: 'enter', label: 'Open the cursor row', surface: 'task-list' },
  {
    id: 'task.complete',
    defaultCombo: 'shift+enter',
    label: 'Complete the cursor row',
    surface: 'task-list',
  },
  {
    id: 'app.cheat-sheet',
    defaultCombo: '?',
    label: 'Open the shortcut cheat sheet',
    surface: 'global',
  },
  { id: 'app.cancel', defaultCombo: 'escape', label: 'Cancel the held action', surface: 'global' },
  // The reader's own surface (spec 18/07 RAX-001): the same letters as the task list are fine because the
  // page gates on the surface, and the conflict check only compares bindings that can be active together.
  { id: 'reader.line-down', defaultCombo: 'j', label: 'Read the next line', surface: 'reader' },
  { id: 'reader.line-up', defaultCombo: 'k', label: 'Read the previous line', surface: 'reader' },
  {
    id: 'reader.screen-down',
    defaultCombo: 'space',
    label: 'Read the next screen',
    surface: 'reader',
  },
  {
    id: 'reader.screen-up',
    defaultCombo: 'shift+space',
    label: 'Read the previous screen',
    surface: 'reader',
  },
  {
    id: 'reader.heading-next',
    defaultCombo: ']',
    label: 'Go to the next heading',
    surface: 'reader',
  },
  {
    id: 'reader.heading-previous',
    defaultCombo: '[',
    label: 'Go to the previous heading',
    surface: 'reader',
  },
  {
    id: 'reader.annotation-next',
    defaultCombo: 'n',
    label: 'Go to the next annotation',
    surface: 'reader',
  },
  {
    id: 'reader.annotation-previous',
    defaultCombo: 'p',
    label: 'Go to the previous annotation',
    surface: 'reader',
  },
  { id: 'reader.go-to', defaultCombo: 'g', label: 'Go to a page or heading', surface: 'reader' },
  { id: 'reader.start', defaultCombo: 'home', label: 'Go to the start', surface: 'reader' },
  { id: 'reader.end', defaultCombo: 'end', label: 'Go to the end', surface: 'reader' },
  {
    id: 'designer.add-block',
    defaultCombo: 'ctrl+enter',
    label: 'Add a block under this one',
    surface: 'page',
  },
]

/** Overrides: binding id → combo. */
export type ShortcutOverrides = Record<string, string>

/**
 * Validate a stored overrides record. Was `shortcutOverridesSchema`: binding ids
 * are 1-80 characters, and a combo is a string of at most 40 - empty means
 * "unassigned", which the learner sets by turning a shortcut off.
 */
export function parseShortcutOverridesValue(raw: unknown): ShortcutOverrides | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const out: ShortcutOverrides = {}
  for (const [id, combo] of Object.entries(raw as Record<string, unknown>)) {
    if (id.length < 1 || id.length > 80) return null
    if (typeof combo !== 'string' || combo.length > 40) return null
    out[id] = combo
  }
  return out
}

/**
 * Compatibility shim for the two call sites that used the zod schema:
 * `parseShortcutOverrides` in `platform-shortcut-overrides`, which reads only
 * `.success` and `.data`, and `tests/tasks-shortcuts.test.ts`.
 * `tests/shortcut-overrides-differential.test.ts` pins it against the schema.
 */
export const shortcutOverridesSchema = {
  parse(raw: unknown): ShortcutOverrides {
    const value = parseShortcutOverridesValue(raw)
    if (!value) throw new Error('invalid shortcut overrides')
    return value
  },
  safeParse(raw: unknown) {
    const value = parseShortcutOverridesValue(raw)
    return value
      ? { success: true as const, data: value }
      : {
          success: false as const,
          error: { issues: [{ path: [] as string[], message: 'invalid shortcut overrides' }] },
        }
  },
}

const MODIFIER_ORDER = ['ctrl', 'alt', 'shift'] as const
/** Keys the grammar accepts as the final press (letters, digits, symbols). */
const FINAL_KEY_RE = /^[a-z0-9?!.,;:='"()[\]{}\-_/\\`~@#$%^&*+=<>]$/i

/**
 * Named keys the grammar accepts as a final press, alone or with modifiers
 * (`shift+enter`, `ctrl+f1`). `plus` stands for the plus sign, which the
 * `+` separator cannot spell.
 */
export const NAMED_KEYS: readonly string[] = [
  'enter',
  'escape',
  'tab',
  'space',
  'backspace',
  'delete',
  'home',
  'end',
  'pageup',
  'pagedown',
  'arrowup',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'plus',
  ...Array.from({ length: 12 }, (_, i) => `f${i + 1}`),
]

function isFinalKey(key: string): boolean {
  return FINAL_KEY_RE.test(key) || NAMED_KEYS.includes(key)
}

/**
 * Normalize a combo into canonical grammar: lowercase, modifiers in
 * ctrl→alt→shift order, trimmed. Returns null when unparseable (empty
 * final key, unknown modifier, multi-char final key that isn't a symbol).
 */
export function normalizeCombo(raw: string): string | null {
  const parts = raw
    .trim()
    .toLowerCase()
    .split('+')
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
  if (parts.length === 0) return null
  // A lone modifier can never be the final key of a press.
  if (parts.length === 1 && (MODIFIER_ORDER as readonly string[]).includes(parts[0] ?? '')) {
    return null
  }
  const final = parts[parts.length - 1] ?? ''
  const modifiers = parts.slice(0, -1)
  for (const m of modifiers) {
    if (!(MODIFIER_ORDER as readonly string[]).includes(m)) return null
  }
  if (!isFinalKey(final)) return null
  const ordered = MODIFIER_ORDER.filter((m) => modifiers.includes(m))
  return [...ordered, final].join('+')
}

/** The effective map: defaults with overrides applied (invalid combos keep defaults). */
export function effectiveShortcuts(overrides: ShortcutOverrides): Record<string, string> {
  const map: Record<string, string> = {}
  for (const binding of DEFAULT_SHORTCUTS) {
    const override = overrides[binding.id]
    if (override === '') {
      map[binding.id] = '' // unassigned: nothing resolves to it, never a conflict
      continue
    }
    const combo = override !== undefined ? normalizeCombo(override) : binding.defaultCombo
    map[binding.id] = combo ?? binding.defaultCombo
  }
  return map
}

/**
 * Bindings that share a combo with another binding that can be active at the
 * same time: same surface, or either one global. Unassigned bindings never
 * conflict.
 */
export function detectConflicts(overrides: ShortcutOverrides): string[] {
  const effective = effectiveShortcuts(overrides)
  const surfaceOf = new Map(DEFAULT_SHORTCUTS.map((b) => [b.id, b.surface]))
  const ids = Object.keys(effective).filter((id) => effective[id] !== '')
  const clash = new Set<string>()
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i]!
      const b = ids[j]!
      if (effective[a] !== effective[b]) continue
      const sa = surfaceOf.get(a)
      const sb = surfaceOf.get(b)
      if (sa === sb || sa === 'global' || sb === 'global') {
        clash.add(a)
        clash.add(b)
      }
    }
  }
  return ids.filter((id) => clash.has(id))
}

/** The event shape the resolver consumes (KeyboardEvent projection). */
export interface ShortcutEvent {
  key: string
  /** Physical key code (`KeyJ`, `Digit1`); letters match by it so any layout works. */
  code?: string
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
}

/** Build the canonical combo for a keyboard event (null when unmatchable). */
export function comboFromEvent(event: ShortcutEvent): string | null {
  const letter = /^Key([A-Z])$/.exec(event.code ?? '')
  const digit = /^Digit([0-9])$/.exec(event.code ?? '')
  let key = event.key === ' ' ? 'space' : event.key.toLowerCase()
  if (letter) key = (letter[1] ?? '').toLowerCase()
  else if (digit) key = digit[1] ?? ''
  if (key === '+') key = 'plus'
  if (!isFinalKey(key)) return null
  const modifiers = MODIFIER_ORDER.filter((m) =>
    m === 'ctrl' ? event.ctrlKey : m === 'alt' ? event.altKey : event.shiftKey,
  )
  return [...modifiers, key].join('+')
}

/**
 * Resolve a keyboard event to a binding id using the effective map
 * (`?` matches shift+/ — the resolver normalizes both shapes).
 */
export function resolveShortcut(event: ShortcutEvent, overrides: ShortcutOverrides): string | null {
  const combo = comboFromEvent(event)
  if (combo === null) return null
  const effective = effectiveShortcuts(overrides)
  const direct = Object.entries(effective).find(([, c]) => c !== '' && c === combo)
  if (direct !== undefined) return direct[0]
  // `?` is shift+/ (or shift+?) on most layouts — match any of the shapes.
  if (combo === 'shift+/' || combo === '?' || combo === 'shift+?') {
    const cheat = effective['app.cheat-sheet']
    if (cheat === '?' || cheat === 'shift+/' || cheat === 'shift+?') return 'app.cheat-sheet'
  }
  return null
}
