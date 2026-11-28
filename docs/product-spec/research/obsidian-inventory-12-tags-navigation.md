# Obsidian Tags, Folders, Bookmarks, Outline — docs-only research chunk

Area: Obsidian → Tags + Folders/Bookmarks/Outline (chunk 7 in the extended Obsidian series). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:50 EET; not estimated.

| #   | URL                                            | Status                                                                                                                  | Measured time                                          |
| --- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| F1  | https://help.obsidian.md/tags                  | Fetched (Tags)                                                                                                          | 608 ms wall clock, 5-URL batch (F1–F5)                 |
| F2  | https://help.obsidian.md/plugins/bookmarks     | Fetched (Bookmarks)                                                                                                     | same batch                                             |
| F3  | https://help.obsidian.md/plugins/outline       | Fetched (Outline)                                                                                                       | same batch                                             |
| F4  | https://help.obsidian.md/aliases               | Fetched (Aliases; included because the Tags/Search/Bases semantics reference it and it was not its own delivered chunk) | same batch                                             |
| F5  | https://help.obsidian.md/manage-notes          | Fetched (Manage notes: folders/file lifecycle)                                                                          | 661 ms wall clock, 3-URL batch with F6 and one failure |
| F6  | https://help.obsidian.md/plugins/file-explorer | Fetched (File explorer)                                                                                                 | same batch as F5                                       |
| F7  | https://obsidian.md/help/plugins/tags          | Fetched (Tags view) from the official mirror                                                                            | 168 ms wall clock, single-URL call                     |
| —   | https://help.obsidian.md/folders               | INACCESSIBLE: CRAWL_NOT_FOUND; folder operations verified via F5/F6                                                     | part of F1 batch                                       |
| —   | https://help.obsidian.md/plugins/tags          | INACCESSIBLE: CRAWL_EMPTY_CONTENT; verified via mirror F7                                                               | part of F5 batch                                       |

## 2. Tags [V F1]

- Create a tag with `#` + keyword in the editor, or via the `tags` property (YAML list form required). [V F1]
- Find notes: `tag:` search operator, clicking a tag in a note, or the Tags view plugin ("Tags: Show tags" command). [V F1]
- Nested tags use `/` (e.g. `#inbox/to-read`): `tag:inbox` in Search matches `#inbox` and all nested tags; Tags view shows nested tags under their parent; Bases' `hasTag` matches nested tags too. [V F1]
- Tag format: letters, numbers, underscore, hyphen, forward slash, and "commonly accepted Unicode characters, including emojis"; must contain at least one non-numeric character (`#1984` invalid, `#y1984` valid); case-insensitive (`#tag` = `#TAG`) but Tags view displays the casing first created; no blank spaces (use camelCase/PascalCase/snake_case/kebab-case). [V F1]
- Tags view core plugin: lists all vault tags with per-tag note counts; click to search; Ctrl/Cmd-click toggles the tag in the search term; options: sort by name or frequency, show nested tags as tree or flat list, expand/collapse all or per level. [V F7]

## 3. Folders and note lifecycle [V F5, F6]

- File explorer core plugin: browse all accepted file types; create/delete/rename files and folders; drag-and-drop moves; context menu operations; drag a file into a note to create a link, or into a folder to copy it. [V F6]
- Create notes (`Ctrl/Cmd+N` or New note button), with a configurable default location for new notes; create folders at root or as subfolders via right-click. [V F6]
- Sort order: ascending/descending by file name, modified time, or created time. Auto-reveal active file scrolls/highlights the open note. Expand all / Collapse all for the folder tree. [V F6]
- Multi-select move: Alt-Click (Windows/Linux) or Opt-Click (macOS) for individual files, Shift-Click for ranges; or context menu "Move file to..." with folder search. [V F6]
- Context menu includes: open in new tab / to the right / in new window (pop-out), Duplicate, Move file to..., Bookmark, "Merge entire file with..." (needs Note composer plugin). (Fetched text truncated after this point.) [V F6]
- Rename from the editor title or `F2`; renaming automatically updates all links to the file. [V F5]
- Delete options under Settings → Files & Links: System trash (default), Obsidian trash (`.trash` folder in the vault), or Permanently delete. [V F5]
- Filenames respect the OS's character limitations; docs advise cross-OS-safe names when syncing. [V F5]
- Open files outside the vault: desktop can open/edit individual Markdown files outside the vault (they stay in place); requires Obsidian 1.14 and the latest installer; "Open with" integration and default-app support; embeds and local links resolve relative to the file's folder. [D F5]
- macOS Quick Look previews Markdown files from Finder even when Obsidian is closed. [V F5]

