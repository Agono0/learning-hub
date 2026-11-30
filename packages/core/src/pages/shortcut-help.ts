/**
 * Shortcut help, platform defaults and shortcut accessibility (spec PGS-302 to
 * PGS-305, detail PGS-1150 to PGS-1157).
 *
 * The command registry and hotkey grammar in `../commands` are the shipped
 * base: definitions carry a default chord, `keymap` applies user overrides and
 * `formatHotkey` renders keycaps. This module adds the parts the spec asks for
 * on top of that base: the help overlay model, the navigation and panel chord
 * rules, platform coverage, layout key labels, the single key and screen reader
 * settings, menu paths and spoken chord words. Pure functions, no DOM, no i18n
 * lookups of its own: every message is returned as a key plus params so the
 * caller translates it.
 */
import {
  formatHotkey,
  formatHotkeyParts,
  hotkeyProblem,
  normalizeHotkey,
  parseHotkey,
  resolveMod,
  stepToString,
  type HotkeyPlatform,
  type HotkeyStep,
} from '../commands/hotkeys'
import type { KeymapOverrides } from '../commands/keymap'
import type { CommandContext, CommandDefinition } from '../commands/registry'

/** Where a shortcut is listed in the help overlay. */
export type HelpScope = 'dialog' | CommandContext

/** i18n key for a scope heading in the help overlay. */
export function scopeLabelKey(scope: HelpScope): string {
  return `shortcut.scope.${scope === 'note' ? 'page' : scope}`
}

/** Order of scope sections for one opening of the overlay (PGS-1150 rule 2 and 7). */
export function helpScopeOrder(scope: CommandContext, openedFromDialog: boolean): HelpScope[] {
  const order: HelpScope[] = []
  if (openedFromDialog) order.push('dialog')
  order.push(scope)
  if (!order.includes('global')) order.push('global')
  return order
}

/** True for a chord that is one printable key, with shift at most (PGS-1152 rule 8). */
export function isSingleKeyChord(chord: string): boolean {
  const steps = parseHotkey(chord)
  if (!steps || steps.length !== 1) return false
  const step = steps[0]!
  if (step.mod || step.meta || step.ctrl || step.alt) return false
  return /^[a-z0-9]$/.test(step.key) || step.key.length === 1
}

/* ------------------------------------------------------------------ *
 * Help overlay
 * ------------------------------------------------------------------ */

/** Why a listed shortcut cannot fire right now. */
export type HelpDisabledReason = 'reader-clash' | 'single-key-off'

export interface HelpEntry {
  id: string
  titleKey: string
  scope: HelpScope
  /** Chord in canonical grammar, or null when the action is unbound. */
  chord: string | null
  /** One array of keycaps per chord step, formatted for the platform. */
  keycaps: string[][]
  /** Single string form, for search and print. Empty when unbound. */
  display: string
  /** False when nothing is bound: the row shows an empty chip and a Bind action. */
  bound: boolean
  disabled: boolean
  disabledReason: HelpDisabledReason | null
  /** False keeps the row out of the active column while it stays listed. */
  active: boolean
  menuPath: string | null
  keywords: readonly string[]
}

export interface HelpOverlayInput {
  definitions: readonly CommandDefinition[]
  /** Commands that exist only while a dialog is open, listed as the dialog scope. */
  dialogDefinitions?: readonly CommandDefinition[]
  overrides?: KeymapOverrides
  platform: HotkeyPlatform
  scope: CommandContext
  openedFromDialog?: boolean
  query?: string
  singleKeyShortcuts?: SingleKeySetting
  screenReaderMode?: boolean
  /** Label lookup used for search and print; defaults to the last id segment. */
  translate?: (key: string) => string
}

export interface HelpOverlay {
  scopeOrder: HelpScope[]
  entries: HelpEntry[]
  /** Ids left out because they carry no label key, or are hidden with nothing bound. */
  skipped: string[]
  /** Set when a non-empty query matched nothing; the line names the typed text. */
  noMatch: { key: string; query: string } | null
}

/** Resolve the chord one command shows: override first, then the default. */
export function helpChordFor(
  definition: CommandDefinition,
  overrides: KeymapOverrides,
): string | null {
  const override = overrides[definition.id]
  if (override === null) return null
  const raw = override === undefined ? definition.hotkey : override
  if (!raw) return null
  return normalizeHotkey(raw)
}

function defaultLabel(titleKey: string): string {
  return titleKey
    .replace(/^command\./, '')
    .replace(/[._-]/g, ' ')
    .trim()
}

