import { describe, expect, it } from 'vitest'
import { NOTES_COMMANDS } from '../src/commands/catalog'
import type { CommandDefinition } from '../src/commands/registry'
import {
  COMMAND_MENU_PATHS,
  NAVIGATION_CHORDS,
  SCREEN_READER_CLASH_CHORDS,
  buildHelpOverlay,
  catalogChordProblems,
  checkNavigationChords,
  chordProblemKind,
  chordLayoutDisplay,
  chordWords,
  editorConflicts,
  focusReturnTarget,
  helpChordFor,
  helpMenuEntryVisible,
  helpPrintRows,
  helpPrintText,
  helpScopeOrder,
  inImeComposition,
  isSingleKeyChord,
  layoutKeyLabel,
  menuPathFor,
  missingMenuPaths,
  onScreenKeyboardVisible,
  platformChord,
  platformCoverageGaps,
  platformOverrideNote,
  readerModeClashes,
  resolvePlatform,
  scopeLabelKey,
  shortcutAllowed,
  singleKeyActive,
  toggleHelpOverlay,
  webChordFor,
} from '../src/pages/shortcut-help'

function command(
  id: string,
  hotkey?: string,
  extra: Partial<CommandDefinition> = {},
): CommandDefinition {
  return {
    id,
    titleKey: `command.${id}`,
    group: 'notes',
    ...(hotkey ? { hotkey } : {}),
    ...extra,
  }
}

describe('help overlay scope order', () => {
  it('puts the current scope first, then global', () => {
    expect(helpScopeOrder('note', false)).toEqual(['note', 'global'])
  })

  it('puts a dialog scope before the current scope and global', () => {
    expect(helpScopeOrder('note', true)).toEqual(['dialog', 'note', 'global'])
  })

  it('does not repeat global', () => {
    expect(helpScopeOrder('global', false)).toEqual(['global'])
    expect(helpScopeOrder('global', true)).toEqual(['dialog', 'global'])
  })

  it('maps note scope to the page heading key', () => {
    expect(scopeLabelKey('note')).toBe('shortcut.scope.page')
    expect(scopeLabelKey('dialog')).toBe('shortcut.scope.dialog')
  })
})

