/**
 * The app's keyboard map, in one place (spec 16.53 focus and keyboard access).
 *
 * Before this file the app's shortcuts were real but nowhere written down: thirty-odd components each
 * added their own `keydown` listener, and the only list of them was a grep. A learner could not find
 * out what a key does, and a change could add a fourth handler for `Escape` without anyone noticing.
 *
 * This map is the inventory, not a router. Each entry names the keys, where they apply, and the file
 * that answers them. `dispatch` says whether the command bus routes the chord (`use-hotkeys.ts` and
 * everything in the core keymap catalog) or the file owns a raw listener. Moving a raw listener onto
 * the bus is a separate change per surface; until then the map is what keeps them countable.
 *
 * `apps/web/tests/app-shortcuts.test.ts` fails when a file starts listening for keys and is not in
 * here, so the map cannot quietly go stale.
 */
export type ShortcutScope = 'global' | 'page' | 'surface'

export interface AppShortcut {
  /** Stable id, in the same dotted shape the command catalog uses. */
  id: string
  /** Chord in the app's hotkey grammar (`mod+k`), or null when the surface resolves its own keys. */
  chord: string | null
  scope: ShortcutScope
  /** One line, English, for the docs page and for the failure message of the coverage test. */
  title: string
  /** Every file that answers these keys. Paths are relative to `apps/web`. */
  handledIn: readonly string[]
  dispatch: 'bus' | 'listener'
}

