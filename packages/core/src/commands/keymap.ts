/**
 * Keymap: turns command definitions plus user overrides into the effective
 * hotkey table, finds conflicts, and runs the chord state machine.
 *
 * Overrides map a command id to a hotkey string, or to `null` meaning "no
 * hotkey" (the user unbound it). A missing id means "use the default".
 */
import type { CommandDefinition } from './registry'
import {
  hotkeyProblem,
  normalizeHotkey,
  parseHotkey,
  stepMatches,
  type HotkeyPlatform,
  type HotkeyStep,
  type KeyEventLike,
  stepFromEvent,
} from './hotkeys'

export type KeymapOverrides = Record<string, string | null>

/**
 * Persisted shape, version-tagged so the format can change later.
 *
 * Was `keymapFileSchema`. The bounds it carried are the contract now: version is
 * exactly 2, keys are 1-120 characters, and a value is either a hotkey string of
 * at most 60 characters or `null` (meaning "explicitly unbound").
 */
export interface KeymapFile {
  version: 2
  overrides: Record<string, string | null>
}

/** Effective hotkey for each command id that has one. */
export function effectiveKeymap(
  defs: readonly CommandDefinition[],
  overrides: KeymapOverrides,
): Map<string, string> {
  const out = new Map<string, string>()
  for (const d of defs) {
    const o = overrides[d.id]
    if (o === null) continue
    const raw = o === undefined ? d.hotkey : o
    if (!raw) continue
    const norm = normalizeHotkey(raw)
    if (norm) out.set(d.id, norm)
  }
  return out
}

/** A hotkey bound to more than one command, or shadowed by a chord prefix. */
export interface KeymapConflict {
  hotkey: string
  ids: string[]
  kind: 'duplicate' | 'prefix'
}

/** Whether two commands can ever be active together. `global` overlaps with everything. */
function contextsOverlap(a: CommandDefinition, b: CommandDefinition): boolean {
  const ca = a.context ?? 'global'
  const cb = b.context ?? 'global'
  return ca === 'global' || cb === 'global' || ca === cb
}

/**
 * Find conflicts: two commands sharing a hotkey in overlapping contexts, or a
 * single-step binding that is also the first step of a chord (the chord could
 * never complete because the single step fires first).
 */
export function findKeymapConflicts(
  defs: readonly CommandDefinition[],
  keymap: ReadonlyMap<string, string>,
): KeymapConflict[] {
  const byId = new Map(defs.map((d) => [d.id, d]))
  const byKey = new Map<string, string[]>()
  for (const [id, key] of keymap) byKey.set(key, [...(byKey.get(key) ?? []), id])
  const out: KeymapConflict[] = []
  for (const [hotkey, ids] of byKey) {
    if (ids.length < 2) continue
    const clash = ids.filter((id, i) =>
      ids.some((other, j) => i !== j && contextsOverlap(byId.get(id)!, byId.get(other)!)),
    )
    if (clash.length > 1) out.push({ hotkey, ids: clash.sort(), kind: 'duplicate' })
  }
  for (const [single, sIds] of byKey) {
    if (single.includes(' ')) continue
    for (const [chord, cIds] of byKey) {
      if (!chord.includes(' ') || chord.split(' ')[0] !== single) continue
      const ids = [...sIds, ...cIds].sort()
      out.push({ hotkey: chord, ids, kind: 'prefix' })
    }
  }
  return out.sort((a, b) => a.hotkey.localeCompare(b.hotkey))
}

/** Result of validating one proposed binding. */
export type BindingCheck =
  | { ok: true; hotkey: string; clashes: string[] }
  | { ok: false; reason: 'invalid' | 'reserved' | 'bare-key-in-field' | 'too-long' }

/** Check a proposal for `id` against the current keymap; clashes are other command ids. */
export function checkBinding(
  defs: readonly CommandDefinition[],
  keymap: ReadonlyMap<string, string>,
  id: string,
  proposed: string,
): BindingCheck {
  const problem = hotkeyProblem(proposed)
  if (problem) return { ok: false, reason: problem }
  const hotkey = normalizeHotkey(proposed)!
  const me = defs.find((d) => d.id === id)
  const clashes: string[] = []
  for (const [other, key] of keymap) {
    if (other === id) continue
    const od = defs.find((d) => d.id === other)
    if (!od || (me && !contextsOverlap(me, od))) continue
    const a = hotkey.split(' ')
    const b = key.split(' ')
    const n = Math.min(a.length, b.length)
    if (a.slice(0, n).join(' ') === b.slice(0, n).join(' ')) clashes.push(other)
  }
  return { ok: true, hotkey, clashes: clashes.sort() }
}

/** Drop overrides that equal the default, so files stay small and defaults can improve. */
export function pruneOverrides(
  defs: readonly CommandDefinition[],
  overrides: KeymapOverrides,
): KeymapOverrides {
  const out: KeymapOverrides = {}
  const byId = new Map(defs.map((d) => [d.id, d]))
  for (const [id, v] of Object.entries(overrides)) {
    const def = byId.get(id)
    if (!def) continue // command no longer exists
    if (v === null) {
      if (def.hotkey) out[id] = null
      continue
    }
    const norm = normalizeHotkey(v)
    if (!norm) continue
    if (norm === (def.hotkey ? normalizeHotkey(def.hotkey) : null)) continue
    out[id] = norm
  }
  return out
}