function searchText(entry: HelpEntry, label: string, platform: HotkeyPlatform): string {
  const parts = [label, entry.id, ...entry.keywords]
  if (entry.chord) {
    parts.push(entry.chord)
    parts.push(entry.display)
    parts.push(formatHotkey(entry.chord, platform === 'mac' ? 'other' : 'mac'))
    parts.push(entry.display.replace(/[+⌘⌃⌥⇧]/g, ' '))
  }
  return parts.join(' ').toLowerCase()
}

function buildEntry(
  definition: CommandDefinition,
  scope: HelpScope,
  input: HelpOverlayInput,
): HelpEntry {
  const chord = helpChordFor(definition, input.overrides ?? {})
  const platform = input.platform
  const keycaps = chord ? parseHotkey(chord)!.map((step) => formatHotkeyParts(step, platform)) : []
  const display = keycaps
    .map((parts) => (platform === 'mac' ? parts.join('') : parts.join('+')))
    .join(' ')
  const readerClash =
    chord !== null && (input.screenReaderMode ?? false) && readerModeClashes(chord, platform)
  const singleOff =
    chord !== null && (input.singleKeyShortcuts ?? 'on') === 'off' && isSingleKeyChord(chord)
  const disabledReason: HelpDisabledReason | null = readerClash
    ? 'reader-clash'
    : singleOff
      ? 'single-key-off'
      : null
  return {
    id: definition.id,
    titleKey: definition.titleKey,
    scope,
    chord,
    keycaps,
    display,
    bound: chord !== null,
    disabled: disabledReason !== null,
    disabledReason,
    active: chord !== null && disabledReason === null,
    menuPath: menuPathFor(definition.id),
    keywords: definition.keywords ?? [],
  }
}

/**
 * Build the list one opening of the help overlay shows. The registry is read on
 * every call, so a rebind made while the overlay is open shows on the next open
 * (PGS-1150 rule 8). Entries in the current scope come first, then global; a
 * dialog scope comes before both when the overlay opened from a dialog.
 */
export function buildHelpOverlay(input: HelpOverlayInput): HelpOverlay {
  const scopeOrder = helpScopeOrder(input.scope, input.openedFromDialog ?? false)
  const translate = input.translate ?? defaultLabel
  const skipped: string[] = []
  const entries: HelpEntry[] = []

  const consider = (definition: CommandDefinition, scope: HelpScope): void => {
    if (!definition.titleKey || !definition.titleKey.trim()) {
      skipped.push(definition.id)
      return
    }
    const entry = buildEntry(definition, scope, input)
    if (definition.hidden && !entry.bound) {
      skipped.push(definition.id)
      return
    }
    entries.push(entry)
  }

  if (input.openedFromDialog) {
    for (const definition of input.dialogDefinitions ?? []) consider(definition, 'dialog')
  }
  for (const definition of input.definitions) {
    const scope: HelpScope = definition.context ?? 'global'
    if (!scopeOrder.includes(scope)) continue
    consider(definition, scope)
  }

  const query = (input.query ?? '').trim()
  const folded = query.toLowerCase()
  const matched = query
    ? entries.filter((entry) =>
        searchText(entry, translate(entry.titleKey), input.platform).includes(folded),
      )
    : entries
  const rank = (entry: HelpEntry): number => scopeOrder.indexOf(entry.scope)
  const ordered = matched
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => rank(a.entry) - rank(b.entry) || a.index - b.index)
    .map((row) => row.entry)

  return {
    scopeOrder,
    entries: ordered,
    skipped,
    noMatch: query && ordered.length === 0 ? { key: 'shortcut.help.no-match', query } : null,
  }
}

/** Two column rows for the printed shortcut list; no search box, no close button. */
export interface PrintRow {
  label: string
  chord: string
}

export function helpPrintRows(
  overlay: HelpOverlay,
  translate: (key: string) => string = defaultLabel,
): PrintRow[] {
  return overlay.entries.map((entry) => ({
    label: translate(entry.titleKey),
    chord: entry.bound ? entry.display : '',
  }))
}

/** Plain text of the printed list, one `label<TAB>chord` row per line. */
export function helpPrintText(
  overlay: HelpOverlay,
  translate: (key: string) => string = defaultLabel,
): string {
  return helpPrintRows(overlay, translate)
    .map((row) => `${row.label}\t${row.chord}`)
    .join('\n')
}

/** Pressing the help shortcut again while the overlay is open closes it (PGS-1150 rule 6). */
export function toggleHelpOverlay(open: boolean): 'open' | 'close' {
  return open ? 'close' : 'open'
}

