import { describe, expect, it } from 'vitest'
import {
  APP_SHORTCUTS,
  findConflicts,
  formatCombo,
  globalCaptureShortcut,
  globalHotkeyState,
  shortcutRows,
  type AppShortcut,
} from '../src/platform-shortcuts'

describe('the shared shortcut table (PLAT-049, PLAT-170)', () => {
  it('uses Command on macOS and Control everywhere else (rule 1)', () => {
    const palette = APP_SHORTCUTS.find((s) => s.action === 'command-palette')!
    expect(formatCombo(palette, 'macos')).toBe('Cmd+K')
    expect(formatCombo(palette, 'windows')).toBe('Ctrl+K')
    expect(formatCombo(palette, 'linux')).toBe('Ctrl+K')
    expect(formatCombo(palette, 'web')).toBe('Ctrl+K')
  })

  it('keeps key names in English and orders modifiers first', () => {
    expect(formatCombo(globalCaptureShortcut(), 'windows')).toBe('Ctrl+Shift+L')
    expect(formatCombo(globalCaptureShortcut(), 'macos')).toBe('Cmd+Shift+L')
  })

  it('gives every row a non-keyboard path (rule 4)', () => {
    for (const shortcut of APP_SHORTCUTS) {
      expect(shortcut.hasNonKeyboardPath, shortcut.action).toBe(true)
      expect(shortcut.labelKey.startsWith('platform.shortcuts.action.'), shortcut.action).toBe(true)
    }
  })

  it('keeps editing shortcuts firing in a text field and app shortcuts out of it', () => {
    const editing = APP_SHORTCUTS.filter((s) => s.editing).map((s) => s.action)
    expect(editing).toContain('undo')
    expect(editing).toContain('bold')
    expect(editing).not.toContain('command-palette')
    expect(editing).not.toContain('quick-capture')
  })

  it('reports no conflicts in the shipped table, and names them when two rows collide', () => {
    expect(findConflicts(APP_SHORTCUTS, 'windows')).toEqual([])
    const clash: AppShortcut[] = [
      { ...APP_SHORTCUTS[0]!, action: 'first' },
      { ...APP_SHORTCUTS[0]!, action: 'second' },
    ]
    expect(findConflicts(clash, 'macos')).toEqual([
      { combo: 'Cmd+K', actions: ['first', 'second'] },
    ])
  })

  it('marks rows the OS or accessibility owns as locked', () => {
    const reserved: AppShortcut[] = [
      { ...APP_SHORTCUTS[0]!, action: 'reserved', osReserved: true },
      { ...APP_SHORTCUTS[1]!, action: 'assistive', accessibilityOwned: true },
      { ...APP_SHORTCUTS[2]!, action: 'free' },
    ]
    const rows = shortcutRows('windows', reserved)
    expect(rows.map((row) => [row.action, row.locked])).toEqual([
      ['reserved', true],
      ['assistive', true],
      ['free', false],
    ])
  })

  it('keeps the global hotkey off until asked, and honest about why it is blocked', () => {
    expect(
      globalHotkeyState({ enabled: false, fullscreenExclusive: false, osOwnsCombo: false }),
    ).toBe('off')
    expect(
      globalHotkeyState({ enabled: true, fullscreenExclusive: false, osOwnsCombo: true }),
    ).toBe('os-conflict')
    expect(
      globalHotkeyState({ enabled: true, fullscreenExclusive: true, osOwnsCombo: false }),
    ).toBe('blocked-fullscreen')
    expect(
      globalHotkeyState({ enabled: true, fullscreenExclusive: false, osOwnsCombo: false }),
    ).toBe('active')
  })

  it('renders one row per shortcut with the platform combo', () => {
    const rows = shortcutRows('macos')
    expect(rows).toHaveLength(APP_SHORTCUTS.length)
    expect(rows.find((row) => row.action === 'undo')!.combo).toBe('Cmd+Z')
    expect(rows.find((row) => row.action === 'quick-capture')!.global).toBe(true)
  })
})
