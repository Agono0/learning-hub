# Commands, quick switcher and hotkeys

This page explains the command system added with the notes work: one registry
of named commands, a quick switcher separate from the Cmd+K palette, and a
remappable hotkey map. No data migration is involved; everything is code plus
device-local settings.

## Pieces

| Piece            | Where                                   | Role                                                            |
| ---------------- | --------------------------------------- | --------------------------------------------------------------- |
| Fuzzy matcher    | `packages/core/src/commands/fuzzy.ts`   | Subsequence scoring with highlights, diacritic and case folding |
| Hotkey grammar   | `commands/hotkeys.ts`                   | `mod`, chords, platform glyphs, reserved combos                 |
| Registry         | `commands/registry.ts`                  | Definitions (data) plus runtime handlers                        |
| Keymap           | `commands/keymap.ts`                    | Overrides, conflicts, chord matcher, import/export              |
| Catalog          | `commands/catalog.ts`                   | The `notes.*` command ids and default hotkeys                   |
| Switcher ranking | `commands/switcher.ts`                  | Ranks pages, daily notes and legacy notes                       |
| Command bus      | `apps/web/src/lib/command-bus.ts`       | The singleton registry used by the app                          |
| Host             | `components/notes/NotesCommandHost.tsx` | Mounts hotkeys, the switcher and app-level handlers             |

## Command ids

Ids are dotted, lowercase and stable (`notes.daily.open`). They are a contract
between lanes: renaming one breaks other people's hotkey overrides. A lane
registers a handler with `commandBus.register(id, handler)` while its surface
is mounted. A command with no handler is hidden from the palette and its
hotkey does nothing, so lanes can land in any order.

Handlers may return `false` to say they did not apply (for example "no note is
open"); the registry reports that as `declined`.

## Hotkey grammar

A hotkey is one to three steps separated by spaces. Each step is modifiers
plus a key, written in the canonical order `mod, meta, ctrl, alt, shift`:

- `mod+o`: Cmd+O on macOS, Ctrl+O elsewhere.
- `alt+shift+arrowleft`: option-style modifiers are spelled `alt`.
- `g d`: a chord. Press `g`, then `d` within 1.2 seconds.

`mod` cannot be combined with `ctrl` or `meta` in one step (it already means
one of them). Bare printable keys are refused as single-step bindings because
they would fire while typing; they are allowed as chords, which only run when
focus is not in a text field. Browser-reserved combos (`mod+w`, `mod+t`, `f5`,
and similar) are refused with a reason.

While focus is in an input, textarea, select or editable region only bindings
with a command modifier or a function key fire.

## Overrides and storage

Overrides live in `localStorage` under `lh:hotkeys:v2` as
`{ version: 2, overrides: { id: "hotkey" | null } }`. `null` means the user
removed the default. Overrides equal to the default are pruned on write so
that improved defaults still reach people who never changed a key. On first
read with no v2 data the old task-shortcut overrides (`lh:shortcut-overrides`)
are imported; the old key is never modified or deleted.

Export writes the same JSON. Import validates it, drops reserved or invalid
bindings and ignores unknown ids.

## Quick switcher

Default hotkey `mod+o` (id `notes.quick-switcher.open`).

- Matches title first, then aliases (`properties.aliases`), then the parent
  path. Matching is fuzzy: `dnote` finds "Daily Note".
- An empty query shows recents (last 20 opened, device-local), then pinned and
  most recently edited items.
- `p:`, `n:` and `d:` at the start of the query filter to pages, legacy notes
  or daily notes.
- Enter opens, Ctrl/Cmd+Enter opens in a new tab, Shift+Enter creates a page
  titled with the query (the create row is offered when no title matches
  exactly).
- Legacy notes open at `/notes?noteId=<id>`. The notes page does not read that
  parameter yet; until it does, the link lands on the notes list.

## Command palette

Cmd+K is unchanged. Registry commands now appear above the existing groups
with their hotkeys. Typing `>` first switches to commands-only mode.

## Adding a command

1. Add a row to `ROWS` in `catalog.ts` (id, group, default hotkey, context).
2. Add `command.<id>` to the English and Arabic catalogs and bump the catalog
   count test by exactly the number of keys you added.
3. Register a handler where the behaviour lives.

The catalog test fails when a title is missing, an id is malformed or duplicated,
a default hotkey is not canonical, reserved, or collides with another default.

## The app-wide keyboard map

The catalog above is the map for commands that go through the bus. The rest of the app's keys used
to exist only as thirty-odd `keydown` listeners, one per component, with no list of them anywhere.
`apps/web/src/lib/app-shortcuts.ts` is now that list: every shortcut and every key-handling surface,
with the chord, the scope, the file that answers it, and whether the bus routes it or the file owns a
raw listener.

The map is an inventory, not a router. It does not move a listener onto the bus; that is a change per
surface. What it does is make the set countable and keep it from growing silently:
`apps/web/tests/app-shortcuts.test.ts` fails when a file registers a `keydown` listener and is not in
the map, when a mapped file does not exist, or when two handlers answer the same non-surface chord
without the duplicate being declared.

The shortcuts a learner is most likely to look for:

| Keys          | Where         | What it does                                          | Answered by                          |
| ------------- | ------------- | ----------------------------------------------------- | ------------------------------------ |
| `mod+k`       | anywhere      | Opens the command palette                             | `components/CommandPalette.tsx`      |
| `mod+shift+x` | focus session | Quick exit: leaves the session and clears the screen  | `app/focus/page.tsx`                 |
| `?`           | on a page     | Opens the shortcut reference                          | `components/pages/PageWorkspace.tsx` |
| space, enter  | review        | Reveals the answer                                    | `app/review/keymap.ts`               |
| `1` to `4`    | review        | Grades the card                                       | `app/review/keymap.ts`               |
| `z`           | review        | Undoes the last grade                                 | `app/review/keymap.ts`               |
| `escape`      | any dialog    | Closes the dialog and returns focus to what opened it | `ui/FocusTrap.tsx`                   |

Two handlers answer `mod+k`: the palette's own listener toggles it, and the on-demand mount listens
for the first press to mount the palette at all. The duplication is declared in
`KNOWN_DUPLICATE_CHORDS` rather than left for someone to find.

The review session keeps its own resolver (`app/review/keymap.ts`) so the keys and the buttons cannot
drift apart; that resolver is covered by its own tests and is listed in the map rather than duplicated
into it.
