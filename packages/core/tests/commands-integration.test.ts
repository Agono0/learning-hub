/**
 * End to end through the core pieces: catalog -> keymap -> chord matcher ->
 * registry -> palette ordering, without any UI.
 */
import { describe, expect, it, vi } from 'vitest'
import { NOTES_COMMANDS, COMMAND_GROUP_ORDER } from '../src/commands/catalog'
import { CommandRegistry } from '../src/commands/registry'
import { ChordMatcher, effectiveKeymap, checkBinding, pruneOverrides } from '../src/commands/keymap'
import { parseHotkey, type KeyEventLike } from '../src/commands/hotkeys'
import { HOTKEY_PRESETS } from '../src/commands/presets'

/** Build the key events a person would press for a canonical hotkey on `platform`. */
function eventsFor(hotkey: string, platform: 'mac' | 'other'): KeyEventLike[] {
  return parseHotkey(hotkey)!.map((s) => {
    const meta = s.meta || (s.mod && platform === 'mac')
    const ctrl = s.ctrl || (s.mod && platform === 'other')
    const key =
      s.key === 'space'
        ? ' '
        : s.key.length > 1 && !/^f\d+$/.test(s.key)
          ? toEventKey(s.key)
          : s.key
    return { key, metaKey: meta, ctrlKey: ctrl, altKey: s.alt, shiftKey: s.shift }
  })
}
function toEventKey(name: string): string {
  const map: Record<string, string> = {
    arrowleft: 'ArrowLeft',
    arrowright: 'ArrowRight',
    arrowup: 'ArrowUp',
    arrowdown: 'ArrowDown',
    enter: 'Enter',
    escape: 'Escape',
    tab: 'Tab',
  }
  return map[name] ?? name
}

describe('every default hotkey resolves to its command', () => {
  for (const platform of ['mac', 'other'] as const) {
    it(`on ${platform}`, () => {
      const km = effectiveKeymap(NOTES_COMMANDS, {})
      const matcher = new ChordMatcher(platform, () => 0)
      matcher.setBindings(km)
      let checked = 0
      for (const [id, hotkey] of km) {
        const events = eventsFor(hotkey, platform)
        let last = matcher.feed(events[0]!)
        for (const e of events.slice(1)) last = matcher.feed(e)
        expect(last, `${id} (${hotkey})`).toEqual({ kind: 'match', id })
        checked++
      }
      expect(checked).toBeGreaterThanOrEqual(12)
    })
  }
})

describe('registry plus keymap behave together', () => {
  it('only runs commands that have a handler', async () => {
    const reg = new CommandRegistry(NOTES_COMMANDS)
    const run = vi.fn()
    reg.register('notes.daily.open', run)
    const km = effectiveKeymap(NOTES_COMMANDS, {})
    const matcher = new ChordMatcher('other', () => 0)
    matcher.setBindings(km)
    const press = (hotkey: string) => {
      const r = matcher.feed(eventsFor(hotkey, 'other')[0]!, (id) => reg.isAvailable(id))
      return r
    }
    expect(press('alt+n')).toEqual({ kind: 'none' }) // notes.create has no handler yet
    const hit = press('alt+d')
    expect(hit).toEqual({ kind: 'match', id: 'notes.daily.open' })
    if (hit.kind === 'match') await reg.run(hit.id, { source: 'hotkey' })
    expect(run).toHaveBeenCalledOnce()
  })

  it('a remapped key replaces the default, and the old key goes quiet', () => {
    const o = pruneOverrides(NOTES_COMMANDS, { 'notes.daily.open': 'alt+j' })
    const matcher = new ChordMatcher('other', () => 0)
    matcher.setBindings(effectiveKeymap(NOTES_COMMANDS, o))
    expect(matcher.feed(eventsFor('alt+d', 'other')[0]!)).toEqual({ kind: 'none' })
    expect(matcher.feed(eventsFor('alt+j', 'other')[0]!)).toEqual({
      kind: 'match',
      id: 'notes.daily.open',
    })
  })

  it('rebinding onto a taken key reports the clash before saving', () => {
    const km = effectiveKeymap(NOTES_COMMANDS, {})
    const r = checkBinding(NOTES_COMMANDS, km, 'notes.create', 'alt+d')
    expect(r).toEqual({ ok: true, hotkey: 'alt+d', clashes: ['notes.daily.open'] })
  })
})

describe('presets stay valid as the catalog grows', () => {
  it('no preset leaves two commands on one key in overlapping contexts', () => {
    for (const p of HOTKEY_PRESETS) {
      const km = effectiveKeymap(NOTES_COMMANDS, p.build(NOTES_COMMANDS))
      const seen = new Map<string, string[]>()
      for (const [id, k] of km) seen.set(k, [...(seen.get(k) ?? []), id])
      for (const [k, ids] of seen) {
        if (ids.length < 2) continue
        const ctx = new Set(
          ids.map((i) => NOTES_COMMANDS.find((d) => d.id === i)!.context ?? 'global'),
        )
        expect(ctx.size, `${p.id}: ${k} -> ${ids.join(', ')}`).toBe(ids.length)
        expect(ctx.has('global'), `${p.id}: ${k}`).toBe(false)
      }
    }
  })
  it('every command group in the catalog is displayed', () => {
    const used = new Set(NOTES_COMMANDS.map((d) => d.group))
    for (const g of used) expect(COMMAND_GROUP_ORDER).toContain(g)
  })
})