/** Parse an imported keymap file defensively; returns null for anything unusable. */
export function parseKeymapFile(text: string): KeymapOverrides | null {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return null
  }
  if (typeof json !== 'object' || json === null || Array.isArray(json)) return null
  const file = json as Record<string, unknown>
  if (file.version !== 2) return null
  const rawOverrides = file.overrides
  if (typeof rawOverrides !== 'object' || rawOverrides === null || Array.isArray(rawOverrides)) {
    return null
  }
  const overrides: Record<string, string | null> = {}
  for (const [id, v] of Object.entries(rawOverrides as Record<string, unknown>)) {
    if (id.length < 1 || id.length > 120) return null
    if (v === null) {
      overrides[id] = null
      continue
    }
    if (typeof v !== 'string' || v.length > 60) return null
    overrides[id] = v
  }
  const out: KeymapOverrides = {}
  for (const [id, v] of Object.entries(overrides)) {
    if (v === null) out[id] = null
    else {
      const n = normalizeHotkey(v)
      if (n && !hotkeyProblem(n)) out[id] = n
    }
  }
  return out
}

export function serializeKeymapFile(overrides: KeymapOverrides): string {
  const sorted = Object.fromEntries(
    Object.entries(overrides).sort(([a], [b]) => a.localeCompare(b)),
  )
  return JSON.stringify({ version: 2, overrides: sorted } satisfies KeymapFile, null, 2)
}

/** Import the v1 task-shortcut overrides (`{ 'task.complete': 'ctrl+enter' }`) as keymap overrides. */
export function migrateV1Overrides(v1: unknown): KeymapOverrides {
  const out: KeymapOverrides = {}
  if (!v1 || typeof v1 !== 'object') return out
  for (const [id, v] of Object.entries(v1 as Record<string, unknown>)) {
    if (typeof v !== 'string') continue
    const n = normalizeHotkey(v)
    if (n) out[id] = n
  }
  return out
}

// ---------------------------------------------------------------- chords

/** Milliseconds a chord waits for its next step before resetting. */
export const CHORD_TIMEOUT_MS = 1200

export type ChordResult =
  | { kind: 'none' }
  /** Prefix of at least one chord; swallow the key and wait. */
  | { kind: 'pending'; steps: string[] }
  | { kind: 'match'; id: string }

interface Binding {
  id: string
  steps: HotkeyStep[]
}

/**
 * Stateful matcher fed with key events. It keeps the steps typed so far and
 * resolves to a command id once a binding completes. An exact match wins
 * immediately only when no longer chord shares its prefix (otherwise the
 * conflict report already warns about it and the shorter binding fires).
 */
export class ChordMatcher {
  private bindings: Binding[] = []
  private typed: HotkeyStep[] = []
  private lastAt = 0

  constructor(
    private readonly platform: HotkeyPlatform,
    private readonly now: () => number = () => Date.now(),
  ) {}

  /** Replace the active bindings (id → canonical hotkey). Resets partial input. */
  setBindings(keymap: ReadonlyMap<string, string>): void {
    this.bindings = []
    for (const [id, key] of keymap) {
      const steps = parseHotkey(key)
      if (steps) this.bindings.push({ id, steps })
    }
    this.reset()
  }

  reset(): void {
    this.typed = []
  }

  /** True while a chord is partially typed. */
  get pending(): boolean {
    return this.typed.length > 0
  }

  /**
   * Feed one key event. `isAvailable` filters out ids with no handler or the
   * wrong context so unavailable commands never swallow keys.
   */
  feed(event: KeyEventLike, isAvailable: (id: string) => boolean = () => true): ChordResult {
    const step = stepFromEvent(event)
    if (!step) return { kind: 'none' }
    const t = this.now()
    if (this.typed.length > 0 && t - this.lastAt > CHORD_TIMEOUT_MS) this.reset()
    if (this.typed.length > 0 && step.key === 'escape' && !step.ctrl && !step.alt && !step.meta) {
      this.reset()
      return { kind: 'none' }
    }
    const attempt = [...this.typed, step]
    const live = this.bindings.filter((b) => isAvailable(b.id))
    const candidates = live.filter(
      (b) =>
        b.steps.length >= attempt.length &&
        attempt.every((s, i) => stepMatches(b.steps[i]!, s, this.platform)),
    )
    if (candidates.length === 0) {
      // A fresh start may still begin a different binding.
      if (this.typed.length > 0) {
        this.reset()
        return this.feed(event, isAvailable)
      }
      return { kind: 'none' }
    }
    const exact = candidates.find((b) => b.steps.length === attempt.length)
    if (exact) {
      this.reset()
      return { kind: 'match', id: exact.id }
    }
    this.typed = attempt
    this.lastAt = t
    return { kind: 'pending', steps: attempt.map((s) => s.key) }
  }
}
