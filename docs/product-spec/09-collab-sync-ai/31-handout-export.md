# 09.31 Exporting a shared page as a handout

Repo facts checked at commit 37105ab against `packages/core/src/share-channels/engine.ts` (channel items and per-version `checksum`), `apps/web/src/server/handlers/` (export paths), COL-051 (export: Markdown, JSON, HTML, PDF), COL-117 (attachments in export and in a shared link), COL-205 (text alternatives for people and state), COL-221 (inviting someone who is not a member). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A member who wants to hand a page to a class prints it or sends a file. What comes out today is an export of the page as it stands, with comments in a list at the end and no statement of who may see it. These entries define a handout as a deliberate form with its own rules.

### COL-340 A handout is its own export form

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-340.1 to COL-340.3
- **What it does:** Adds a handout form that produces a print-ready document of one page, with the page's own content and no editing furniture.
- **Rules and edge cases:**
  1. A handout contains the page title, the page content, the handout date and the workspace name.
  2. It contains no comment panel, no presence, no editing controls and no sidebar.
  3. It states the audience line: who may read the original page, in one sentence.
  4. It is produced as PDF and as HTML, and both carry the same content in the same order.
  5. A handout of a page with attachments lists attachment names and sizes and does not embed files.
  6. A handout is generated on demand and is not stored on the server (COL-051).
  7. A test asserts the same content in both forms and the absence of comment rows.
- **Data:** none; generated from the page read.
- **API and events:** `POST /api/pages/:id/handout?format=pdf|html`.
- **UI:** handout action in the page menu with the format choice.
- **Repo placement:** `packages/core/src/handout/index.ts` (new); handler `apps/web/src/server/handlers/pages/[id]/handout/route.ts` (new).
- **Dependencies:** COL-051, COL-117, COL-221.
- **Acceptance:**
  - [ ] Both formats carry the same content.
  - [ ] No comment panel or editing controls appear.
  - [ ] The audience line is present.
  - [ ] Attachment names and sizes are listed without files.
- **Test plan:** a format-parity test; a content-absence test; a visual check of the PDF.
- **Sources:** none external.
- **Baseline:** [~] A page export exists in several formats; there is no handout form, no audience line and no print layout rule.
- **Arabic and RTL:** The handout inherits the page's direction per block; the audience line and date label are Arabic-ready.

### COL-341 What a handout includes and leaves out

- **Parent / sub-features:** parent COL-340, children COL-341.1 to COL-341.2
- **What it does:** Fixes the content set, so a reader of the handout knows what was deliberately left behind.
- **Rules and edge cases:**
  1. Included: the page title, blocks in order, images that are stored and loaded, and links as readable text with their targets.
  2. Excluded: comments, member-only layers, drafts, deleted blocks, and anything the reader cannot read (COL-211).
  3. A link to a page the handout's reader cannot open is printed with its title and a note that it is internal.
  4. An image that is not stored is printed as its alt text with a note (COL-205).
  5. The handout states the count of blocks omitted because they were unreadable, without naming them.
  6. A handout never includes another member's private layer even when the exporter is an owner.
  7. A test asserts comments and private layers are absent and that the omitted count is present.
- **Data:** none.
- **API and events:** the handout read applies the exporter's permissions.
- **UI:** a preview of the handout before download, showing the omitted count.
- **Repo placement:** `packages/core/src/handout/content.ts` (new).
- **Dependencies:** COL-340, COL-211, COL-205, COL-302.
- **Acceptance:**
  - [ ] Comments and private layers are absent.
  - [ ] Unreadable blocks are counted, not named.
  - [ ] An unavailable image prints its alt text with a note.
  - [ ] An internal link is marked internal.
- **Test plan:** unit tests per content rule; an owner test for private layers; a preview test.
- **Sources:** none external.
- **Baseline:** [ ] No handout content set is stated.
- **Arabic and RTL:** Alt text and notes are Arabic-ready; link titles keep their own direction.

### COL-342 Who may make a handout

- **Parent / sub-features:** parent COL-340, children COL-342.1 to COL-342.2
- **What it does:** Restricts handout creation to members who may read the page, and states that a handout is the exporter's copy with the exporter's visibility.
- **Rules and edge cases:**
  1. Any member who may read the page may make a handout; a guest may not (COL-032).
  2. A handout carries the exporter's name and the export time on every page.
  3. A handout is not tracked and does not notify anyone.
  4. Making a handout never changes the page, its versions or its activity log beyond one entry.
  5. An owner can turn handouts off for a workspace, and the action is then absent with one sentence.
  6. A handout of a page in trash is refused until the page is restored (HIS-001).
  7. A test asserts a guest cannot export and that a handout writes one activity entry.
- **Data:** workspace setting `handouts_enabled`.
- **API and events:** handout route checks role and setting; activity entry `handout.created`.
- **UI:** action present or absent per role and setting.
- **Repo placement:** `packages/core/src/handout/permissions.ts` (new).
- **Dependencies:** COL-340, COL-032, HIS-001, COL-031.
- **Acceptance:**
  - [ ] A guest cannot make a handout.
  - [ ] The exporter's name and time appear on every page.
  - [ ] Exactly one activity entry is written.
  - [ ] A disabled workspace hides the action with a sentence.