/**
 * The help menu entry needs a hardware keyboard. A touch device that gains one
 * shows the entry on the next menu open because this is decided per open
 * (PGS-1151 rule 6 and 7).
 */
export function helpMenuEntryVisible(hasHardwareKeyboard: boolean): boolean {
  return hasHardwareKeyboard
}

/** The on screen keyboard hides as soon as a hardware key is pressed (PGS-1155 rule 4). */
export function onScreenKeyboardVisible(input: {
  hasHardwareKeyboard: boolean
  hardwareKeySeen: boolean
}): boolean {
  return !input.hasHardwareKeyboard && !input.hardwareKeySeen
}

/** Focus returns to the opener, or to the page title when the opener is gone (PGS-1157 rule 8). */
export function focusReturnTarget(
  opener: { id: string; stillThere: boolean } | null,
  pageTitleId: string,
): string {
  if (opener && opener.stillThere && opener.id) return opener.id
  return pageTitleId
}

/* ------------------------------------------------------------------ *
 * Navigation and panel chords
 * ------------------------------------------------------------------ */

/** Default chord per platform: a shared one, or one each when they differ. */
export interface PlatformDefaults {
  shared?: string
  mac?: string
  other?: string
}

/** A chord that may differ by platform, with an alternative for web builds. */
export interface NavigationChordSpec {
  id: string
  defaults: PlatformDefaults
  /** Used when the default belongs to the browser in a web build (PGS-1152 rule 3). */
  webAlternative?: string
  /** Short reason the chord is listed as an editor conflict, when it is one. */
  editorConflict?: string
}

/** Navigation chords the spec names, on the shipped command ids. */
export const NAVIGATION_CHORDS: readonly NavigationChordSpec[] = [
  { id: 'notes.quick-switcher.open', defaults: { shared: 'mod+o' } },
  { id: 'notes.search.vault', defaults: { shared: 'mod+shift+f' } },
  { id: 'notes.daily.open', defaults: { shared: 'alt+d' } },
  { id: 'notes.create', defaults: { shared: 'alt+n' } },
  {
    id: 'notes.back',
    defaults: { shared: 'alt+arrowleft' },
    webAlternative: 'mod+alt+arrowleft',
    editorConflict: 'moves by word inside the editor',
  },
  {
    id: 'notes.forward',
    defaults: { shared: 'alt+arrowright' },
    webAlternative: 'mod+alt+arrowright',
    editorConflict: 'moves by word inside the editor',
  },
  { id: 'notes.sidebar.toggle', defaults: { shared: 'mod+\\' } },
  { id: 'notes.panel.toggle', defaults: { shared: 'mod+alt+p' } },
  { id: 'notes.focus.sidebar', defaults: { shared: 'mod+alt+1' } },
  { id: 'notes.focus.title', defaults: { shared: 'mod+alt+2' } },
  { id: 'notes.focus.editor', defaults: { shared: 'mod+alt+3' } },
  { id: 'notes.hotkeys.open', defaults: { shared: 'mod+/' } },
]

/** Default chord for one platform, or null when the spec leaves it out. */
export function platformChord(defaults: PlatformDefaults, platform: HotkeyPlatform): string | null {
  const raw =
    platform === 'mac' ? (defaults.mac ?? defaults.shared) : (defaults.other ?? defaults.shared)
  return raw ? normalizeHotkey(raw) : null
}

/** Every id and platform pair with no default, for the coverage test (PGS-1154 rule 8). */
export function platformCoverageGaps(
  entries: readonly { id: string; defaults: PlatformDefaults }[],
  platforms: readonly HotkeyPlatform[] = ['mac', 'other'],
): { id: string; platform: HotkeyPlatform }[] {
  const gaps: { id: string; platform: HotkeyPlatform }[] = []
  for (const entry of entries) {
    for (const platform of platforms) {
      if (!platformChord(entry.defaults, platform)) gaps.push({ id: entry.id, platform })
    }
  }
  return gaps
}

/** Chords the browser owns for its own history, so a web build must not bind them. */
const BROWSER_HISTORY_CHORDS = new Set(['alt+arrowleft', 'alt+arrowright'])

export type NavigationChordProblemKind =
  'single-key' | 'reserved' | 'browser-history' | 'function-key'

export interface NavigationChordProblem {
  id: string
  chord: string
  kind: NavigationChordProblemKind
}

