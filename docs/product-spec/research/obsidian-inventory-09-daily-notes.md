# Obsidian Daily notes — docs-only research chunk

Area: Obsidian → Daily notes (fourth chunk; Properties, Bases, Search delivered before it). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

| #   | URL                                          | Status                                                                        | Measured time                                                                                      |
| --- | -------------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| D1  | https://help.obsidian.md/plugins/daily-notes | Fetched, full page body ("Daily notes - Obsidian Help")                       | 587 ms wall clock (`date` around the call), two-URL call with the failed D2, 2026-11-29 ~00:47 EET |
| D2  | https://help.obsidian.md/daily-notes         | INACCESSIBLE: CRAWL_NOT_FOUND; canonical URL is D1                            | same call as D1                                                                                    |
| D3  | https://help.obsidian.md/plugins/templates   | Fetched (supporting source: Daily notes uses Templates for its template file) | 474 ms wall clock, 2026-11-29 ~00:47 EET                                                           |

## 2. What the Daily notes core plugin documents [V D1]

### 2.1 Purpose and opening

- Daily notes is a core plugin that opens a note based on today's date, or creates it if it doesn't exist; positioned for journals, to-do lists, daily logs. [V D1]
- Open today's note via the Command palette command "Open today's daily note" or a user-set hotkey for that command. [V D1]

### 2.2 Naming, location, and format

- Default: a new empty note named after today's date in `YYYY-MM-DD` format. [V D1]
- "New file location" plugin option changes the folder where daily notes are created. [V D1]
- The "Date format" feature can create automatic subfolders: a format like `YYYY/MMMM/YYYY-MMM-DD` creates notes at paths such as `2023/January/2023-Jan-01`; formatting uses Moment.js tokens (docs link to momentjs.com). [V D1]

### 2.3 Templates

- A template note can supply pre-defined content for new daily notes: select the note under Settings → Plugin options → Daily notes → "Template file location"; it is used the next time a new daily note is created. The documented example template contains `# {{date:YYYY-MM-DD}}` and a `- [ ]` task line. [V D1]
- Supporting Templates-page facts used by this flow: template variables are `{{title}}`, `{{date}}` (default `YYYY-MM-DD`), `{{time}}` (default `HH:mm`); a colon plus Moment.js format string overrides the format; defaults are changeable in Settings; the `{{date}}`/`{{time}}` variables also work in Daily notes and the Unique note creator plugin. [V D3]
- Templates-page warning relevant to daily-note templates: in Live Preview, the Properties-in-document panel can overwrite unquoted template variables inside properties; the docs recommend editing templates in Source mode or setting Properties in document to Source. [V D3]

### 2.4 Date property integration

- With the Daily notes plugin active, a date property in any note automatically becomes a clickable link (in Live Preview) to the daily note for that date (example: a `2023-01-01` date property in `example.md`). [V D1]

## 3. Overlap notes

- Properties chunk already documented the date-property → daily-note link from the Properties side; this chunk confirms it from the Daily notes page with the Live Preview detail. No graph/canvas/sync behavior is stated on the Daily notes page. [V D1]
- Plugins chunk: Daily notes and Templates are core plugins; this chunk covers their documented daily-note flow. The Templates page itself is not a target area of this series; only the variables Daily notes depends on are included. [V D3]
- Notion chunk 1 (automations): dated-page auto-creation and template variables are the conceptual counterpart of Notion template automation; no cross-product claim beyond that mapping is made. [I]
- AppFlowy inventory: journal/daily doc concepts overlap; not re-inventoried here. [I]

## 4. Proposed Learning Hub design hints (proposal — NOT Obsidian documentation)

- Data model hint (proposal): a dated-note resolver keyed on a date (default ISO `YYYY-MM-DD`), with create-on-open semantics. [I]
- Data model hint (proposal): a configurable naming pattern whose path segments map to folders, so the pattern alone defines the folder hierarchy. [I]
- Data model hint (proposal): template variables (`date`, `time`, `title`) substituted at note creation, with format tokens per variable and configurable defaults. [I]
- Data model hint (proposal): date-typed metadata values render as links to the dated note for that day. [I]

## 5. Proposed acceptance checks (proposed tests only)

- [ ] Opening "today" creates a note named with the configured pattern when none exists, and opens the existing one otherwise.
- [ ] A pattern with path segments creates the note inside the implied folders.
- [ ] A configured template is applied only at creation of a new daily note.
- [ ] `{{date:FORMAT}}` in a template renders using the supplied format.
- [ ] A date metadata value in any note links to that day's daily note.
- [ ] Changing the default date format affects new notes, not existing ones.

## 6. Unknown / not covered

- Whether the plugin exposes "open tomorrow/yesterday" or periodic (weekly/monthly) variants is not stated on D1. [U]
- Behavior when a note with the target name already exists outside the configured folder is not stated. [U]