describe('help overlay entries', () => {
  const defs = [
    command('notes.global.one', 'mod+o', { context: 'global' }),
    command('notes.note.two', 'mod+k', { context: 'note' }),
    command('notes.global.three', undefined, { context: 'global' }),
  ]

  it('lists the current scope first and keeps registry order inside a scope', () => {
    const overlay = buildHelpOverlay({ definitions: defs, platform: 'other', scope: 'note' })
    expect(overlay.entries.map((e) => e.id)).toEqual([
      'notes.note.two',
      'notes.global.one',
      'notes.global.three',
    ])
    expect(overlay.entries.map((e) => e.scope)).toEqual(['note', 'global', 'global'])
  })

  it('leaves out other scopes entirely', () => {
    const overlay = buildHelpOverlay({ definitions: defs, platform: 'other', scope: 'global' })
    expect(overlay.entries.map((e) => e.id)).toEqual(['notes.global.one', 'notes.global.three'])
  })

  it('shows an unbound action as an empty chip with no active column entry', () => {
    const overlay = buildHelpOverlay({ definitions: defs, platform: 'other', scope: 'global' })
    const unbound = overlay.entries.find((e) => e.id === 'notes.global.three')!
    expect(unbound.bound).toBe(false)
    expect(unbound.display).toBe('')
    expect(unbound.keycaps).toEqual([])
    expect(unbound.active).toBe(false)
  })

  it('formats keycaps for the platform', () => {
    const mac = buildHelpOverlay({ definitions: defs, platform: 'mac', scope: 'note' })
    const other = buildHelpOverlay({ definitions: defs, platform: 'other', scope: 'note' })
    expect(mac.entries[0]!.display).toBe('⌘K')
    expect(other.entries[0]!.display).toBe('Ctrl+K')
    expect(other.entries[0]!.keycaps).toEqual([['Ctrl', 'K']])
  })

  it('replaces the default chord with a rebind', () => {
    const overlay = buildHelpOverlay({
      definitions: defs,
      overrides: { 'notes.note.two': 'mod+shift+p' },
      platform: 'other',
      scope: 'note',
    })
    expect(overlay.entries[0]!.display).toBe('Ctrl+Shift+P')
    expect(overlay.entries[0]!.bound).toBe(true)
  })

  it('treats a null override as unbound', () => {
    const overlay = buildHelpOverlay({
      definitions: defs,
      overrides: { 'notes.note.two': null },
      platform: 'other',
      scope: 'note',
    })
    expect(overlay.entries[0]!.chord).toBeNull()
    expect(overlay.entries[0]!.bound).toBe(false)
  })

  it('treats an invalid override as unbound', () => {
    const overlay = buildHelpOverlay({
      definitions: defs,
      overrides: { 'notes.note.two': 'not a chord' },
      platform: 'other',
      scope: 'note',
    })
    expect(overlay.entries[0]!.bound).toBe(false)
  })

  it('reads the registry on every open, so a new rebind shows next time', () => {
    const first = buildHelpOverlay({ definitions: defs, platform: 'other', scope: 'note' })
    const second = buildHelpOverlay({
      definitions: defs,
      overrides: { 'notes.note.two': 'mod+9' },
      platform: 'other',
      scope: 'note',
    })
    expect(first.entries[0]!.display).toBe('Ctrl+K')
    expect(second.entries[0]!.display).toBe('Ctrl+9')
  })

  it('lists dialog commands first when opened from a dialog', () => {
    const overlay = buildHelpOverlay({
      definitions: defs,
      dialogDefinitions: [command('notes.dialog.close', 'escape')],
      platform: 'other',
      scope: 'note',
      openedFromDialog: true,
    })
    expect(overlay.entries[0]!.id).toBe('notes.dialog.close')
    expect(overlay.entries[0]!.scope).toBe('dialog')
    expect(overlay.entries.filter((e) => e.id === 'notes.dialog.close')).toHaveLength(1)
  })

  it('leaves dialog commands out when not opened from a dialog', () => {
    const overlay = buildHelpOverlay({
      definitions: defs,
      dialogDefinitions: [command('notes.dialog.close', 'escape')],
      platform: 'other',
      scope: 'note',
    })
    expect(overlay.entries.map((e) => e.id)).not.toContain('notes.dialog.close')
  })

  it('skips a definition with no label key and reports it', () => {
    const overlay = buildHelpOverlay({
      definitions: [command('notes.no.label', 'mod+u', { titleKey: '  ' })],
      platform: 'other',
      scope: 'global',
    })
    expect(overlay.entries).toEqual([])
    expect(overlay.skipped).toEqual(['notes.no.label'])
  })

  it('keeps a hidden command that has a chord and drops one with nothing bound', () => {
    const overlay = buildHelpOverlay({
      definitions: [
        command('notes.cursor.down', 'arrowdown', { hidden: true }),
        command('notes.hidden.empty', undefined, { hidden: true }),
      ],
      platform: 'other',
      scope: 'global',
    })
    expect(overlay.entries.map((e) => e.id)).toEqual(['notes.cursor.down'])
    expect(overlay.skipped).toEqual(['notes.hidden.empty'])
  })

  it('ships no catalog entry without a label key', () => {
    const overlay = buildHelpOverlay({
      definitions: NOTES_COMMANDS,
      platform: 'other',
      scope: 'global',
    })
    expect(overlay.skipped).toEqual([])
  })
})