/**
 * Check the navigation and panel chords against PGS-1152 rule 8, PGS-1154 rules
 * 2 and 4: never a single printable key, never a chord the browser or OS owns,
 * never a function row default.
 */
export function checkNavigationChords(
  entries: readonly NavigationChordSpec[],
  platform: HotkeyPlatform,
  options: { web?: boolean } = {},
): NavigationChordProblem[] {
  const problems: NavigationChordProblem[] = []
  for (const entry of entries) {
    const chord = platformChord(entry.defaults, platform)
    if (!chord) continue
    const kind = chordProblemKind(chord, platform, options)
    if (kind) problems.push({ id: entry.id, chord, kind })
  }
  return problems
}

/** The first rule one chord breaks, or null when it is a legal default. */
export function chordProblemKind(
  chord: string,
  platform: HotkeyPlatform,
  options: { web?: boolean } = {},
): NavigationChordProblemKind | null {
  const steps = parseHotkey(chord)
  if (!steps) return 'reserved'
  if (isSingleKeyChord(chord)) return 'single-key'
  if (steps.some((step) => /^f([1-9]|1\d|2[0-4])$/.test(step.key))) return 'function-key'
  const resolved = steps.map((step) => stepToString(resolveMod(step, platform))).join(' ')
  if (options.web && BROWSER_HISTORY_CHORDS.has(resolved)) return 'browser-history'
  return hotkeyProblem(chord) === 'reserved' ? 'reserved' : null
}

/**
 * Default chords in a command catalog that break PGS-1152 rule 8 or PGS-1154
 * rules 2 and 4. Run as a test so a new command cannot ship a bad default.
 */
export function catalogChordProblems(
  definitions: readonly CommandDefinition[],
  platform: HotkeyPlatform,
  options: { web?: boolean } = {},
): { id: string; chord: string; kind: NavigationChordProblemKind }[] {
  const problems: { id: string; chord: string; kind: NavigationChordProblemKind }[] = []
  for (const definition of definitions) {
    if (!definition.hotkey) continue
    const chord = normalizeHotkey(definition.hotkey)
    if (!chord) {
      problems.push({ id: definition.id, chord: definition.hotkey, kind: 'reserved' })
      continue
    }
    const kind = chordProblemKind(chord, platform, options)
    if (kind) problems.push({ id: definition.id, chord, kind })
  }
  return problems
}

/** Chord a web build should bind: the listed alternative when the default is the browser's. */
export function webChordFor(entry: NavigationChordSpec, platform: HotkeyPlatform): string | null {
  const chord = platformChord(entry.defaults, platform)
  if (!chord) return null
  const steps = parseHotkey(chord)
  if (!steps) return chord
  const resolved = steps.map((step) => stepToString(resolveMod(step, platform))).join(' ')
  const clashes = BROWSER_HISTORY_CHORDS.has(resolved) || hotkeyProblem(chord) === 'reserved'
  if (!clashes) return chord
  return entry.webAlternative ? normalizeHotkey(entry.webAlternative) : null
}

/** Editor scope conflicts, listed with the reason (PGS-1153 rule 7). */
export function editorConflicts(
  entries: readonly NavigationChordSpec[] = NAVIGATION_CHORDS,
): { id: string; chord: string; reason: string }[] {
  return entries.flatMap((entry) => {
    const chord = platformChord(entry.defaults, 'other')
    return entry.editorConflict && chord
      ? [{ id: entry.id, chord, reason: entry.editorConflict }]
      : []
  })
}

/* ------------------------------------------------------------------ *
 * Platform, layout and override
 * ------------------------------------------------------------------ */

export interface PlatformSetting {
  detected: HotkeyPlatform
  /** Per device, never synced (PGS-1155 rule 6). */
  override: HotkeyPlatform | null
}

/** The platform the shortcut table uses: the override when set, else detection. */
export function resolvePlatform(setting: PlatformSetting): HotkeyPlatform {
  return setting.override ?? setting.detected
}

/** Note shown when the override names a platform the device cannot send keys for. */
export function platformOverrideNote(
  setting: PlatformSetting,
): { key: string; params: Record<string, string> } | null {
  if (!setting.override || setting.override === setting.detected) return null
  return { key: 'shortcut.platform.override-note', params: { platform: setting.override } }
}

export type KeyboardLayout = 'us' | 'uk' | 'de' | 'fr' | 'ar'

/**
 * Printed character per US key position. Chords are stored by position, so a
 * punctuation chord keeps working on a layout that prints something else there
 * (PGS-1155 rule 1 and 2).
 */
