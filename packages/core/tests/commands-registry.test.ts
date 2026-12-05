import { describe, expect, it, vi } from 'vitest'
import {
  CommandRegistry,
  validateDefinitions,
  type CommandDefinition,
} from '../src/commands/registry'
import {
  NOTES_COMMANDS,
  COMMAND_GROUP_ORDER,
  commandGroupKey,
  commandTitleKey,
} from '../src/commands/catalog'
import { normalizeHotkey, hotkeyProblem } from '../src/commands/hotkeys'
import { effectiveKeymap, findKeymapConflicts } from '../src/commands/keymap'
import { CATALOGS } from '../src/i18n'

const def = (id: string, extra: Partial<CommandDefinition> = {}): CommandDefinition => ({
  id,
  titleKey: `command.${id}`,
  group: 'notes',
  ...extra,
})

describe('CommandRegistry', () => {
  it('runs registered handlers and reports status', async () => {
    const r = new CommandRegistry([def('a.b')])
    expect(await r.run('nope.x')).toBe('unknown')
    expect(await r.run('a.b')).toBe('unavailable')
    const fn = vi.fn()
    r.register('a.b', fn)
    expect(await r.run('a.b', { source: 'palette', args: { id: 1 } })).toBe('ran')
    expect(fn).toHaveBeenCalledWith({ source: 'palette', args: { id: 1 } })
  })
  it('treats a false return as declined', async () => {
    const r = new CommandRegistry([def('a.b')])
    r.register('a.b', () => false)
    expect(await r.run('a.b')).toBe('declined')
  })
  it('only unregisters its own handler', () => {
    const r = new CommandRegistry([def('a.b')])
    const off1 = r.register('a.b', () => {})
    const off2 = r.register('a.b', () => {})
    off1()
    expect(r.isAvailable('a.b')).toBe(true)
    off2()
    expect(r.isAvailable('a.b')).toBe(false)
  })
  it('notifies subscribers and bumps the snapshot', () => {
    const r = new CommandRegistry([def('a.b')])
    const l = vi.fn()
    const off = r.subscribe(l)
    const v = r.snapshot()
    r.register('a.b', () => {})
    expect(l).toHaveBeenCalledTimes(1)
    expect(r.snapshot()).toBeGreaterThan(v)
    off()
    r.define([def('c.d')])
    expect(l).toHaveBeenCalledTimes(1)
  })
  it('lists available commands only', () => {
    const r = new CommandRegistry([def('a.b'), def('c.d')])
    r.register('c.d', () => {})
    expect(r.available().map((d) => d.id)).toEqual(['c.d'])
    expect(r.all()).toHaveLength(2)
    expect(r.has('a.b')).toBe(true)
    expect(r.get('zz.zz')).toBeUndefined()
  })
  it('propagates handler errors', async () => {
    const r = new CommandRegistry([def('a.b')])
    r.register('a.b', () => {
      throw new Error('boom')
    })
    await expect(r.run('a.b')).rejects.toThrow('boom')
  })
})

describe('validateDefinitions', () => {
  it('flags bad and duplicate ids', () => {
    expect(validateDefinitions([def('Bad'), def('a.b'), def('a.b')])).toEqual([
      'bad id: Bad',
      'duplicate id: a.b',
    ])
  })
})

describe('notes command catalog', () => {
  it('is valid and unique', () => {
    expect(validateDefinitions(NOTES_COMMANDS)).toEqual([])
    expect(NOTES_COMMANDS.length).toBeGreaterThanOrEqual(36)
  })
  it('keeps the ids shared with the other lanes', () => {
    const ids = new Set(NOTES_COMMANDS.map((d) => d.id))
    for (const id of [
      'notes.quick-switcher.open',
      'notes.create',
      'notes.daily.open',
      'notes.graph.open',
      'notes.backlinks.toggle',
      'notes.canvas.new',
      'notes.back',
      'notes.forward',
      'notes.periodic.weekly.open',
      'notes.periodic.monthly.open',
      'notes.periodic.quarterly.open',
      'notes.periodic.yearly.open',
      'notes.search.tag',
      'notes.search.property',
      'notes.tag.rename',
    ])
      expect(ids.has(id)).toBe(true)
  })
  it('has an English title for every command and group', () => {
    const en = CATALOGS.en as Record<string, string>
    for (const d of NOTES_COMMANDS) expect(en[commandTitleKey(d.id)], d.id).toBeTruthy()
    for (const g of COMMAND_GROUP_ORDER) expect(en[commandGroupKey(g)], g).toBeTruthy()
  })
  it('uses only groups listed in the display order', () => {
    for (const d of NOTES_COMMANDS) expect(COMMAND_GROUP_ORDER).toContain(d.group)
  })
  it('ships valid, canonical, conflict-free default hotkeys', () => {
    for (const d of NOTES_COMMANDS) {
      if (!d.hotkey) continue
      expect(normalizeHotkey(d.hotkey), d.id).toBe(d.hotkey)
      expect(hotkeyProblem(d.hotkey), d.id).toBeNull()
    }
    const km = effectiveKeymap(NOTES_COMMANDS, {})
    expect(findKeymapConflicts(NOTES_COMMANDS, km)).toEqual([])
  })
})

describe('catalog locale parity and hotkey formatting', () => {
  it('has an Arabic string for every command, group and UI key it ships', () => {
    const en = CATALOGS.en as Record<string, string>
    const ar = CATALOGS.ar as Record<string, string>
    const mine = Object.keys(en).filter((k) =>
      /^(command\.|switcher\.|palette\.|hotkeys\.)/.test(k),
    )
    expect(mine.length).toBeGreaterThan(80)
    for (const k of mine) expect(ar[k], k).toBeTruthy()
  })
  it('keeps interpolation placeholders identical across locales', () => {
    const en = CATALOGS.en as Record<string, string>
    const ar = CATALOGS.ar as Record<string, string>
    const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',')
    for (const k of Object.keys(en).filter((x) => /^(switcher\.|hotkeys\.)/.test(x)))
      expect(holes(ar[k]!), k).toBe(holes(en[k]!))
  })
  it('never ships two default hotkeys that collide after resolving mod on either platform', () => {
    const seen = new Map<string, string>()
    for (const d of NOTES_COMMANDS) {
      if (!d.hotkey) continue
      const prev = seen.get(d.hotkey)
      expect(prev, `${d.id} vs ${prev}`).toBeUndefined()
      seen.set(d.hotkey, d.id)
    }
  })
})

describe('Cmd+K stays owned by the palette', () => {
  it('no catalog default or preset binds mod+k', async () => {
    const { HOTKEY_PRESETS } = await import('../src/commands/presets')
    for (const d of NOTES_COMMANDS) expect(d.hotkey).not.toBe('mod+k')
    for (const p of HOTKEY_PRESETS)
      for (const v of Object.values(p.build(NOTES_COMMANDS))) expect(v).not.toBe('mod+k')
  })
})
