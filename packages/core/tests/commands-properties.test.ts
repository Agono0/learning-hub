/**
 * Seeded randomized checks. A tiny deterministic PRNG keeps failures
 * reproducible: the seed is printed in the assertion message.
 */
import { describe, expect, it } from 'vitest'
import {
  formatHotkey,
  hotkeyFromEvent,
  normalizeHotkey,
  parseHotkey,
  stepMatches,
  stepFromEvent,
} from '../src/commands/hotkeys'
import { foldCommandText, fuzzyMatch, highlightSegments } from '../src/commands/fuzzy'
import { parseKeymapFile, pruneOverrides, serializeKeymapFile } from '../src/commands/keymap'
import { NOTES_COMMANDS } from '../src/commands/catalog'

/** mulberry32 */
function rng(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = <T>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!

const MODS = ['mod', 'meta', 'ctrl', 'alt', 'shift'] as const
const KEYS = [
  'a',
  'k',
  'z',
  '1',
  '9',
  'f2',
  'f12',
  'enter',
  'escape',
  'arrowleft',
  'space',
  '/',
  ',',
]

function randomStep(r: () => number): string {
  const mods = MODS.filter(() => r() < 0.35)
  // mod cannot combine with meta or ctrl
  const clean = mods.includes('mod') ? mods.filter((m) => m !== 'meta' && m !== 'ctrl') : mods
  return [...clean, pick(r, KEYS)].join('+')
}

describe('hotkey grammar properties', () => {
  it('normalize is idempotent and format never throws, for 500 random hotkeys', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const r = rng(seed)
      const steps = Array.from({ length: 1 + Math.floor(r() * 3) }, () => randomStep(r))
      const text = steps.join(' ')
      const n = normalizeHotkey(text)
      expect(n, `seed ${seed}: ${text}`).not.toBeNull()
      expect(normalizeHotkey(n!), `seed ${seed}`).toBe(n)
      expect(parseHotkey(n!)!.length).toBe(steps.length)
      expect(formatHotkey(n!, 'mac').length).toBeGreaterThan(0)
      expect(formatHotkey(n!, 'other').length).toBeGreaterThan(0)
    }
  })
  it('the order and case of modifiers does not change the canonical form', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = rng(seed)
      const mods = MODS.filter(() => r() < 0.5).filter((m) => m !== 'mod')
      const key = pick(r, ['a', 'q', 'f5', 'enter'])
      const shuffled = [...mods].sort(() => r() - 0.5).map((m) => (r() < 0.5 ? m.toUpperCase() : m))
      expect(normalizeHotkey([...shuffled, key].join('+')), `seed ${seed}`).toBe(
        normalizeHotkey([...mods, key].join('+')),
      )
    }
  })
  it('a recorded event always matches the binding it was recorded as', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = rng(seed)
      const platform = r() < 0.5 ? ('mac' as const) : ('other' as const)
      const event = {
        key: pick(r, ['a', 'b', 'k', 'z', '5']),
        metaKey: r() < 0.3,
        ctrlKey: r() < 0.3,
        altKey: r() < 0.3,
        shiftKey: r() < 0.3,
      }
      const hk = hotkeyFromEvent(event, platform)!
      const binding = parseHotkey(hk)![0]!
      expect(stepMatches(binding, stepFromEvent(event)!, platform), `seed ${seed}: ${hk}`).toBe(
        true,
      )
    }
  })
})

describe('fuzzy matching properties', () => {
  const words = ['daily', 'note', 'graph', 'Café', 'Ünïcode', 'new-file', 'camelCaseName', 'x']
  it('every non-empty prefix of a target matches it, with ascending in-range indices', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = rng(seed)
      const target = Array.from({ length: 1 + Math.floor(r() * 3) }, () => pick(r, words)).join(' ')
      const len = 1 + Math.floor(r() * target.length)
      const q = target.slice(0, len).trim()
      if (!q) continue
      const m = fuzzyMatch(q, target)
      expect(m, `seed ${seed}: ${q} in ${target}`).not.toBeNull()
      const idx = m!.indices
      expect(idx.length).toBe(foldCommandText(q).length)
      for (let i = 1; i < idx.length; i++) expect(idx[i]!).toBeGreaterThan(idx[i - 1]!)
      expect(idx.at(-1)!).toBeLessThan(target.length)
    }
  })
  it('highlight segments always reassemble to the original text', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = rng(seed)
      const text = Array.from({ length: 1 + Math.floor(r() * 12) }, () =>
        pick(r, 'abcde fg-'.split('')),
      ).join('')
      const indices = [
        ...new Set(
          Array.from({ length: Math.floor(r() * 5) }, () => Math.floor(r() * text.length)),
        ),
      ].sort((a, b) => a - b)
      const segs = highlightSegments(text, indices)
      expect(segs.map((s) => s.text).join(''), `seed ${seed}`).toBe(text)
      for (let i = 1; i < segs.length; i++) expect(segs[i]!.match).not.toBe(segs[i - 1]!.match)
    }
  })
})

describe('keymap file properties', () => {
  it('serialize then parse is stable, and pruning is idempotent', () => {
    const ids = NOTES_COMMANDS.map((d) => d.id)
    for (let seed = 1; seed <= 100; seed++) {
      const r = rng(seed)
      const overrides: Record<string, string | null> = {}
      for (const id of ids) {
        const roll = r()
        if (roll < 0.15) overrides[id] = null
        else if (roll < 0.3) overrides[id] = `alt+${pick(r, ['a', 'b', 'c', 'd', 'e', 'f'])}`
      }
      const pruned = pruneOverrides(NOTES_COMMANDS, overrides)
      expect(pruneOverrides(NOTES_COMMANDS, pruned), `seed ${seed}`).toEqual(pruned)
      expect(parseKeymapFile(serializeKeymapFile(pruned)), `seed ${seed}`).toEqual(pruned)
    }
  })
})