const LAYOUT_PUNCTUATION: Record<KeyboardLayout, Record<string, string>> = {
  us: {},
  uk: { '"': '@', '@': '"', '#': '£', '\\': '#' },
  de: {
    '[': 'ü',
    ']': '+',
    ';': 'ö',
    "'": 'ä',
    '\\': '#',
    '-': 'ß',
    '=': '´',
    '`': '^',
    '/': '-',
    y: 'z',
    z: 'y',
  },
  fr: {
    ';': 'm',
    "'": 'ù',
    '[': '^',
    ']': '$',
    '\\': '*',
    ',': ';',
    '.': ':',
    '/': ':',
    '-': ')',
    '=': '=',
    '`': '²',
    a: 'q',
    q: 'a',
    w: 'z',
    z: 'w',
    m: ',',
  },
  ar: {
    '[': 'ج',
    ']': 'د',
    ';': 'ك',
    "'": 'ط',
    ',': 'و',
    '.': 'ز',
    '/': 'ظ',
    '\\': '\\',
    '-': '-',
    '=': '=',
    '`': '`',
  },
}

/** Label printed on the key at a US position for one layout. */
export function layoutKeyLabel(key: string, layout: KeyboardLayout): string {
  const mapped = LAYOUT_PUNCTUATION[layout][key]
  if (mapped !== undefined) return mapped.length === 1 ? mapped.toUpperCase() : mapped
  return key.length === 1 ? key.toUpperCase() : key
}

/** A chord shown with the active layout's printed labels. */
export function chordLayoutDisplay(
  chord: string,
  layout: KeyboardLayout,
  platform: HotkeyPlatform,
): string {
  const steps = parseHotkey(chord)
  if (!steps) return chord
  return steps
    .map((step) => {
      const parts = formatHotkeyParts(step, platform)
      const keyPart = parts[parts.length - 1]!
      parts[parts.length - 1] = layoutKeyLabel(keyPart, layout)
      return platform === 'mac' ? parts.join('') : parts.join('+')
    })
    .join(' ')
}

/* ------------------------------------------------------------------ *
 * Single key setting and screen reader mode
 * ------------------------------------------------------------------ */

export type SingleKeySetting = 'off' | 'on' | 'remap'

export interface SingleKeyContext {
  inTextField: boolean
  /** A block or range of blocks is selected. */
  blockSelection: boolean
  /** A list (file list, switcher results, outline) has focus. */
  listFocused: boolean
}

/**
 * Single key chords fire only outside text fields and only with a block
 * selection or list focus (PGS-305 rule 2).
 */
export function singleKeyActive(setting: SingleKeySetting, context: SingleKeyContext): boolean {
  if (setting === 'off') return false
  if (context.inTextField) return false
  return context.blockSelection || context.listFocused
}

/**
 * Chords screen readers use. Disabled while the mode is on, so the reader keeps
 * them (PGS-305 rule 3 and 4). Stored as literal modifiers, not `mod`.
 */
export const SCREEN_READER_CLASH_CHORDS: readonly string[] = [
  'ctrl+alt+n',
  'ctrl+alt+arrowup',
  'ctrl+alt+arrowdown',
  'ctrl+alt+arrowleft',
  'ctrl+alt+arrowright',
  'ctrl+alt+space',
  'ctrl+alt+h',
  'ctrl+alt+k',
  'meta+alt+arrowup',
  'meta+alt+arrowdown',
  'meta+alt+h',
]

/** True when the reader mode takes this chord away from the app. */
export function readerModeClashes(chord: string, platform: HotkeyPlatform): boolean {
  const steps = parseHotkey(chord)
  if (!steps || steps.length !== 1) return false
  return SCREEN_READER_CLASH_CHORDS.includes(stepToString(resolveMod(steps[0]!, platform)))
}

/* ------------------------------------------------------------------ *
 * Menu paths
 * ------------------------------------------------------------------ */

/**
 * Menu path for every command that has a default chord, so a shortcut can be
 * found without the keyboard (PGS-305 rule 4). Ids without a path fail the test.
 */