describe('help overlay search', () => {
  const defs = [
    command('notes.graph.open', 'alt+g', { keywords: ['network', 'map'] }),
    command('notes.quick-switcher.open', 'mod+o', { keywords: ['jump'] }),
  ]

  it('matches a label', () => {
    const overlay = buildHelpOverlay({
      definitions: defs,
      platform: 'other',
      scope: 'global',
      query: 'graph',
    })
    expect(overlay.entries.map((e) => e.id)).toEqual(['notes.graph.open'])
  })

  it('matches keywords', () => {
    const overlay = buildHelpOverlay({
      definitions: defs,
      platform: 'other',
      scope: 'global',
      query: 'network',
    })
    expect(overlay.entries.map((e) => e.id)).toEqual(['notes.graph.open'])
  })

  it('matches the chord as typed', () => {
    const overlay = buildHelpOverlay({
      definitions: defs,
      platform: 'other',
      scope: 'global',
      query: 'alt+g',
    })
    expect(overlay.entries.map((e) => e.id)).toEqual(['notes.graph.open'])
  })

  it('matches the chord as displayed on the other platform', () => {
    const overlay = buildHelpOverlay({
      definitions: defs,
      platform: 'mac',
      scope: 'global',
      query: 'ctrl+o',
    })
    expect(overlay.entries.map((e) => e.id)).toEqual(['notes.quick-switcher.open'])
  })

  it('names the typed text when nothing matches', () => {
    const overlay = buildHelpOverlay({
      definitions: defs,
      platform: 'other',
      scope: 'global',
      query: 'zzz',
    })
    expect(overlay.entries).toEqual([])
    expect(overlay.noMatch).toEqual({ key: 'shortcut.help.no-match', query: 'zzz' })
  })

  it('has no no match line for an empty query', () => {
    const overlay = buildHelpOverlay({ definitions: defs, platform: 'other', scope: 'global' })
    expect(overlay.noMatch).toBeNull()
  })

  it('uses a supplied translator for the label', () => {
    const overlay = buildHelpOverlay({
      definitions: defs,
      platform: 'other',
      scope: 'global',
      query: 'شبكة',
      translate: (key) => (key === 'command.notes.graph.open' ? 'شبكة' : key),
    })
    expect(overlay.entries.map((e) => e.id)).toEqual(['notes.graph.open'])
  })
})

describe('help print list', () => {
  const overlay = buildHelpOverlay({
    definitions: [command('notes.a', 'mod+o'), command('notes.b', undefined)],
    platform: 'other',
    scope: 'global',
  })

  it('makes two columns and an empty chord cell for unbound actions', () => {
    expect(helpPrintRows(overlay)).toEqual([
      { label: 'notes a', chord: 'Ctrl+O' },
      { label: 'notes b', chord: '' },
    ])
  })

  it('prints one tab separated row per action and nothing else', () => {
    const text = helpPrintText(overlay)
    expect(text.split('\n')).toEqual(['notes a\tCtrl+O', 'notes b\t'])
    expect(text).not.toContain('Search')
    expect(text).not.toContain('Close')
  })
})

describe('help overlay open state', () => {
  it('closes when the shortcut is pressed again', () => {
    expect(toggleHelpOverlay(false)).toBe('open')
    expect(toggleHelpOverlay(true)).toBe('close')
  })

  it('hides the menu entry without a hardware keyboard', () => {
    expect(helpMenuEntryVisible(false)).toBe(false)
    expect(helpMenuEntryVisible(true)).toBe(true)
  })

  it('hides the on screen keyboard once a hardware key is pressed', () => {
    expect(onScreenKeyboardVisible({ hasHardwareKeyboard: false, hardwareKeySeen: false })).toBe(
      true,
    )
    expect(onScreenKeyboardVisible({ hasHardwareKeyboard: false, hardwareKeySeen: true })).toBe(
      false,
    )
    expect(onScreenKeyboardVisible({ hasHardwareKeyboard: true, hardwareKeySeen: false })).toBe(
      false,
    )
  })

  it('returns focus to the opener, or the page title when the opener is gone', () => {
    expect(focusReturnTarget({ id: 'editor', stillThere: true }, 'page-title')).toBe('editor')
    expect(focusReturnTarget({ id: 'editor', stillThere: false }, 'page-title')).toBe('page-title')
    expect(focusReturnTarget(null, 'page-title')).toBe('page-title')
  })
})

