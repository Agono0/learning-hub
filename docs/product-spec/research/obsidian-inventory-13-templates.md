# Obsidian Templates plugin — docs-only research chunk (new detail only)

Area: Obsidian → Templates core plugin (chunk 8). Per the peer note, this chunk covers only what earlier chunks did NOT: template variables, format overrides, the Source-mode warning, and the Daily notes template flow were delivered in the Daily notes chunk (source D3) and are cross-referenced, not repeated. Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Source and fetch measurement

| #   | URL                                        | Status                                            | Measured time                                                                                                                           |
| --- | ------------------------------------------ | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | https://help.obsidian.md/plugins/templates | Fetched, full page body (3,686 bytes as received) | 474 ms wall clock (`date` around the call), 2026-11-29 ~00:47 EET (fetched during the Daily notes work; reused here, page read in full) |

## 2. New detail not covered in earlier chunks [V T1]

### 2.1 What the plugin is

- Templates is a core plugin that inserts pre-defined snippets of text into the active note. [V T1]

### 2.2 Template folder

- Templates live in a designated folder: Settings → Core plugins → Templates → "Template folder location". Creating a template is creating a note in that folder. [V T1]
- The documented example template mixes frontmatter properties (`topic:`, `date: "{{date}}"`, `course:`, `tags:`) with body headings and an empty `[[]]` link under "Related Topics". [V T1]

### 2.3 Insert mechanics

- Insert via Command palette "Templates: Insert template", then pick the template; a custom hotkey can be assigned to the command. [V T1]
- Content is inserted at the current cursor position; if the cursor is not in the note body, it goes to the last cursor position. [V T1]
- Two additional commands, "Templates: Insert current date" and "Templates: Insert current time", insert at the cursor position using the date/time formats set in the plugin settings; both are available via the Command palette or custom hotkeys. [V T1]

### 2.4 Settings covered there but listed for completeness

- Default date format and time format are changeable under Settings → Core plugins → Templates (defaults `YYYY-MM-DD` and `HH:mm` — variables themselves were covered in the Daily notes chunk). [V T1]

## 3. Cross-references (delivered earlier, not repeated)

- Template variables `{{title}}`, `{{date}}`, `{{time}}`, colon format strings, Moment.js tokens: Daily notes chunk §2.3 (source D3). [V T1]
- Warning that Live Preview's Properties panel can overwrite unquoted variables in templates (edit templates in Source mode): Daily notes chunk §2.3. [V T1]
- Property merge on insert (template properties merge into the note's properties): Properties chunk §2.7. [V T1]
- Daily notes "Template file location" flow: Daily notes chunk §2.3. [V T1]

## 4. Overlap notes

- Unique note creator is only named as another plugin that supports `{{date}}`/`{{time}}`; its own page is not part of this chunk. [V T1]
- Notion chunk 1 / AppFlowy: template-insertion concepts overlap; no cross-product claims. [I]

## 5. Proposed Learning Hub design hints (proposal — NOT Obsidian documentation)

- Data model hint (proposal): templates as ordinary notes in a configured folder, so template authoring uses the same editor and property system. [I]
- Data model hint (proposal): three insertion primitives — insert-template (at cursor), insert-current-date, insert-current-time — each a command with an assignable hotkey. [I]
- Data model hint (proposal): cursor-fallback rule (last cursor position when the cursor is outside the body) as an explicit insertion contract. [I]

## 6. Proposed acceptance checks (proposed tests only)

- [ ] Inserting a template places its content at the cursor, and at the last cursor position when the cursor is outside the body.
- [ ] Insert current date/time uses the formats configured in plugin settings, not hard-coded formats.
- [ ] A template containing frontmatter merges its properties into the target note (cross-referenced rule).
- [ ] Templates are picked from the configured template folder only.

## 7. Unknown / not covered

- Whether the Templates plugin supports per-template hotkeys or ordered suggestion ranking is not stated on T1. [U]