## 4. Bookmarks [V F2]

- Core plugin; bookmarkable item types: files, folders, graphs (not local graphs), searches, headings, blocks, links (link bookmarks go through the Web viewer plugin). [V F2]
- Add-bookmark dialog sets an optional title and assigns a bookmark group; re-using it on a bookmarked item becomes Edit bookmark. [V F2]
- Add paths: Bookmarks tab button ("Bookmark the active tab"), File explorer right-click, Command palette commands (Bookmark, "Bookmark heading under cursor", "Bookmark block under cursor"), Search results three-dots menu for search terms, Web viewer address bar for links. [V F2]
- Organization: reorder by dragging; bookmark groups created via "New bookmark group", collapsible; removing a group removes its bookmarks; drag bookmarks between groups. [V F2]
- Bulk: Alt/Shift multi-select in File explorer then Bookmark; a tab group's menu offers "Bookmark N tabs". [V F2]

## 5. Outline [V F3]

- Core plugin listing the headings of the active note; click a heading to navigate; drag a heading in the outline to rearrange the corresponding section in the note. [V F3]

## 6. Aliases [V F4]

- `aliases` property (YAML list) gives a note alternative names (acronyms, nicknames, languages). Link suggestions show aliases with a curved-arrow icon; selecting one creates a `[[Note|alias]]` link — the alias is used as display text, not as the link destination, "to ensure interoperability with other applications using the Wikilink format". [V F4]
- Backlinks can find unlinked mentions of aliases; linking an unlinked mention converts it to an internal link with the alias as display text. [V F4]

## 7. Overlap notes

- Search chunk owns `tag:` operator details and unlinked-mention mechanics of Backlinks; only the tag-hierarchy matching behavior is added here. [V F1]
- Properties chunk owns the `tags`/`aliases` property definitions; this chunk adds tag/alias semantics only. [V F1, F4]
- Bases chunk: `hasTag` nested matching cross-referenced. [V F1]
- Bookmarks references the Web viewer plugin (not yet researched in this series). [V F2]
- Sync chunk: only the cross-OS filename advice touches sync. [V F5]
- Publish chunk: Publish permalinks use aliases with full paths — documented there; not repeated.
- Notion/AppFlowy chunks: tags/bookmarks/outline concepts overlap; no cross-product claims. [I]

## 8. Proposed Learning Hub design hints (proposal — NOT Obsidian documentation)

- Data model hint (proposal): tags as a flat namespace with `/`-separated hierarchy, case-insensitive identity, first-created casing preserved for display, and per-tag usage counts. [I]
- Data model hint (proposal): bookmarks as typed references (file, folder, saved search, heading anchor, block anchor, external link) with optional title and group membership. [I]
- Data model hint (proposal): outline derived from the note's heading parse tree, with drag-to-move-section as a document mutation. [I]
- Data model hint (proposal): aliases as a per-note list feeding link suggestion, resolved to canonical note + display text at link-insert time. [I]
- Data model hint (proposal): delete policy as a vault-level setting (system trash / vault trash / permanent). [I]

## 9. Proposed acceptance checks (proposed tests only)

- [ ] `#1984` is rejected as a tag; `#y1984` is accepted.
- [ ] `#TAG` and `#tag` resolve to the same tag; the listing shows the first-created casing.
- [ ] Searching a parent tag matches nested `#parent/child` tags.
- [ ] Renaming a note updates all links to it.
- [ ] A bookmark to a saved search re-runs that search when opened.
- [ ] Dragging an outline heading moves the corresponding section in the note.
- [ ] Linking via an alias inserts `[[Note|alias]]` with the canonical target.
- [ ] Deleted notes land in the configured trash destination.

## 10. Unknown / not covered

- The File explorer context-menu list was truncated mid-list in the fetch; any menu items beyond "Merge entire file with..." are unverified. [U]
- Whether bookmarks sync across devices is not stated on the Bookmarks page. [U]
- Tags view behavior for tags that differ only in casing beyond display ("first created") is not further specified. [U]