describe('navigation chords', () => {
  it('has no single key, reserved, browser or function row problem', () => {
    expect(checkNavigationChords(NAVIGATION_CHORDS, 'other')).toEqual([])
    expect(checkNavigationChords(NAVIGATION_CHORDS, 'mac')).toEqual([])
  })

  it('flags a single printable key', () => {
    const problems = checkNavigationChords([{ id: 'notes.x', defaults: { shared: 'j' } }], 'other')
    expect(problems).toEqual([{ id: 'notes.x', chord: 'j', kind: 'single-key' }])
  })

  it('flags a function row default', () => {
    const problems = checkNavigationChords([{ id: 'notes.x', defaults: { shared: 'f2' } }], 'other')
    expect(problems).toEqual([{ id: 'notes.x', chord: 'f2', kind: 'function-key' }])
  })

  it('flags a chord the browser owns', () => {
    const problems = checkNavigationChords(
      [{ id: 'notes.x', defaults: { shared: 'ctrl+w' } }],
      'other',
    )
    expect(problems).toEqual([{ id: 'notes.x', chord: 'ctrl+w', kind: 'reserved' }])
  })

  it('flags browser history chords only in a web build', () => {
    expect(checkNavigationChords(NAVIGATION_CHORDS, 'other', { web: true })).toEqual([
      { id: 'notes.back', chord: 'alt+arrowleft', kind: 'browser-history' },
      { id: 'notes.forward', chord: 'alt+arrowright', kind: 'browser-history' },
    ])
  })

  it('uses the listed alternative in a web build', () => {
    const back = NAVIGATION_CHORDS.find((entry) => entry.id === 'notes.back')!
    expect(webChordFor(back, 'other')).toBe('mod+alt+arrowleft')
    const quick = NAVIGATION_CHORDS.find((entry) => entry.id === 'notes.quick-switcher.open')!
    expect(webChordFor(quick, 'other')).toBe('mod+o')
  })

  it('is a single printable key only without command modifiers', () => {
    expect(isSingleKeyChord('j')).toBe(true)
    expect(isSingleKeyChord('shift+j')).toBe(true)
    expect(isSingleKeyChord('mod+j')).toBe(false)
    expect(isSingleKeyChord('alt+arrowleft')).toBe(false)
    expect(isSingleKeyChord('g g')).toBe(false)
  })

  it('lists editor conflicts with a reason', () => {
    const conflicts = editorConflicts()
    expect(conflicts.map((c) => c.id)).toEqual(['notes.back', 'notes.forward'])
    expect(conflicts[0]!.reason).toContain('word')
  })
})

describe('catalog default chords', () => {
  it('accepts a legal default', () => {
    expect(chordProblemKind('mod+shift+f', 'other')).toBeNull()
    expect(chordProblemKind('alt+arrowleft', 'other')).toBeNull()
  })

  it('names the first rule a chord breaks', () => {
    expect(chordProblemKind('j', 'other')).toBe('single-key')
    expect(chordProblemKind('f7', 'other')).toBe('function-key')
    expect(chordProblemKind('ctrl+t', 'other')).toBe('reserved')
    expect(chordProblemKind('alt+arrowright', 'other', { web: true })).toBe('browser-history')
  })

  it('reports the one function row default the shipped catalog still has', () => {
    // PGS-1154 rule 4 says a function row chord is never a default. The shipped
    // catalog predates that rule; this is the signal to change it when the
    // catalog is next touched, not a rule the check should hide.
    expect(catalogChordProblems(NOTES_COMMANDS, 'other')).toEqual([
      { id: 'notes.rename', chord: 'f2', kind: 'function-key' },
    ])
  })

  it('reports nothing for a clean catalog', () => {
    expect(catalogChordProblems([command('notes.ok', 'mod+shift+k')], 'other')).toEqual([])
  })
})