export const KEYBOARD_MAP: readonly AppShortcut[] = [
  // ---- the command bus: every chord in the core keymap catalog -------------------------------
  {
    id: 'keymap.bus',
    chord: null,
    scope: 'global',
    title:
      'The command bus. Every chord in the core keymap catalog is matched here and dispatched by id.',
    handledIn: ['src/lib/use-hotkeys.ts'],
    dispatch: 'bus',
  },
  {
    id: 'keymap.chordIndicator',
    chord: null,
    scope: 'global',
    title:
      'Draws the pending chord while a chord is being typed, so a half-typed chord is visible.',
    handledIn: ['src/components/notes/ChordIndicator.tsx'],
    dispatch: 'listener',
  },
  // ---- global --------------------------------------------------------------------------------
  {
    id: 'palette.toggle',
    chord: 'mod+k',
    scope: 'global',
    title: 'Opens and closes the command palette.',
    handledIn: ['src/components/CommandPalette.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'palette.mount',
    chord: 'mod+k',
    scope: 'global',
    title: 'Mounts the palette on the first press, then asks it to open.',
    handledIn: ['src/components/OnDemandDialogs.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'focus.quickExit',
    chord: 'mod+shift+x',
    scope: 'global',
    title: 'Quick exit: leaves the focus session and clears the screen from any mode.',
    handledIn: ['app/focus/page.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'page.shortcutReference',
    chord: '?',
    scope: 'page',
    title: 'Opens the shortcut reference on a page, except while the caret is in a text field.',
    handledIn: ['src/components/pages/PageWorkspace.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'focus.notePanel',
    chord: null,
    scope: 'global',
    title: 'Opens the note panel during a focus session.',
    handledIn: ['src/components/focus/FocusLifecycle.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'review.session',
    chord: null,
    scope: 'page',
    title:
      'The review session: Space or Enter reveals, 1 to 4 grade, Z undoes, ? opens the reference. One resolver in app/review/keymap.ts decides, and the page runs the same handlers the buttons call.',
    handledIn: ['app/review/keymap.ts', 'app/review/page.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'arena3d.grade',
    chord: null,
    scope: 'page',
    title: '1 to 4 grade the card in the 3D arena once the answer is revealed.',
    handledIn: ['app/arena-3d/page.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'tasks.cheatSheet',
    chord: null,
    scope: 'page',
    title: 'Opens the task keyboard cheat sheet; Escape cancels the selection.',
    handledIn: ['app/tasks/page.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'triage.decide',
    chord: null,
    scope: 'page',
    title: 'Triage decisions, resolved by keyToAction: keep, drop, undo and back.',
    handledIn: ['app/triage/page.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'graph.play',
    chord: ' ',
    scope: 'surface',
    title: 'Space plays and pauses the graph walkthrough.',
    handledIn: ['src/components/graph/Play.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'vim.layer',
    chord: null,
    scope: 'surface',
    title:
      'The optional Vim layer: j and k move focus, gg and G jump, h and l go back and forward, x ticks a row, dd deletes, / opens search. Off unless the reader turned on vimMode.',
    handledIn: ['src/lib/vim-keys.ts'],
    dispatch: 'listener',
  },
  {
    id: 'reader.turn',
    chord: null,
    scope: 'surface',
    title: 'Arrow keys turn the page of a book, mirrored for right-to-left reading.',
    handledIn: ['src/components/reading/ReaderBook.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'editor.vimKeys',
    chord: null,
    scope: 'surface',
    title: 'The vim modal editor layer: motions, operators and its pending count.',
    handledIn: ['src/lib/vim-keys.ts'],
    dispatch: 'listener',
  },
  {
    id: 'designer.addBlock',
    chord: null,
    scope: 'surface',
    title: 'Adds a block at the caret in the page designer.',
    handledIn: ['src/components/pages/designer/use-add-block-shortcut.ts'],
    dispatch: 'listener',
  },
  {
    id: 'shortcuts.record',
    chord: null,
    scope: 'surface',
    title: 'Records a new chord for a command; Escape cancels the recording.',
    handledIn: ['src/components/settings/ShortcutsSection.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'toast.action',
    chord: null,
    scope: 'surface',
    title: 'Runs the action on the newest toast, such as Undo on a capture confirmation.',
    handledIn: ['src/ui/Toast.tsx'],
    dispatch: 'listener',
  },
  // ---- surfaces: keys that belong to one open panel ------------------------------------------
  {
    id: 'dialog.escape',
    chord: 'escape',
    scope: 'surface',
    title: 'Escape closes the dialog a FocusTrap holds, and Tab cycles inside it.',
    handledIn: ['src/ui/FocusTrap.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'shell.moreSheet.escape',
    chord: 'escape',
    scope: 'surface',
    title: 'Escape closes the phone More sheet.',
    handledIn: ['src/components/AppShell.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'preview.escape',
    chord: 'escape',
    scope: 'surface',
    title: 'Escape closes the item preview.',
    handledIn: ['src/ui/ItemPreviewModal.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'hint.escape',
    chord: 'escape',
    scope: 'surface',
    title: 'Escape closes an info hint and returns focus to the button that opened it.',
    handledIn: ['src/ui/InfoHint.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'layoutSwitcher.escape',
    chord: 'escape',
    scope: 'surface',
    title: 'Escape closes the layout menu and returns focus to its trigger.',
    handledIn: ['src/components/dashboard/layout/LayoutSwitcher.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'database.clearSelection',
    chord: 'escape',
    scope: 'surface',
    title: 'Escape clears the database selection.',
    handledIn: ['src/components/databases/DatabaseWorkspace.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'database.rowPanel.keys',
    chord: null,
    scope: 'surface',
    title:
      'The row panel: Escape closes it, and alt+arrow moves to the neighbouring row it was opened from.',
    handledIn: ['src/components/databases/RowPanel.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'designer.settingsPanel.tab',
    chord: null,
    scope: 'surface',
    title: 'Tab and Shift+Tab cycle inside the designer settings panel.',
    handledIn: ['src/components/designer/SettingsPanel.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'quickHud.keys',
    chord: null,
    scope: 'surface',
    title: 'Space advances the quick HUD; Escape closes it.',
    handledIn: ['src/components/QuickHudModal.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'generationPractice.keys',
    chord: null,
    scope: 'surface',
    title: '1 to 4 reset a practice tier inside the generation modal; Enter and Escape drive it.',
    handledIn: ['src/components/GenerationPracticeModal.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'ambient.keys',
    chord: null,
    scope: 'surface',
    title: 'F and M toggle fullscreen and mute, Space toggles playback, Escape exits the scene.',
    handledIn: ['src/components/ambient/SceneScreen.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'palace3d.walk',
    chord: null,
    scope: 'surface',
    title: 'W, A, S, D walk the 3D palace; Q and E turn.',
    handledIn: ['app/palace-3d/page.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'palace.rooms',
    chord: null,
    scope: 'surface',
    title: 'Left and right arrows move between palace rooms; Escape steps back.',
    handledIn: ['app/palace/page.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'palaceStudio.keys',
    chord: null,
    scope: 'surface',
    title: 'Movement and placement keys inside the memory palace studio.',
    handledIn: ['src/components/MemoryPalace3DStudio.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'scene3d.landmark',
    chord: null,
    scope: 'surface',
    title: 'Enter activates the focused 3D landmark.',
    handledIn: ['src/lib/three/SceneManager.ts'],
    dispatch: 'listener',
  },
  {
    id: 'countdown.skip',
    chord: null,
    scope: 'surface',
    title: 'Any key skips the countdown overlay.',
    handledIn: ['src/components/focus/CountdownOverlay.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'vault.activity',
    chord: null,
    scope: 'surface',
    title:
      'Counts a keypress as activity, so the private vault does not re-lock while the user works.',
    handledIn: ['src/components/PrivateVaultStudio.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'chunks.reader',
    chord: null,
    scope: 'surface',
    title:
      'J or Down and K or Up move between parts, Enter or Space opens one, S or Shift+Right skips one; ignored inside a text field.',
    handledIn: ['app/chunks/page.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'navHistory.arrows',
    chord: null,
    scope: 'surface',
    title:
      'Left and Right arrows step back and forward through navigation history, swapped in right-to-left layouts.',
    handledIn: ['src/components/NavHistoryBar.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'notificationBell.escape',
    chord: null,
    scope: 'surface',
    title: 'Escape closes the notification panel.',
    handledIn: ['src/components/NotificationBell.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'ambientFace.activity',
    chord: null,
    scope: 'surface',
    title: 'Any key press counts as activity and wakes the ambient face; it binds no command.',
    handledIn: ['src/components/ambient/AmbientFace.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'capture.triage',
    chord: null,
    scope: 'surface',
    title:
      'J and K move through the inbox, Enter opens, E archives, Delete deletes (both with undo).',
    handledIn: ['src/components/capture/inbox/TriageKeys.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'examSitting.keys',
    chord: null,
    scope: 'surface',
    title:
      'F flags, arrow keys move between questions, M opens the map, Ctrl or Cmd+Enter submits; letters do nothing inside a text answer.',
    handledIn: ['src/components/exam-profiles/ExamSittingStudio.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'focusLock.escape',
    chord: null,
    scope: 'surface',
    title: 'Escape is the exit shortcut of the ambient focus lock.',
    handledIn: ['src/components/focus/FocusLockPanel.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'publicReader.keys',
    chord: null,
    scope: 'surface',
    title: 'Ctrl or Cmd+F opens search inside the public reader; Escape closes it.',
    handledIn: ['src/components/public/Reader.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'readingProgress.activity',
    chord: null,
    scope: 'surface',
    title: 'Any key press counts as reading activity for the progress timer; it binds no command.',
    handledIn: ['src/components/reading/studio/ProgressPanel.tsx'],
    dispatch: 'listener',
  },
  {
    id: 'reader.keyboard',
    chord: null,
    scope: 'surface',
    title:
      'The reader region answers the reader bindings (scroll, heading, annotation, go-to, start, end) from the shortcut map.',
    handledIn: ['src/ui/useReaderKeyboard.ts'],
    dispatch: 'listener',
  },
]

/**
 * Chords two handlers both answer. Each one is a real double handler, recorded rather than hidden:
 * the test fails if the list and the map disagree in either direction.
 */
export const KNOWN_DUPLICATE_CHORDS: readonly string[] = ['mod+k']

/** Every file the map names, in one list, for the coverage test. */
export function mappedFiles(): string[] {
  return [...new Set(KEYBOARD_MAP.flatMap((entry) => entry.handledIn))].sort()
}