export const COMMAND_MENU_PATHS: Readonly<Record<string, string>> = {
  'notes.quick-switcher.open': 'Go > Quick switch',
  'notes.search.vault': 'Go > Search all pages',
  'notes.daily.open': 'Daily > Today',
  'notes.daily.prev': 'Daily > Previous day',
  'notes.daily.next': 'Daily > Next day',
  'notes.periodic.weekly.open': 'Daily > This week',
  'notes.create': 'File > New page',
  'notes.rename': 'File > Rename',
  'notes.link.insert': 'Insert > Link to page',
  'notes.template.insert': 'Insert > Template',
  'notes.graph.open': 'Go > Graph',
  'notes.back': 'Go > Back',
  'notes.forward': 'Go > Forward',
  'notes.reading-mode.toggle': 'View > Reading mode',
  'notes.hotkeys.open': 'Help > Keyboard shortcuts',
  'notes.sidebar.toggle': 'View > Sidebar',
  'notes.panel.toggle': 'View > Right panel',
  'notes.focus.sidebar': 'View > Focus sidebar',
  'notes.focus.title': 'View > Focus title',
  'notes.focus.editor': 'View > Focus editor',
}

export function menuPathFor(id: string): string | null {
  return COMMAND_MENU_PATHS[id] ?? null
}

/** Ids that need a menu path and have none. */
export function missingMenuPaths(
  definitions: readonly CommandDefinition[],
  options: { requireFor?: 'hotkey' | 'all' } = {},
): string[] {
  const requireFor = options.requireFor ?? 'hotkey'
  return definitions
    .filter((definition) => (requireFor === 'all' ? true : Boolean(definition.hotkey)))
    .filter((definition) => !menuPathFor(definition.id))
    .map((definition) => definition.id)
}

/* ------------------------------------------------------------------ *
 * Input handling and announcements
 * ------------------------------------------------------------------ */

export interface CompositionEventLike {
  isComposing?: boolean
  keyCode?: number
}

/** True while an IME composes; shortcuts never fire then (PGS-305 rule 5). */
export function inImeComposition(event: CompositionEventLike): boolean {
  return event.isComposing === true || event.keyCode === 229
}

const MODIFIER_WORDS: Record<'en' | 'ar', Record<string, string>> = {
  en: {
    mod: 'Command',
    meta: 'Command',
    ctrl: 'Control',
    alt: 'Option',
    shift: 'Shift',
  },
  ar: {
    mod: 'كوماند',
    meta: 'كوماند',
    ctrl: 'كنترول',
    alt: 'ألت',
    shift: 'شيفت',
  },
}

const MODIFIER_WORDS_OTHER: Record<'en' | 'ar', Record<string, string>> = {
  en: {
    mod: 'Control',
    meta: 'Windows',
    ctrl: 'Control',
    alt: 'Alt',
    shift: 'Shift',
  },
  ar: {
    mod: 'كنترول',
    meta: 'ويندوز',
    ctrl: 'كنترول',
    alt: 'ألت',
    shift: 'Shift',
  },
}

/**
 * A chord spoken as words, for the help overlay announcement: "Control plus K"
 * on Windows, "Command plus K" on macOS, Arabic words with the key letter left
 * as printed (PGS-305 rule 7 and PGS-1157 rule 6).
 */
export function chordWords(
  chord: string,
  platform: HotkeyPlatform,
  locale: 'en' | 'ar' = 'en',
): string {
  const steps = parseHotkey(chord)
  if (!steps) return chord
  const words = platform === 'mac' ? MODIFIER_WORDS[locale] : MODIFIER_WORDS_OTHER[locale]
  const joiner = locale === 'ar' ? ' زائد ' : ' plus '
  return steps
    .map((step) => {
      const parts: string[] = []
      for (const name of ['mod', 'meta', 'ctrl', 'alt', 'shift'] as const) {
        if (!step[name]) continue
        if (name === 'meta' && step.mod) continue
        if (name === 'ctrl' && step.mod && platform !== 'mac') continue
        parts.push(words[name]!)
      }
      parts.push(keySpoken(step))
      return parts.join(joiner)
    })
    .join(locale === 'ar' ? ' ثم ' : ', then ')
}

function keySpoken(step: HotkeyStep): string {
  const parts = formatHotkeyParts(step, 'other')
  const label = parts[parts.length - 1]!
  return label.length === 1 ? label.toUpperCase() : label
}

/** Keyboard event fields the shortcut layer reads; modifiers come from the event, not from state. */
export interface ShortcutKeyEvent extends CompositionEventLike {
  /** The key that was pressed, so a handler can name the chord it matched. */
  key?: string
  metaKey?: boolean
  ctrlKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
}

/** True when a shortcut may fire: not composing, and not inside a text field. */
export function shortcutAllowed(
  event: ShortcutKeyEvent,
  context: { inTextField: boolean },
): boolean {
  if (inImeComposition(event)) return false
  return !context.inTextField
}