describe('platform defaults and coverage', () => {
  it('prefers a platform default over the shared one', () => {
    expect(platformChord({ shared: 'mod+o', mac: 'meta+shift+o' }, 'mac')).toBe('meta+shift+o')
    expect(platformChord({ shared: 'mod+o', mac: 'meta+shift+o' }, 'other')).toBe('mod+o')
  })

  it('reports each missing id and platform pair', () => {
    const gaps = platformCoverageGaps([
      { id: 'notes.a', defaults: { shared: 'mod+o' } },
      { id: 'notes.b', defaults: { mac: 'meta+k' } },
      { id: 'notes.c', defaults: {} },
    ])
    expect(gaps).toEqual([
      { id: 'notes.b', platform: 'other' },
      { id: 'notes.c', platform: 'mac' },
      { id: 'notes.c', platform: 'other' },
    ])
  })

  it('covers every navigation chord on both platforms', () => {
    expect(platformCoverageGaps(NAVIGATION_CHORDS)).toEqual([])
  })

  it('uses the override, and notes it only when it differs from detection', () => {
    expect(resolvePlatform({ detected: 'other', override: null })).toBe('other')
    expect(resolvePlatform({ detected: 'other', override: 'mac' })).toBe('mac')
    expect(platformOverrideNote({ detected: 'other', override: null })).toBeNull()
    expect(platformOverrideNote({ detected: 'other', override: 'other' })).toBeNull()
    expect(platformOverrideNote({ detected: 'other', override: 'mac' })).toEqual({
      key: 'shortcut.platform.override-note',
      params: { platform: 'mac' },
    })
  })
})

describe('layout key labels', () => {
  it('keeps US labels', () => {
    expect(layoutKeyLabel('/', 'us')).toBe('/')
    expect(layoutKeyLabel(',', 'us')).toBe(',')
  })

  it('uses the printed character at the same position on other layouts', () => {
    expect(layoutKeyLabel('/', 'de')).toBe('-')
    expect(layoutKeyLabel('/', 'fr')).toBe(':')
    expect(layoutKeyLabel('[', 'ar')).toBe('ج')
    expect(layoutKeyLabel('y', 'de')).toBe('Z')
  })

  it('shows the chord with the layout label', () => {
    expect(chordLayoutDisplay('mod+/', 'de', 'other')).toBe('Ctrl+-')
    expect(chordLayoutDisplay('mod+/', 'us', 'other')).toBe('Ctrl+/')
    expect(chordLayoutDisplay('mod+k', 'de', 'mac')).toBe('⌘K')
  })
})

describe('single key setting', () => {
  it('is inactive when turned off', () => {
    expect(
      singleKeyActive('off', { inTextField: false, blockSelection: true, listFocused: true }),
    ).toBe(false)
  })

  it('is inactive inside a text field', () => {
    expect(
      singleKeyActive('on', { inTextField: true, blockSelection: true, listFocused: true }),
    ).toBe(false)
  })

  it('needs a block selection or list focus', () => {
    expect(
      singleKeyActive('on', { inTextField: false, blockSelection: false, listFocused: false }),
    ).toBe(false)
    expect(
      singleKeyActive('on', { inTextField: false, blockSelection: true, listFocused: false }),
    ).toBe(true)
    expect(
      singleKeyActive('on', { inTextField: false, blockSelection: false, listFocused: true }),
    ).toBe(true)
    expect(
      singleKeyActive('remap', { inTextField: false, blockSelection: false, listFocused: true }),
    ).toBe(true)
  })

  it('keeps a single key row listed but out of the active column when off', () => {
    const overlay = buildHelpOverlay({
      definitions: [command('notes.block.down', 'j'), command('notes.block.up', 'k')],
      platform: 'other',
      scope: 'global',
      singleKeyShortcuts: 'off',
    })
    expect(overlay.entries).toHaveLength(2)
    expect(overlay.entries.every((entry) => !entry.active)).toBe(true)
    expect(overlay.entries.every((entry) => entry.disabledReason === 'single-key-off')).toBe(true)
  })

  it('keeps a single key row active when the setting is on', () => {
    const overlay = buildHelpOverlay({
      definitions: [command('notes.block.down', 'j')],
      platform: 'other',
      scope: 'global',
    })
    expect(overlay.entries[0]!.active).toBe(true)
    expect(overlay.entries[0]!.disabled).toBe(false)
  })
})

