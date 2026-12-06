import { describe, expect, it } from 'vitest'
import { NOTES_COMMANDS } from '@learning-hub/core/commands/catalog'
import { CATALOGS } from '@learning-hub/core/i18n/catalogs/registry'
import { type CommandDefinition } from '@learning-hub/core/commands/registry'
import { buildCommandGroups, parsePaletteQuery } from '../src/lib/palette-commands'

const en = CATALOGS.en as Record<string, string>
const title = (d: CommandDefinition) => en[d.titleKey] ?? d.id
const km = new Map([
  ['notes.quick-switcher.open', 'mod+o'],
  ['notes.daily.open', 'alt+d'],
])
const few = NOTES_COMMANDS.filter(
  (d) => d.id.startsWith('notes.daily') || d.id.includes('switcher') || d.id === 'notes.create',
)

describe('parsePaletteQuery', () => {
  it('detects the commands-only prefix', () => {
    expect(parsePaletteQuery('> daily')).toEqual({ commandsOnly: true, query: 'daily' })
    expect(parsePaletteQuery('  >')).toEqual({ commandsOnly: true, query: '' })
    expect(parsePaletteQuery(' hello ')).toEqual({ commandsOnly: false, query: 'hello' })
  })
})

describe('buildCommandGroups', () => {
  it('lists everything grouped in display order for an empty query', () => {
    const g = buildCommandGroups(few, km, '', title, 'other')
    expect(g.map((x) => x.group)).toEqual(['navigate', 'notes', 'daily'])
    expect(g[0]!.rows[0]).toMatchObject({ title: 'Open quick switcher', hotkey: 'Ctrl+O' })
  })
  it('formats hotkeys per platform', () => {
    const g = buildCommandGroups(few, km, '', title, 'mac')
    expect(g[0]!.rows[0]!.hotkey).toBe('⌘O')
  })
  it('filters by title and sorts groups by best score', () => {
    const g = buildCommandGroups(few, km, 'daily', title, 'other')
    expect(g[0]!.group).toBe('daily')
    expect(g[0]!.rows[0]!.indices.length).toBeGreaterThan(0)
  })
  it('finds commands by keyword', () => {
    const g = buildCommandGroups(few, km, 'journal', title, 'other')
    expect(g.flatMap((x) => x.rows.map((r) => r.def.id))).toContain('notes.daily.open')
  })
  it('hides hidden commands unless searched', () => {
    const hidden: CommandDefinition = { id: 'x.hid', titleKey: 'x', group: 'tools', hidden: true }
    expect(buildCommandGroups([hidden], km, '', () => 'Secret', 'other')).toEqual([])
    expect(buildCommandGroups([hidden], km, 'secret', () => 'Secret', 'other')).toHaveLength(1)
  })
  it('returns nothing when nothing matches', () => {
    expect(buildCommandGroups(few, km, 'zzzzqq', title, 'other')).toEqual([])
  })
})
