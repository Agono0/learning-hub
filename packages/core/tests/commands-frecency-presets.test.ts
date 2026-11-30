import { describe, expect, it } from 'vitest'
import {
  FRECENCY_MAX_ENTRIES,
  frecencyBonus,
  frecencyScore,
  parseUsage,
  recordUse,
  topCommands,
} from '../src/commands/frecency'
import { HOTKEY_PRESETS, getPreset, matchingPreset } from '../src/commands/presets'
import { NOTES_COMMANDS } from '../src/commands/catalog'
import { effectiveKeymap, findKeymapConflicts } from '../src/commands/keymap'
import { hotkeyProblem } from '../src/commands/hotkeys'

const DAY = 86_400_000
const T0 = Date.UTC(2026, 10, 30)

describe('frecency', () => {
  it('counts uses and remembers the last time', () => {
    const u = recordUse(recordUse({}, 'a.b', T0), 'a.b', T0 + 5)
    expect(u['a.b']).toEqual({ count: 2, last: T0 + 5 })
  })
  it('halves a use every 14 days', () => {
    const s0 = frecencyScore({ count: 4, last: T0 }, T0)
    expect(s0).toBe(4)
    expect(frecencyScore({ count: 4, last: T0 }, T0 + 14 * DAY)).toBeCloseTo(2, 6)
    expect(frecencyScore({ count: 4, last: T0 + DAY }, T0)).toBe(4)
  })
  it('ranks recent use above old heavy use and filters unavailable ids', () => {
    const usage = {
      old: { count: 10, last: T0 - 90 * DAY },
      fresh: { count: 3, last: T0 - DAY },
      gone: { count: 99, last: T0 },
    }
    expect(topCommands(usage, T0, 5, new Set(['old', 'fresh']))).toEqual(['fresh', 'old'])
    expect(topCommands(usage, T0, 1, new Set(['old', 'fresh']))).toEqual(['fresh'])
  })
  it('caps the bonus and returns zero for unknown ids', () => {
    expect(frecencyBonus({}, 'x', T0)).toBe(0)
    expect(frecencyBonus({ x: { count: 500, last: T0 } }, 'x', T0)).toBe(8)
  })
  it('evicts the least valuable entries past the cap', () => {
    let u = {}
    for (let i = 0; i < FRECENCY_MAX_ENTRIES + 10; i++) u = recordUse(u, `a.c${i}`, T0 + i)
    expect(Object.keys(u)).toHaveLength(FRECENCY_MAX_ENTRIES)
    expect(Object.keys(u)).toContain(`a.c${FRECENCY_MAX_ENTRIES + 9}`)
    expect(Object.keys(u)).not.toContain('a.c0')
  })
  it('parses defensively', () => {
    expect(parseUsage(null)).toEqual({})
    expect(parseUsage('nope')).toEqual({})
    expect(parseUsage('[1]')).toEqual({})
    expect(
      parseUsage(
        JSON.stringify({
          ok: { count: 2.7, last: 5 },
          bad: { count: -1, last: 1 },
          worse: 3,
          nan: { count: 'x', last: 1 },
        }),
      ),
    ).toEqual({ ok: { count: 2, last: 5 } })
  })
})

describe('presets', () => {
  it('default clears overrides and is recognised', () => {
    expect(getPreset('default')!.build(NOTES_COMMANDS)).toEqual({})
    expect(matchingPreset(NOTES_COMMANDS, {})).toBe('default')
  })
  it('obsidian yields valid, conflict-free bindings', () => {
    const o = getPreset('obsidian')!.build(NOTES_COMMANDS)
    expect(o['notes.create']).toBe('mod+alt+n')
    for (const v of Object.values(o)) if (v) expect(hotkeyProblem(v), String(v)).toBeNull()
    const km = effectiveKeymap(NOTES_COMMANDS, o)
    expect(findKeymapConflicts(NOTES_COMMANDS, km)).toEqual([])
    expect(matchingPreset(NOTES_COMMANDS, o)).toBe('obsidian')
  })
  it('minimal keeps only the switcher', () => {
    const km = effectiveKeymap(NOTES_COMMANDS, getPreset('minimal')!.build(NOTES_COMMANDS))
    expect([...km.keys()]).toEqual(['notes.quick-switcher.open'])
  })
  it('reports a custom map as no preset', () => {
    expect(matchingPreset(NOTES_COMMANDS, { 'notes.create': 'alt+m' })).toBeNull()
  })
  it('lists each preset once with i18n keys', () => {
    expect(new Set(HOTKEY_PRESETS.map((p) => p.id)).size).toBe(HOTKEY_PRESETS.length)
    for (const p of HOTKEY_PRESETS) expect(p.nameKey.startsWith('hotkeys.preset.')).toBe(true)
  })
})