describe('screen reader mode', () => {
  it('disables the chords readers use', () => {
    expect(readerModeClashes('ctrl+alt+arrowup', 'other')).toBe(true)
    expect(readerModeClashes('mod+alt+h', 'mac')).toBe(true)
    expect(readerModeClashes('mod+k', 'other')).toBe(false)
    expect(readerModeClashes('ctrl+alt+arrowup ctrl+alt+arrowup', 'other')).toBe(false)
  })

  it('keeps the clashing list non empty and canonical', () => {
    expect(SCREEN_READER_CLASH_CHORDS.length).toBeGreaterThan(0)
    for (const chord of SCREEN_READER_CLASH_CHORDS) {
      expect(chord).toBe(chord.toLowerCase())
    }
  })

  it('shows a disabled note and no active column entry', () => {
    const overlay = buildHelpOverlay({
      definitions: [command('notes.reader.clash', 'ctrl+alt+n')],
      platform: 'other',
      scope: 'global',
      screenReaderMode: true,
    })
    const entry = overlay.entries[0]!
    expect(entry.disabled).toBe(true)
    expect(entry.disabledReason).toBe('reader-clash')
    expect(entry.active).toBe(false)
    expect(entry.display).toBe('Ctrl+Alt+N')
  })

  it('leaves the same chord active with the mode off', () => {
    const overlay = buildHelpOverlay({
      definitions: [command('notes.reader.clash', 'ctrl+alt+n')],
      platform: 'other',
      scope: 'global',
    })
    expect(overlay.entries[0]!.disabled).toBe(false)
    expect(overlay.entries[0]!.active).toBe(true)
  })
})

describe('menu paths', () => {
  it('gives every catalog shortcut a menu path', () => {
    expect(missingMenuPaths(NOTES_COMMANDS)).toEqual([])
  })

  it('reports a shortcut with no menu path', () => {
    expect(missingMenuPaths([command('notes.nope', 'mod+9')])).toEqual(['notes.nope'])
  })

  it('only requires paths for shortcuts by default', () => {
    expect(missingMenuPaths([command('notes.nope')])).toEqual([])
    expect(missingMenuPaths([command('notes.nope')], { requireFor: 'all' })).toEqual(['notes.nope'])
  })

  it('returns the path for a known command', () => {
    expect(menuPathFor('notes.hotkeys.open')).toBe('Help > Keyboard shortcuts')
    expect(menuPathFor('notes.nope')).toBeNull()
    expect(Object.keys(COMMAND_MENU_PATHS).length).toBeGreaterThanOrEqual(15)
  })
})

describe('IME and event handling', () => {
  it('blocks shortcuts during composition', () => {
    expect(inImeComposition({ isComposing: true })).toBe(true)
    expect(inImeComposition({ keyCode: 229 })).toBe(true)
    expect(inImeComposition({})).toBe(false)
    expect(shortcutAllowed({ key: 'k', isComposing: true }, { inTextField: false })).toBe(false)
    expect(shortcutAllowed({ key: 'k' }, { inTextField: true })).toBe(false)
    expect(shortcutAllowed({ key: 'k', metaKey: true }, { inTextField: false })).toBe(true)
  })
})

describe('spoken chord words', () => {
  it('reads the platform modifier', () => {
    expect(chordWords('mod+k', 'other')).toBe('Control plus K')
    expect(chordWords('mod+k', 'mac')).toBe('Command plus K')
  })

  it('reads a multi modifier chord in order', () => {
    expect(chordWords('mod+shift+k', 'other')).toBe('Control plus Shift plus K')
  })

  it('reads Arabic words and keeps the printed key letter', () => {
    expect(chordWords('mod+k', 'other', 'ar')).toBe('كنترول زائد K')
  })

  it('joins chord steps', () => {
    expect(chordWords('mod+k mod+o', 'other')).toBe('Control plus K, then Control plus O')
  })

  it('falls back to the raw chord when it cannot parse', () => {
    expect(chordWords('not a chord', 'other')).toBe('not a chord')
  })
})

describe('helpChordFor', () => {
  it('normalizes the default and the override', () => {
    expect(helpChordFor(command('notes.a', 'Mod+O'), {})).toBe('mod+o')
    expect(helpChordFor(command('notes.a', 'mod+o'), { 'notes.a': 'ctrl+shift+o' })).toBe(
      'ctrl+shift+o',
    )
    expect(helpChordFor(command('notes.a'), {})).toBeNull()
  })
})
