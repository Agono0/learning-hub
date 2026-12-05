import { describe, expect, it } from 'vitest'
import { cheatSheetMarkdown, escapeCell } from '../src/commands/cheatsheet'
import { NOTES_COMMANDS } from '../src/commands/catalog'
import { effectiveKeymap } from '../src/commands/keymap'
import { CATALOGS } from '../src/i18n'

const en = CATALOGS.en as Record<string, string>
const title = (d: { titleKey: string }) => en[d.titleKey]!
const heading = (k: string) => en[k]!

describe('escapeCell', () => {
  it('escapes pipes, backslashes and newlines', () => {
    expect(escapeCell('a|b\\c\nd')).toBe('a\\|b\\\\c d')
  })
})

describe('cheatSheetMarkdown', () => {
  it('lists bound commands grouped, with platform specific keys', () => {
    const km = effectiveKeymap(NOTES_COMMANDS, {})
    const mac = cheatSheetMarkdown(NOTES_COMMANDS, km, title, heading, 'mac', 'Hotkeys')
    expect(mac.startsWith('# Hotkeys\n')).toBe(true)
    expect(mac).toContain('## Navigate')
    expect(mac).toContain('| Open quick switcher | `⌘O` |')
    const other = cheatSheetMarkdown(NOTES_COMMANDS, km, title, heading, 'other', 'Hotkeys')
    expect(other).toContain('| Open quick switcher | `Ctrl+O` |')
    expect(other.endsWith('\n')).toBe(true)
  })
  it('skips unbound commands and empty groups', () => {
    const km = effectiveKeymap(NOTES_COMMANDS, {})
    const sheet = cheatSheetMarkdown(NOTES_COMMANDS, km, title, heading, 'other', 'H')
    expect(sheet).not.toContain('Duplicate note')
    expect(sheet).not.toContain('## Panes')
    const none = cheatSheetMarkdown(NOTES_COMMANDS, new Map(), title, heading, 'other', 'H')
    expect(none).toBe('# H\n')
  })
  it('reflects overrides and unbinds', () => {
    const km = effectiveKeymap(NOTES_COMMANDS, {
      'notes.create': 'alt+m',
      'notes.daily.open': null,
    })
    const sheet = cheatSheetMarkdown(NOTES_COMMANDS, km, title, heading, 'other', 'H')
    expect(sheet).toContain('| New note | `Alt+M` |')
    expect(sheet).not.toContain("Open today's daily note")
  })
})
