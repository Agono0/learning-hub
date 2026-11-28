# Obsidian Command palette, Slash commands, Hotkeys — docs-only research chunk

Area: Obsidian → Command palette / Slash commands / Hotkeys (chunk 11). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:53 EET; not estimated.

| #   | URL                                                  | Status                                                                                          | Measured time                                        |
| --- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| C1  | https://help.obsidian.md/plugins/command-palette     | Fetched (Command palette)                                                                       | 952 ms wall clock, 4-URL batch (C1, C2 + 2 failures) |
| C2  | https://help.obsidian.md/plugins/slash-commands      | Fetched (Slash commands)                                                                        | same batch as C1                                     |
| C3  | https://obsidian.md/help/hotkeys                     | Fetched (Hotkeys) from the official mirror                                                      | 168 ms wall clock, two-URL call with C4              |
| C4  | https://obsidian.md/help/editing-shortcuts           | Fetched (Editing shortcuts) from the official mirror                                            | same call as C3                                      |
| —   | https://help.obsidian.md/hotkeys, /editing-shortcuts | INACCESSIBLE: CRAWL_EMPTY_CONTENT on help.obsidian.md; verified via the obsidian.md/help mirror | part of C1 batch                                     |

## 2. Command palette [V C1]

- Core plugin to run any command from the keyboard and to explore commands with their shortcuts; open with `Ctrl+P` / `Cmd+P`, type to filter, arrows + Enter to run. [V C1]
- Fuzzy matching (example: "scf" finds "Save current file"). [V C1]
- As of version 1.8.3, recently used commands appear at the top, but remain subject to fuzzy matching — filtering prioritizes shorter command names over recency. [D C1]
- Pinned commands: pin/unpin in Settings → Command palette; pins sit at the top of the palette. [V C1]

## 3. Slash commands [V C2]

- Core plugin: typing `/` at the beginning of a line or after a blank space opens a command search in the editor; arrows + Enter to run; `Esc` or `Space` exits without running; same fuzzy matching as the Command palette. [V C2]

## 4. Hotkeys [V C3]

- Hotkeys are customizable keyboard shortcuts for Obsidian COMMANDS (open files, insert templates, toggle plugins); distinct from OS/framework editing shortcuts (like `Ctrl+C`), which cannot be customized in Obsidian. [V C3]
- Manage in Settings → Hotkeys: search filter, `+` to record a combination, Save; multiple combinations per command allowed; X to remove; a filter icon shows only commands with assigned hotkeys; the Command palette shows a command's set hotkey. [V C3]
- Non-US layouts: hotkeys are DISPLAYED as on a US keyboard layout but fire based on the actual keys pressed, as long as the layout isn't changed. [V C3]

## 5. Editing shortcuts [V C4]

- Default, non-customizable navigation/editing shortcuts from the OS or framework; documented as Windows/Linux and macOS tables covering: common actions (copy/cut/paste, paste without formatting, undo/redo, copy/cut paragraph with no selection), text editing (word deletion, delete line `Ctrl/Cmd+Shift+K`), text navigation (word/line/note boundaries, page up/down; macOS uses Option/Cmd variants and Fn for page), text selection (Escape simplifies, extend by char/word/line/note/page), and macOS text formatting (Bold `Cmd+B`, Italic `Cmd+I`). [V C4]
- The specific unique Obsidian behaviors in these tables: copy/cut with no selection operates on the whole paragraph, and "Simplify selection" is bound to `Escape`. [V C4]

## 6. Overlap notes

- Properties chunk and Bases chunk each documented their own feature hotkey tables (property editing keys, table-view shortcuts); not repeated here.
- Templates/Daily notes/Web Clipper chunks: "assign a hotkey to a command" is the shared mechanism documented here; those chunks' commands are not re-listed.
- Plugins chunk owns the general core-plugin mechanics; this chunk covers three of them plus the hotkey system.
- Notion/AppFlowy chunks: command palette and slash-menu concepts overlap; no cross-product claims. [I]

## 7. Proposed Learning Hub design hints (proposal — NOT Obsidian documentation)

- Data model hint (proposal): a central command registry (id, title, default binding, source plugin) consumed by palette, slash menu, and hotkey settings alike. [I]
- Data model hint (proposal): fuzzy matching over command titles with recency boost that yields to match quality when filtering. [I]
- Data model hint (proposal): pinned commands as a user-level ordered list separate from key bindings. [I]
- Data model hint (proposal): bindings keyed by physical key position (US-layout display) rather than produced character. [I]

## 8. Proposed acceptance checks (proposed tests only)

- [ ] Typing "scf"-style fragments finds the intended command in both palette and slash menu.
- [ ] A pinned command appears at the top of the palette until unpinned.
- [ ] Two different key combinations can trigger the same command.
- [ ] The slash menu only opens at a line start or after whitespace, and Esc/Space dismisses it without running anything.
- [ ] A hotkey recorded on a non-US layout fires from the same physical keys.
- [ ] Copy with no selection copies the current paragraph.

## 9. Unknown / not covered

- The full default command list is not enumerated on these pages (it is command-registry-dependent). [U]
- Whether pinned commands or hotkeys sync across devices is not stated. [U]