- **Test plan:** role tests; an activity-count test; a setting test.
- **Sources:** none external.
- **Baseline:** [ ] No handout permission exists.
- **Arabic and RTL:** The disabled sentence is Arabic-ready; the exporter's name keeps its own direction.

### COL-343 Print layout of a handout

- **Parent / sub-features:** parent COL-340, children COL-343.1 to COL-343.2
- **What it does:** States page size, margins, heading behaviour and how long blocks break across pages, so a printed handout is readable.
- **Rules and edge cases:**
  1. Page size is A4 by default with a Letter option, chosen at export.
  2. Margins are 20 mm and never less, so a printed sheet has room for a binder hole.
  3. A heading is never the last line on a page; it moves with its first paragraph.
  4. A table row and an image are never split across pages; a long table repeats its header row.
  5. Code blocks wrap at the margin rather than being clipped, and a long line is marked as wrapped.
  6. Page numbers and the page title appear in the footer of every page after the first.
  7. A test asserts the heading rule and that a table header repeats.
- **Data:** none.
- **API and events:** layout options on the handout route.
- **UI:** a layout section in the handout dialog with size and margin.
- **Repo placement:** `packages/core/src/handout/layout.ts` (new).
- **Dependencies:** COL-340, COL-205.
- **Acceptance:**
  - [ ] A4 default with a Letter option.
  - [ ] Margins never below 20 mm.
  - [ ] A heading is never last on a page.
  - [ ] A table header repeats.
- **Test plan:** rendered PDF checks at both sizes; a long-table fixture; a visual inspection of three pages.
- **Sources:** none external.
- **Baseline:** [ ] No print layout rules exist for an export.
- **Arabic and RTL:** Margins mirror in RTL, page numbers use Western digits, and footer text follows the page language.

### COL-344 A handout with Arabic content

- **Parent / sub-features:** parent COL-340, children COL-344.1 to COL-344.2
- **What it does:** Makes the handout correct for Arabic text: direction per block, embedded font, and no clipped diacritics.
- **Rules and edge cases:**
  1. Each block keeps its own direction; an English paragraph inside an Arabic page stays left to right.
  2. A font with Arabic coverage is embedded in the PDF, and the handout states the font name in its footer.
  3. Diacritics and ligatures are not clipped at line height; line spacing is at least 1.5 for Arabic text.
  4. Numbers in Arabic text use the numerals the text was written with, and a Latin number inside Arabic keeps Western digits.
  5. A list marker sits on the correct side for the block's direction.
  6. A mixed-direction line is wrapped in an isolating run so a trailing period stays at the visual end.
  7. A test asserts per-block direction and that the embedded font is present in the PDF.
- **Data:** none.
- **API and events:** layout uses the page's direction metadata.
- **UI:** the handout dialog states which font will be embedded.
- **Repo placement:** `packages/core/src/handout/arabic.ts` (new).
- **Dependencies:** COL-340, COL-343, COL-057.
- **Acceptance:**
  - [ ] Each block keeps its own direction.
  - [ ] The Arabic font is embedded and named.
  - [ ] Diacritics are not clipped.
  - [ ] A list marker sits on the correct side.
- **Test plan:** rendered PDF inspection of an Arabic page and a mixed page; a font-embedding check; a diacritics fixture.
- **Sources:** none external.
- **Baseline:** [ ] No Arabic layout rules exist for export.
- **Arabic and RTL:** This entry is the Arabic and RTL rule for the handout: direction per block, embedded font, 1.5 line spacing, correct list side, isolating runs for mixed lines.

### COL-345 A handout says how old it is

- **Parent / sub-features:** parent COL-340, children COL-345.1 to COL-345.2
- **What it does:** Prints the export time and the page's review state, so a reader of a paper copy can tell whether it still matches the live page.
- **Rules and edge cases:**
  1. Every handout prints the export time and the page's last edit time.
  2. A page with a review date prints it; a page never reviewed prints that it was never reviewed (COL-260).
  3. A page changed since its last review prints a changed-since-review note (COL-261).
  4. The handout does not print a version number, because a version number means nothing to a reader without the app.
  5. A handout of a page that is later deleted still reads correctly, because it holds its own content.
  6. A re-export of an unchanged page produces the same content and a new export time.
  7. A test asserts both times and the review line in each of the three review states.
- **Data:** none.
- **API and events:** handout read includes review fields.
- **UI:** the header block of the handout with the two times and the review line.
- **Repo placement:** `packages/core/src/handout/content.ts`.
- **Dependencies:** COL-340, COL-260, COL-261.
- **Acceptance:**
  - [ ] Export time and last edit time both print.
  - [ ] The three review states print correctly.
  - [ ] No version number prints.
  - [ ] A re-export keeps content and updates the time.
- **Test plan:** unit tests per review state; a re-export test; a visual check of the header block.
- **Sources:** none external.
- **Baseline:** [ ] No export prints its own age or the page's review state.
- **Arabic and RTL:** Dates follow the learner's calendar setting and print in the page's language; times use Western digits.
