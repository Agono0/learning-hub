# Supplement to Chunk 1: Editor / Blocks (corrections and completions)

Applies to appflowy-inventory-01-editor-blocks.md. Same status legend: **verified** = observed on cited official source; **proposal** = inference not stated in sources; **unknown** = not found.

## A. Global correction: acceptance criteria are proposed tests

Every "Acceptance" item in chunk 1 is a **proposed test** derived from the documented behavior. None of them is a claim of verified runtime behavior; no AppFlowy build was executed for this inventory. Read each "Acceptance:" line as "Proposed test:".

## B. Correction: person-mention notifications (section 6.3)

Chunk 1's proposed test conflated the notification toggle with email suppression. Corrected reading of the source (G3: https://appflowy.com/guide/mentions-and-reminders):

- The guide states unconditionally: "The mentioned user will receive an email notification."
- Separately: "You will receive push notifications when mentioned" and the guide describes an opt-in control: a radio button on the mention list and a bell icon on the person's profile card ("Notify them about this mention").
- The guide does not state which notification channel the toggle gates (push/in-app vs email). Status: unknown.

Proposed tests (revised):

- Mentioning a workspace member or guest on a page they can access produces an email notification to that person.
- Enabling the notify control (radio button / bell icon) at mention time sends the mentioned person an additional notification through the channel the product wires it to; the source does not specify the channel, so the test should first record which channels fire with the toggle on vs off.
- Mentioning a person on a page they cannot access still notifies them, but they cannot open the page (per G3).

## C. Correction: heading levels (section 2.2)

Chunk 1 overstated insertable heading levels. The source (G1) proves only that the Outline block's depth setting is configurable across H1-H6, and that the default outline collects H1-H3, which implies heading blocks exist at least at H1-H3. Whether heading blocks at H4-H6 are user-insertable is not stated in the observed sources. Status for H4-H6 insertability: unknown.

Proposed tests (revised):

- Heading blocks at H1, H2, H3 are insertable and appear in a default outline.
- Record whether the block menu / slash menu offers H4, H5, H6; if yes, each appears in an outline whose depth is configured to include it.

## D. Data-model hints for every chunk-1 capability

Baseline verified anchor (R2: https://raw.githubusercontent.com/AppFlowy-IO/appflowy-editor/main/README.md): the editor instantiates a document via `Document.fromJson(json)` under an `EditorState`, so documents persist as JSON. Everything below about node shapes is **proposal** unless marked verified.

- 1.1 Document: JSON tree of typed block nodes with per-node attribute maps (proposal); JSON persistence verified (R2).
- 2.1 Paragraph: node type "paragraph" with an attributed rich-text payload (proposal).
- 2.2 Heading: paragraph-like node with a level attribute (1-3 verified in effect via G1 outline defaults; 4-6 unknown as insertable blocks) (proposal for storage shape).
- 2.3 To-do: text node with a boolean `checked` attribute (proposal).
- 2.4 Bulleted/numbered list: text node with list-type attribute; nesting via parent/child block relationships (proposal; nesting itself verified for callout/quote children, CL v0.8.7).
- 2.5 Toggle list/heading: container node with a collapsed-state attribute plus child blocks (proposal; collapse behavior verified, G1-adjacent and CL v0.10.7).
- 2.6 Quote: container text node allowing child list blocks (proposal; nesting verified, CL v0.8.7).
- 2.7 Callout: container node with icon reference (emoji/custom upload), background/style attribute, and child blocks (proposal; icon removal and custom icons verified, CL v0.10.7, v0.8.7).
- 2.8 Code block: node with attributes for language id, pinned flag, caption, mermaid display mode (proposal; the four features verified, CL v0.10.3, v0.10.9).
- 2.9 Math equation: node storing TeX source string; inline equation as an attributed range inside a text node (proposal; TeX editing verified, G2).
- 2.10 Divider: leaf node with no text payload (proposal; behavior verified, G1).
- 2.11 Columns: layout container nodes holding child blocks per column (proposal; behavior verified, CL v0.8.5).
- 3.1 Image: node with image source (upload id or external URL), caption string, optional link target (proposal; features verified, CL v0.10.5, G4).
- 3.2 Video / 3.3 Audio / 3.4 PDF / 3.5 File: media nodes with an upload reference or external URL (proposal; upload/embed behavior verified, CL v0.10.7, v0.10.5, v0.11.2).
- 3.6 Web bookmark: node storing the target URL plus fetched metadata cache (title, description, favicon) (proposal; fetch behavior verified, G4).
- 3.7 Google Drive: node storing a Drive file reference or shareable link plus preview metadata (proposal; behavior verified, G4, CL v0.11.2).
- 3.8 Simple table: structured node with a cell grid where each cell holds child blocks, plus header-row/column and sizing flags (proposal; capabilities verified, CL v0.7.8, v0.7.9).
- 4.1 Sub-page / page mention: node or inline range referencing a page id; a sub-page additionally creates an edge in the workspace page tree (proposal; sidebar behavior verified, G3).
- 4.2 Inline database view: node referencing a database id plus a view id (proposal; linked-view behavior verified, G4, G5; view/database separation verified for the backend model, D2 below).
- 5.2 Outline: derived block rendering headings from the same document; persists only its depth setting and style attributes (proposal; depth setting verified, G1).
- 5.3 Find and replace: UI-only operation over the document tree; no persisted data (proposal).
- 6.1 Page mention inline: attributed range in the text payload carrying a page id (proposal; behavior verified, G3).
- 6.2 Date mention inline: attributed range carrying a timestamp (proposal; behavior verified, G3).
- 6.3 Person mention inline: attributed range carrying a user id (proposal; behavior verified, G3).
- 6.4 Reminder: attributed range carrying a fire time, registered with the notification system (proposal; behavior verified, G3; notification center verified, CL v0.11.4).
- 6.5 Emoji: plain unicode in the text payload (proposal; behavior verified, CL v0.9.2).
- 7.1-7.8 Editing mechanics (slash menu, block handle, floating toolbar, context menu, colors, multi-block drag, markdown auto-format, paste): UI operations that mutate node types or text attributes; color formatting persists as text/block attributes (proposal; features verified as cited in chunk 1).
- 7.9 Links: attributed range carrying an href; format conversion swaps node/range type (proposal; conversion verified, CL v0.8.9).
- 8.1 Cover image: page-level metadata with image reference and reposition offset (proposal; reposition persistence verified, G4).
- 8.2 Page icon: page-level metadata with emoji, icon id, or uploaded asset reference (proposal; features verified, CL v0.8.2, v0.8.4).
- 8.3 Page width/lock/RTL: page- or workspace-level settings (proposal; features verified, CL v0.8.4, v0.8.6).
- 8.4 Version history: append-only snapshot store per document with restore-by-copy (proposal; feature verified, G4 item 1).

## E. Additional source observed for this supplement

- D2: https://docs.appflowy.io/docs/documentation/software-contributions/architecture/frontend/database-view (backend database model: Database/Field/FieldType/TypeOption/Row/Cell; used for the inline-database hint above and the databases chunk)
